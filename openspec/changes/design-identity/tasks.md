# Tasks

## 1. Direction

- [x] 1.1 Build the pages of weapon parts and materials and have them approved. They open with a small picture beside the name, figures and description, and continue without boxes or a summary, because a summary of a few sources reads as the full list
- [x] 1.2 Give weapons, armor, food and the other items this structure, with one comparison for parts, gear and healing food
- [x] 1.3 Settle one frame for every kind of page before another kind is rebuilt: the same edges, the same form of opening, the same order of a reader's questions, and one form each for facts, sources, tables, people and places. Draft it on five unlike pages (a sword, a creature, a place, a person and a skill) and have them approved side by side on one sheet, because pages that were each approved alone did not add up to one site in the Ardenfall Compendium
- [x] 1.4 Build the frame as shared components, remove the layouts it replaces (`.detail-layout`, `.text-layout`, `.item-side`), and let a browser test measure that the edges of all kinds line up
- [x] 1.5 Shorten the footer, which fills up to a third of a short page

- [x] 1.6 Open every kind of page with a scene from the game across the window, and stand what is cut out of its surroundings in a pointed arch before it (`site/src/lib/entity/Lead.svelte`, `site/src/lib/ui/Arch.svelte`), because a thin or dark thing vanishes on a photo. The built pages were approved in sign-off 148
- [x] 1.7 Photograph places at eye level. Only the Dwarven Tradingpost keeps its overview from above, because it has no open ground to stand on
- [ ] 1.8 Give the disciplines without a classroom photo a scene of their own, and show spells as they look when cast

- [ ] 1.9 Take the portraits of Thimble, whom `people-portrait-sweep.mjs` now turns to the camera, and of the five people who do not stand in their level on a new save: Rostam, Orlen, Itzel Delgado, the Hallowed Eve Merchant and the Harvest Keeper

## 2. Every kind of page

Judge each kind on the sheet with all the others, at 1440 and 390 pixels, never alone.

- [x] 2.1 Resources and skills, which are the weakest kinds: show a picture or the skill's icon, what it does and where to go first
- [x] 2.2 Places, creatures, people, quests, disciplines, professions and mechanics
- [x] 2.3 The home page: every list once, as six figures in arches and two photographs, and the disciplines as a section
- [x] 2.4 Open long lists in steps of 100 rows, because the item list was 102,000 pixels tall and its end out of reach
- [x] 2.6 Lists: show people, creatures and places by their picture and group quests by town with follow-ups in order
- [x] 2.5 Show weapon parts by their own render in lists and recipes, because the game's 773 parts share 13 icons
- [ ] 2.7 Show the picture of a person, creature, place or item wherever a row names it. People and creatures in the sources of an item have their face. Places and containers in rows do not have a picture yet
- [x] 2.8 Give all pages one frame, as [design.md](design.md#one-frame-for-all-pages) describes, and test its edges. The built creature, item and person pages and the lists of creatures and places were approved in sign-off 152

## 3. Details the audit named

- [x] 3.1 Shorten long pages on phones. Figures brought Wolfden Priory from 17,000 to 7,400 pixels, and recipe rows without labels brought Weaponsmithing from 21,600 to about 15,500
- [x] 3.2 Link the planner from the home page, the footer and the discipline pages
- [x] 3.3 Retake tight, dark or aerial photos
- [ ] 3.4 Serve the logos of the other compendiums from the site itself
