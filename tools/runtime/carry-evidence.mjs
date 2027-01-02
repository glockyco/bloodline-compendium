// Carries the pictures and harvest censuses of an earlier build over to a new one where the game files behind them
// are unchanged, so a game update needs lab work only for what it touched.
// Usage: bun tools/runtime/carry-evidence.mjs <earlier build> <new build> [--same-looks <level name>,...]
// Extract and catalog the new build first.
// Captures and censuses become a run of the new build whose entries keep their original files and name the build they
// come from. The sweeps skip what is there and the publishers read it like any other run. Published photos are copied
// when the level behind them loads the same scenery and the person in them stands there unchanged. The command lists
// everything it leaves out, and for each level the scenery that differs. A build also rolls small props anew, such as
// the shields on a wall. When only such pieces differ, run it again with the level under --same-looks. Look at the
// interface pictures yourself when it names changed windows.
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { sceneryChanges, unchangedPackages } from "./package-changes.mjs";
import { publishedCreatures, publishedItems } from "./renders.mjs";

const [earlier, build, option, sameLooks] = process.argv.slice(2);
if (
  !earlier ||
  !build ||
  earlier === build ||
  (option && (option !== "--same-looks" || !sameLooks))
)
  throw new Error(
    "Name both builds: carry-evidence.mjs <earlier build> <new build> [--same-looks <level name>,...]",
  );
const artifacts = resolve(import.meta.dirname, "../../artifacts");
const [from, to] = [join(artifacts, earlier), join(artifacts, build)];
const read = async (path, fallback) =>
  JSON.parse(
    await readFile(path, "utf8").catch((error) => {
      if (error.code === "ENOENT" && fallback !== undefined) return fallback;
      throw error;
    }),
  );
const packageOf = (path) =>
  path.replace(/^\w+ /, "").split(/[.:]/)[0].toLowerCase();

/** The packages of one kind of record, by the place of their files. */
async function recorded(root, kind) {
  const directory = join(root, "records", kind);
  const files = await readdir(directory, { recursive: true });
  return files
    .filter((file) => file.endsWith(".json"))
    .map((file) => "/" + file.slice(0, -".json".length).toLowerCase());
}

// The game ignores case in paths, and its container and its classes do write some paths differently.
const packages = async (root) =>
  (await read(join(root, "records/packages.json"))).map((entry) => ({
    ...entry,
    path: entry.path.toLowerCase(),
  }));
const before = await packages(from);
const after = await packages(to);
const blueprints = new Set([
  ...(await recorded(to, "classes")),
  ...(await recorded(to, "levels")),
]);
const isBlueprint = (path) => blueprints.has(path);
const unchanged = unchangedPackages(before, after, isBlueprint);
const changes = sceneryChanges(before, after, isBlueprint);
const judged = new Set(sameLooks?.split(",").map((name) => name.toLowerCase()));
const rebuilt = new Map();
/** Whether a level looks the same: it loads the same scenery, or its differences were judged not to show. */
function scenery(level) {
  if (!earlierHash.has(level) || !laterHash.has(level)) return false;
  const pieces = changes(level);
  if (!pieces.length || judged.has(level.split("/").pop())) return true;
  rebuilt.set(level, pieces);
  return false;
}
const loads = new Map(
  after.map((entry) => [
    entry.path,
    entry.imports.map((index) => after[index].path),
  ]),
);

const earlierHash = new Map(before.map(({ path, hash }) => [path, hash]));
const laterHash = new Map(after.map(({ path, hash }) => [path, hash]));
const unchangedFile = (path) =>
  laterHash.has(path) && earlierHash.get(path) === laterHash.get(path);

/** Whether a class and the Blueprints it derives from are unchanged with everything they draw. */
async function sameClass(path) {
  const file = join(to, "records/classes", path.split(".")[0] + ".json");
  const { ancestors } = await read(file);
  return [
    path,
    ...ancestors.filter((parent) => !parent.startsWith("/Script/")),
  ].every((parent) => unchanged(packageOf(parent)));
}

const items = await publishedItems(join(to, "site"));
const creatures = new Set(
  [...(await publishedCreatures(to)).values()].flatMap(
    ({ classes }) => classes,
  ),
);
const captures = new Map();
const censuses = new Map();
const left = {
  items: new Set(),
  creatures: new Set(),
  levels: new Set(),
  photos: [],
};
const list = (value) => (Array.isArray(value) ? value : []);

