// What the render sweeps and publishers share: published subjects, recorded captures and image checks.
import { GUARD_GB, guardGame } from "./memory-guard.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const sharp = createRequire(join(root, "site/package.json"))("sharp");

export const lab = (...args) =>
  execFileSync("bun", [join(import.meta.dirname, "lab.mjs"), ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

export function labRenderRestart(label, save, ...options) {
  try {
    lab("quit");
  } catch {
    // The game may no longer answer, and quit then stops its process.
  }
  const { pid } = JSON.parse(lab("launch", "render", label));
  guardGame(pid, GUARD_GB.render);
  lab("new-save", save, ...options);
  lab("close-tutorials");
}

/** The file name a render of an item keeps in its run, without the extension. */
export const renderName = (key, body) =>
  key.split(".").at(-1) + (body === "female" ? "-female" : "");

/** Every published item's name and category by class path, from the site data, with the versions that share a page. */
export async function publishedItems(site) {
  const items = new Map();
  for (const file of (await readdir(join(site, "items"))).sort()) {
    const page = JSON.parse(await readFile(join(site, "items", file), "utf8"));
    for (const item of [page, ...(page.versions ?? [])])
      items.set(item.key, { name: item.name, category: item.category.slug });
  }
  return items;
}

export const portraitName = (path, sample) =>
  `creature-${createHash("sha256").update(path).digest("hex").slice(0, 16)}-${sample}`;

export async function publishedCreatures(buildDirectory) {
  const classes = JSON.parse(
    await readFile(
      join(buildDirectory, "creature-portrait-classes.json"),
      "utf8",
    ).catch((error) => {
      if (error.code === "ENOENT")
        throw new Error(
          "Run the catalog for this build before capturing portraits.",
        );
      throw error;
    }),
  );
  const { creatures } = JSON.parse(
    await readFile(join(buildDirectory, "site", "creatures.json"), "utf8"),
  );
  return new Map(
    creatures.map(({ slug, name }) => {
      if (!Object.hasOwn(classes, slug))
        throw new Error(
          `The portrait class list does not include ${name}. Run the catalog for this build again.`,
        );
      return [slug, { name, classes: classes[slug] }];
    }),
  );
}

/** The bridge encodes an empty Lua table as an object, so lists may arrive as {}. */
const list = (value) => (Array.isArray(value) ? value : []);

/**
 * Every render that runs of the build kept under its item's render name, in run order: the item, the body the
 * preview showed, the subject kind, the meshes it showed and the file. A capture counts only with the keep that
 * follows it, and only when the game reported the body, so exploratory captures under other names are left out.
 */
async function* renderRuns(runtime) {
  const runs = (
    await readdir(runtime, { withFileTypes: true }).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    })
  )
    .filter((run) => run.isDirectory())
    .map((run) => run.name)
    .sort();
  for (const run of runs) {
    const log = await readFile(join(runtime, run, "run.jsonl"), "utf8").catch(
      () => "",
    );
    yield log
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }
}

export async function keptRenders(runtime) {
  const found = [];
  for await (const entries of renderRuns(runtime)) {
    let capture = null;
    for (const entry of entries) {
      if (entry.ok === false) continue;
      if (entry.command === "capture-model") capture = entry.result;
      else if (entry.command === "keep" && capture?.body) {
        const file = join(
          runtime,
          "..",
          "..",
          "..",
          entry.file ?? entry.result?.file ?? "",
        );
        if (basename(file, ".png") === renderName(capture.item, capture.body))
          found.push({
            item: capture.item,
            body: capture.body,
            kind: capture.kind,
            meshes: list(capture.meshes),
            file,
          });
        capture = null;
      }
    }
  }
  return found;
}

/** A portrait keep records the crop geometry, so resuming needs no position data from the game. */
export async function keptPortraits(runtime) {
  const found = new Map();
  for await (const entries of renderRuns(runtime))
    for (const entry of entries) {
      if (
        entry.command !== "keep" ||
        !entry.portrait ||
        ![1, 2].includes(entry.sample)
      )
        continue;
      const name = portraitName(entry.creature, entry.sample);
      const file = join(root, entry.file);
      if (basename(file, ".png") === name)
        found.set(name, {
          ...entry.portrait,
          file,
          at: entry.at,
          sha256: entry.sha256,
        });
    }
  return found;
}

