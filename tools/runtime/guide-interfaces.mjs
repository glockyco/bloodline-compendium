// Input and evidence stay in the private build. See tools/runtime/guide-interfaces.md.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { join, resolve, basename } from "node:path";
import { pathToFileURL } from "node:url";
const hash = (data) => createHash("sha256").update(data).digest("hex");
const read = async (file) => JSON.parse(await readFile(file, "utf8"));

export function stageFor(quest, step) {
  if (step === "finish")
    return quest.autoCompletes
      ? null
      : (quest.stops?.at(-1)?.stageKey ?? quest.entity.key);
  if (step === "task" || (step === "approach" && quest.approach))
    return quest.entity.key;
  if (step === "board") return quest.board ? quest.board.subject : null;
  return quest.stops?.find((s) => s.slug === step)?.stageKey ?? null;
}

export function verifyFrame(events, file, bytes, expected) {
  const matches = events.flatMap((e, i) =>
    e.command === "keep" && resolve(e.file) === file ? [i] : [],
  );
  const [i] = matches;
  const capture = events[i - 1];
  if (
    matches.length !== 1 ||
    capture?.command !== "capture-screen" ||
    !capture.ok ||
    capture.args?.ui !== true ||
    events[i].sha256 !== expected ||
    hash(bytes) !== expected
  )
    throw Error("Expected one reviewed UI capture for " + file);
}

export async function publish(root) {
  const sharp = createRequire(resolve("site/package.json"))("sharp");
  const { buildId } = await read(join(root, "site/build.json"));
  const { quests } = await read(join(root, "site/guides.json"));
  const choices = await read(join(root, "guide-interfaces.json"));
  const dir = join(root, "renders/guides");
  await mkdir(dir, { recursive: true });
  const images = [];
  const runs = new Map();
  for (const entry of choices) {
    const { run, shot, slug, step, stage, sha256, crop, alt, caption } = entry;
    if (
      !/^[a-zA-Z0-9._-]+$/.test(run) ||
      run.startsWith(".") ||
      !/^[a-z0-9-]+$/.test(shot)
    )
      throw Error("Invalid capture path");
    const quest = quests.find((q) => q.entity.slug === slug);
    if (
      !quest ||
      !stage ||
      stageFor(quest, step) !== stage ||
      images.some((x) => x.slug === slug && x.step === step) ||
      !alt?.trim() ||
      !caption?.trim()
    )
      throw Error("Review interface for " + slug + ":" + step);
    const folder = join(root, "runtime", run);
    if (!runs.has(run)) {
      const info = await read(join(folder, "run.json"));
      if (
        String(info.buildId) !== String(buildId) ||
        String(buildId) !== basename(root) ||
        info.mode !== "render"
      )
        throw Error("Invalid render build for " + run);
      runs.set(
        run,
        (await readFile(join(folder, "run.jsonl"), "utf8"))
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line)),
      );
    }
    const file = join(folder, shot + ".png");
    const bytes = await readFile(file);
    verifyFrame(runs.get(run), file, bytes, sha256);
    async function render([left, top, width, height]) {
      const data = await sharp(bytes)
        .extract({ left, top, width, height })
        .webp({ quality: 94 })
        .toBuffer();
      const name = "ui-" + hash(data).slice(0, 24);
      const target = join(dir, name + ".webp");
      await writeFile(target + ".partial", data);
      await rename(target + ".partial", target);
      return { name, width, height };
    }
    const mobile = entry.mobile ? await render(entry.mobile) : undefined;
    images.push({
      slug,
      step,
      stage,
      ...(await render(crop)),
      mobile,
      alt,
      caption,
    });
  }
  const index = join(root, "renders/guide-interfaces.json");
  await writeFile(
    index + ".partial",
    JSON.stringify({ buildId, images }, null, 2) + "\n",
  );
  await rename(index + ".partial", index);
  console.log(images.length + " reviewed interfaces");
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (!process.argv[2]) throw Error("Supply a private build directory");
  await publish(resolve(process.argv[2]));
}
