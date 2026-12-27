# Design

## What players ask

Counted by keyword on December 26, 2026, in the game's Discord. A message can count for several topics.

| Topic | #questions (646 since September 2023) | #ingame-help (561 posts) | Questions in #general (278 since September 2026) |
| --- | --- | --- | --- |
| Disciplines, skills, spells and builds | 29% | 26% | 17% |
| Where a place, person or thing is | 10% | 32% | 10% |
| Quests and puzzles | 8% | 24% | 10% |
| Items and gear | 15% | 13% | 10% |
| Weapon crafting | 2% | 5% | 3% |

So the home page gives the disciplines a section of their own and shows Places and Quests larger than the other lists.

## One frame for all pages

On December 24 the Ardenfall Compendium had the same fault as our pages: every section looked different, so nothing stood out. It settled on parts that every page must use, described in `site/AGENTS.md` of that repository:

- One component knows where the columns begin and end, and one other holds every heading. A page has no columns, widths, cards or rows of its own.
- Things with a page and a picture are cards of one shape. Everything else is a row with its value at the right edge.
- A name on a card is plain. Only links in text and tables are underlined.
- One strong picture opens a page, with calm around it.
- A test opens one page of each kind and fails when a part begins or ends beside the lines of the frame.

Our pages share the opening, the section heading and the spacing tokens, but not this frame. Measured at 1440 pixels, sections stand 32 pixels apart with 24-pixel headings, where Ardenfall's stand 60 apart with 36-pixel headings. The place page shows the fault most: Elderglen has five kinds of framed boxes, and most of them hold rows of tiny icons.

Every page of one thing and every list uses these parts:

- `Figure` shows one thing with its picture, its name and at most one line: a person or creature in an arch, an item or resource as an icon tile, and a place, quest or event as a photograph. What needs a hint or a link of its own, such as a chance or a condition, stands under the figure's link. `Gallery` holds figures and alone knows how many stand on a line, and its lines begin and end at the edges of the page. `Section` holds every heading.
- `Table` is the only table outside the filterable lists. Its text begins and ends at the edges of the page. It alone paints a row, under the pointer, as the target of a link or as the item the page is about, and the paint reaches past the text by the shared inset.
- What has a picture is a figure, because a page of tables is calm but shows nothing of the game. A table holds what a reader compares line by line, such as prices, chances and attacks, or what has no picture, such as containers. Rows that name a person or creature start with their face.
- A place page lists only the items that no other page lists: what people have, what lies around and what containers hold. A creature's drops and a resource's yield stand on their own pages, and a person's page shows which quests start and end there without repeating their steps.
- A list opens with its title alone, because its entries are the pictures. Places and creatures open as galleries, and their table with the counts is one click away.

Two checks in `site/tests` hold this. `layout.ts` measures the room between text and the edge of whatever is painted behind it, also in the row under the pointer, because spacing tokens can each be valid and still add up to text at an edge. `presentation.e2e.ts` compares the edges of one page of every kind.
