---
name: page-design
description: Design or change a page, section, card, list or preview of The Bloodline Compendium. Use before writing site code for a visible change and when feedback reopens a design.
---

# Page design

Decide the design yourself, build it with real data, look at it and show the finished pages. Show options first only in the cases `skill://compare-options` names, such as a new form that many pages will follow. One rejected design is a reason to rethink the need behind it, not to draft more variants.

## Find out what the page needs

- Start from the player at the game: what they want to know or do here, and what they do next. Order the page by that.
- Survey everything the game holds about the kind, not the few fields you know. `bun scripts/census.mjs artifacts/<build>/records --descendants-of <class path>` lists every field and the functions that read it. Read a function with `nix develop -c python3 tools/script-view.py <package> [function]`, because a field's name does not establish what it does.
- Look at the same kind of page in Ancient Kingdoms, Afallon, Erenshor and Idle Raiders, whose URLs are in `site/src/lib/compendiums.ts`, and at strong wikis written by people. Their settled patterns and their rejected attempts save rounds here.
- Take up how the game itself shows the thing, such as its tooltip, icon or model. Use the [runtime-checks skill](../runtime-checks/SKILL.md) for renders and photographs before you design around their absence.

## Build it whole

- Cover every place players meet the kind: its page, its list, its preview, cards and rows on other pages, search, the home page and the menu. A section designed alone leaves the rest behind.
- Reuse the components in `site/src/lib/`. Two pages that show the same kind of thing use the same component.
- Give kinds that have a look a picture, and lists of facts a form that shows them, such as a chart, badge, icon or grouped table. A page of labels and values beside richer siblings reads as unfinished.
- Put what decides a player's next step first, rewards and requirements before a long walkthrough. Leave out a sentence or element nobody would act on, such as how the game rounds a number.
- Link every name that has a page.

## Look at it

Open the built pages with real data at 1440 and 390 pixels, on a short and a long example, and compare them with their siblings.

Judge the whole page first, zoomed out, because a page can be free of defects and still look restless. One strong picture opens it, with calm around it. Below that, things of one kind have one shape, and neighbouring sections don't each bring a treatment of their own. When everything is loud, remove sections, frames, captions and underlines instead of rearranging them.

Then fix what you see before anyone else does. These are the defects that kept coming back:

- Spacing that doesn't follow one system, a heading closer to the block above than to its own content, and text touching an edge.
- Early line breaks, short last lines, a lone card on the last row, ragged rows and empty cells.
- Numbers that aren't right-aligned, and missing values that don't follow their column.
- Tiny icons in large tiles, unused width on desktop and columns squeezed on phones.
- Two treatments for the same thing on neighbouring pages.

Before you commit a visible change, run `bun run --cwd site layout:check` against real data, as the [contributing guide](../../../CONTRIBUTING.md#review-real-data-locally) describes. CI checks only the invented fixtures, so nothing else catches a real name or list that breaks the layout.

Site-authored titles, headings, column headers and buttons use Title Case. Sentences and hints use sentence case.

A lasting decision goes into a comment beside the code it governs, with its reason, or into a test when a later change could break it unnoticed.
