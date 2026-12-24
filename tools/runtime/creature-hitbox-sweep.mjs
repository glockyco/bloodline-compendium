// Measures what the shared hitbox of every published creature takes from the lab player, with creature-hitbox.lua.
// Usage: bun tools/runtime/creature-hitbox-sweep.mjs <build-id> [--classes <class path>,...]
// Classes an earlier sweep of the build already measured are skipped. A creature whose touch takes something other than
// its Damage, or nothing, is reported at the end, because the catalog's hitbox rule may not hold for it.
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { lab, publishedCreatures } from "./renders.mjs";

const [build, ...options] = process.argv.slice(2);
if (!build)
  throw new Error(
    "Name the build: creature-hitbox-sweep.mjs <build> [--classes <class path>,...]",
  );
const filter = options.indexOf("--classes");
const only = filter < 0 ? null : new Set(options[filter + 1]?.split(","));
const directory = join(import.meta.dirname, "../../artifacts", build);
const runtime = join(directory, "runtime");
const check = join(import.meta.dirname, "checks", "creature-hitbox.lua");

const measured = new Set();
for (const run of await readdir(runtime)) {
  const log = await readFile(join(runtime, run, "run.jsonl"), "utf8").catch(
    () => "",
  );
  for (const line of log.split("\n")) {
    if (!line.includes('"collision"')) continue;
    const { ok, result } = JSON.parse(line);
    if (ok && result?.creature && result.event && !result.error)
      measured.add(result.creature);
  }
}

function restart() {
  try {
    lab("quit");
  } catch {
    // The game may no longer answer, and quit then stops its process.
  }
  lab("launch", "headless", "creature-hitbox");
  lab("new-save", `Box${Date.now() % 1e9}`);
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
const odd = [];
for (const [index, path] of wanted.entries()) {
  const short = path.split(".").at(-1);
  let line;
  let exact = false;
  try {
    const args = { creature: path, event: "Enable Collision" };
    const result = JSON.parse(lab("eval", check, JSON.stringify(args)));
    // An empty Lua table arrives as an object.
    const hit = Array.isArray(result.hits) ? result.hits[0] : null;
    exact = !!hit && Math.abs(hit.amount - hit.damage) < 0.01;
    line = hit
      ? `${hit.amount} of ${hit.damage}`
      : (result.error ?? `nothing, hitbox ${result.enabled ? "open" : "shut"}`);
  } catch (error) {
    line = String(error.stderr || error.message)
      .trim()
      .split("\n")[0];
    restart();
  }
  if (!exact) odd.push(`${short}: ${line}`);
  console.log(`${index + 1}/${wanted.length} ${short}: ${line}`);
}
console.log(`Not exactly Damage for ${odd.length}:\n${odd.join("\n")}`);
