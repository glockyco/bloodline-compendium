// node tools/runtime/guide-scenes.mjs <run> <guide-slug>=<shot-name> ...
// Supply the complete selection for this run. Keep the source PNGs and run logs outside Git.
import { objectiveMatches } from "./guide-objectives.mjs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { join, resolve, basename } from "node:path";
const sharp = createRequire(resolve("site/package.json"))("sharp");
const [path, ...choices] = process.argv.slice(2);
if (!path || !choices.length)
  throw Error("Supply a lab run and slug=shot or slug:step=shot pairs");
const run = resolve(path),
  root = resolve(run, "../..");
const read = async (file) => JSON.parse(await readFile(file, "utf8"));
const { buildId } = await read(join(run, "run.json"));
const {
  speakers,
  stages,
  buildId: indexBuild,
} = await read(join(root, "people-quests.json"));
if (
  String(buildId) !== basename(root) ||
  String(indexBuild) !== String(buildId)
)
  throw Error("Mismatched lab and catalog builds");
const levels = await read(join(root, "place-levels.json"));
const siteBuild = await read(join(root, "site/build.json"));
if (String(siteBuild.buildId) !== String(buildId))
  throw Error("Stale guide catalog");
const { people, quests } = await read(join(root, "site/guides.json"));
const events = (await readFile(join(run, "run.jsonl"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
const directory = join(root, "renders/guides");
const selected = new Map();
for (const choice of choices) {
  if (!/^[a-z0-9-]+(:[a-z0-9-]+)?=[a-z0-9-]+$/.test(choice))
    throw Error("Invalid selection " + choice);
  const [key, shot] = choice.split("=");
  const [slug, step] = key.split(":");
  const asset = step ? slug + "-" + step : slug;
  const matches = [...people, ...quests].filter((p) => p.entity.slug === slug);
  if (matches.length !== 1 || selected.has(asset))
    throw Error("Unknown or ambiguous guide " + slug);
  const guide = matches[0];
  const stop = guide.stops?.find((entry) => entry.slug === step);
  if (
    step &&
    (!(step === "board"
      ? guide.board
      : step === "approach"
        ? guide.approach
        : stop) ||
      [...people, ...quests].some((p) => p.entity.slug === asset))
  )
    throw Error("Unexpected step for " + slug);
  const contact = stop
    ? stop.contact
    : (guide.finisher ?? guide.giver ?? guide.entity);
  const file = join(run, shot + ".png");
  const indices = events.flatMap((e, i) =>
    e.command === "keep" && resolve(e.file) === file ? [i] : [],
  );
  const [i] = indices;
  const capture = events[i - 1],
    pose = events[i - 2];
  if (
    indices.length !== 1 ||
    capture?.command !== "capture-screen" ||
    capture.args.ui !== false ||
    !capture.ok ||
    pose?.command !== "eval" ||
    !pose.ok ||
    !pose.result?.landmark
  )
    throw Error("Expected one HUD-free landmark capture for " + shot);
  const { world, landmark } = pose.result;
  const level = world.slice(6).split(".")[0];
  // Boards are at the issuing institution, even when the last test is elsewhere.
  const place =
    step === "board"
      ? people.find((p) => p.entity.key === guide.giver.key)?.place
      : (stop?.destination ?? guide.destination ?? guide.place);
  if (!place) throw Error("Missing scene location for " + slug);
  const stage = stages.find(
    (s) => s.key === (stop?.stageKey ?? guide.entity.key),
  );
  if (stop && (!stage || stage.title !== guide.entity.name))
    throw Error("Invalid stage for " + asset);
  if (!levels[place.slug]?.includes(level))
    throw Error("Unexpected level for " + slug);
  const placement = level + ":PersistentLevel." + landmark.name;
  const actors = speakers.filter(
    (s) =>
      contact?.key &&
      s.person.key === contact.key &&
      s.place?.name === place.name &&
      s.placement.toLowerCase() === placement.toLowerCase() &&
      s.actorClass.split(".").at(-1) === landmark.class,
  );
  if (actors.length !== 1 || step === "board") {
    if (!guide.destination || actors.length)
      throw Error("Unexpected speaker for " + slug);

    const map = await read(join(root, "records/levels", level + ".json"));
    const shelfType =
      landmark.class === "BookshelfInteractionObject_C"
        ? (
            await read(
              join(
                root,
                "records/classes/Game/BloodlinesAlpha/Interactables/BookshelfInteractionObject.json",
              ),
            )
          ).properties["Shelf Type"]
        : undefined;
    if (
      !objectiveMatches({
        guide,
        stage,
        stop,
        step,
        pose: pose.result,
        actors: map.actors,
        shelfType,
      })
    )
      throw Error("Unexpected objective for " + slug);
  }
  const bytes = await readFile(file);
  if (createHash("sha256").update(bytes).digest("hex") !== events[i].sha256)
    throw Error("Changed capture " + shot);
  const { width, height } = await sharp(bytes).metadata();
  if (width < 960 || width * 9 !== height * 16)
    throw Error("Expected a wide scene for " + slug);
  const image = await sharp(bytes)
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
  await sharp(image).raw().toBuffer();
  selected.set(asset, {
    image,
    source: {
      run: basename(run),
      shot,
      sha256: events[i].sha256,
      pose: pose.args,
      observation: pose.result,
      buildId,
      placement,
      stage: stage?.row,
      webp: createHash("sha256").update(image).digest("hex"),
    },
  });
}
await mkdir(directory, { recursive: true });
for (const [slug, { image, source }] of selected) {
  const target = join(directory, slug + ".webp");
  await writeFile(target + ".partial", image);
  await writeFile(
    join(directory, slug + ".json"),
    JSON.stringify(source, null, 2),
  );
  await rename(target + ".partial", target);
  console.log(slug, image.length);
}
