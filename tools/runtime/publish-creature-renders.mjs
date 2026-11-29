// Checks the recorded pose and image of live creature captures and publishes distinct looks to renders/creatures.
// Usage: bun tools/runtime/publish-creature-renders.mjs <build-id> [--sheet <png>]
// check.json lists failed samples and each creature without a portrait, with reasons. --sheet writes a named
// contact sheet of the passing images. In the build's runtime directory, creature-render-review.json can map
// the SHA-256 of a kept PNG to its visual rejection reason. A replacement capture is checked on its own merits.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  alike,
  keptPortraits,
  portraitName,
  publishedCreatures,
  publishWebp,
  reduced,
  renderProblem,
  writePortraitSheet,
} from "./renders.mjs";

const [build, ...options] = process.argv.slice(2);
if (!build)
  throw new Error(
    "Name the build: publish-creature-renders.mjs <build> [--sheet <png>]",
  );
const sheet =
  options.includes("--sheet") && options[options.indexOf("--sheet") + 1];
if (sheet === undefined) throw new Error("Name the PNG after --sheet.");
const directory = join(import.meta.dirname, "../../artifacts", build);
const runtime = join(directory, "runtime");
const target = join(directory, "renders", "creatures");
const creatures = await publishedCreatures(directory);
const kept = await keptPortraits(runtime);
async function readOptional(name) {
  return JSON.parse(
    await readFile(join(runtime, name), "utf8").catch((error) => {
      if (error.code === "ENOENT") return "{}";
      throw error;
    }),
  );
}
const failures = await readOptional("creature-render-failures.json");
const review = await readOptional("creature-render-review.json");
await mkdir(target, { recursive: true });

const checked = new Map();
const published = new Map();
const failed = [];
const missing = [];
const index = {};
const pictures = [];
const save = (name, data) =>
  writeFile(join(target, name), JSON.stringify(data, null, 2) + "\n");

function poseProblem(pose) {
  if (!pose?.kind || typeof pose.skeletal !== "boolean")
    return "The capture has no fixed idle pose reading. Retake it with the current sweep.";
  for (const sample of pose.skeletal ? [pose, ...(pose.mounts ?? [])] : []) {
    if (
      !sample.skeleton ||
      !sample.idle ||
      sample.idleTime !== 0.25 ||
      sample.playRate !== 0
    )
      return "A skeletal mesh did not hold a fixed frame from its reviewed idle.";
    if (sample.physics !== false)
      return "A skeletal mesh may still simulate physics.";
    if (sample.bindPose !== false)
      return "A skeletal mesh may still be in its bind pose.";
  }
  if (pose.falling || pose.mode === "falling")
    return "The creature was falling at capture time.";
  if (pose.kind === "ground") {
    if (!pose.grounded || !["walking", "nav walking"].includes(pose.mode))
      return `The creature was not grounded (movement mode: ${pose.mode ?? "unknown"}).`;
    if (pose.crouched) return "The creature was crouching at capture time.";
  } else if (pose.kind === "flying" || pose.kind === "swimming") {
    if (pose.mode !== pose.kind)
      return `The creature was not in its ${pose.kind} mode at capture time.`;
  } else if (pose.kind !== "stationary") {
    return `Unknown portrait movement kind: ${pose.kind}.`;
  }
  return null;
}

async function check(key) {
  if (checked.has(key)) return checked.get(key);
  const portrait = kept.get(key);
  const failure = failures[key];
  let result;
  if (failure && (!portrait || failure.at > portrait.at))
    result = { reason: failure.error };
  else if (!portrait)
    result = {
      reason: "The sweep did not record a finished capture for this sample.",
    };
  else {
    const problem =
      poseProblem(portrait.pose) ??
      review[portrait.sha256] ??
      (await renderProblem(portrait.file, "creature").catch(
        (error) => error.message,
      ));
    result = problem
      ? {
          reason: problem,
          file: portrait.file,
          sha256: portrait.sha256,
          pose: portrait.pose,
        }
      : { portrait };
  }
  checked.set(key, result);
  return result;
}

async function publish(portrait) {
  if (published.has(portrait.file)) return published.get(portrait.file);
  const result = await publishWebp(portrait.file, target, 1024, true);
  const sx = result.width / portrait.width,
    sy = result.height / portrait.height;
  const point = ({ x, y, bone }) => ({
    x: Math.round(x * sx),
    y: Math.round(y * sy),
    bone,
  });
  const { x, y, width, height } = portrait.bounds;
  const bounds = {
    x: Math.floor(x * sx),
    y: Math.floor(y * sy),
    width: Math.ceil((x + width) * sx) - Math.floor(x * sx),
    height: Math.ceil((y + height) * sy) - Math.floor(y * sy),
  };
  const image = {
    ...result,
    bounds,
    head: portrait.head && point(portrait.head),
    critSpots: Object.fromEntries(
      Object.entries(portrait.critSpots).map(([group, points]) => [
        group,
        points.map(point),
      ]),
    ),
  };
  published.set(portrait.file, image);
  return image;
}

for (const [slug, creature] of creatures) {
  const shown = new Set();
  const problems = new Set();
  for (const path of creature.classes) {
    const passing = [];
    for (const sample of [1, 2]) {
      const { portrait, reason, file, sha256, pose } = await check(
        portraitName(path, sample),
      );
      if (portrait) passing.push(portrait);
      else {
        problems.add(reason);
        failed.push({
          slug,
          name: creature.name,
          class: path,
          sample,
          reason,
          file,
          sha256,
          pose,
        });
      }
    }
    if (!passing.length) continue;
    const varies =
      passing.length < 2
        ? null
        : !alike(
            await reduced(passing[0].file, 64),
            await reduced(passing[1].file, 64),
            2,
          );
    const images = await Promise.all(
      (varies ? passing : passing.slice(0, 1)).map(publish),
    );
    (index[slug] ??= {})[path] = { varies, images };
    for (const image of images) {
      if (shown.has(image.hash)) continue;
      shown.add(image.hash);
      pictures.push({
        name: `${creature.name} ${shown.size}`,
        file: join(target, `${image.hash}.webp`),
      });
    }
  }
  if (!index[slug])
    missing.push({
      slug,
      name: creature.name,
      reason: creature.classes.length
        ? [...problems].join(" | ")
        : "The catalog lists no creature class for this name.",
    });
}
await save("index.json", index);
await save("check.json", { missing, failed });
const hashes = new Set(
  [...published.values()].map(({ hash }) => `${hash}.webp`),
);
for (const name of await readdir(target))
  if (name.endsWith(".webp") && !hashes.has(name)) await rm(join(target, name));
if (sheet) {
  await mkdir(dirname(sheet), { recursive: true });
  await writePortraitSheet(sheet, pictures);
}
console.log(
  `${Object.keys(index).length}/${creatures.size} creatures have portraits (${hashes.size} images). ${failed.length} samples failed.`,
);
if (failed.length || missing.length) process.exitCode = 1;
