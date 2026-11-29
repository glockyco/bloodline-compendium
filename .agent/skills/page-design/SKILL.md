---
name: page-design
description: Classify a visible change to The Bloodline Compendium before writing site code. Apply an approved design, compare choices within one or research and compare a new design. Use again when feedback reopens a design.
---

# Page design

Before starting, state the case, what it requires and the fact that decides it. For example: "Explore, research and options first: the site has no approved way to picture a creature." This makes the scope clear before work starts.

| Case | It holds when | What to do |
| --- | --- | --- |
| Apply | Nothing is left to choose. The request specifies the change, or a spec, an accepted comparison in `artifacts/design/process/trial/` or a shared component already settles it. This includes defects a sibling or shared component already handles, such as a lone tile on the last row. | Use the existing parts. No board or comparison. Follow the browser review in [AGENTS.md](../../../AGENTS.md) and commit. |
| Choose | The form is settled, but wording, order, count or a choice between forms the site already uses is open. "Make these sections look like they belong together" leaves that choice open. | Compare two or three options using existing forms. No board. |
| Explore | The site shows this kind of thing for the first time, such as a new kind of page, section, card, picture, chart or control, or feedback reopens the design. | Follow all four stages. The case stays Explore after the choice, so the built design needs the sign-off in stage 4 before deployment. |

Name the exact request or precedent for Apply. If any option needs a new form, use Explore. If two cases still fit a visible change, use the more thorough one. Work that continues a comparison keeps the comparison's case, so building and fixing the chosen option of an Explore comparison ends with its sign-off.

`compare-options` supplies the comparison rules. This skill adds the project's design evidence and review gates.

## Choose: one comparison

Wording alone uses `compare-options`, with no evidence file or design gate. For other choices, prepare screenshots as in stage 3 and write this short evidence file:

```markdown
# Evidence for <decision>

Case: Choose. <the settled way to show the thing, and where it was decided or is used>

## Player questions

- <what a player wants to know or do here, in their words>

## Options

- A: <the form it uses, with the path of the component or page that already has it, such as `site/src/lib/ui/CardGrid.svelte`>
- B: <the same>

## Earlier decisions

- <a decision in `openspec/` or an earlier comparison that applies, and what transfers>
```

Then follow stage 4.

## Explore: four stages

Work in order from board and data to brief to options to review. Site code for the design starts in stage 3, because building it sooner turns a choice into a request to approve finished work.

## 1. Board, census and pictures

Start `design-research` with the topic and player questions. It builds or extends the topic's [reference board](../../../.omp/agents/design-research.md). Read the board and open its screenshots when it returns.

While it works, start pictures for kinds that have a look, such as creatures, people, items and places. Use the [runtime-checks skill](../runtime-checks/SKILL.md) for renders. Wait for pictures so options are designed around them, not built as lists of facts. If the kind cannot have pictures, explain in the Inventory.

Survey the game data in parallel so the design starts from the whole kind, not a few familiar fields. The catalog producer names the ancestor class. Take and read its census:

```sh
bun scripts/census.mjs artifacts/<build>/records --descendants-of <class path> > artifacts/design/references/<topic>/census.md
```

Keep one census and one `data.md` per topic. Refresh the census after a game update. For non-class records such as dialogues, replace the census link with `No census: <reason>` and read ten records whole.

Write `data.md` beside the census:

```markdown
# Data: <topic>

[Census](census.md)

| A player learns | Census names | Known from | On the page |
| --- | --- | --- | --- |
| <such as how hard its melee hits> | <fields and functions, separated by commas> | <Read: a function, Seen: a lab run, or Name only> | <Yes, Later: a task, or No: a reason> |
```

- Give each census function and each field that a function reads a row. Group names that tell a player the same thing. Looks, sounds and animation share a `No` row. Include unread fields whose values matter to players, such as a family tag.
- Use `Read: <function>` after reading it with `nix develop -c python3 tools/script-view.py <package> [function]` and `Seen: <lab run>` after an observation. `Name only` cannot go on the page because names do not establish behaviour.
- Mark page content `Yes`. Use `Later: <task number>` for work the design does not depend on, linked by task number to the active change's `tasks.md`. Use `No: <reason>` for omissions a player would accept. Read or check everything a player question asks about now, including attacks, abilities and defences when relevant. Unread code does not justify an omission.

