// Captures two independent spawns of each published creature class from the catalog's portrait class list.
// Usage: bun tools/runtime/creature-sweep.mjs <build-id> [--creatures <slug>,...] [--again]
// Kept idle samples and recorded failures let the sweep resume. --creatures selects pages by slug.
// --again retries failed captures and replaces earlier captures of the selected classes.
import { readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  lab,
  labRenderRestart,
  keptPortraits,
  publishedCreatures,
  portraitName,
} from "./renders.mjs";
import { footprintGb, RESTART_ABOVE_GB } from "./memory-guard.mjs";

const [build, ...options] = process.argv.slice(2);
if (!build)
  throw new Error(
    "Name the build: creature-sweep.mjs <build> [--creatures <slug>,...] [--again]",
  );
const buildDirectory = join(import.meta.dirname, "../../artifacts", build);
const runtime = join(buildDirectory, "runtime");
const failureFile = join(runtime, "creature-render-failures.json");
const filters = options.indexOf("--creatures");
const only = filters < 0 ? null : new Set(options[filters + 1]?.split(","));
if (filters >= 0 && !options[filters + 1])
  throw new Error("Name the creature slugs after --creatures.");
const again = options.includes("--again");
const creatures = await publishedCreatures(buildDirectory);
for (const slug of only ?? [])
  if (!creatures.has(slug))
    throw new Error(`No published creature named ${slug}.`);
const failure = JSON.parse(
  await readFile(failureFile, "utf8").catch((error) => {
    if (error.code === "ENOENT") return "{}";
    throw error;
  }),
);
const kept = await keptPortraits(runtime);
const wanted = new Map();
const selected = new Set();
const failedAfterKeep = (name) =>
  failure[name] && failure[name].at > (kept.get(name)?.at ?? "");
for (const [slug, creature] of creatures) {
  if (only && !only.has(slug)) continue;
  for (const path of creature.classes)
    for (const sample of [1, 2]) {
      const name = portraitName(path, sample);
      selected.add(name);
      if (
        again ||
        (typeof kept.get(name)?.pose?.skeletal !== "boolean" &&
          !failedAfterKeep(name))
      )
        wanted.set(name, { path, sample, name: creature.name });
    }
}
console.log(
  `${kept.size} portraits kept, ${Object.keys(failure).length} failures recorded, ${wanted.size} captures to make.`,
);
if (!wanted.size) process.exit([...selected].some(failedAfterKeep) ? 1 : 0);

const status = () => JSON.parse(lab("status"));
const local = status();
if (local.build !== build)
  throw new Error(
    `The lab is prepared for build ${local.build}, not ${build}.`,
  );
const { executable } = JSON.parse(
  await readFile(join(local.copy, "lab.json"), "utf8"),
);
const log = join(local.copy, dirname(executable), "ue4ss", "UE4SS.log");
async function crashLog() {
  const text = await readFile(log, "utf8").catch(
    (error) => `Could not read ${log}: ${error.message}`,
  );
  console.error(`${log}\n${text.trimEnd().split("\n").slice(-30).join("\n")}`);
}
async function restart() {
  for (let attempt = 1; ; attempt++) {
    try {
      labRenderRestart("creature-portraits", `P${Date.now() % 1e10}`);
      return;
    } catch (error) {
      await crashLog();
      if (attempt === 3) throw error;
    }
  }
}

if (
  local.running &&
  local.session.mode === "render" &&
  JSON.parse(lab("probe")).pawn
)
  lab("begin", "creature-portraits");
else await restart();

function capture(path, sample, name) {
  try {
    lab("capture-creature", JSON.stringify({ creature: path, sample, name }));
    return null;
  } catch (error) {
    return String(error.stderr || error.message)
      .trim()
      .split("\n")[0];
  }
}
const stopped = /Timed out|not running|no session|reply session/i;
let count = 0;
let failed = [...selected].filter(
  (name) => !wanted.has(name) && failedAfterKeep(name),
).length;
for (const [name, creature] of wanted) {
  if (footprintGb(status().session.pid) > RESTART_ABOVE_GB) await restart();
  const captureOne = () => capture(creature.path, creature.sample, name);
  let error = captureOne();
  if (error && stopped.test(error)) {
    console.error(`${creature.name}: ${error} Retrying on a new game.`);
    await crashLog();
    await restart();
    error = captureOne();
  }
  const hadFailure = name in failure;
  if (error) {
    failed++;
    console.error(
      `${creature.name} (${creature.path}, sample ${creature.sample}): ${error}`,
    );
    failure[name] = { ...creature, error, at: new Date().toISOString() };
  } else delete failure[name];
  if (error || hadFailure) {
    await writeFile(
      failureFile + ".partial",
      JSON.stringify(failure, null, 2) + "\n",
    );
    await rename(failureFile + ".partial", failureFile);
  }
  if (error && stopped.test(error)) {
    await crashLog();
    await restart();
  }
  if (++count % 20 === 0)
    console.log(`${count} of ${wanted.size} captures attempted.`);
}
console.log(`${count} captures attempted. ${failed} selected samples failed.`);
if (failed) process.exitCode = 1;
