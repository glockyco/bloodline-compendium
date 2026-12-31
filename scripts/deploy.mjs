import { execFileSync, spawnSync } from "node:child_process";
import { constants } from "node:fs";
import {
  copyFile,
  cp,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
} from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { assetGate } from "./asset-gate.mjs";
import { assertProductionBuild } from "./provenance.mjs";
import { publicationGate } from "./publication-gate.mjs";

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

/** Waits until the origin serves every script of a build, so that no page can request one too early. */
export async function awaitScripts(
  origin,
  directory,
  { timeout = 120000, interval = 5000 } = {},
) {
  const deadline = Date.now() + timeout;
  let missing = await listFiles(join(directory, scripts));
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

async function main() {
  const [mode, option] = process.argv.slice(2);
  if (
    !["preview", "production", "smoke"].includes(mode) ||
    (mode !== "smoke" && option && option !== "--dry-run") ||
    process.argv.length > 4 ||
    (mode === "smoke" && !option)
  ) {
    throw new Error(
      "Usage: deploy.mjs preview|production [--dry-run], or deploy.mjs smoke <origin>",
    );
  }
  const root = resolve(import.meta.dirname, "..");
  const site = join(root, "site");
  const expected = await assertDeployment(
    join(site, ".stage/production"),
    root,
    join(site, ".stage/graph.json"),
  );
  console.log(expected.report.report);
  console.log(expected.graph.report);
  if (mode === "smoke") {
    await smokeDeployment(option, expected);
    console.log("Deployment smoke passed at " + option);
    return;
  }
  if (mode === "production") {
    await release(site, expected, option);
    return;
  }
  const output = wrangler(
    site,
    ["versions", "upload", "--preview-alias", "staging"],
    option,
  );
  if (option) return;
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

async function release(site, expected, option) {
  const next = join(site, ".stage/production");
  const live = join(site, ".stage/live");
  const kept = await readFile(join(live, "build-info.json"), "utf8").catch(
    () => null,
  );
  const rebuild =
    " Build the published commit and move site/.stage/production to site/.stage/live.";
  if (!kept)
    throw new Error("site/.stage/live has no published build." + rebuild);
  if (!option) {
    assertPublicCommit(resolve(site, ".."), expected.build.commit);
    const published = await fetch(
      productionOrigin + "/build-info.json?smoke=" + Date.now(),
    );
    if (!isDeepStrictEqual(await published.json(), JSON.parse(kept)))
      throw new Error("site/.stage/live is not the published build." + rebuild);
  }
  const directory = join(site, ".stage/release");
  const { first, second } = await stageRelease(live, next, directory);
  if (!option) {
    const status = wrangler(site, ["deployments", "status", "--json"]);
    const { versions } = JSON.parse(status.slice(status.indexOf("{")));
    console.log(
      "To go back: bun run --cwd site deploy:rollback -- " +
        versions[0].version_id,
    );
  }
  wrangler(site, ["deploy", "--assets", first], option);
  if (!option) await awaitScripts(productionOrigin, next);
  wrangler(site, ["deploy", "--assets", second], option);
  if (!option) {
    // The next release builds on this one even when a check below fails, because it is published now.
    const published = join(site, ".stage/published");
    await rm(published, { recursive: true, force: true });
    await cp(next, published, { recursive: true, mode: clone });
    await rm(live, { recursive: true });
    await rename(published, live);
    await smokeDeployment(productionOrigin, expected);
    console.log("Deployment smoke passed at " + productionOrigin);
  }
  await rm(directory, { recursive: true });
}

function wrangler(site, args, option) {
  // Capture Wrangler's Version URL rather than assuming an account subdomain.
  const result = spawnSync(
    "bun",
    ["run", "wrangler", ...args, ...(option ? [option] : [])],
    {
      cwd: site,
      encoding: "utf8",
      env: process.env,
    },
  );
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error("Wrangler failed with exit " + result.status);
  return result.stdout;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
