// Usage: bun tools/runtime/people-portrait-sweep.mjs <build> [--list | --first]
// Takes a portrait of every person and merchant on a place page that has none yet, each from the character the level
// places, because a level can override a character's whole outfit. --list prints who is missing without the game,
// and --first stops after one level, so its framing can be checked before the rest.
// Starts the render lab itself. Captures are listed in artifacts/<build>/people-portraits.json, and a further run
// skips those already taken.
import { readFile, readdir, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { footprintGb } from "./memory-guard.mjs";
import { lab } from "./renders.mjs";
import { call, startRenderGame, travel } from "./sweep-game.mjs";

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

/** Takes one portrait, records it or why it failed and says whether it was taken. */
async function capture(level, { name, person, actorClass, placement }) {
  // The live path repeats the level's name before the placed actor.
  const live = placement.replace(":", `.${basename(level)}:`);
  try {
    const { file } = call(
      "capture-creature",
      JSON.stringify({
        creature: actorClass,
        placement: live,
        name: person.key.split(".").at(-1),
      }),
    );
    manifest[person.key] = { name, file };
  } catch (error) {
    manifest[person.key] = {
      name,
      failure: error.stderr?.trim() || error.message,
    };
  }
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  const { failure } = manifest[person.key];
  console.log(`${name}: ${failure ?? "taken"}`);
  return !failure;
}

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
  const failed = [];
  for (const person of cast)
    if (!(await capture(level, person))) failed.push(person);
  // Someone who was walking or falling when captured usually stands still in a freshly loaded level.
  for (const person of failed) {
    await travel(level);
    await capture(level, person);
  }
  const { running, session } = call("status");
  console.log(
    `footprint ${running ? footprintGb(session.pid)?.toFixed(1) : "unknown, the game has ended"} GB`,
  );
  if (!running) {
    console.log("Stopped, because the game has ended.");
    break;
  }
}
if (call("status").running) lab("quit");