Run `bun scripts/check-comparison.mjs --data <data.md>` and fix every gap.

## 2. Brief

Write the evidence file `artifacts/design/process/trial/<number>-<topic>-evidence.md` with these sections, which `scripts/check-comparison.mjs` reads:

```markdown
# Evidence for <decision>

Case: Explore. <why nothing approved covers this, or the answer that rejected the last design>

## Player questions

- <what a player wants to know or do on this page, in their words>

## Board

[Board](../../references/<topic>/board.md)

## Data

[Data](../../references/<topic>/data.md)

## Inventory

| Pages of this kind show | Who shows it | Catalog has it | In this change |
| --- | --- | --- | --- |
| <a thing, such as a portrait> | <board entries> | <Yes, No, or what it takes> | <Yes, or No with the reason> |

## Surfaces

| Surface | On the site today | In this change |
| --- | --- | --- |
| <its list, its page, its preview, cards or rows on other pages, the home page or the menu> | <where and how it shows now, or Not shown> | <Yes, or No with the reason> |

## In the game

<How the game shows the thing, with a screenshot or a lab run. When it shows nothing of the kind, a line that starts "The game does not show this" with what you checked.>

## Options

- A: <what it borrows, naming board entries by their titles, and what it changes>
- B: <the same>

## Earlier decisions

- <a decision in `openspec/` or an earlier comparison that applies, and what transfers>
```

Inventory everything comparable pages show, even what the catalog lacks. Mark a fact `Yes` in both Inventory and `data.md` if comparable pages show it and the game holds it. Give a player-relevant reason for each Inventory omission and add missing data or assets to the active change's `tasks.md` so they are not lost.

List every surface players meet the kind on, including the home page and menu, so the design does not stop at the detail page.

## 3. Options

Draft two to four structurally different options yourself, each based on a board pattern. Compare forms such as a table, a calculator and a card of fixed figures, not changes to column count or colour.

Show the whole page and every changed surface in every option. Screenshots must include everything marked `Yes` in Data, Inventory and Surfaces, with pictures on every surface for kinds that have a look. A section designed alone leaves the rest without a place.

Build each option as a temporary component beside the page, such as `CreatureStats.option-a.svelte`, selected by `?option=a`. Shared catalog data may come first because facts do not depend on the choice. Implement previews and links as far as the screenshots need. Finish integrating the chosen design and add its tests and fixtures after the answer.

Use the same real data for each option on at least two contrasting pages, such as a short and a long one, at 1440 and 390 pixels and any additional width where the layout changes. Include hover screenshots of a new kind's preview at both widths.

## 4. Check, ask, build

Ask which option to use, not whether one built design should ship. Give each card at most two sentences of context, one line per option, screenshots and a one-sentence recommendation reason. Start each option and its screenshot rows with its letter. In a design comparison, keep references, earlier decisions, option checks and page defects in the evidence file and link it once. List what is `Later` in one line. A card should take about a minute to read.

1. Run `bun scripts/check-comparison.mjs <review file>` and fix every gap. Then give `comparison-check` only the review path, so the author cannot narrow the review. Fix its findings and repeat both checks.
2. Open the comparison with `plannotator annotate <review file>` and stop for the choice. The `--gate` flag is for finished work.
3. Finish the chosen option on every surface, delete the other option files and `?option=`, and follow the browser and sibling review in [AGENTS.md](../../../AGENTS.md). Fix the findings. If an Explore finding remains, ask about it in the sign-off and explain why it is open.
4. For Explore, open screenshots of every finished surface at 1440 and 390 pixels with `plannotator annotate --gate` and stop for sign-off. This approves finished work, so it needs no question card. Choose needs no second approval because it compares forms already in use.
5. Record the decision as `compare-options` describes and commit. Follow the Explore deployment rule in AGENTS.md even when deployment is already authorized.

## After a rejection

When feedback rejects the design or exposes missing content or surfaces, go back to stage 1 rather than patching it. Feedback about an uninspired design tests the board or Inventory. Missing information tests `data.md` and its omissions. Missing entry points test Surfaces. Turn the feedback into questions for the board and data file, quote it under Earlier decisions and explain how each new option answers it.

Keep choices the feedback accepted, such as a level picker when the rest of the page needs redesign. When feedback names only a defect in an otherwise accepted option, fix it and look for the same defect elsewhere on the page.
