import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { constants } from "node:fs";
import {
  copyFile,
  cp,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { assetGate } from "./asset-gate.mjs";
import { assertProductionBuild, productionCommit } from "./provenance.mjs";
import { publicationGate } from "./publication-gate.mjs";
import { download } from "./published-data.mjs";

export const securityHeaders = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "content-security-policy":
    "frame-ancestors 'self' https://glockyco.com https://*.glockyco.com http://127.0.0.1:*",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
};
export const requiredFiles = [
  "index.html",
  "404.html",
  "items/index.html",
  "known-issues/index.html",
  "about/index.html",
  "build-info.json",
  "_headers",
  "brand/emblem-48.webp",
  "brand/emblem-96.webp",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "favicon-192x192.png",
  "favicon-512x512.png",
  "apple-touch-icon.png",
  "og-default.png",
  "sitemap.xml",
  "robots.txt",
  "pagefind/pagefind.js",
];

export async function assertDeployment(directory, repo, graphFile, limits) {
  const build = JSON.parse(
    await readFile(join(directory, "build-info.json"), "utf8"),
  );
  assertProductionBuild(build, repo);
  for (const file of requiredFiles) {
    const info = await stat(join(directory, file)).catch(() => null);
    if (!info?.isFile() || !info.size)
      throw new Error("Deployment is missing " + file);
  }
  const report = await assetGate(directory, limits);
  const graph = await publicationGate(directory, graphFile);
  const item = (
    await readdir(join(directory, "items"), { withFileTypes: true })
  )
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))[0];
  if (!item) throw new Error("Deployment has no item page to probe.");
  const pages = [];
  for (const [path, file] of [
    ["/", "index.html"],
    ["/items/", "items/index.html"],
    ["/items/" + item.name + "/", "items/" + item.name + "/index.html"],
    ["/known-issues/", "known-issues/index.html"],
    ["/about/", "about/index.html"],
  ]) {
    const html = await readFile(join(directory, file), "utf8");
    const title = html.match(/<title>([^<]+)<\/title>/)?.[0];
    const heading = html.match(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/)?.[0];
    if (!title || !heading)
      throw new Error(file + " has no title or main heading.");
    pages.push({ path, title, heading });
  }
  return { build, pages, report, graph };
}

export async function smokeDeployment(
  origin,
  expected,
  { timeout = 120000, interval = 5000 } = {},
) {
  const deadline = Date.now() + timeout;
  let lastError;
  do {
    try {
      await smokeOnce(origin, expected, deadline);
      return;
    } catch (error) {
      lastError = error;
      if (Date.now() >= deadline) break;
      await new Promise((done) =>
        setTimeout(done, Math.min(interval, deadline - Date.now())),
      );
    }
  } while (Date.now() < deadline);
  throw lastError;
}

const productionOrigin = "https://the-bloodline.compendiums.org";
const scripts = "_app/immutable";
const clone = constants.COPYFILE_FICLONE;

async function listFiles(directory) {
  return (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath, entry.name)));
}

async function addMissing(from, to, wanted) {
  const present = new Set(await listFiles(to));
  for (const file of await listFiles(from)) {
    if (present.has(file) || !wanted(file)) continue;
    await mkdir(dirname(join(to, file)), { recursive: true });
    await copyFile(join(from, file), join(to, file), clone);
  }
}

/**
 * Prepares the two uploads of a release. A location can serve pages of one version and files of the other while
 * an upload spreads. The first upload therefore adds the new files beside the current pages, and the second
 * brings the new pages and keeps the scripts and search files that pages already open in a browser still request.
 */
export async function stageRelease(live, next, directory) {
  const first = join(directory, "first");
  const second = join(directory, "second");
  await rm(directory, { recursive: true, force: true });
  await cp(live, first, { recursive: true, mode: clone });
  await addMissing(next, first, (file) => !/(\.html|__data\.json)$/.test(file));
  await copyFile(join(next, "_headers"), join(first, "_headers"), clone);
  await cp(next, second, { recursive: true, mode: clone });
  await addMissing(live, second, (file) =>
    /^(_app\/immutable|pagefind)\//.test(file),
  );
  return { first, second };
}

/** The site links its source, so a published commit has to be on GitHub. */
export function assertPublicCommit(repo, commit) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  git("fetch", "--quiet", "origin", "main");
  if (!git("branch", "--remotes", "--contains", commit).includes("origin/main"))
    throw new Error("Commit " + commit + " is not on GitHub's main branch.");
}

/** The scripts of a build, relative to their folder. */
export const scriptsOf = (directory) => listFiles(join(directory, scripts));

