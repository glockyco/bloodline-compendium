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

const { people } = await readJson(join(directory, "site", "guides.json"));
const guided = new Set(people.map(({ entity }) => entity.key));
const manifest = await readJson(manifestPath).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return {};
});

/** The asset paths a recorded value refers to. */
function* references(value) {
  if (value === null || typeof value !== "object") return;
  if (typeof value.$ref === "string") yield value.$ref;
  for (const inner of Object.values(value)) yield* references(inner);
}

// The catalog names a person by the placed actor, by its dialogue or by its class, so each of them leads to the actor.
const actors = new Map();
const records = join(directory, "records", "levels");
for (const file of await readdir(records, { recursive: true })) {
  if (!file.endsWith(".json")) continue;
  const level = `/${file.slice(0, -".json".length)}`;
  for (const actor of (await readJson(join(records, file))).actors) {
    const found = {
      actorClass: actor.class,
      placement: `${level}:PersistentLevel.${actor.name}`,
    };
    for (const key of new Set([
      found.placement,
      actor.class,
      ...references(actor.properties?.Dialogue),
    ])) {
      if (!actors.has(key)) actors.set(key, []);
      actors.get(key).push(found);
    }
  }
}

const levelsOf = await readJson(join(directory, "place-levels.json"));
// A spawner dresses someone else on every visit, and a stable is a building.
const isNobody = (key) =>
  /_Spawner\w*$|Spawner_C$|\.StableShop_Actor_C$/.test(key);
// The camera stands this many degrees from the front of a character. This one's body faces away from its front.
const yaws = new Map([
  [
    "/Game/Overworld/Villages/VillageBuildings/BanditEventsAndStructures/Fairy_Actor.Fairy_Actor_C:Thimble",
    150,
  ],
]);
const wanted = new Map();
const unplaced = new Set();
const places = join(directory, "site", "places");
for (const file of await readdir(places)) {
  const place = await readJson(join(places, file));
  for (const { entity } of place.groups.flatMap(({ things }) => things)) {
    const { key, kind, name } = entity;
    if (!["person", "merchant"].includes(kind) || guided.has(key)) continue;
    if (wanted.has(key) || manifest[key]?.file || isNobody(key)) continue;
    // Some keys end in the person's name after the class.
    const at = actors.get(key) ?? actors.get(key.replace(/_C:[^:]+$/, "_C"));
    const own = levelsOf[place.slug] ?? [];
    const actor =
      at?.find(({ placement }) => own.includes(placement.split(":")[0])) ??
      at?.find(({ placement }) => !placement.startsWith("/Game/DevTestMap:"));
    if (actor) wanted.set(key, { key, name, ...actor });
    else unplaced.add(`${name}, ${place.name}`);
  }
}
const levels = Map.groupBy(
  wanted.values(),
  ({ placement }) => placement.split(":")[0],
);
console.log(
  `${wanted.size} people in ${levels.size} levels. Without a placed character: ${[...unplaced].join(". ") || "none"}`,
);
if (option === "--list") {
  for (const { name, placement } of wanted.values())
    console.log(`${name}: ${placement}`);
  process.exit();
}

/** Takes one portrait, records it or why it failed and says whether it was taken. */
async function capture(level, { key, name, actorClass, placement }) {
  // The live path repeats the level's name before the placed actor.
  const live = placement.replace(":", `.${basename(level)}:`);
  try {
    const { file } = call(
      "capture-creature",
      JSON.stringify({
        creature: actorClass,
        placement: live,
        yaw: yaws.get(key),
        name: key.split(".").at(-1).replaceAll(/\W+/g, "-"),
      }),
    );
    manifest[key] = { name, file };
  } catch (error) {
    manifest[key] = {
      name,
      failure: error.stderr?.trim() || error.message,
    };
  }
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  const { failure } = manifest[key];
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
