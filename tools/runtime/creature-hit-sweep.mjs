// Lets published creature classes fight the lab player and records what their hits take, with creature-hits.lua.
// Usage: bun tools/runtime/creature-hit-sweep.mjs <build-id> [--classes <class path>,...]
// Classes whose hits an earlier sweep of the build already recorded are skipped, so the sweep can resume. A creature
// that never hits is reported at the end. Passive, ranged and scripted creatures can need a check of their own.
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { lab, publishedCreatures } from "./renders.mjs";

const [build, ...options] = process.argv.slice(2);
if (!build)
  throw new Error(
    "Name the build: creature-hit-sweep.mjs <build> [--classes <class path>,...]",
  );
const filter = options.indexOf("--classes");
const only = filter < 0 ? null : new Set(options[filter + 1]?.split(","));
const directory = join(import.meta.dirname, "../../artifacts", build);
const runtime = join(directory, "runtime");
const check = join(import.meta.dirname, "checks", "creature-hits.lua");

const measured = new Set();
for (const run of await readdir(runtime)) {
  const log = await readFile(join(runtime, run, "run.jsonl"), "utf8").catch(
    () => "",
  );
  for (const line of log.split("\n")) {
    if (!line.includes('"montages"')) continue;
    const { ok, result } = JSON.parse(line);
    if (ok && result?.creature && result.hits?.length)
      measured.add(result.creature);
  }
}

function restart() {
  try {
    lab("quit");
  } catch {
    // The game may no longer answer, and quit then stops its process.
  }
  lab("launch", "headless", "creature-hits");
  lab("new-save", `Hits${Date.now() % 1e9}`);
  lab("close-tutorials");
}

const wanted = [];
for (const { classes } of (await publishedCreatures(directory)).values())
  for (const path of classes)
    if (!measured.has(path) && (!only || only.has(path))) wanted.push(path);
console.log(
  `${measured.size} classes measured before, ${wanted.length} to do.`,
);
restart();
const silent = [];
for (const [index, path] of wanted.entries()) {
  const short = path.split(".").at(-1);
  try {
    // Slow creatures can miss from the first distance, so one that lands nothing starts again from closer. Both lie
    // outside the hitbox, which is open until the creature's first tick.
    let result;
    for (const distance of [600, 400]) {
      const args = { creature: path, seconds: 45, distance };
      result = JSON.parse(lab("eval", check, JSON.stringify(args)));
      if (result.hits?.length) break;
    }
    // An empty Lua table arrives as an object.
    const hits = Array.isArray(result.hits) ? result.hits : [];
    if (!hits.length) silent.push(`${short}: ${result.error ?? "no hit"}`);
    console.log(
      `${index + 1}/${wanted.length} ${short}: ${hits.map((hit) => `${hit.amount} of ${hit.damage}`).join(", ") || "no hit"}`,
    );
  } catch (error) {
    silent.push(
      `${short}: ${
        String(error.stderr || error.message)
          .trim()
          .split("\n")[0]
      }`,
    );
    restart();
  }
}
console.log(`No hit from ${silent.length}:\n${silent.join("\n")}`);
