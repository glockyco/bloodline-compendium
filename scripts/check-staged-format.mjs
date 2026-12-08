// Checks that the staged versions of files are formatted as CI's format checks require, so an unformatted file is
// caught before a commit rather than after a push. It reads the index, not the working tree, because another session
// may hold unstaged edits to the same files. It reports and never rewrites.
// Usage: bun scripts/check-staged-format.mjs (run by .githooks/pre-commit)
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const site = path.join(root, "site");

// The paths `bun run --cwd site format:check` passes to Prettier, relative to the repository root.
const prettierScope = [
  "site/",
  "scripts/",
  "tools/",
  ".github/",
  "package.json",
  "renovate.json",
];
// The files `dotnet csharpier check .` formats.
const csharpierExtensions = new Set([
  ".cs",
  ".csx",
  ".csproj",
  ".props",
  ".targets",
]);

const staged = execFileSync(
  "git",
  ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
  { cwd: root, encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);

const blob = (file) =>
  execFileSync("git", ["show", `:${file}`], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 1 << 30,
  });

const unformatted = [];

const prettierFiles = staged.filter((file) =>
  prettierScope.some((scope) =>
    scope.endsWith("/") ? file.startsWith(scope) : file === scope,
  ),
);
if (prettierFiles.length) {
  const prettierEntry = createRequire(path.join(site, "package.json")).resolve(
    "prettier",
  );
  const prettier = await import(pathToFileURL(prettierEntry).href);
  // Prettier resolves the config's plugins from the working directory, as it does when CI runs it from site/.
  process.chdir(site);
  const ignorePath = [
    path.join(site, ".gitignore"),
    path.join(site, ".prettierignore"),
  ];
  for (const file of prettierFiles) {
    const filepath = path.join(root, file);
    const info = await prettier.getFileInfo(filepath, {
      ignorePath,
      resolveConfig: true,
    });
    if (info.ignored || !info.inferredParser) continue;
    const options = await prettier.resolveConfig(filepath);
    if (!(await prettier.check(blob(file), { ...options, filepath })))
      unformatted.push(file);
  }
}

for (const file of staged.filter((file) =>
  csharpierExtensions.has(path.extname(file)),
)) {
  const source = blob(file);
  // CSharpier crashes on a --stdin-path without a directory, such as a file at
  // the repository root.
  const result = spawnSync(
    "dotnet",
    [
      "csharpier",
      "format",
      "--write-stdout",
      "--stdin-path",
      path.join(root, file),
    ],
    { cwd: root, input: source, encoding: "utf8", maxBuffer: 1 << 30 },
  );
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    unformatted.push(file);
  } else if (result.stdout !== source) unformatted.push(file);
}

if (unformatted.length) {
  console.error("These staged files are not formatted:");
  for (const file of unformatted) console.error(`  ${file}`);
  console.error(
    "Run `bun run --cwd site format` or `dotnet csharpier format .`, stage the result and commit again.",
  );
  process.exit(1);
}
