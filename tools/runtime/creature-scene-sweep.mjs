// Usage: bun tools/runtime/creature-scene-sweep.mjs <build> [--outdoors] [<place slug> ...]
// Photographs places at eye level where their creatures spawn, as candidates for the scene behind a creature and for
// the picture that opens a place's page.
// Without slugs it takes the fewest places that cover every creature with a known place and skips those already taken.
// With --outdoors it stands near the people of a place under open sky and looks where no wall blocks the view, which
// suits towns. Starts the render lab itself, and restarts it after every five places. Candidates and their camera poses are listed in
// artifacts/<build>/creature-scenes.json until one per place is chosen.
import { readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { footprintGb } from "./memory-guard.mjs";
import { lab } from "./renders.mjs";
import { sceneImageProblem } from "./scene-renders.mjs";
import { call, check, startRenderGame, travel } from "./sweep-game.mjs";

const [build, ...options] = process.argv.slice(2);
const outdoors = options.includes("--outdoors");
const named = options.filter((option) => option !== "--outdoors");
if (!/^\d+$/.test(build ?? ""))
  throw new Error("Name the build: creature-scene-sweep.mjs <build>");
const root = resolve(import.meta.dirname, "../..");
const directory = join(root, "artifacts", build);
const manifestPath = join(directory, "creature-scenes.json");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

const PLACES_PER_START = 5;

// Eye height above the ground, and how many spots of a large level to look from.
const EYE = 165;
const SPOTS = outdoors ? 7 : 4;
// Views from one spot. Neighbouring directions look alike, so they are spread over the open ones.
const VIEWS = outdoors ? 3 : 4;
// A level fades in from black, and its pictures reach their final brightness after about four seconds.
const FADE_MS = 4500;

/** The fewest places that together hold every creature with a known place, the fullest first. */
async function coveringPlaces() {
  const homes = new Map();
  const { creatures } = await readJson(
    join(directory, "site", "creatures.json"),
  );
  for (const { slug } of creatures) {
    const { places } = await readJson(
      join(directory, "site", "creatures", `${slug}.json`),
    );
    for (const place of places) {
      if (!homes.has(place.slug)) homes.set(place.slug, new Set());
      homes.get(place.slug).add(slug);
    }
  }
  const left = new Set([...homes.values()].flatMap((set) => [...set]));
  const chosen = [];
  while (left.size) {
    const gain = ([, set]) => [...set].filter((slug) => left.has(slug)).length;
    const best = [...homes].reduce((a, b) => (gain(b) > gain(a) ? b : a));
    chosen.push(best[0]);
    for (const slug of best[1]) left.delete(slug);
  }
  return chosen;
}

const levels = await readJson(join(directory, "place-levels.json"));
const representatives = Object.fromEntries(
  Object.entries(
    await readJson(join(import.meta.dirname, "place-views.json")),
  ).map(([slug, view]) => [slug, view.representative]),
);
const manifest = await readJson(manifestPath).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return {};
});
const slugs = named.length
  ? named
  : (await coveringPlaces()).filter(
      (slug) => !manifest[slug]?.shots?.length || manifest[slug].failure,
    );
for (const [index, slug] of slugs.entries()) {
  if (index % PLACES_PER_START === 0) startRenderGame();
  // Some places are built from several levels, and the first can be a ruin nobody visits.
  const level =
    levels[slug]?.find((path) => basename(path) === representatives[slug]) ??
    levels[slug]?.[0];
  if (!level) throw new Error(`No level for ${slug}`);
  const shots = [];
  try {
    const { run } = call("begin", `creature-scene-${slug}`);
    await travel(level);
    const { world, grounds } = check("spawn-grounds", { outdoors });
    await Bun.sleep(FADE_MS);
    const step = Math.max(1, Math.ceil(grounds.length / SPOTS));
    for (const { name, ground, yaws = [0, 90, 180, 270] } of grounds.filter(
      (_, i) => i % step === 0,
    )) {
      const spread = Math.ceil(yaws.length / VIEWS);
      for (const yaw of yaws.filter((_, i) => i % spread === 0)) {
        const view = {
          world,
          location: { ...ground, Z: ground.Z + EYE },
          yaw,
          pitch: -4,
          fov: 70,
          light: true,
        };
        check("scene-camera", view);
        await Bun.sleep(1200);
        const { file } = call(
          "capture-screen",
          `${slug}-${name}-${yaw}`,
          "noui",
        );
        const problem = await sceneImageProblem(join(root, file));
        if (!problem) shots.push({ file, run: basename(run), view });
      }
    }
    manifest[slug] = shots.length
      ? { level, shots }
      : { level, failure: "Every frame was dark" };
  } catch (error) {
    manifest[slug] = {
      level,
      failure: error.stderr?.trim() || error.message,
      shots,
    };
  }
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(
    `${slug}: ${shots.length} shots ${manifest[slug].failure ?? ""}`.trim(),
  );
  const session = call("status");
  const size = session.running ? footprintGb(session.session.pid) : undefined;
  console.log(
    `footprint ${size?.toFixed(1) ?? "unknown, the game has ended"} GB`,
  );
  if (!size) {
    console.log("Stopped, because the game has ended.");
    break;
  }
}
if (call("status").running) lab("quit");
