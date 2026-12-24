// Usage: bun tools/runtime/people-portrait-sweep.mjs <build> [--list | --first]
// Takes a portrait of every person and merchant on a place page that has none yet, each from the character the level
// places, because a level can override a character's whole outfit. --list prints who is missing without the game,
// and --first stops after one level, so its framing can be checked before the rest.
// Starts the render lab itself. Captures are listed in artifacts/<build>/people-portraits.json, and a further run
// skips those already taken.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { lab } from "./renders.mjs";
import { startRenderGame, travel } from "./sweep-game.mjs";

const [build, option] = process.argv.slice(2);
if (!/^\d+$/.test(build ?? ""))
  throw new Error("Name the build: people-portrait-sweep.mjs <build>");
const directory = join(
  resolve(import.meta.dirname, "../.."),
  "artifacts",
  build,
);
const manifestPath = join(directory, "people-portraits.json");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

const { speakers } = await readJson(join(directory, "people-quests.json"));
const { people } = await readJson(join(directory, "site", "guides.json"));
const guided = new Set(people.map(({ entity }) => entity.key));
const manifest = await readJson(manifestPath).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return {};
});

const wanted = new Map();
const unplaced = new Set();
const places = join(directory, "site", "places");
for (const file of await readdir(places)) {
  const place = await readJson(join(places, file));
  for (const { entity } of place.groups.flatMap(({ things }) => things)) {
    if (!["person", "merchant"].includes(entity.kind) || guided.has(entity.key))
      continue;
    if (wanted.has(entity.key) || manifest[entity.key]?.file) continue;
    const speaker = speakers.find(
      (s) => s.person.key === entity.key && s.place?.name === place.name,
    );
    if (speaker) wanted.set(entity.key, { name: entity.name, ...speaker });
    else unplaced.add(`${entity.name}, ${place.name}`);
  }
}
const levels = Map.groupBy(
  wanted.values(),
  ({ placement }) => placement.split(":")[0],
);
console.log(
  `${wanted.size} people in ${levels.size} levels. Without a placed character: ${[...unplaced].join(". ") || "none"}`,
);
if (option === "--list") process.exit();

const LEVELS_PER_START = 5;
for (const [index, [level, cast]] of [...levels]
  .slice(0, option === "--first" ? 1 : undefined)
  .entries()) {
  if (index % LEVELS_PER_START === 0) startRenderGame();
  try {
    lab("begin", `people-portraits-${basename(level)}`);
    await travel(level);
  } catch (error) {
    console.log(`${level}: ${error.stderr?.trim() || error.message}`);
    continue;
  }
  for (const { name, person, actorClass, placement } of cast) {
    // The live path repeats the level's name before the placed actor.
    const live = placement.replace(":", `.${basename(level)}:`);
    try {
      const { file } = JSON.parse(
        lab(
          "capture-creature",
          JSON.stringify({
            creature: actorClass,
            placement: live,
            name: person.key.split(".").at(-1),
          }),
        ),
      );
      manifest[person.key] = { name, file };
    } catch (error) {
      manifest[person.key] = {
        name,
        failure: error.stderr?.trim() || error.message,
      };
    }
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    console.log(`${name}: ${manifest[person.key].failure ?? "taken"}`);
  }
}
if (JSON.parse(lab("status")).running) lab("quit");
