import { execFileSync } from "node:child_process";
/** The commit that a production build comes from. Nothing may be changed beside it. */
export function productionCommit(repo) {
  const changes = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all"],
    { cwd: repo, encoding: "utf8" },
  ).trim();
  if (changes)
    throw new Error("Production requires a clean working tree:\n" + changes);
  return execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: repo,
    encoding: "utf8",
  }).trim();
}
/** Fails unless a finished production build comes from the commit that is checked out. */
export function assertProductionBuild(build, repo) {
  const commit = productionCommit(repo);
  if (build.dirty !== false)
    throw new Error(
      "The site was built from a dirty working tree. Build it again from HEAD.",
    );
  if (build.commit !== commit)
    throw new Error(
      "The built site's commit " +
        build.commit +
        " differs from HEAD " +
        commit +
        ". Build it again.",
    );
}
