import { execFileSync } from "node:child_process";
import { readFile, rm, cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve, join } from "node:path";
import { assetGate } from "./asset-gate.mjs";
import { payloadGate } from "./payload-gate.mjs";
import { linkCoverageGate } from "./link-coverage.mjs";
import { productionCommit } from "./provenance.mjs";
import { publicationGate } from "./publication-gate.mjs";
import { assertPublishedData } from "./published-data.mjs";
import { writeSiteAssets } from "./site-assets.mjs";
import { voiceGate } from "./voice-gate.mjs";
const root = resolve(import.meta.dirname, "..");
const site = join(root, "site");
const fixtures = process.argv.includes("--fixtures");
const preview = process.argv.includes("--preview");
const production = !fixtures && !preview;
const stage = join(site, ".stage/production");
// Deployment checks the staged pages against the graph again, but no reader needs a file that large.
const stagedGraph = join(site, ".stage/graph.json");
const input = fixtures
  ? join(site, "fixtures/site-data")
  : process.env.BLOODLINE_SITE_DATA;
if (!input)
  throw new Error(
    "Set BLOODLINE_SITE_DATA to build game data. Use build:fixtures for invented data.",
  );
const directory = resolve(input);
const build = JSON.parse(await readFile(join(directory, "build.json"), "utf8"));
// A known issue names the items it affects from the lab's tooltip readings of the build, so an issue without any
// was cataloged without those runs and would describe items that no page notes. An issue about something no page
// describes says so itself.
const unaffected = JSON.parse(
  await readFile(join(directory, "issues.json"), "utf8"),
).filter((entry) => entry.affected.length === 0 && !entry.issue.withoutPages);
if (unaffected.length)
  throw new Error(
    "Known issues affect no item: " +
      unaffected.map((entry) => entry.issue.id).join(", ") +
      ". Run the lab's tooltip sweep of this build and catalog again, as CONTRIBUTING.md describes.",
  );
// Build links name the planner's keys by short digests, so two keys sharing one would make links ambiguous.
const { digestIndex } = await import(join(site, "src/lib/planner/link.ts"));
digestIndex(
  JSON.parse(await readFile(join(directory, "planner.json"), "utf8")),
);
const commit = production ? productionCommit(root) : null;
if (production) {
  await assertPublishedData(directory);
  // A failed production rebuild must not leave an older stage available to publish.
  await rm(stage, { recursive: true, force: true });
  await rm(stagedGraph, { force: true });
}
const started = performance.now();

/** Indexes the built pages and adds a record for each category and type list, as Pagefind's CLI cannot. */
async function indexSearch(dataDirectory, entities) {
  const pagefind = await import(Bun.resolveSync("pagefind", site));
  const { listPage, listRecords } = await import(
    join(site, "src/lib/items/search-lists.ts")
  );
  const { skillListRecords } = await import(
    join(site, "src/lib/skills/search-lists.ts")
  );
  const { kindPath } = await import(join(site, "src/lib/entities.ts"));
  const read = async (name) =>
    JSON.parse(await readFile(join(dataDirectory, name), "utf8"));
  const kinds = await read("kinds.json");
  const { index, errors } = await pagefind.createIndex({});
  if (!index) throw new Error("Pagefind failed: " + errors.join(", "));
  const pages = await index.addDirectory({ path: join(site, "build") });
  if (pages.errors.length)
    throw new Error("Pagefind failed: " + pages.errors.join(", "));
  // Every list with filters gets records, so a search for a category finds its list.
  const records = [
    ...listRecords(await read("items.json"), kindPath("item", kinds)),
    ...skillListRecords(await read("skills.json"), kindPath("skill", kinds)),
  ];
  for (const record of records) {
    const added = await index.addHTMLFile({
      url: record.url,
      content: listPage(record),
    });
    if (added.errors.length)
      throw new Error("Pagefind failed: " + added.errors.join(", "));
  }
  const written = await index.writeFiles({
    outputPath: join(site, "build/pagefind"),
  });
  if (written.errors.length)
    throw new Error("Pagefind failed: " + written.errors.join(", "));
  await pagefind.close();
  const { titleEntries, titleBucket } = await import(
    join(site, "src/lib/exact-search.ts")
  );
  const { guideEntries } = await import(
    join(site, "src/lib/guides/search-entries.ts")
  );
  const destinations = [
    ...titleEntries(kinds, entities, records),
    ...guideEntries(await read("guides.json"), entities),
  ];
  const buckets = Map.groupBy(destinations, ([key]) => titleBucket(key));
  for (const bucket of [..."abcdefghijklmnopqrstuvwxyz", "other"]) {
    await writeFile(
      join(site, "build/pagefind", "titles-" + bucket + ".json"),
      JSON.stringify(buckets.get(bucket) ?? []),
    );
  }
  return `Search: ${pages.page_count} pages and ${records.length} lists.`;
}
const assets = await writeSiteAssets({
  site,
  dataDirectory: directory,
  fixtures,
});
console.log(assets.report);
execFileSync("bun", ["run", "vite", "build"], {
  cwd: site,
  stdio: "inherit",
  env: {
    ...process.env,
    BLOODLINE_SITE_DATA: directory,
    ...(commit && { BLOODLINE_COMMIT: commit }),
  },
});
// Generated images live outside static/ so that fixture builds cannot replace what a development server shows.
await cp(assets.directory, join(site, "build"), { recursive: true });
// The bundled Lucide and Feather icons must ship with their notices.
const lucide = dirname(Bun.resolveSync("@lucide/svelte/package.json", site));
await cp(join(lucide, "LICENSE"), join(site, "build/lucide-license.txt"));
// The presentation fixture page serves layout checks and review, not readers.
if (production)
  await rm(join(site, "build/design"), { recursive: true, force: true });
const graphFile = join(directory, "graph.json");
const publication = await publicationGate(join(site, "build"), graphFile);
console.log(publication.report);
console.log(await indexSearch(directory, publication.searchEntries));
console.log(
  (
    await assetGate(join(site, "build"), {
      maxFiles: Number(process.env.BLOODLINE_MAX_FILES ?? 100000),
      maxBytes: Number(process.env.BLOODLINE_MAX_FILE_BYTES ?? 26214400),
    })
  ).report,
);
console.log((await payloadGate(join(site, "build"))).report);

console.log((await voiceGate(join(site, "build"))).report);
// The recorded counts describe the game data, so invented fixture data is not held to them.
if (!fixtures)
  console.log((await linkCoverageGate(join(site, "build"))).report);
if (production) {
  if (productionCommit(root) !== commit)
    throw new Error("The checkout moved to another commit during the build.");
  await mkdir(join(site, ".stage"), { recursive: true });
  await cp(join(site, "build"), stage, { recursive: true });
  await cp(graphFile, stagedGraph);
}
console.log(
  "Build completed in " +
    ((performance.now() - started) / 1000).toFixed(2) +
    " seconds.",
);
