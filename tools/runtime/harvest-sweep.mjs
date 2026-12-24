// Reads every level that places harvestables or their spawners. The catalog compares the latest census of each
// level with what it says that level gives, and fails if it finds a difference.
// Usage: bun tools/runtime/harvest-sweep.mjs <build-id> [--levels <level name>,...], in a running lab session on a new save. Do not gather on
// that save. Loading another level can bring back previously saved harvestables, and the census can miss a
// restored spot when matching it to the save.
// For each level the sweep reads the saved harvestable spots, opens the level, waits for its spawners, and
// passes the spots to harvest-census.lua so it can flag actors that were restored. Levels that earlier sweeps
// of the build already read are skipped, so the sweep can resume.
import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const [build, ...options] = process.argv.slice(2);
if (!build)
  throw new Error(
    "Name the build: harvest-sweep.mjs <build-id> [--levels <level name>,...]",
  );
const filter = options.indexOf("--levels");
if (filter >= 0 && !options[filter + 1])
  throw new Error("Name the levels after --levels.");
const only = filter < 0 ? null : new Set(options[filter + 1].split(","));
const root = resolve(import.meta.dirname, "../..");
const runtime = join(root, "artifacts", build, "runtime");
const levels = join(root, "artifacts", build, "records", "levels");
const census = join(import.meta.dirname, "checks", "harvest-census.lua");
const opener = join(import.meta.dirname, "checks", "placed-pickups.lua");
const lab = (...args) =>
  execFileSync("bun", [join(import.meta.dirname, "lab.mjs"), ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
// Spawners finish their Begin Play spawning within this time of a level opening in the lab.
const settleSeconds = 70;
const harvestClasses = new Set([
  "HarvestableInteractionObject_C",
  "Harvestable_Item_Spawner_Box_C",
  "OpenWorld_Populator_C",
  "RepeatableDungeonPopulator_C",
]);

async function* files(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (entry.name.endsWith(".json")) yield path;
  }
}

/** Level packages that place a harvestable or a spawner of harvestables. */
async function harvestLevels() {
  const found = [];
  for await (const file of files(levels)) {
    const level = JSON.parse(await readFile(file, "utf8"));
    if (
      level.actors.some((actor) =>
        harvestClasses.has(actor.class.split(".").pop()),
      )
    )
      found.push(level.path);
  }
  return found.sort();
}

/** Level names that a census of this build already read. */
async function doneLevels() {
  const done = new Set();
  for (const run of await readdir(runtime, { withFileTypes: true }).catch(
    () => [],
  )) {
    if (!run.isDirectory()) continue;
    const log = await readFile(
      join(runtime, run.name, "run.jsonl"),
      "utf8",
    ).catch(() => "");
    for (const line of log.split("\n").filter(Boolean)) {
      const entry = JSON.parse(line);
      if (
        entry.ok &&
        entry.command === "eval" &&
        entry.result?.level &&
        "harvestables" in entry.result
      )
        done.add(entry.result.level);
    }
  }
  return done;
}

const done = await doneLevels();
for (const path of await harvestLevels()) {
  const name = path.split("/").pop();
  if (done.has(name) || (only && !only.has(name))) continue;
  // Loading spawns the saved harvestables again at their saved spots and then saves anew, so the spots come first.
  const { saved } = JSON.parse(
    lab("eval", census, JSON.stringify({ saved: true })),
  );
  lab("eval", opener, JSON.stringify({ open: path }));
  await new Promise((resolve) => setTimeout(resolve, settleSeconds * 1000));
  const result = JSON.parse(
    lab(
      "eval",
      census,
      JSON.stringify({ restoring: Array.isArray(saved) ? saved : [] }),
    ),
  );
  if (result.level !== name)
    throw new Error(`Opened ${path} but the game reports ${result.level}.`);
  const count = Array.isArray(result.harvestables)
    ? result.harvestables.length
    : 0;
  console.log(`${name}: ${count} harvestables`);
}
