# Agent instructions

## Commands

- Run commands inside `nix develop`, or prefix them with `nix develop -c`, because `dotnet` and the pinned tool versions exist only there.
- One catalog test: `dotnet test tests/Bloodline.Tests --filter FullyQualifiedName~<name>`. One site test file: `bun run --cwd site test:unit <file>` or `bun run --cwd site test:e2e <file>`.
- Types and lint: `bun run types:check`, `bun run --cwd site check` and `bun run --cwd site lint`. The README lists every check CI runs.
- After changing `src/Bloodline/SiteData/SiteDataModel.cs`, run `bun run types`, which regenerates the site's types from it.
- The development server shows invented fixtures. Set `BLOODLINE_SITE_DATA` to the absolute path of `artifacts/<build>/site` to see real data.

## Boundaries

- Keep game files and anything derived from them, such as extracted records, icons and renders, out of Git, because they belong to the game's makers. Treat the Steam installation as read-only.
- Run the game only through `tools/runtime/lab.mjs`, which runs a separate copy off screen and silent, so the Steam installation stays untouched and the machine stays usable. Do not use osascript for lab automation. `.agent/skills/runtime-checks/SKILL.md` gives the procedure.
- Do not read `.agent/trials/` or `artifacts/design/process/skill-trials/` unless the request is to run or change those trials, because an agent that has seen what a trial expects cannot be tested by it.

## Approvals

- Ask before deploying the site, pushing to a remote or posting a report to the game's developer. Commit verified work, run the lab and run checks without asking.
- Deploy a design that went through Explore in `.agent/skills/page-design/SKILL.md` only after its built pages passed the skill's sign-off, even when deploying as you go is allowed, because that permission covers finished work and not a new design nobody has seen built.

## Changing the site and the catalog

- Before writing site code for a visible change to a page, section, card or preview, read `.agent/skills/page-design/SKILL.md` and say which of its three cases the change is, because the case decides whether the change needs no comparison, one comparison, or research and options before any code.
- Inspect changed interfaces in a browser with real data at desktop and phone widths, because invented fixtures exercise edge cases but do not show how the game's data reads. Before showing finished pages, have the `visual-review` agent compare them with their siblings, because an author judges its own pages too kindly. Design options shown during Explore follow the page-design skill's own checks instead.
- Fix an incorrect fact at its producer rather than compensating in a page, so every consumer receives the same correction.
- Add regression tests for observable behaviour rather than implementation details, so refactoring does not invalidate the contract.
- Decide who owns a disagreement between the catalog, the game's code and the running game before recording it, and record reproduced game defects only in `issues/known-issues.json`. `.agent/skills/game-issues/SKILL.md` gives the ownership table and the procedure.

## Records

- Requirements live in `openspec/specs/`, planned work in `openspec/changes/`. A change's `design.md` records why it chose its approach.
- Write each fact once, at its producer or in the file a reader opens when it matters, and link to it from elsewhere.
- Before a session ends, write each finding, decision and piece of open work to its home, because session history is not a record: open work to the change's `tasks.md`, decisions to its specs or `design.md`, and the homes its `design.md` lists under "Where findings live".
- In commit messages, code comments and replies, name a decision or open work by what it is, such as "the creature hero" or "the places list", and never by its comparison or task number, because those numbers mean nothing to a reader outside the trial files and `tasks.md`.
