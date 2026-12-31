import { createRequire } from "node:module";
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
} from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { assetDirectory } from "./asset-directory.mjs";
import { storeHeroArt } from "./store-art.mjs";

/**
 * Writes the generated images for one data source. Every file is written beside its target and renamed into
 * place, and content-named icons that already exist are kept, so a server reading the directory never sees a
 * missing image during a rebuild. Files the source no longer produces are removed at the end.
 */
export async function writeSiteAssets({ site, dataDirectory, fixtures }) {
  const require = createRequire(join(site, "package.json"));
  const sharp = require("sharp");
  const target = assetDirectory(site, dataDirectory);
  const written = new Set();
  // Check content-named files before decoding or compositing any source.
  async function writeCached(file, createImage) {
    const path = join(target, file);
    if (await stat(path).catch(() => null)) {
      written.add(path);
      return;
    }
    await write(file, await createImage());
  }
  async function write(file, image) {
    const path = join(target, file);
    written.add(path);
    await mkdir(dirname(path), { recursive: true });
    const partial = path + ".partial";
    await image.toFile(partial);
    await rename(partial, path);
  }

  // The game's icons are square pictures. A weapon part's icon is its render instead, which loses its empty margin and
  // lies across the square when it is long and thin, as the game draws its weapons.
  const icons = (await readdir(join(dataDirectory, "icons"))).filter((name) =>
    /\.(png|webp)$/.test(name),
  );
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  const LONG_AND_THIN = 0.42;
  async function iconImage(name) {
    const source = join(dataDirectory, "icons", name);
    if (name.endsWith(".png")) return sharp(source);
    const { data, info } = await sharp(source)
      .trim()
      .png()
      .toBuffer({ resolveWithObject: true });
    if (info.width / info.height >= LONG_AND_THIN) return sharp(data);
    const across = await sharp(data)
      .rotate(45, { background: transparent })
      .png()
      .toBuffer();
    return sharp(await sharp(across).trim().png().toBuffer());
  }
  for (const name of icons) {
    for (const size of [48, 160])
      await writeCached(
        `icons/${name.replace(/\.\w+$/, "")}-${size}.webp`,
        async () =>
          (await iconImage(name))
            .resize(
              size,
              size,
              name.endsWith(".png")
                ? { fit: "inside", withoutEnlargement: true }
                : { fit: "contain", background: transparent },
            )
            .webp({ quality: 82 }),
      );
  }

  // A shared item link shows its icon. Chat apps draw small images beside the text, so the icon loses its empty margin
  // and sits on the site's icon slot colour (`--surface-slot`), which keeps dark icons visible on light and dark themes.
  for (const name of icons) {
    await writeCached(`share/${name.replace(/\.\w+$/, "")}.png`, async () => {
      const image = await iconImage(name);
      const icon = await image
        .clone()
        .trim()
        .toBuffer()
        .catch(() => image.toBuffer());
      return sharp({
        create: { width: 256, height: 256, channels: 4, background: "#261f37" },
      })
        .composite([
          {
            input: await sharp(icon)
              .resize(208, 208, {
                fit: "contain",
                background: { r: 0, g: 0, b: 0, alpha: 0 },
              })
              .toBuffer(),
          },
        ])
        .png();
    });
  }

  // Item pages show renders at two densities. A shared link to an item with a render shows it large, centred on the
  // site's night colour with room around it, because chat apps crop a wide preview image at its edges.
  const renders = await readdir(join(dataDirectory, "renders")).catch(() => []);
  for (const name of renders) {
    if (!name.endsWith(".webp")) continue;
    const source = join(dataDirectory, "renders", name);
    const hash = name.slice(0, -5);
    for (const size of [320, 640])
      await writeCached(`renders/${hash}-${size}.webp`, () =>
        sharp(source)
          .resize(size, size, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 85, alphaQuality: 100 }),
      );
    await writeCached(`share/render-${hash}.png`, async () =>
      sharp({
        create: {
          width: 1200,
          height: 630,
          channels: 4,
          background: "#15121d",
        },
      })
        .composite([
          {
            input: await sharp(source)
              .resize(520, 520, {
                fit: "contain",
                background: { r: 0, g: 0, b: 0, alpha: 0 },
              })
              .toBuffer(),
          },
        ])
        .png(),
    );
  }

  const portraits = join(dataDirectory, "renders", "creatures");
  for (const name of await readdir(portraits).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  })) {
    if (!name.endsWith(".webp")) continue;
    const path = join(target, "renders", "creatures", name);
    written.add(path);
    if (await stat(path).catch(() => null)) continue;
    await mkdir(dirname(path), { recursive: true });
    await copyFile(join(portraits, name), path + ".partial");
    await rename(path + ".partial", path);
  }

  // A new crop supersedes the earlier one. Never ship unselected UI captures.
  const index = await readFile(
    join(dataDirectory, "..", "renders", "guide-interfaces.json"),
    "utf8",
  )
    .then(JSON.parse)
    .catch((error) => {
      if (error.code === "ENOENT") return { images: [] };
      throw error;
    });
  const selected = new Set(
    index.images.flatMap(({ name, mobile }) =>
      mobile ? [name + ".webp", mobile.name + ".webp"] : [name + ".webp"],
    ),
  );
  // Scene images can change at the same slug, unlike content-named portraits.
  for (const kind of ["places", "events", "grounds", "people", "guides"]) {
    const source = join(dataDirectory, "..", "renders", kind);
    for (const entry of await readdir(source, { withFileTypes: true }).catch(
      (error) => {
        if (error.code === "ENOENT") return [];
        throw error;
      },
    )) {
      if (!entry.isFile() || !entry.name.endsWith(".webp")) continue;
      if (
        kind === "guides" &&
        /^ui-[a-f0-9]{24}\.webp$/.test(entry.name) &&
        !selected.has(entry.name)
      )
        continue;
      const path = join(target, "renders", kind, entry.name);
      written.add(path);
      await mkdir(dirname(path), { recursive: true });
      await copyFile(join(source, entry.name), path + ".partial");
      await rename(path + ".partial", path);
    }
  }

  // Fixture builds use invented art, so checks never need the network or the publisher's art.
  const hero = fixtures
    ? join(site, "fixtures/store-art/hero.jpg")
    : await storeHeroArt(join(site, ".cache/store-art"));
  for (const width of [1280, 1920, 2560, 3840])
    await write(
      `art/hero-${width}.webp`,
      sharp(hero).resize({ width }).webp({ quality: 80 }),
    );

  // One emblem serves the header, browser icons and link previews, so readers meet one mark everywhere.
  const emblem = join(site, "brand/emblem.png");
  for (const size of [48, 96])
    await write(
      `brand/emblem-${size}.webp`,
      sharp(emblem).resize(size, size).webp({ quality: 90 }),
    );
  for (const [name, size] of [
    ["favicon-16x16.png", 16],
    ["favicon-32x32.png", 32],
    ["favicon-192x192.png", 192],
    ["favicon-512x512.png", 512],
  ])
    await write(name, sharp(emblem).resize(size, size).png());
  // Home screens draw no background of their own, so the touch icon carries the site's.
  const night = "#15121d";
  await write(
    "apple-touch-icon.png",
    sharp({
      create: { width: 180, height: 180, channels: 4, background: night },
    })
      .composite([{ input: await sharp(emblem).resize(148, 148).toBuffer() }])
      .png(),
  );
  await write(
    "og-default.png",
    sharp({
      create: { width: 1200, height: 630, channels: 4, background: night },
    })
      .composite([
        {
          input: await sharp(emblem).resize(340, 340).toBuffer(),
          left: 100,
          top: 145,
        },
        // The name is artwork in the heading font Young Serif, because sharp draws text only in installed fonts.
        { input: join(site, "brand/wordmark.png"), left: 480, top: 215 },
      ])
      .png(),
  );

  async function prune(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await prune(path);
      else if (!written.has(path)) await rm(path, { force: true });
    }
  }
  await prune(target);
  return {
    directory: target,
    files: written.size,
    report: `Assets: ${written.size} images in ${relative(site, target)}.`,
  };
}
