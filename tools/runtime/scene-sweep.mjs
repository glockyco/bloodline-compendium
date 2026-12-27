// Usage: bun tools/runtime/scene-sweep.mjs <build> [--places | --events | <slug> ...] [--alternate]
// Requires a running render lab on a disposable save. Captures are candidates until reviewed.
import { readFile, writeFile, rename } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { lab } from "./renders.mjs";
import { sceneImageProblem } from "./scene-renders.mjs";
import { captureEventScenes } from "./scene-events.mjs";

const [build, ...flags] = process.argv.slice(2);
if (!/^\d+$/.test(build ?? ""))
  throw new Error("Name the build: scene-sweep.mjs <build>");
const root = resolve(import.meta.dirname, "../..");
const directory = join(root, "artifacts", build);
const runtime = join(directory, "runtime");
const manifestPath = join(directory, "scene-manifest.json");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const optionalJson = (file) =>
  readJson(file).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
const reference = flags
  .find((flag) => flag.startsWith("--reference="))
  ?.slice("--reference=".length);
if (reference && !/^\d+$/.test(reference))
  throw new Error("--reference requires a Steam build ID");
const referencePath = reference && join(root, "artifacts", reference);
const replay =
  referencePath && (await readJson(join(referencePath, "scene-manifest.json")));
const replayReview =
  referencePath &&
  (await optionalJson(join(referencePath, "scene-review.json")));
const check = (name, args) =>
  call(
    "eval",
    join(import.meta.dirname, "checks", `${name}.lua`),
    JSON.stringify(args),
  );
const call = (...args) => JSON.parse(lab(...args));
const expectedWorld = (level) => `World ${level}.${basename(level)}`;
const [placeViews, places, levels, worldEvents, creatures] = await Promise.all([
  readJson(join(import.meta.dirname, "place-views.json")),
  readJson(join(directory, "site", "places.json")),
  readJson(join(directory, "place-levels.json")),
  readJson(join(directory, "site", "mechanics", "world-map-events.json")),
  readJson(join(directory, "site", "creatures.json")),
]);
const previous = (await optionalJson(manifestPath)) ?? {
  places: {},
  events: {},
};
const manifest = { build, places: {}, events: {} };
function entry(kind, slug, identity) {
  const old = previous[kind][slug];
  if (old && old.name !== identity.name)
    throw new Error(`Changed identity for ${kind}/${slug}`);
  manifest[kind][slug] = { captures: [], ...old, ...identity };
}
for (const { slug, name } of places.places) {
  if (!levels[slug]?.length) throw new Error(`No catalog package for ${slug}`);
  const recipe = placeViews[slug];
  const variants = levels[slug];
  const level = recipe?.representative
    ? variants.find((path) => basename(path) === recipe.representative)
    : variants[0];
  if (!level) throw new Error(`Unknown representative package for ${slug}`);
  entry("places", slug, { name, variants, level });
}
const eventTable = worldEvents.sections.find(
  ({ heading }) => heading === "Events",
).table;
for (const [index, row] of eventTable.rows.entries()) {
  const terrains = [...eventTable.chanceColumns[2][index]]
    .sort((a, b) => b.value - a.value)
    .map(({ label }) => label);
  entry("events", eventTable.anchors[index], {
    name: row[0],
    kind: "worldMap",
    terrains,
  });
}
for (const { slug } of creatures.creatures) {
  const creature = await readJson(
    join(directory, "site", "creatures", `${slug}.json`),
  );
  for (const event of creature.events.filter(
    ({ kind }) => kind === "calendar",
  )) {
    if (manifest.events[event.page.fragment]?.kind === "worldMap")
      throw new Error(
        `World map and calendar share the image slug ${event.page.fragment}`,
      );
    entry("events", event.page.fragment, {
      name: event.name,
      kind: "calendar",
    });
  }
}
const save = async () => {
  const pending = manifestPath + ".partial";
  await writeFile(pending, JSON.stringify(manifest, null, 2) + "\n");
  await rename(pending, manifestPath);
};
const short = (path) => path.slice(path.lastIndexOf(".") + 1);
const list = (value) => (Array.isArray(value) ? value : []);
const recordRows = (text) =>
  text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
