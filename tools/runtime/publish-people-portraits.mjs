// Usage: bun tools/runtime/publish-people-portraits.mjs <build>
// Publishes the portraits that people-portrait-sweep.mjs took. Each file has the last part of the person's key as its
// name, with the level for a placed character, and the site's portraitName() looks it up the same way.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const build = process.argv[2];
if (!/^\d+$/.test(build ?? ""))
  throw new Error("Name the build: publish-people-portraits.mjs <build>");
const root = resolve(import.meta.dirname, "../..");
const sharp = createRequire(join(root, "site/package.json"))("sharp");
const directory = join(root, "artifacts", build);
const captured = JSON.parse(
  await readFile(join(directory, "people-portraits.json"), "utf8"),
);
const target = join(directory, "renders/people");
await mkdir(target, { recursive: true });
const names = new Map();
const missing = [];
for (const [key, { name, file, rejected, failure }] of Object.entries(
  captured,
)) {
  if (!file || rejected) {
    missing.push(`${name}: ${rejected ?? failure}`);
    continue;
  }
  const portrait = key.split("/").at(-1).replace(":PersistentLevel.", ".");
  if (names.has(portrait))
    throw new Error(`${key} and ${names.get(portrait)} share ${portrait}`);
  names.set(portrait, key);
  const path = join(root, file);
  const bytes = await readFile(path);
  const kept = (await readFile(join(dirname(path), "run.jsonl"), "utf8"))
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line))
    .find((row) => row.command === "keep" && row.file === file);
  if (createHash("sha256").update(bytes).digest("hex") !== kept?.sha256)
    throw new Error(`Changed capture for ${name}`);
  await sharp(bytes)
    .resize({ width: 480, withoutEnlargement: true })
    .webp({ quality: 92 })
    .toFile(join(target, `${portrait}.webp`));
}
console.log(
  `Published ${names.size} portraits. ${missing.join("\n") || "None is missing."}`,
);
