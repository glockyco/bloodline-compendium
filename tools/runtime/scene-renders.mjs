import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const sharp = createRequire(join(root, "site/package.json"))("sharp");
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const runtimeScene = (level) => `World ${level}.${basename(level)}`;
const overworld = runtimeScene("/Game/Eudros/Overworld_Eudros_Improved");

export async function sceneImageProblem(file) {
  const image = sharp(file);
  const { width, height } = await image.metadata();
  if (!width || !height || width * 9 !== height * 16)
    return `not 16:9 (${width} x ${height})`;
  const rgb = await image.resize(64, 36).removeAlpha().raw().toBuffer();
  let lit = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    if (Math.max(rgb[i], rgb[i + 1], rgb[i + 2]) > 18) lit++;
  }
  return lit < (64 * 36) / 8 ? "black or mostly black frame" : null;
}

function sceneFile(build, capture) {
  const file = resolve(root, capture.file);
  if (
    dirname(file) !== join(root, "artifacts", build, "runtime", capture.run) ||
    !file.endsWith(".png")
  )
    throw new Error(`Not a runtime screenshot: ${capture.file}`);
  return file;
}

async function checkCapture(build, subject, capture) {
  const file = sceneFile(build, capture);
  if (subject.level && capture.pose.world !== runtimeScene(subject.level))
    return "wrong place package";
  if (
    subject.kind === "worldMap" &&
    (capture.pose.world !== overworld ||
      (capture.pose.event?.name ??
        (capture.selectedFromPilot && capture.view.event)) !== subject.name)
  )
    return "no matching live world map event";
  if (
    subject.kind === "calendar" &&
    (capture.pose.calendar !== subject.name || !capture.pose.landmark)
  )
    return "no matching live calendar subject";
  const rows = (await readFile(join(dirname(file), "run.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const keepIndex = rows.findIndex(
    (row) => row.command === "keep" && row.file === capture.file,
  );
  const keep = rows[keepIndex];
  const command = rows[keepIndex - 1];
  if (
    !keep ||
    keep.sha256 !== capture.sha256 ||
    command?.command !== "capture-screen" ||
    command.args.ui !== false ||
    !command.ok
  )
    return "no matching HUD-free screenshot in the run";
  const camera = rows
    .slice(0, keepIndex - 1)
    .findLast(
      (row) =>
        row.command === "eval" &&
        row.ok &&
        row.result?.location &&
        row.result?.fov,
    );
  if (JSON.stringify(camera?.result) !== JSON.stringify(capture.pose))
    return "camera transform does not match the capture run";
  const digest = createHash("sha256")
    .update(await readFile(file))
    .digest("hex");
  if (digest !== keep.sha256)
    return "screenshot no longer matches the captured bytes";
  return capture.problem ?? sceneImageProblem(file);
}

async function reviewSheet(build, path, pictures) {
  const width = 340;
  const height = 218;
  const columns = 4;
  const pageSize = 24;
  for (let begin = 0; begin < pictures.length; begin += pageSize) {
    const entries = pictures.slice(begin, begin + pageSize);
    const layers = await Promise.all(
      entries.map(async ([kind, slug, capture], index) => {
        const tile = await sharp(sceneFile(build, capture))
          .resize(width - 12, 184)
          .png()
          .toBuffer();
        const x = (index % columns) * width + 6;
        const y = Math.floor(index / columns) * height + 6;
        const text = `${kind === "places" ? "P" : "E"} ${slug} ${capture.sha256.slice(0, 8)}`;
        const label = Buffer.from(
          `<svg width="328" height="21"><text x="2" y="15" fill="white" font-size="14">${text}</text></svg>`,
        );
        return [
          { input: tile, left: x, top: y },
          { input: label, left: x, top: y + 184 },
        ];
      }),
    );
    const file = `${path}-${1 + begin / pageSize}.png`;
    await mkdir(dirname(file), { recursive: true });
    await sharp({
      create: {
        width: columns * width,
        height: Math.ceil(entries.length / columns) * height,
        channels: 3,
        background: "#171717",
      },
    })
      .composite(layers.flat())
      .png()
      .toFile(file);
    console.log(relative(root, file));
  }
}

export async function publishSceneRenders(
  build,
  { sheet, filters = [], latest = false } = {},
) {
  const directory = join(root, "artifacts", build);
  const target = join(directory, "renders");
  const manifest = await readJson(join(directory, "scene-manifest.json"));
  if (manifest.build !== build) throw new Error("Wrong scene manifest build");
  const review = await readJson(join(directory, "scene-review.json")).catch(
    (error) => {
      if (error.code !== "ENOENT") throw error;
      return {};
    },
  );
  const pictures = [];
  const index = { places: {}, events: {}, gaps: [] };
  for (const kind of ["places", "events"]) {
    const kept = new Set();
    const folder = join(target, kind);
    if (!sheet) await mkdir(folder, { recursive: true });
    for (const [slug, subject] of Object.entries(manifest[kind])) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
        throw new Error(`Invalid scene slug: ${slug}`);
      if (sheet) {
        if (!filters.length || filters.includes(slug)) {
          const run = subject.captures.at(-1)?.run;
          for (const capture of subject.captures) {
            if (!capture.problem && (!latest || capture.run === run))
              pictures.push([kind, slug, capture]);
          }
        }
        continue;
      }
      const approval = review[kind]?.[slug] ?? subject.approved;
      const capture = subject.captures.find(
        ({ sha256 }) => sha256 === approval,
      );
      const reason = capture
        ? await checkCapture(build, subject, capture).catch(
            (error) => error.message,
          )
        : approval
          ? "reviewed screenshot is not in the manifest"
          : (review.rejected?.[kind]?.[slug] ??
            subject.failure ??
            (subject.captures.some(({ problem }) => !problem)
              ? "no visually approved screenshot"
              : "no candidate capture recorded"));
      if (reason) {
        index.gaps.push({
          kind,
          slug,
          reason,
          runs: [...new Set(subject.captures.map(({ run }) => run))],
        });
        continue;
      }
      const name = `${slug}.webp`;
      const path = join(folder, name);
      await sharp(sceneFile(build, capture))
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toFile(path + ".partial");
      await rename(path + ".partial", path);
      kept.add(name);
      index[kind][slug] = {
        image: `${kind}/${name}`,
        source: capture.file,
        sha256: capture.sha256,
      };
    }
    if (!sheet) {
      for (const name of await readdir(folder)) {
        if (name.endsWith(".webp") && !kept.has(name))
          await rm(join(folder, name));
      }
    }
  }
  if (sheet) {
    await reviewSheet(build, sheet, pictures);
    if (!pictures.length)
      console.log("No scene candidates for the requested slugs.");
    return 0;
  }
  await writeFile(
    join(target, "scene-index.json"),
    JSON.stringify(index, null, 2) + "\n",
  );
  console.log(
    `${Object.keys(index.places).length} place and ${Object.keys(index.events).length} event scenes. ${index.gaps.length} gaps listed in renders/scene-index.json.`,
  );
  return index.gaps.length;
}
