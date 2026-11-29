# Plan

This roadmap lists what the compendium will build next, in order, and what each feature needs from other changes. Give each feature its own OpenSpec change when it is next or constrains work in progress. Keep requirements, tasks and design decisions in those changes.

## Order

1. Extend coverage of how things enter the world and how players obtain them. See [add-game-map](changes/add-game-map/tasks.md), which also starts the work on mounts.
2. Publish skill scaling and use it in the planner. See [add-skill-scaling](changes/add-skill-scaling/tasks.md). Weapon-dependent results need the Equipment section.
3. Publish shared crafting rules and the weapon builder, then add Equipment and the Item Bar to the planner. See [add-crafting-reference](changes/add-crafting-reference/tasks.md) and [add-equipment-planner](changes/add-equipment-planner/tasks.md).
4. Extend place and creature pages and add linked pages for other kinds. See [add-cross-linking](changes/add-cross-linking/tasks.md) for the order of those kinds. Show sites that grant Blood Magic and Necromancy points on place pages. Publish the settlement Blacksmith's stock pool and chances per restock, and let readers set and remember their city respect for price calculations.
5. Extend the quest pages to achievements, guild ranks and unlocks, settlement levels and income, town respect, crimes and bounties. Add a Console Commands page for verified syntax and IDs, including commands for kinds without detail pages. Link to it from relevant detail pages and keep quest stage commands behind a disclosure to avoid spoilers.
6. Build an interactive map from level placements. Link its markers to places, people, creatures and resources, and show skill books, note sheets and sites that grant discipline points.
7. Give mounts, companions, diseases, calendar events and the arena their own pages. Explain how vampirism grants Feed. Publish level rewards as item sources and show seasonal availability from the reader's date. Use those pages to add mount, companion and effect choices to the planner, including food, potions, stat crystals and vampirism.
8. Add mechanics guides and calculators for experience, armor, crafting quality, settlement income, farming, and attribute and discipline progression. Reuse the rules the reference and planner use.
9. Read game saves in the browser to show progress and start a planned character from the save.

## Later, without a place in the order

- A page per game update listing changed facts and linking the patch notes. Revisit the current-build scope before adding these pages.
- Visitor analytics. Decide what to collect and how when the work is scheduled.
- Per-build link previews. The planner's existing query format lets a server read the build without changing shared links. Decide whether to generate an image per build when choosing how to serve previews.
