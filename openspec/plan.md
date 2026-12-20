# Plan

This roadmap lists what the compendium will build next, in order, and what each feature needs from other changes. Give each feature its own OpenSpec change when it is next or constrains work in progress. Keep requirements, tasks and design decisions in those changes.

## Current release · follow an item back to its source

Start with the Lionsmane Axe. Follow its price to Iuba, find out how to earn it and return to the same seller. Verify Tithes alongside Iuba. The [coverage tasks](changes/add-game-map/tasks.md#8-acquisition-paths) track the work.

1. Reproduce the published build separately from any Steam update. Record the build and depot with the evidence. Report ingredients and payments with no starting point, keeping item versions separate. Compare each affected item across builds.
2. Verify both guilds in the lab. Compare ordinary and achievement-board contracts, prerequisites, balances before and after, and what the merchant accepts. Distinguish the game's wording, extracted rules and observed behavior.
3. Derive a common explanation for the page, preview, search and directory. Keep a direct source distinct from a complete path. Preserve alternate sources, conditions, prices, fragments and reverse uses. Remove guesses where evidence is missing.
4. Test seasonal currencies, insect catching, Heart and the first Candyberry. Use Spark Plug to test alternate sources and Cryolite Bloom to check omitted routes even when the item already has a source.
5. Review the item design privately against those journeys. Keep comparison 142 as research. Test the two bounty notes, The Embersnap and Iron Ore for identity, conflicting figures and long tables. Compare sibling pages at 390, 768, 1024 and 1440 pixels, with keyboard, touch and enlarged text. Record the selected design and its commit once.

Before release, run fixture CI and real-data publication checks, compare the affected routes and reverse links, and verify a filtered return journey. Measure cold load, first preview and repeated filtering separately. Keep the prior build available for rollback.

## After acquisition

1. Investigate unresolved enemy drops, dialogue and shop requirements in [game coverage](changes/add-game-map/tasks.md). Continue the work on mounts. Add search destinations for people and quests, starting with Thomas Dornscheidt and The Dwarven Cache.
2. Publish [skill scaling](changes/add-skill-scaling/tasks.md) and share it with the planner. Verify a passive, a status-dependent skill and a weapon-dependent skill before expanding equipment support.
3. Publish [crafting rules](changes/add-crafting-reference/tasks.md) and the weapon builder, then add [Equipment and the Item Bar](changes/add-equipment-planner/tasks.md) to the planner.
4. Extend [cross-linking](changes/add-cross-linking/tasks.md), places and creatures. Show sites granting Blood Magic and Necromancy points. Publish Blacksmith stock and restock chances, and let readers remember city respect for prices.
5. Extend the quest pages to achievements, guild ranks and unlocks, settlement levels and income, town respect, crimes and bounties. Add a Console Commands page for verified syntax and IDs, including commands for kinds without detail pages. Link to it from relevant detail pages and keep quest stage commands behind a disclosure to avoid spoilers.
6. Build an interactive map from level placements. Link its markers to places, people, creatures and resources, and show skill books, note sheets and sites that grant discipline points.
7. Give mounts, companions, diseases, calendar events and the arena their own pages. Explain how vampirism grants Feed. Publish level rewards as item sources and show seasonal availability from the reader's date. Use those pages to add mount, companion and effect choices to the planner, including food, potions, stat crystals and vampirism.
8. Add mechanics guides and calculators for experience, armor, crafting quality, settlement income, farming, and attribute and discipline progression. Reuse the rules the reference and planner use.
9. Read game saves in the browser to show progress and start a planned character from the save.

## Later, without a place in the order

- A page per game update listing changed facts and linking the patch notes. Revisit the current-build scope before adding these pages.
- Visitor analytics. Decide what to collect and how when the work is scheduled.
- Per-build link previews. The planner's existing query format lets a server read the build without changing shared links. Decide whether to generate an image per build when choosing how to serve previews.
