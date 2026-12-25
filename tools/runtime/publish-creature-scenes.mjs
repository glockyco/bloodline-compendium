// Usage: bun tools/runtime/publish-creature-scenes.mjs <build>
// Publishes the chosen eye-level photo of each place as the scene behind its creatures. creature-scene-choices.json
// names the spawner and the direction of each, as creature-scene-sweep.mjs names its captures.
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const build = process.argv[2];
if (!/^\d+$/.test(build ?? ""))
  throw new Error("Name the build: publish-creature-scenes.mjs <build>");
const root = resolve(import.meta.dirname, "../..");
const sharp = createRequire(join(root, "site/package.json"))("sharp");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const directory = join(root, "artifacts", build);
const captured = await readJson(join(directory, "creature-scenes.json"));
const choices = await readJson(
  join(import.meta.dirname, "creature-scene-choices.json"),
);
const target = join(directory, "renders/grounds");
await mkdir(target, { recursive: true });
for (const [slug, choice] of Object.entries(choices)) {
  const shot = captured[slug]?.shots.find(({ file }) =>
    file.endsWith(`/${slug}-${choice}.png`),
  );
  if (!shot) throw new Error(`No capture ${choice} of ${slug}`);
  await sharp(join(root, shot.file))
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(join(target, `${slug}.webp`));
  await writeFile(
    join(target, `${slug}.json`),
    JSON.stringify({ pose: shot.view }, null, 2) + "\n",
  );
}
const missing = Object.keys(captured).filter((slug) => !choices[slug]);
console.log(
  `Published ${Object.keys(choices).length} scenes. Without a choice: ${missing.join(", ") || "none"}`,
);
