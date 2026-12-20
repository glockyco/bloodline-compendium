// Run from the repository root with one or more reviewed capture directories from the same build.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
const sharp = createRequire(resolve("site/package.json"))("sharp");
const runs = process.argv.slice(2).map((path) => resolve(path));
if (!runs.length) throw Error("Supply the capture run directories");
const root = resolve(runs[0], "../..");
if (runs.some((run) => resolve(run, "../..") !== root))
  throw Error("All portrait runs must come from the same build");
const read = async (file) =>
  JSON.parse(await readFile(join(root, file), "utf8"));
const { speakers } = await read("people-quests.json");
const { people } = await read("site/guides.json");
const captures = new Map();
for (const run of runs) {
  const events = (await readFile(join(run, "run.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  for (const [i, kept] of events.entries()) {
    if (kept.command !== "keep" || !kept.portrait) continue;
    const path = resolve(kept.file);
    if (resolve(path, "..") !== run) throw Error("Portrait is outside its run");
    const entries = captures.get(path) ?? [];
    entries.push({ kept, capture: events[i - 1] });
    captures.set(path, entries);
  }
}
const directory = join(root, "renders/people");
await mkdir(directory, { recursive: true });
for (const { entity, place } of people) {
  const matches = runs.flatMap(
    (run) => captures.get(join(run, entity.slug + ".png")) ?? [],
  );
  const { kept, capture } = matches[0] ?? {};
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
        s.placement.toLowerCase() === placement?.toLowerCase() &&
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
