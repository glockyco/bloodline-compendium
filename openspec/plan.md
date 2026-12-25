# Plan

This roadmap covers the whole compendium and sets the order of work. Tasks and design decisions belong in the linked OpenSpec changes. Give a feature its own change when it is next or constrains work in progress.

Release each step when it is done. Players should not wait for the whole list.

## 1. Make what we have current and right

- Move to the installed game build with the [update checklist](../README.md#after-a-game-update).
- Correct the facts the audits found wrong and publish the missing ways to get items, as [add-game-map](changes/add-game-map/tasks.md) sections 3, 6 and 8 list them.
- Measure the ordinary hits of creatures whose damage reads as unknown, in [add-cross-linking](changes/add-cross-linking/tasks.md) 3.2 and 3.3.
- Release this together with the quest guides and profiles that are already built.

## 2. Give everything a page

Generate basic pages from the game's data. Written steps and photos go on top of the generated facts.

- Move guide text out of the catalog's code first, because a page per quest cannot be written there.
- [Quests, merchants and named characters](changes/trace-people-and-quests/tasks.md).
- Mounts, companions and achievements.
- [Settlement buildings, containers and recipes](changes/add-cross-linking/tasks.md).
- Test [search](changes/improve-discovery/tasks.md) for each new kind with the words in [player questions](player-questions.md), and link both ways between a page and what it names.

## 3. Explain the systems

Check each rule in the running game before publishing it.

1. Armorsmithing, rune attunement and enchanting, then weapon and wand assembly, cooking and potions, in [add-crafting-reference](changes/add-crafting-reference/tasks.md).
2. Vampirism and the other diseases.
3. Taming, mounts and companions.
4. Crime, bounties, stealth, pickpocketing and lockpicking.
5. The Stronghold.
6. The arena, guild ranks and town respect.
7. Death, armor and falls, sleep, storage and travel.

[add-game-map](changes/add-game-map/tasks.md) section 6 lists the findings behind these topics.

## 4. Help players decide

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
- A new form for the weapon page, whose comparison 142 is on hold.