/** Waits until the origin serves every script of a build, so that no page can request one too early. */
export async function awaitScripts(
  origin,
  files,
  { timeout = 120000, interval = 5000 } = {},
) {
  const deadline = Date.now() + timeout;
  let missing = files;
  while (true) {
    const found = await Promise.all(
      missing.map(async (file) => {
        const url = new URL(scripts + "/" + file, origin);
        url.searchParams.set("smoke", Date.now() + "-" + Math.random());
        // A stalled request would otherwise hold the release past its deadline.
        return fetch(url, { signal: AbortSignal.timeout(10000) })
          .then(async (response) => {
            await response.arrayBuffer();
            return response.status === 200;
          })
          .catch(() => false);
      }),
    );
    missing = missing.filter((_, index) => !found[index]);
    if (!missing.length) return;
    if (Date.now() >= deadline)
      throw new Error("Origin does not serve " + missing.join(", "));
    await new Promise((done) => setTimeout(done, interval));
  }
}

async function smokeOnce(origin, expected, deadline) {
  async function fresh(path, status = 200) {
    const url = new URL(path, origin);
    url.searchParams.set("smoke", Date.now() + "-" + Math.random());
    const response = await fetch(url, {
      headers: { "cache-control": "no-cache" },
      signal: AbortSignal.timeout(
        Math.max(1, Math.min(10000, deadline - Date.now())),
      ),
    });
    if (response.status !== status)
      throw new Error(
        path + " returned " + response.status + ", expected " + status,
      );
    for (const [name, value] of Object.entries(securityHeaders)) {
      if (response.headers.get(name) !== value)
        throw new Error(path + " has incorrect " + name);
    }
    return response;
  }
  const actual = await (await fresh("/build-info.json")).json();
  if (!isDeepStrictEqual(actual, expected.build))
    throw new Error("Origin still serves a different build-info.json.");
  for (const page of expected.pages) {
    const html = await (await fresh(page.path)).text();
    if (!html.includes(page.title) || !html.includes(page.heading))
      throw new Error(page.path + " has unexpected content.");
  }
  const missing = await fresh(
    "/missing-deployment-probe-" + expected.build.commit,
    404,
  );
  if (!(await missing.text()).includes("Page not found"))
    throw new Error("Missing route lacks the custom 404 page.");
  // A browser that keeps the error for a missing script shows a broken page until a hard reload.
  const script = await fresh("/" + scripts + "/missing-probe.js", 404);
  const kept = script.headers
    .get("cache-control")
    ?.match(/(?:^|[\s,])max-age=(\d+)/)?.[1];
  if (kept === undefined || Number(kept) > 600)
    throw new Error("Browsers would keep a missing script for too long.");
  const search = await fresh("/pagefind/pagefind.js");
  if (
    !(search.headers.get("content-type") ?? "").includes("javascript") ||
    !(await search.text()).trim()
  ) {
    throw new Error("Pagefind JavaScript is unavailable.");
  }
}

/** Downloads the published site, which each deployment leaves in the release live-site. */
async function fetchLive(directory) {
  const archive = directory + ".tar.gz";
  await mkdir(dirname(directory), { recursive: true });
  await download("live-site", "site.tar.gz", archive);
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory);
  execFileSync("tar", ["-xzf", archive, "-C", directory]);
  await rm(archive);
}

const usage =
  "Usage: deploy.mjs production [--direct | --dry-run], deploy.mjs preview [--dry-run], deploy.mjs smoke <origin>, or deploy.mjs pack <folder>";

async function main() {
  const [mode, option, ...others] = process.argv.slice(2);
  const options = {
    production: [undefined, "--direct", "--dry-run"],
    preview: [undefined, "--dry-run"],
  }[mode];
  if (
    others.length ||
    !(options
      ? options.includes(option)
      : ["smoke", "pack"].includes(mode) && option)
  )
    throw new Error(usage);
  const root = resolve(import.meta.dirname, "..");
  const site = join(root, "site");
  if (mode === "production" && !option) return deployOnGitHub(root);
  const production = join(site, ".stage/production");
  const expected = await assertDeployment(
    production,
    root,
    join(site, ".stage/graph.json"),
  );
  console.log(expected.report.report);
  console.log(expected.graph.report);
  if (mode === "pack") return pack(site, expected, resolve(option));
  if (mode === "smoke") {
    await smokeDeployment(option, expected);
    console.log("Deployment smoke passed at " + option);
    return;
  }
  const dry = option === "--dry-run" ? [option] : [];
  if (mode === "production") return deployFromHere(site, expected, dry);
  const output = wrangler(site, [
    ...["versions", "upload", "--preview-alias", "staging"],
    ...dry,
  ]);
  if (dry.length) return;
  const origin = output.match(
    /https:\/\/staging-[a-z0-9.-]+\.workers\.dev\b/i,
  )?.[0];
  if (!origin)
    throw new Error(
      "Wrangler did not report a staging Version URL. Inspect the upload before publishing.",
    );
  await smokeDeployment(origin, expected);
  console.log("Deployment smoke passed at " + origin);
}

/**
 * Packs a finished build for the workflow that publishes it: the two uploads with their configuration, the files
 * that the next deployment needs, and what the check of the live site expects.
 */