for (const run of (await readdir(join(from, "runtime"))).sort()) {
  const log = await readFile(
    join(from, "runtime", run, "run.jsonl"),
    "utf8",
  ).catch(() => "");
  let capture = null;
  for (const line of log.split("\n").filter(Boolean)) {
    const entry = JSON.parse(line);
    if (entry.ok === false) continue;
    if (entry.command === "capture-model") capture = entry;
    else if (entry.command === "keep") {
      const item = capture?.result?.item;
      if (entry.portrait && creatures.has(entry.creature)) {
        if (await sameClass(entry.creature))
          captures.set(`${entry.creature}\n${entry.sample}`, [entry]);
        else left.creatures.add(entry.creature);
      } else if (item && items.has(item)) {
        const drawn = [
          ...list(capture.result.meshes),
          ...list(capture.args.part?.materials),
        ];
        const same =
          (await sameClass(item)) &&
          drawn.every((path) => unchanged(packageOf(path)));
        // The file name tells exploratory captures of an item apart, which stay under names of their own.
        if (same)
          captures.set(`${item}\n${basename(entry.file)}`, [capture, entry]);
        else left.items.add(item);
      }
      capture = null;
    } else if (
      entry.command === "eval" &&
      entry.result?.level &&
      "harvestables" in entry.result
    )
      censuses.set(entry.result.level, entry);
  }
}
const levels = await recorded(to, "levels");
// A census counts what these place or spawn, and the level's own file decides where.
const harvesters = new Set([
  "harvestableinteractionobject",
  "harvestable_item_spawner_box",
  "openworld_populator",
  "repeatabledungeonpopulator",
]);
for (const [name, census] of censuses) {
  const level = levels.find(
    (path) => path.split("/").pop() === name.toLowerCase(),
  );
  const sources =
    level &&
    loads.get(level).filter((path) => harvesters.has(path.split("/").pop()));
  if (level && [level, ...sources].every(unchangedFile))
    censuses.set(name, [census]);
  else {
    censuses.delete(name);
    left.levels.add(name);
  }
}

// A new build has no lab runs yet. A second run replaces what an earlier one carried.
await mkdir(join(to, "runtime"), { recursive: true });
for (const name of await readdir(join(to, "runtime")))
  if (name.endsWith(`-carried-${earlier}`))
    await rm(join(to, "runtime", name), { recursive: true });
const run = `${new Date().toISOString().replace(/[:.]/g, "-")}-carried-${earlier}`;
const carried = [...captures.values(), ...censuses.values()].flat();
await mkdir(join(to, "runtime", run), { recursive: true });
await writeFile(
  join(to, "runtime", run, "run.jsonl"),
  carried
    .map((entry) => JSON.stringify({ ...entry, carriedFrom: earlier }) + "\n")
    .join(""),
);
// A review names a kept image by its hash, so it stays true. A failure stays true only while its subject is unchanged,
// because an update can give an item the model it lacked.
for (const name of [
  "render-failures.json",
  "creature-render-failures.json",
  "creature-render-review.json",
]) {
  const old = await read(join(from, "runtime", name), "null");
  if (old === null) continue;
  const now = await read(join(to, "runtime", name), "null");
  let merged;
  if (Array.isArray(old)) {
    const kept = [];
    for (const failure of old)
      if (items.has(failure.item) && (await sameClass(failure.item)))
        kept.push(failure);
    merged = [
      ...kept,
      ...(now ?? []).filter(
        ({ item, body }) =>
          !old.some((entry) => entry.item === item && entry.body === body),
      ),
    ];
  } else {
    merged = {};
    for (const [key, entry] of Object.entries(old))
      if (
        !entry.path ||
        (creatures.has(entry.path) && (await sameClass(entry.path)))
      )
        merged[key] = entry;
    Object.assign(merged, now);
  }
  await writeFile(
    join(to, "runtime", name),
    JSON.stringify(merged, null, 2) + "\n",
  );
}

// --- Published photos --------------------------------------------------------------------------------------

/** A placed actor of a level as a build records it, or undefined when the level does not place it. */
const actors = new Map();
async function actor(root, level, name) {
  const file = join(root, "records/levels", level + ".json");
  if (!actors.has(file))
    actors.set(file, (await read(file, '{"actors":[]}')).actors);
  return actors.get(file).find((entry) => entry.name === name);
}
const sameActor = async (level, name) => {
  const old = await actor(from, level, name);
  return (
    old !== undefined &&
    JSON.stringify(old) === JSON.stringify(await actor(to, level, name))
  );
};
async function photo(kind, name, reason) {
  if (reason) left.photos.push(`${kind}/${name}: ${reason}`);
  else {
    await mkdir(join(to, "renders", kind), { recursive: true });
    await copyFile(
      join(from, "renders", kind, name),
      join(to, "renders", kind, name),
    );
  }
  return !reason;
}
const moved = "The level loads other scenery.";

