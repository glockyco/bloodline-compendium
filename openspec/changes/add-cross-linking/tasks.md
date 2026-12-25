# Tasks

## 1. Link coverage check

- [x] 1.1 Count plain-text names per kind on the built pages of a real-data build, and verify the creature count matches the creatures item and skill pages show without a link (166)
- [x] 1.2 Check built pages for unlinked names with longest-first whole-phrase matching and skips for ambiguous names, and verify with `site/tests/link-coverage.test.js` that a row naming Golden Talon Wand Shaft as plain text is reported
- [ ] 1.3 Add `wanted:` link targets: the site renders them as text, the build lists them with their pages in `artifacts/link-coverage.json` and the catalog fails on a wanted name an entity now holds, and verify with Divine Bond on the Harvested from Kills rows. Rank the list by how many pages use each name, and include wanted names in the recorded counts so that they can only fall
- [ ] 1.5 Let conditions and triggers of a source carry typed links, as triggers on notes already do, and link The Flowing Sands in the sand fishing condition, Scriptkeeper in the symbol trigger and Thimble in the fairy trigger. These three account for most of the mentions that `coverage/link-coverage.json` rose by with build 27245304
- [x] 1.4 Record today's counts in `coverage/link-coverage.json`, make real-data builds fail on a rise, naming the new names, and on an unlowered fall, describe the record in the README, and verify both failures against the recorded counts

## 2. Previews and link style

- [x] 2.1 Fail publication for a kind with pages or hosted entries that `previewKinds` lacks, and verify with `site/tests/publication.test.js`
- [x] 2.2 Compare and build previews for resources, professions and mechanics, with hover screenshots at 1440 and 390, and verify the gate passes
- [x] 2.3 Compare and build one style for entity names, underlined in the link colour with or without an icon, add the style rule to `site/tests/layout.ts`, and verify the layout check passes on the real-data review pages
- [x] 2.4 Check names that should link and previews when reviewing a page
- [x] 2.5 Add the `page-design` skill. The comparison gate that came with it was removed, because it put more than a hundred reviews on the project without better pages

## 3. Creatures

