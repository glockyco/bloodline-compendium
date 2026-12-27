# Plan

This roadmap covers the whole compendium and sets the order of work. Tasks and design decisions belong in the linked OpenSpec changes. Give a feature its own change when it is next or constrains work in progress.

Release each step when it is done. Players should not wait for the whole list.

## 1. Make the base hold more pages

The December audits found what breaks or misleads first when pages for people, merchants and quests are added. [strengthen-base](changes/strengthen-base/tasks.md) lists it in order.

- Keep a deployment from leaving visitors with missing scripts.
- Carry links to people and quests only on the pages that use them. Every page carries all of them today, and about 56 more people would fail the build's size limit.
- Read conversations, shops, gifts and quest starts through one model.
- Give a person one identity and move guide text out of the code.

## 2. Give the site a look of its own

A look as distinct and polished as the Ardenfall Compendium's that comes from The Bloodline. [design-identity](changes/design-identity/tasks.md) starts with the item page, because two thirds of all pages are items, and then gives every kind of page its own opening.

## 3. Give everything a page

Generate basic pages from the game's data. Written steps and photos go on top of the generated facts. What players ask for most comes first.

1. [Merchants, named characters and quests](changes/trace-people-and-quests/tasks.md), with the tested console commands that free a stuck quest.
2. Checklists for things players collect, such as the ten ravens of The Glennheim Hills, the Herald strongholds, the bard songs, the weapon enchantments and the unique weapons, with where each one is.
3. Help with puzzles and locked doors in three steps: a view of the place, a hint, then the solution.
4. The items that still have no known source, starting with the travelling merchant's stock, in [add-game-map](changes/add-game-map/tasks.md) 3.6 and 3.10.
5. Mounts, companions and achievements.
6. [Settlement buildings, containers and recipes](changes/add-cross-linking/tasks.md). Recipes get a list of their own, because the item list is near its size limit.

Test [search](changes/improve-discovery/tasks.md) for each new kind with the words in [player questions](player-questions.md), and link both ways between a page and what it names.

## 4. Explain the systems

Check each rule in the running game before publishing it. [add-game-map](changes/add-game-map/tasks.md) section 6 lists the findings behind these topics.

1. Rune attunement and enchanting, then armorsmithing, weapon and wand assembly, in [add-crafting-reference](changes/add-crafting-reference/tasks.md).
2. Alchemist's Insight, cooking and potions.
3. Taming, mounts and companions.
4. Vampirism and the other diseases, with what cures them.
5. Crit spots, stamina, death, falls, sleep, storage and travel.
6. Crime, bounties, stealth, pickpocketing and lockpicking.
7. Joining guilds and what each rank unlocks, the arena and town respect.
8. The Stronghold.

## 5. Help players decide

- [Skill damage and mana cost](changes/add-skill-scaling/tasks.md) on skill pages and in the planner.
- A weapon builder, then [equipment and the Item Bar](changes/add-equipment-planner/tasks.md) in the planner.
- Material totals for crafting.
- Local maps. Test one village map against written directions on a phone before making more. When a map is published, the home page's two buttons become Open the Map and Browse Items.

## Alongside

- Full quest guides with photos, one town at a time, starting with the rest of Elderglen and the Stronghold. Leave the desert kingdom until the developer has finished filling it in.
- Keep the [player journeys](changes/improve-discovery/proposal.md#player-journeys-on-24464547) working as regression checks.

## Later, without a place in the order

- A page per game update listing changed facts and linking the patch notes. Revisit the current-build scope before adding these pages.
- Visitor analytics. Decide what to collect and how when the work is scheduled.
- Per-build link previews. The planner's existing query format lets a server read the build without changing shared links.