async function importPilot(subject, [run, name]) {
  const file = join(runtime, run, "run.jsonl");
  if (!(await Bun.file(file).exists())) return;
  const rows = recordRows(await readFile(file, "utf8"));
  const end = rows.findIndex(
    ({ command, file }) =>
      command === "keep" && basename(file) === `${name}.png`,
  );
  const keep = rows[end];
  const pose = rows
    .slice(0, end)
    .findLast(
      ({ command, result }) =>
        command === "eval" && result?.location && result?.fov,
    );
  const capture = rows[end - 1];
  if (
    !pose ||
    !keep ||
    capture?.command !== "capture-screen" ||
    capture?.args?.ui !== false
  )
    throw new Error(`No HUD-free camera capture for ${run}/${name}`);
  if (!(await Bun.file(join(root, keep.file)).exists())) return;
  subject.captures.push({
    ...keep,
    run,
    pose: pose.result,
    view: pose.args,
    selectedFromPilot: true,
  });
  subject.approved = keep.sha256;
}
if (build === "24464547") {
  for (const [slug, recipe] of Object.entries(placeViews)) {
    const subject = manifest.places[slug];
    if (subject && !subject.captures.length && recipe.pilot)
      await importPilot(subject, recipe.pilot);
  }
  const goblins = manifest.events["band-of-goblins"];
  if (goblins && !goblins.captures.length)
    await importPilot(goblins, [
      "2026-11-29T09-02-57-608Z-event-wolf-pack",
      "band-of-goblins-high",
    ]);
}
await save();