- [x] 3.1 Compare and build creature pages with drops, each with its areas, places, spawn conditions and their preview, and verify every creature reference on item pages links and the creature count in the recorded file drops to zero. The debuffs a creature can carry move to 5.2, because effects have no pages yet
- [ ] 3.2 Read and check in the lab what a creature's health, armor, resistances and experience on kill do, check the creature-level draw and its caps at several character levels, compare how creature pages and their previews show the checked facts, and make the preview describe the creature by them instead of where it lives. Damage moves to 3.3, because a creature's attacks use different values
- [ ] 3.3 Read which of a creature's attacks use Damage, DamageMelee or fixed values, check its hits on the character in the lab with how often each lands and which draw a warning on the ground, and compare how creature pages show them Done: the damage of ordinary hits. Left: how often hits land and which draw a warning.
- [ ] 3.4 Capture verified creature portraits from the lab, retain appearance variants by their creature name and encounter, and compare portraits on creature pages and their linked lists and previews Done except the Crow, whose skeleton has no resting pose yet.
- [ ] 3.5 Verify which same-name creatures differ in combat stats, where the differences occur and which have defined respawn times, aggro ranges, chase speeds and search times, and compare how to distinguish them without exposing class names
- [ ] 3.6 Check in the lab whether a creature that spots the player alerts others near it and from how far, whether creatures with bandit and goblin tags fight each other, which creatures carry a family tag that does not fit them, such as undead with the goblin tag, so that a page can name a creature's family, whether natural spawns are ever named champions, which creatures Whisper of the Wild can tame, whether Deer, Pig and Camel can be tamed through the deer challenge and what it gives, and whether crit spots appear on creatures whose skeleton lacks the default sockets, then add what holds to creature pages. For the crit spots, the portrait capture already reads each live creature's Available Crit Sockets and finds a head socket on the Wolf and the Bear (`critSpots` in `renders/creatures/index.json`), which a fight against them must confirm before the pages change Unknown
- [ ] 3.7 Add to creature pages which regional assignment a kill counts for, whether killing a city guard adds bounty, and what story encounters such as the Demon of Grief and Roanan do, after checking each in the lab
- [x] 3.8 Capture a picture of every place and world map event in the lab, as `artifacts/design/references/creature-pages/readings/place-shots.md` describes for the first six, and publish them with the catalog, so place cards, creature pages and the home page show no empty frames
- [ ] 3.9 Write verified mechanics pages for creature level scaling, crit spots, armor and guard, magic resistances and weaknesses, parries and disarms, and how experience and gold per kill are calculated, and link creature pages to them instead of repeating the rules on every creature. Settle with a run what a crit spot hit deals, which the game's tutorial states as "x3 weapon damage" and the code as twice the damage, four times with a rapier. Check whether a leg crit knocks down a creature that nothing else knocks down, because the Crit Spots hint says "a leg knock it down" on Armored Hill Troll, Demon of Grief, The Copper King and Deathknight, whose Knockdown reads "No". The crit spot page is where a figure with the places a spot can appear and what a hit on each region does belongs, which comparison 131 kept off creature pages
- [x] 3.10 Keep Ashbinder's separate potion rolls and count each item once. Check The Grimclaw's level-100 health on the placed actor and match the game's precision in the catalog.
- [x] 3.11 Rebuild the top of the creature page, everything above Attacks, as the hero that `artifacts/design/process/trial/130-creature-top.md` and `131-creature-top.md` chose: the whole header on the picture's backing, the picture in the middle without marks and with the game's badge and bars under it, every defence once as a tile with its label over its value and what qualifies it under, experience and gold along the foot with the level controls, and no Defences section. A creature's own defences stand at the head of Behaviour as short lines with their pictograms, such as "Carries a shield." and "Deals half damage once disarmed.", each with its full sentence and paragraph in a hint on hover, focus and tap, as `136-creature-own-lines.md` chose. Move these short lines from `ownLine` in `site/src/lib/creatures/top.option.svelte.ts` into `src/Bloodline/Content/creature-moves.json` beside the sentences they shorten. Behaviour has no lines for what a creature lacks, as the design explains under creature behaviour lines, and the section keeps the name Behaviour. The chosen page runs under `?option=a`. Settle the new strings in a wording comparison first. Delete the `*.option*` files in `site/src/lib/creatures/` and the option switch in `CreaturePage.svelte`, update the fixtures and `site/tests/reference.e2e.ts`, and pass the page-design sign-off
- [x] 3.12 Write the labels of a creature's own defences in `src/Bloodline/Content/creature-moves.json` in title case, such as "Armor Pieces" and "Disarmed Swings", as the shared rows "Crit Spots" and "Disarmed by a Parry" are written. In the same file, give every defence sentence one order, what to do and then why, and fix what `artifacts/design/process/trial/134-creature-own-defences-evidence.md` lists under Existing defects: Goblin Soldier's "Break its shield separately." says neither from what nor why, Deathknight's "dispel it" names the shield after "it", the Hallowed Bellkeeper's lanterns leave out the 500 damage a broken one deals, "Helmet breaks at 400 armor" reads as after 400 damage and "Aim for the mushroom" does not say where it is, which 3.15 settles
- [x] 3.13 Compare new forms for the sections under the creature hero, Attacks first, then Behaviour and Counts For, which the answer to comparison 130 called the weakest parts of the page once the hero stood above them. Counts For lists quests as plain rows until 7.1 gives quests pages and cards
- [ ] 3.14 Compare whether item pages, weapons first, take the creature hero's form, with the picture in the middle and the item's figures beside it, and settle one backing for pictures across kinds, because the creature hero stands on the portrait backing and an item's picture on the panel colour
- [ ] 3.15 Find in the lab where the Forest Golem's mushroom weak spot sits, which its records place without naming the bone it hangs from, and say where in its sentence in `src/Bloodline/Content/creature-moves.json`
- [ ] 3.16 Reword the shield damage bug that `KnownIssues.WeaponDamageNote` writes, "Half-color Kite Shield deals no damage.", so it says an ordinary attack deals none, because the same page shows its Shield Charge Damage of 15 per contact

## 4. Places