const scenes = await read(join(from, "renders/scene-index.json"));
const placeLevels = await read(join(to, "place-levels.json"));
for (const [kind, reasonFor] of [
  [
    "places",
    (slug) =>
      placeLevels[slug]?.every((level) => scenery(packageOf(level)))
        ? null
        : moved,
  ],
  [
    "events",
    () => (scenery("/game/eudros/overworld_eudros_improved") ? null : moved),
  ],
])
  for (const slug of Object.keys(scenes[kind]))
    if (!(await photo(kind, `${slug}.webp`, reasonFor(slug)))) {
      delete scenes[kind][slug];
      scenes.gaps.push({ kind, slug, reason: moved, runs: [] });
    }
await writeFile(
  join(to, "renders/scene-index.json"),
  JSON.stringify(scenes, null, 2) + "\n",
);

const { speakers } = await read(join(from, "people-quests.json"));
const { people } = await read(join(to, "site/guides.json"));
const portraits = new Set(await readdir(join(from, "renders/people")));
for (const { entity, place } of people) {
  if (!portraits.has(`${entity.slug}.webp`)) continue;
  const speaker = speakers.find(
    ({ person, place: at }) =>
      person.key === entity.key && at?.name === place.name,
  );
  const [level, name] = speaker?.placement.split(":PersistentLevel.") ?? [];
  const same =
    speaker &&
    (await sameClass(speaker.actorClass)) &&
    (await sameActor(level, name));
  await photo(
    "people",
    `${entity.slug}.webp`,
    same ? null : "The person changed or moved.",
  );
}
// Portraits of people without a page have the last part of the person's key as their name.
for (const [name, speaker] of new Map(
  speakers.map((s) => [
    s.person.key.split("/").at(-1).replace(":PersistentLevel.", "."),
    s,
  ]),
)) {
  if (!portraits.has(`${name}.webp`)) continue;
  const same =
    (await sameClass(speaker.actorClass)) &&
    (await sameActor(...speaker.placement.split(":PersistentLevel.")));
  await photo(
    "people",
    `${name}.webp`,
    same ? null : "The person changed or moved.",
  );
}
for (const file of await readdir(join(from, "renders/grounds"))) {
  if (!file.endsWith(".json")) continue;
  const { pose } = await read(join(from, "renders/grounds", file));
  const level = packageOf(pose.world.replace(/^\w+ /, "").split(".")[0]);
  const reason = scenery(level) ? null : moved;
  if (await photo("grounds", file, reason))
    await photo("grounds", file.replace(/json$/, "webp"), null);
}
for (const file of await readdir(join(from, "renders/guides"))) {
  if (!file.endsWith(".json")) continue;
  const { observation, pose } = await read(join(from, "renders/guides", file));
  const world = (observation?.world ?? pose.world)
    .replace(/^\w+ /, "")
    .split(".")[0];
  const level = packageOf(world);
  const landmark = observation?.landmark?.name;
  const reason = !scenery(level)
    ? moved
    : landmark &&
        (await actor(from, world, landmark)) &&
        !(await actor(to, world, landmark))
      ? `${landmark} no longer stands there.`
      : null;
  if (await photo("guides", file, reason))
    await photo("guides", file.replace(/json$/, "webp"), null);
}
const windows = await read(join(from, "renders/guide-interfaces.json"));
for (const { name, mobile } of windows.images)
  for (const image of mobile ? [name, mobile.name] : [name])
    await photo("guides", `${image}.webp`, null);
await writeFile(
  join(to, "renders/guide-interfaces.json"),
  JSON.stringify({ ...windows, buildId: Number(build) }, null, 2) + "\n",
);

const count = (test) => [...captures.keys()].filter(test).length;
console.log(
  `Carried ${count((key) => items.has(key.split("\n")[0]))} item renders, ${count((key) => creatures.has(key.split("\n")[0]))} creature portraits and ${censuses.size} harvest censuses from build ${earlier}.`,
);
for (const [kind, names] of Object.entries(left))
  console.log(
    `${kind} to redo: ${[...names].length}${[...names].map((name) => `\n  ${name}`).join("")}`,
  );
for (const [level, pieces] of rebuilt)
  console.log(
    `${level.split("/").pop()} differs in ${pieces.length}: ${pieces.map((path) => path.split("/").pop()).join(", ")}`,
  );
const redrawn = after
  .filter(
    ({ path }) =>
      earlierHash.has(path) &&
      !unchangedFile(path) &&
      isBlueprint(path) &&
      !levels.includes(path),
  )
  .map(({ path }) => path);
console.log(
  `Changed Blueprints: ${redrawn.length}. Check the ${windows.images.length} interface pictures that show one of them.${redrawn.map((path) => `\n  ${path}`).join("")}`,
);
