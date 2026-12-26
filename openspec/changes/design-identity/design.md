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