- [x] 4.1 Compare and build place pages with the creatures, containers, pickups, merchants and people each place holds, and their preview, and lower the recorded place count to zero
- [ ] 4.2 Read which terrain tag opens which camp map, and list on each camp place the world map events that lead there with their chances
- [ ] 4.3 List on place pages the creatures placed there that give no item, from the spawn sites, with task 3.2's stats
- [ ] 4.4 Read services and crafting stations by place, such as stables, workbenches and cooking fires, and show them on place pages whether or not they give items
- [ ] 4.5 Read the transitions between levels and list each place's connected places
- [ ] 4.6 Extract actor positions and compare a map figure for place pages
- [ ] 4.7 Rebalance the overview tiles of place pages at widths where fewer columns fit than `balancedColumns` chose, where five tiles now wrap to two, two and one, and verify with a rendered five-tile case in `site/tests/presentation.e2e.ts`. At 768 px on Drakthul Fjord, "1 fishing spot" breaks onto two lines and "17 containers" touches its tile's edge, and a lone tile such as Arema Sewers' "1 person" fills a quarter of the row with a nearly invisible icon
- [x] 4.8 Compare and build the place's picture in the previews of place links and at the top of place pages, in `artifacts/design/process/trial/132-place-pictures.md`, whose options run under `?card=top` or `side` and `?scene=banner` or `beside`, and the same for world map events where they have previews and pages. Today only place cards show it
- [ ] 4.9 Read whether the game gives a place a level band, a type such as camp or city, a discovery reward or a description, and add to place pages what it does, as comparable place pages show them beside the picture, and a level band or type to the Places list's columns and filters
- [x] 4.10 Compare the Places list with more columns, such as what each section of a place page holds, and a gallery with each place's scene, as the creature list shows its portraits, against today's table, with the location overview of the Ancient Kingdoms compendium on the board. The chosen view, here and on the creature list, stays chosen on the next visit
- [ ] 4.11 Capture the place scenes at twice today's 1600 by 900 in `tools/runtime/lab.mjs` and `tools/runtime/scene-renders.mjs`, because the band at the top of a place page enlarges them about 1.4 times on a high-resolution screen at 1440 px, where they look soft
- [ ] 4.12 Give the home page's place cards a line of what each place holds under its name, as the Places gallery does with `DestinationCard`'s facts, since every other home shelf has a second line

## 5. Effects

- [ ] 5.1 Read the creature debuffs, weapon enchantments and armor attunements and how each is applied, and record the readings with their citations in the effects topic's `data.md`, as the page-design skill describes. This includes the debuffs a creature can carry, such as Divine Bond and Soulsap, which `add-game-map` 4.3 handed over
- [ ] 5.2 Compare and build effect pages and their preview, replace the `wanted:` marks for Divine Bond, Soulsap, Arcane Enchantment and Arcane Pulse with links, verify the Harvested from Kills rows link them, and add to a creature's Defences which status effects it shrugs off. An effect page lists every way to apply the effect and what creatures give when they die with it. A creature page lists the debuffs that creature can carry

## 6. People and merchants

- [ ] 6.1 Compare and build pages for people and merchants with what they sell, give and say, and their preview, and lower both recorded counts to zero Done: 28 people with written profiles.

## 7. Quests

- [ ] 7.1 Compare and build quest pages with their stages, rewards and givers, and their preview, and lower the recorded quest count to zero Done: 43 quests with written steps.

## 8. Containers and settlement buildings

- [ ] 8.1 Compare and build container pages with their loot and places, and their preview, and lower the recorded container count to zero
- [ ] 8.2 Compare and build settlement building pages with what they deliver and cost, and their preview, and lower the recorded building count to zero

## 9. Recipes and pickup spots

- [ ] 9.1 Compare recipes as pages of their own against anchored entries on the pages of what they make, build the chosen one with its preview, and lower the recorded recipe count to zero
- [ ] 9.2 Compare how pickup spots link, as entries on place pages or as map positions, build it, and lower the recorded pickup count to zero
- [ ] 9.3 Compare and build pages for the gathering skills Mining, Woodcutting, Foraging and Fishing, which conditions such as "Requires Mining level 10" name as plain text without an entity, with their levels and resources, and their preview, and link those conditions

## 10. Integration

- [ ] 10.1 Rebuild real data, run every check, review changed pages at 1440, 768 and 390 px, and record the review in the commit bodies
