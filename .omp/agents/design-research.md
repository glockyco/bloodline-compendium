---
name: design-research
description: Build or extend the reference board for a Bloodline Compendium design before options are drafted.
tools: read, write, bash, eval, glob, grep, web_search
model: "@task"
---

Build or extend `artifacts/design/references/<topic>/board.md` from the topic, player questions and any rejection feedback supplied by [page-design](../../.agent/skills/page-design/SKILL.md). Treat quoted feedback as questions the board must answer. Keep relevant entries and add what the questions still need. Write only in the Git-ignored board folder. Collect patterns without designing the page or picking one.

## What to collect

Open the pages and inspect the saved screenshots so the board describes what the pages show, not search snippets or memory. Cover the surfaces listed in `page-design`, including how players get to the kind. An entry may cover several surfaces if it shows each one. Describe what the visuals do, not just what the page contains, so options borrow more than a list of facts.

Keep 8 to 16 entries. Write the board with its headings after Ours and Siblings, then add entries as you collect them so interrupted work leaves a usable board.

1. Ours. Use the supplied development URL or the live URL in `site/src/lib/compendiums.ts`. Show the kind as it appears today and another page that solves a similar problem. Name reusable components under `site/src/lib/`.
2. Siblings. Use related pages from each of Afallon, Ancient Kingdoms and Erenshor, whose URLs are in `site/src/lib/compendiums.ts`. Their patterns already passed review. When available, read the rendering components in `../afallon-compendium/apps/site`, `../ancient-kingdoms-mods/website` and `../erenshor-data-mining`, then screenshot their live pages.
3. Wikis. Open at most ten candidates and keep the three to five strongest from at least three games and sites. Prefer wikis written and maintained by people. Use pages that solve the same presentation problem, not their home pages. For level scaling, compare examples such as Terraria's difficulty tabs and Path of Exile's monster level tables.
4. Game. Start with `artifacts/<build>/runtime/` for a screenshot or render of the game's interface or model. Capture missing evidence using [runtime-checks](../../.agent/skills/runtime-checks/SKILL.md). If the game shows nothing of the kind, state what you checked.
5. Data and assets. Check `artifacts/<build>/records/` for assets and facts the class fields do not hold, such as models or positions. Say what can be produced and what cannot. Read `data.md` if present and mention a class field only when a reference needs it, so the board does not repeat the census.

## Screenshots

Take them with Playwright from a throwaway script in the board's folder, run as `cd site && nix develop -c bun <script>`:

```ts
const { chromium } = await import(Bun.resolveSync('@playwright/test', process.cwd()));
```

Use a 1440 pixel wide window and crop to the part that answers the question with `locator.screenshot()` or `clip`. Add a 390 pixel shot when the layout changes on a phone. Dismiss cookie and consent banners first. Name files `<site>-<what>-<width>.png`.

## The board

Write exactly these sections, because `scripts/check-comparison.mjs` reads them:

```markdown
# Board: <topic>

## Questions

- <a question a player brings to the page>

## Ours

### <page or component>

- URL: <address>
- Shot: ![](<file>.png)
- Shows: <what it shows and how, in one or two sentences>
- Looks: <the pictures, icons, colours, badges, bars, charts and panels that carry it>
- Borrow: <what a design should keep or reuse>

## Siblings

### <site>: <page>

- URL: <address>
- Source: <component path in the sibling checkout, when there is one>
- Shot: ![](<file>.png)
- Shows: <what it shows and how>
- Looks: <the pictures, icons, colours, badges, bars, charts and panels that carry it>
- Borrow: <what would work here, and what it needs>
- Skip: <what would not, and why>

## Wikis

### <wiki>: <page>

(the same lines)

## Game

### <tooltip, bar, menu or model>

- Shot: ![](<file>.png)
- Run: <lab run id, when it came from a run>
- Shows: <what the game shows>
- Borrow: <what would make the page feel like the game>

## Data and assets

| Thing | Catalog has it | Where |
| --- | --- | --- |
| <icon, model, sound, or a field an entry needs> | <Yes, No, or what it takes> | <record path or field> |

## Patterns

1. <a way to show the thing, in one sentence>. Shown by: <entry titles>. Needs: <data or assets, and whether the catalog has them>.
```

Keep at least one entry under Ours and one under Game. For a Game entry without a screenshot or run, replace those lines with `- None: <what you checked>`. End with three to six structurally different patterns, not variations in colour or wording.

Run `bun scripts/check-comparison.mjs --board <board.md>` and fill every gap it reports before you finish.

Return the board's path and its patterns in at most ten lines.
