import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";

const rules = JSON.parse(
  await readFile(new URL("./voice-rules.json", import.meta.url), "utf8"),
).map((rule) => ({ ...rule, expression: new RegExp(rule.pattern, "iu") }));

// Only the site's own words are checked, not game text or developer details. Labels for screen readers, image
// descriptions and page titles follow the same rules but are not read here, so check them by hand.
const skipped = new Set(["script", "style", "noscript", "template"]);

function siteText(node, parts) {
  if (node.nodeName === "#text") parts.push(node.value);
  if (skipped.has(node.tagName)) return;
  // Game text keeps the game's wording, and a section for developers names functions and files.
  if (
    (node.attrs ?? []).some(
      (attribute) =>
        attribute.name === "data-game" || attribute.name === "data-developer",
    )
  )
    return;
  for (const child of node.childNodes ?? []) siteText(child, parts);
  // Block boundaries keep words from neighbouring elements apart.
  parts.push(" ");
}

function find(node, matches) {
  if (matches(node)) return node;
  for (const child of node.childNodes ?? []) {
    const found = find(child, matches);
    if (found) return found;
  }
  return null;
}

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

const attribute = (node, name) =>
  node.attrs?.find((entry) => entry.name === name)?.value;

/** Fails when the site's own text on a built page uses a banned construction from voice-rules.json. */
export async function voiceGate(directory) {
  const problems = [];
  let pages = 0;
  async function visit(relative = "") {
    for (const entry of await readdir(join(directory, relative), {
      withFileTypes: true,
    })) {
      const file = relative ? relative + "/" + entry.name : entry.name;
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && file.endsWith(".html")) {
        pages++;
        const page = parse(await readFile(join(directory, file), "utf8"));
        const body = find(page, (node) => node.tagName === "body");
        if (!body) continue;
        const description = find(
          page,
          (node) =>
            node.tagName === "meta" &&
            attribute(node, "name") === "description",
        );
        // Search engines show the description, so it follows the rules like the text of the page. The name of the page
        // in it is the game's own.
        const heading = find(body, (node) => node.tagName === "h1");
        const name = heading ? textOf(heading).trim() : "";
        const described = attribute(description ?? {}, "content") ?? "";
        const parts = [name ? described.replaceAll(name, " ") : described, " "];
        siteText(body, parts);
        const text = parts.join("").replace(/\s+/g, " ");
        for (const rule of rules) {
          // About is where the site describes itself, so rules about such text name it as an exception.
          if (rule.except?.includes(file)) continue;
          const match = rule.expression.exec(text);
          if (match)
            problems.push(
              `${file}: "${text.slice(Math.max(0, match.index - 30), match.index + match[0].length + 30).trim()}" (${rule.reason})`,
            );
        }
      }
    }
  }
  await visit();
  if (problems.length)
    throw new Error(
      "The site's own text breaks the voice rules:\n" +
        problems.slice(0, 50).join("\n") +
        (problems.length > 50 ? `\n${problems.length - 50} more.` : ""),
    );
  return { pages, report: `Voice: ${pages} pages follow the voice rules.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = resolve(process.argv[2] ?? "site/build");
  console.log((await voiceGate(directory)).report);
}
