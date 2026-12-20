// Run from the repository root with the directory of a reviewed capture run.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
const sharp = createRequire(resolve("site/package.json"))("sharp");
const run = resolve(process.argv[2]);
const root = resolve(run, "../..");
const read = async (file) =>
  JSON.parse(await readFile(join(root, file), "utf8"));
const { speakers } = await read("people-quests.json");
const { people } = await read("site/guides.json");
const events = (await readFile(join(run, "run.jsonl"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
const directory = join(root, "renders/people");
await mkdir(directory, { recursive: true });
for (const { entity, place } of people) {
  const matches = events.flatMap((e, i) =>
    e.command === "keep" && resolve(e.file) === join(run, entity.slug + ".png")
      ? [i]
      : [],
  );
  const kept = events[matches[0]],
    capture = events[matches[0] - 1];
  const placement = capture?.result?.placement?.replace(
    /\.[^.:]+:PersistentLevel\./,
    ":PersistentLevel.",
  );
  if (
    matches.length !== 1 ||
    capture?.command !== "capture-creature" ||
    !capture.ok ||
    !speakers.some(
      (s) =>
        s.person.key === entity.key &&
        s.place?.name === place.name &&
        s.placement === placement &&
        s.actorClass === kept.creature,
    )
  )
    throw Error("Check capture for " + entity.name);
  const bytes = await readFile(kept.file);
  if (createHash("sha256").update(bytes).digest("hex") !== kept.sha256)
    throw Error("Changed capture for " + entity.name);
  await sharp(bytes)
    .resize({ width: 480, withoutEnlargement: true })
    .webp({ quality: 92 })
    .toFile(join(directory, entity.slug + ".webp"));
}