async function travel(level, alreadyOpened = false) {
  if (!alreadyOpened) check("placed-pickups", { open: level });
  const world = expectedWorld(level);
  for (let attempt = 0; attempt < 30; ++attempt) {
    await Bun.sleep(attempt === 0 ? 1800 : 400);
    const probe = call("probe");
    if (probe.world === world && probe.pawn) {
      // A level fades in from black, and its pictures reach their final brightness after about four seconds.
      await Bun.sleep(4500);
      return probe;
    }
  }
  throw new Error(`Did not enter ${world} with a live pawn`);
}
function landmarkPriority({ class: classPath, properties }) {
  const name = short(classPath);
  if (name === "MinorLocationPopupVolume_C")
    return properties["Location Name"] ? 0 : 1;
  if (name === "SmallEventSpawner_C") return 2;
  if (
    /GuardBarracks_C$|TownHall|VillageCenter|NamedLocation|TownCentre/i.test(
      name,
    )
  )
    return 3;
  if (/ShopKeeper.*_C$|^Askillian_House|^House1_C$|^SmallHouse/i.test(name))
    return 4;
  if (
    /Civilian.*Spawn|^EnemySpawner_Dungeons|^LevelTransition|^Door|^Mining|^Forge/i.test(
      name,
    )
  )
    return 5;
  return 100;
}
function reviewedView(slug, subject) {
  const old = replay?.places[slug];
  if (!old || old.level !== subject.level || old.name !== subject.name)
    return null;
  const approval = replayReview?.places?.[slug] ?? old.approved;
  const capture = old.captures.find(
    ({ sha256, problem }) => !problem && sha256 === approval,
  );
  if (!capture) return null;
  const landmark = capture.pose.landmark ?? capture.view.landmark;
  if (landmark)
    return { ...capture.view, landmarks: [landmark], landmarkRequired: true };
  const { location, yaw, pitch, fov } = capture.pose;
  return { location, yaw, pitch, fov, light: capture.view.light };
}
async function placeView(slug, subject, recipe, alternate) {
  const reviewed = !alternate && reviewedView(slug, subject);
  if (reviewed) return [reviewed];
  if (!alternate && recipe?.view) return [recipe.view];
  const record = await readJson(
    join(directory, "records", "levels", `${subject.level.slice(1)}.json`),
  );
  const landmarks =
    recipe?.landmarks ??
    record.actors
      .filter((actor) => landmarkPriority(actor) < 100)
      .sort((a, b) => landmarkPriority(a) - landmarkPriority(b))
      .map(({ class: classPath, name }) => ({ class: short(classPath), name }));
  const interior = recipe?.interior;
  const offset =
    recipe?.offset ??
    (interior ? { X: 220, Y: -390, Z: 130 } : { X: 4800, Y: -3850, Z: 3700 });
  const view = {
    landmarks,
    offset,
    landmarkRequired: landmarks.length > 0,
    movePawn: recipe?.movePawn,
    fogDensity: recipe?.fogDensity,
    torch: recipe?.torch,
    forward: interior ? 100 : 1400,
    height: interior ? 90 : 3300,
    yaw: recipe?.yaw,
    pitch: recipe?.pitch,
    fov: interior ? 85 : 75,
  };
  if (!alternate) return [view];
  const second = {
    ...view,
    offset: { X: -offset.Y, Y: offset.X, Z: offset.Z },
    turn: 120,
    yaw: recipe?.yaw === undefined ? undefined : recipe.yaw + 90,
    landmarks: landmarks.slice(1).concat(landmarks.slice(0, 1)),
  };
  return recipe?.third
    ? [view, second, { ...view, ...recipe.third }]
    : [view, second];
}
async function capture(subject, slug, run, probe, view) {
  const pose = check("scene-camera", {
    ...view,
    world: probe.world,
    pawn: probe.pawn,
  });
  await Bun.sleep(550);
  for (let tryNo = 1; tryNo <= 2; tryNo++) {
    const { file } = call(
      "capture-screen",
      `${slug}-${subject.captures.length + 1}-${tryNo}`,
      "noui",
    );
    const problem = await sceneImageProblem(join(root, file));
    const sha256 = recordRows(
      await readFile(join(root, run, "run.jsonl"), "utf8"),
    ).at(-1).sha256;
    subject.captures.push({
      run: basename(run),
      file,
      sha256,
      pose,
      view,
      problem,
    });
    await save();
    if (!problem) return;
    await Bun.sleep(900);
  }
  throw new Error("No usable exposure after retrying the level fade");
}
const named = flags.filter((flag) => !flag.startsWith("--"));
for (const slug of named) {
  if (!manifest.places[slug] && !manifest.events[slug])
    throw new Error(`Unknown scene ${slug}`);
}
const alternate = flags.includes("--alternate");
const shouldCapture = (slug, subject) =>
  named.length
    ? named.includes(slug)
    : !subject.captures.some(({ problem }) => !problem);
const errors = [];
const fail = async (slug, subject, error) => {
  const reason = error.stderr?.trim() || error.message;
  subject.failure = reason;
  await save();
  errors.push({ slug, reason });
  console.error(`${slug}: ${reason}`);
};
if (!flags.includes("--events") && !flags.includes("--manifest")) {
  for (const [slug, subject] of Object.entries(manifest.places)) {
    if (!shouldCapture(slug, subject)) continue;
    try {
      const { run } = call("begin", `scene-${slug}`);
      const probe = await travel(subject.level);
      const recipe = placeViews[slug];
      const views = await placeView(slug, subject, recipe, alternate);
      const problems = [];
      const before = subject.captures.length;
      for (const view of views) {
        try {
          await capture(subject, slug, run, probe, {
            light: !recipe?.interior,
            ...view,
          });
        } catch (error) {
          problems.push(error.stderr?.trim() || error.message);
        }
      }
      if (!subject.captures.slice(before).some(({ problem }) => !problem))
        throw new Error(problems.join(" | "));
      delete subject.failure;
      await save();
      console.log(`${slug}: ${subject.captures.at(-1).file}`);
    } catch (error) {
      await fail(slug, subject, error);
    }
  }
}
if (!flags.includes("--places") && !flags.includes("--manifest"))
  await captureEventScenes({
    manifest,
    shouldCapture,
    call,
    check,
    travel,
    capture,
    fail,
    save,
    alternate,
    list,
  });
if (errors.length) process.exitCode = 1;