/** The subject's colours weighted by opacity, and its proportions, for comparing two captures. */
export async function reduced(file, size = 16) {
  const { width, height } = await sharp(file).metadata();
  const pixels = await sharp(file)
    .resize(size, size, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer();
  for (let i = 0; i < pixels.length; i += 4)
    for (let k = 0; k < 3; k++)
      pixels[i + k] = Math.round((pixels[i + k] * pixels[i + 3]) / 255);
  return { proportions: width / height, pixels };
}

export function alike(a, b, threshold = 4) {
  if (Math.abs(a.proportions / b.proportions - 1) > 0.05) return false;
  let difference = 0;
  for (let i = 0; i < a.pixels.length; i++)
    difference += Math.abs(a.pixels[i] - b.pixels[i]);
  return difference / a.pixels.length < threshold;
}

/** Why a render fails the check, or null when it passes. */
export async function renderProblem(file, subject = "item") {
  const image = sharp(file);
  const { width, height, channels, hasAlpha } = await image.metadata();
  if (!hasAlpha || channels !== 4) return "It has no transparent background.";
  if (Math.min(width, height) < 64)
    return `It is ${width} by ${height} pixels, smaller than 64.`;
  const pixels = await image.raw().toBuffer();
  let drawn = 0;
  let edge = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha > 0) drawn++;
      if (
        alpha > 0 &&
        (x === 0 || y === 0 || x === width - 1 || y === height - 1)
      )
        edge++;
    }
  if (edge)
    return `${edge} pixels on its edge are drawn, so the ${subject} may be cut off.`;
  if (drawn < 0.03 * width * height)
    return `The ${subject} covers ${((100 * drawn) / (width * height)).toFixed(1)}% of it, less than 3%.`;
  return null;
}

export async function publishWebp(file, directory, maxSize, brighten = false) {
  const image = sharp(file).resize(maxSize, maxSize, {
    fit: "inside",
    withoutEnlargement: true,
  });
  // Lift the studio's dark shades without flattening the highlight colours or changing opacity.
  if (brighten) image.gamma(1, 1.24);
  const { data, info } = await image
    .webp({ quality: 85, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true });
  const hash = createHash("sha256").update(data).digest("hex");
  await writeFile(join(directory, `${hash}.webp`), data);
  return { hash, width: info.width, height: info.height };
}

/** A named contact sheet for reviewing the whole set on a neutral checkerboard. */
export async function writePortraitSheet(path, pictures) {
  const columns = Math.min(11, Math.max(1, pictures.length));
  const cellWidth = 220,
    cellHeight = 176;
  const width = columns * cellWidth;
  const height = Math.max(1, Math.ceil(pictures.length / columns)) * cellHeight;
  const escape = (text) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const base =
    Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="checker" width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="#302e38"/>
        <path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#383641"/>
      </pattern>
      <pattern id="tile" width="${cellWidth}" height="${cellHeight}" patternUnits="userSpaceOnUse">
        <rect width="${cellWidth}" height="${cellHeight}" fill="#22202a"/>
        <rect x="3" y="3" width="${cellWidth - 6}" height="147" fill="url(#checker)"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#tile)"/>
    ${pictures
      .map(
        ({ name }, i) =>
          `<text x="${((i % columns) + 0.5) * cellWidth}" y="${Math.floor(i / columns) * cellHeight + 168}" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="${name.length > 30 ? 11 : 13}">${escape(name)}</text>`,
      )
      .join("\n")}
  </svg>`);
  const layers = [];
  for (const [i, picture] of pictures.entries()) {
    const { data, info } = await sharp(picture.file)
      .resize(cellWidth - 14, 141, { fit: "inside" })
      .png()
      .toBuffer({ resolveWithObject: true });
    layers.push({
      input: data,
      left:
        (i % columns) * cellWidth + Math.floor((cellWidth - info.width) / 2),
      top:
        Math.floor(i / columns) * cellHeight +
        3 +
        Math.floor((147 - info.height) / 2),
    });
  }
  await sharp(base).composite(layers).png().toFile(path);
}
