# Agent instructions

## Commands

- Run commands inside `nix develop`, or prefix them with `nix develop -c`, because `dotnet` and the pinned tool versions exist only there.
- One catalog test: `dotnet test tests/Bloodline.Tests --filter FullyQualifiedName~<name>`. One site test file: `bun run --cwd site test:unit <file>` or `bun run --cwd site test:e2e <file>`.
- Types and lint: `bun run types:check`, `bun run --cwd site check` and `bun run --cwd site lint`. CONTRIBUTING.md lists every check CI runs.
- After changing `src/Bloodline/SiteData/SiteDataModel.cs`, run `bun run types`, which regenerates the site's types from it.
- The development server shows invented fixtures. Set `BLOODLINE_SITE_DATA` to the absolute path of `artifacts/<build>/site` to see real data.

## Boundaries

- Keep game files and anything derived from them, such as extracted records, icons and renders, out of Git, because they belong to the game's makers. The only exception is `assets/`, which has the pictures of the published website that the README shows. Treat the Steam installation as read-only.
- Run the game only through `tools/runtime/lab.mjs`, which runs a separate copy off screen and silent, so the Steam installation stays untouched and the machine stays usable. Do not use osascript for lab automation. `.agents/skills/runtime-checks/SKILL.md` gives the procedure.

## Approvals

- Run checks, local previews and the lab without asking. Use `skill://commit-policy` for commits. Ask before pushing, deploying a staging or production build, rolling back a deployment, publishing a redirect or posting a report to the game's developer. See [CONTRIBUTING.md](CONTRIBUTING.md#publish-the-website) for deployment commands.

## Changing the site and the catalog

- For a visible change to a page, section, card or preview, follow `.agents/skills/page-design/SKILL.md`: decide the design, build it with real data, look at it in a browser beside its siblings and show the finished pages. Invented fixtures exercise edge cases but do not show how the game's data reads.
- Base claims about game behavior on the running game, a recording of the same build, or one that `tools/runtime/carry-evidence.mjs` carried over because the game files behind it are unchanged.
- Decide who owns a disagreement between the catalog, the game's code and the running game before recording it, and record reproduced game defects only in `issues/known-issues.json`. `.agents/skills/game-issues/SKILL.md` gives the ownership table and the procedure.

## Records

- Plan larger work as an OpenSpec change in `openspec/changes/`, with a proposal and a task list. `openspec/plan.md` sets the order of work. Behavior that must keep working belongs in a test, and a reason that a maintainer needs in a comment beside the code. Record evidence and open questions in the change's `design.md`.
