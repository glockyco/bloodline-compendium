// Checks every kept model render of a build and publishes those that pass for the catalog.
// Usage: bun tools/runtime/publish-renders.mjs <build-id>
// Use <build-id> --scenes for reviewed place and event screenshots.
// Use <build-id> --scene-sheet <path-prefix> [slug ...] to review the candidates.
// The latest render of each item and body counts. A render passes when it has an alpha channel, is at least 64
// pixels on its shorter side, draws the item on at least 3% of its area and leaves its outer pixel rows and columns
// transparent, so nothing is cut off. Passing renders are scaled to at most 640 pixels on their longer side and
// written to artifacts/<build>/renders/<sha256>.webp, with index.json mapping each item's class path to its renders by
// body, each with its hash, width and height. A render that shows a stand-in, the model that items of other names
// show too, is left out. check.json lists every render that failed with its reason, every stand-in, and every item
// without a render with the error its capture reported. The command exits 1 when a render failed the check.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  alike,
  keptRenders,
  publishedItems,
  publishWebp,
  reduced,
  renderProblem,
} from "./renders.mjs";
import { publishSceneRenders } from "./scene-renders.mjs";

const build = process.argv[2];
if (!build) throw new Error("Name the build: publish-renders.mjs <build-id>");
if (process.argv[3] === "--scenes") {
  process.exit((await publishSceneRenders(build)) ? 1 : 0);
}
if (process.argv[3] === "--scene-sheet") {
  const [sheet, ...options] = process.argv.slice(4);
  if (!sheet) throw new Error("Name a path prefix after --scene-sheet.");
  await publishSceneRenders(build, {
    sheet: resolve(sheet),
    filters: options.filter((option) => option !== "--latest"),
    latest: options.includes("--latest"),
  });
  process.exit(0);
}
const root = resolve(import.meta.dirname, "../..");
const runtime = join(root, "artifacts", build, "runtime");
const site = join(root, "artifacts", build, "site");
const target = join(root, "artifacts", build, "renders");

const latest = new Map();
for (const render of await keptRenders(runtime))
  latest.set(`${render.item}\n${render.body}`, render);

// The game draws what is worn, held or built into a weapon. It draws any other item nowhere, and most of those
// carry the model of another item: Beef and Bag of Gold are the same gold key. A render that looks like the render
// of an item with another name therefore says nothing about its item.
const items = await publishedItems(site);
const pictures = [];
for (const render of latest.values()) {
  const item = items.get(render.item);
  if (!item || ["armor", "weapon", "weapon-part"].includes(item.category))
    continue;
  const picture = await reduced(render.file);
  const same = pictures.find((other) => alike(other.picture, picture));
  if (same) same.renders.push(render);
  else pictures.push({ picture, renders: [render] });
}
const standIns = new Map();
for (const { renders } of pictures) {
  const names = new Set(renders.map((render) => items.get(render.item).name));
  if (names.size > 1)
    for (const render of renders) standIns.set(render, names.size - 1);
}

// The creature publisher owns only the subdirectory, so republishing either need not rerun the other.
await mkdir(target, { recursive: true });
const index = {};
const failed = [];
const leftOut = [];
for (const render of latest.values()) {
  if (standIns.has(render)) {
    leftOut.push({
      item: render.item,
      body: render.body,
      file: render.file,
      reason: `Items of ${standIns.get(render)} other names show the same model.`,
    });
    continue;
  }
  const reason = await renderProblem(render.file).catch((error) =>
    String(error.message),
  );
  if (reason) {
    failed.push({
      item: render.item,
      body: render.body,
      file: render.file,
      problem: reason,
    });
    continue;
  }
  (index[render.item] ??= {})[render.body] = await publishWebp(
    render.file,
    target,
    640,
  );
}

const failures = JSON.parse(
  await readFile(join(runtime, "render-failures.json"), "utf8").catch(
    () => "[]",
  ),
);
const unrendered = failures.filter(
  (failure) => !index[failure.item]?.[failure.body],
);
await writeFile(
  join(target, "index.json"),
  JSON.stringify(index, null, 2) + "\n",
);
await writeFile(
  join(target, "check.json"),
  JSON.stringify({ failed, standIns: leftOut, unrendered }, null, 2) + "\n",
);
const hashes = new Set(
  Object.values(index).flatMap((bodies) =>
    Object.values(bodies).map(({ hash }) => `${hash}.webp`),
  ),
);
for (const name of await readdir(target))
  if (name.endsWith(".webp") && !hashes.has(name)) await rm(join(target, name));
console.log(
  `${Object.keys(index).length} items have renders. ${failed.length} renders failed the check, ${leftOut.length} show a stand-in, ${unrendered.length} captures failed.`,
);
if (failed.length) process.exitCode = 1;
