// The data that the site is built from, in a public GitHub release, so that GitHub and other checkouts can build a
// commit without the game. published-data.json names the archive, so each commit fixes its data.
//
//   bun scripts/published-data.mjs release <site data>   uploads the data that `catalog` made
//   bun scripts/published-data.mjs install <folder>      downloads the data of this commit into <folder>/site
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");
const record = join(root, "published-data.json");
const archiveName = "site-data.tar.gz";
const releases =
  "https://github.com/glockyco/bloodline-compendium/releases/download/";

/** Downloads a file of a public release and returns its checksum. */
export async function download(release, file, target) {
  const response = await fetch(releases + release + "/" + file);
  if (!response.ok)
    throw new Error(`${release}/${file} answers ${response.status}.`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(target));
  return digest(target);
}

async function digest(file) {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

/** The pictures beside the site data that site-assets.mjs and the pages read. Other captures stay on this computer. */
const pictures = ["places", "events", "grounds", "people", "guides"];

/** Every file that the site is built from, relative to the folder that holds the site data. */
export async function dataFiles(directory) {
  const base = dirname(directory);
  const files = (
    await readdir(directory, { recursive: true, withFileTypes: true })
  )
    .filter((entry) => entry.isFile())
    .map((entry) => relative(base, join(entry.parentPath, entry.name)));
  const index = "renders/guide-interfaces.json";
  const selected = new Set(
    JSON.parse(await readFile(join(base, index), "utf8")).images.flatMap(
      ({ name, mobile }) => [name, mobile?.name],
    ),
  );
  files.push(index);
  for (const kind of pictures)
    for (const name of await readdir(join(base, "renders", kind)))
      if (
        name.endsWith(".webp") &&
        (!/^ui-[a-f0-9]{24}\.webp$/.test(name) ||
          selected.has(name.slice(0, -5)))
      )
        files.push(join("renders", kind, name));
  return files.sort();
}

/** One checksum for the names and the contents of all files. */
async function contentsOf(directory) {
  const base = dirname(directory);
  const files = await dataFiles(directory);
  const hash = createHash("sha256");
  for (const file of files)
    hash.update((await digest(join(base, file))) + " " + file + "\n");
  return { files, contents: hash.digest("hex") };
}

/** Fails unless a build uses the data that this commit names. */
export async function assertPublishedData(directory) {
  const { contents } = await contentsOf(directory);
  if (contents !== JSON.parse(await readFile(record, "utf8")).contents)
    throw new Error(
      directory +
        " is not the data that published-data.json names. Run published-data.mjs release and commit the file.",
    );
}

async function release(directory) {
  const build = JSON.parse(
    await readFile(join(directory, "build.json"), "utf8"),
  );
  if (build.dirty !== false)
    throw new Error(
      "This data was made with uncommitted changes. Commit them and run catalog again.",
    );
  const { files, contents } = await contentsOf(directory);
  const previous = await readFile(record, "utf8").then(JSON.parse, () => null);
  if (previous?.contents === contents)
    return console.log("This data is already in " + previous.release + ".");
  const tag = `data-${build.buildId}-${contents.slice(0, 12)}`;
  const temp = await mkdtemp(join(tmpdir(), "bloodline-data-"));
  try {
    const archive = join(temp, archiveName);
    const list = join(temp, "files");
    await writeFile(list, files.join("\n") + "\n");
    execFileSync(
      "tar",
      ["-czf", archive, "-C", dirname(directory), "-T", list],
      { env: { ...process.env, COPYFILE_DISABLE: "1" } },
    );
    const notes = `The data that the site is built from, for game build ${build.buildId}. CONTRIBUTING.md explains how a checkout downloads it.`;
    const title = "Site data for " + build.release.title;
    execFileSync(
      "gh",
      [
        "release",
        "create",
        tag,
        archive,
        "--prerelease",
        "--title",
        title,
      ].concat(["--notes", notes]),
      { cwd: root, stdio: "inherit" },
    );
    const data = {
      release: tag,
      bytes: (await stat(archive)).size,
      sha256: await digest(archive),
      contents,
    };
    await writeFile(record, JSON.stringify(data, null, 2) + "\n");
  } finally {
    await rm(temp, { recursive: true });
  }
  console.log(
    `Uploaded ${files.length} files to ${tag}. Commit published-data.json.`,
  );
}

async function install(target) {
  if (await stat(join(target, "site")).catch(() => null))
    throw new Error(target + " already has site data.");
  const { release, sha256 } = JSON.parse(await readFile(record, "utf8"));
  await mkdir(target, { recursive: true });
  const archive = join(target, archiveName);
  if ((await download(release, archiveName, archive)) !== sha256)
    throw new Error(
      "The archive is not the one that published-data.json names.",
    );
  execFileSync("tar", ["-xzf", archive, "-C", target]);
  await rm(archive);
  console.log("Site data: " + join(target, "site"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, path, ...others] = process.argv.slice(2);
  const action = { release, install }[mode];
  if (!action || !path || others.length)
    throw new Error(
      "Usage: published-data.mjs release <site data> | install <folder>",
    );
  await action(resolve(path));
}