async function pack(site, expected, target) {
  const live = join(site, ".stage/live");
  const production = join(site, ".stage/production");
  await fetchLive(live);
  const uploads = join(site, ".stage/uploads");
  const staged = await stageRelease(live, production, uploads);
  const config = Bun.JSONC.parse(
    await readFile(join(site, "wrangler.jsonc"), "utf8"),
  );
  for (const [name, directory] of Object.entries(staged)) {
    config.assets.directory = "./" + relative(uploads, directory);
    await writeFile(
      join(uploads, name + ".json"),
      JSON.stringify(config, null, 2),
    );
  }
  await mkdir(target, { recursive: true });
  const tar = (...args) => execFileSync("tar", args, { stdio: "inherit" });
  tar("-cf", join(target, "site.tar"), "-C", uploads, ".");
  await rm(uploads, { recursive: true });
  tar("-czf", join(target, "site.tar.gz"), "-C", production, ".");
  const { build, pages } = expected;
  await writeFile(
    join(target, "expected.json"),
    JSON.stringify({ build, pages, scripts: await scriptsOf(production) }),
  );
}

/** Lets GitHub build and upload the newest commit of main, then checks the live site from here. */
async function deployOnGitHub(root) {
  const commit = productionCommit(root);
  const run = (...args) =>
    execFileSync("gh", args, { cwd: root, encoding: "utf8" });
  execFileSync("git", ["fetch", "--quiet", "origin", "main"], { cwd: root });
  const main = execFileSync("git", ["rev-parse", "origin/main"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (commit !== main)
    throw new Error(
      "Commit " + commit + " is not the newest one of main on GitHub.",
    );
  const started = run(
    ...["workflow", "run", "deploy.yml", "--ref", "main"],
    ...["-f", "commit=" + commit],
  );
  const [address, id] = /https:\S+\/actions\/runs\/(\d+)/.exec(started) ?? [];
  if (!id) throw new Error("GitHub did not start the deployment:\n" + started);
  console.log("GitHub builds and uploads the site: " + address);
  console.log("Its summary names the way back.");
  // Waiting must not block this process, or it keeps connections that the other side has closed meanwhile.
  const watch = ["run", "watch", id, "--exit-status", "--compact"];
  const waiting = spawn("gh", [...watch, "--interval", "20"], {
    cwd: root,
    stdio: ["ignore", "inherit", "inherit"],
  });
  const [code] = await once(waiting, "exit");
  if (code !== 0) throw new Error("The deployment failed: " + address);
  const folder = join(root, "site/.stage/expected");
  await rm(folder, { recursive: true, force: true });
  run("run", "download", id, "--name", "expected", "--dir", folder);
  const expected = JSON.parse(
    await readFile(join(folder, "expected.json"), "utf8"),
  );
  await awaitScripts(productionOrigin, expected.scripts);
  await smokeDeployment(productionOrigin, expected);
  console.log("Deployment smoke passed at " + productionOrigin);
}

/** Uploads the build in site/.stage/production from this computer, for a day on which GitHub doesn't work. */
async function deployFromHere(site, expected, dry) {
  const next = join(site, ".stage/production");
  const live = join(site, ".stage/live");
  if (!dry.length)
    assertPublicCommit(resolve(site, ".."), expected.build.commit);
  await fetchLive(live);
  const published = await fetch(
    productionOrigin + "/build-info.json?smoke=" + Date.now(),
  );
  const kept = await readFile(join(live, "build-info.json"), "utf8");
  if (!isDeepStrictEqual(await published.json(), JSON.parse(kept)))
    throw new Error(
      "The release live-site is not the published build. CONTRIBUTING.md says how to repair it.",
    );
  const directory = join(site, ".stage/release");
  const { first, second } = await stageRelease(live, next, directory);
  if (!dry.length) {
    const status = wrangler(site, ["deployments", "status", "--json"]);
    const { versions } = JSON.parse(status.slice(status.indexOf("{")));
    console.log(
      "To go back: bun run --cwd site deploy:rollback -- " +
        versions[0].version_id,
    );
  }
  wrangler(site, ["deploy", "--assets", first, ...dry]);
  if (!dry.length) await awaitScripts(productionOrigin, await scriptsOf(next));
  wrangler(site, ["deploy", "--assets", second, ...dry]);
  await rm(directory, { recursive: true });
  if (dry.length) return;
  // The next release builds on this one even when a check below fails, because it is published now.
  const archive = join(site, ".stage/site.tar.gz");
  execFileSync("tar", ["-czf", archive, "-C", next, "."]);
  execFileSync("gh", ["release", "upload", "live-site", archive, "--clobber"], {
    cwd: site,
    stdio: "inherit",
  });
  await smokeDeployment(productionOrigin, expected);
  console.log("Deployment smoke passed at " + productionOrigin);
}

function wrangler(site, args) {
  // Capture Wrangler's Version URL rather than assuming an account subdomain.
  const result = spawnSync("bun", ["run", "wrangler", ...args], {
    cwd: site,
    encoding: "utf8",
    env: process.env,
  });
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error("Wrangler failed with exit " + result.status);
  return result.stdout;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
