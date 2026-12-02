## ADDED Requirements

### Requirement: Pages for the kinds readers meet
Creatures, places, people and merchants, quests, effects, containers, settlement buildings and recipes SHALL have pages, each listing what the catalog relates to it, so that every name an item or skill page shows leads somewhere. Effects SHALL cover debuffs on creatures, weapon enchantments and armor attunements. Each kind SHALL be compared with screenshots of its built pages on real data before it is published, and SHALL be published with its preview.

#### Scenario: A creature page
- **WHEN** creature pages are published
- **THEN** one page per creature name lists what it drops with each drop's own areas, where it appears and, once effect pages exist, the debuffs it can carry, and every item page that names the creature links to it

#### Scenario: A creature placed nowhere
- **WHEN** no level, spawner or event places a creature
- **THEN** its page says so once under its name, and its drop rows do not repeat it

#### Scenario: The order of a creature page
- **WHEN** a reader opens a creature page
- **THEN** the title and links to Where to Find It and Drops stand above the creature's picture on its backing, with every defence once as a tile beside the picture and the level controls along its foot. The sections Attacks, Behaviour, Counts For, Drops and Where to Find It follow, and the page has no Defences section.

#### Scenario: Combat stats at one level
- **WHEN** a reader enters their own level or steps the creature level on a creature page
- **THEN** the game's badge and bars under the picture show that level, max health and armor or guard, and the foot shows experience and gold per kill and the chance of meeting that creature level at the reader's level, such as 1,780 max health on the Armored Hill Troll at level 25.

#### Scenario: A creature preview
- **WHEN** a reader hovers a creature link
- **THEN** the preview shows a round head portrait beside its lowest encounter level and max health, its armor or guard when present and its attack count, never its drops. A creature without combat facts says where it lives.

#### Scenario: Reading a creature's reactions and behaviour
- **WHEN** a reader checks the defence tiles and Behaviour
- **THEN** each tile shows a pictogram, its label over its value and what qualifies the value under it, such as the knockdown moves that do and do not work. Behaviour starts with a short line for each defence of the creature's own, such as "Carries a shield.", with its full sentence in a hint on hover, focus and tap. Its other lines use two columns where they fit, with one sentence per fact a player would not assume, such as "Can run away.", "Never attacks you." and "Does not climb after you.", and no sentence for what nearly every creature does or lacks.

#### Scenario: Fighting a creature with a shield guard
- **WHEN** a reader checks Crypt Targe
- **THEN** the guard bar shows its guard, and the line "Carries a shield." in Behaviour explains in its hint that the shield is its guard, how hits and arrows drain it and when it refills, and advises aiming around the shield.

#### Scenario: Finding a drop or place
- **WHEN** a reader looks up Goblin Looter
- **THEN** drops use cards with the per-kill chance on the right and one line for where an item drops when locations differ. Where to Find It shows the first eight places alphabetically in one grid of cards, whether or not every place has a scene. "Show 23 More Places" adds the other 23 named places to the same grid without hiding the separate events.

#### Scenario: Finding which creature drops an item
- **WHEN** a reader looks up Goblin Fang
- **THEN** Dropped by has one compact row per creature source with its round portrait, name, lowest level, place and event counts when known, and per-kill chance. Its location count opens the named destinations.

#### Scenario: Revealing more item sources
- **WHEN** Dropped by or Only in the Game Files on an item page has more than ten rows
- **THEN** the section initially shows ten rows and one "Show N More" button whose count is the number of remaining rows. Activating it reveals all remaining rows in the same section.

#### Scenario: A place page
- **WHEN** place pages are published
- **THEN** one page per place opens with its scene in a band under the title, cut to at most 288 px high, where the catalog has one, then shows a section per kind of thing in it, such as people, creatures, resources and containers, each thing as one card with what it does there and the items it gives, then the items on the ground, the skills and spellsongs learned there and the calendar events that can happen there, and a finder narrows the cards to the things that give a chosen item

#### Scenario: A place preview
- **WHEN** a reader hovers a link to Drakthul Fjord
- **THEN** the preview shows the name, the fjord's scene across the card under it and the counts of what is there, such as "24 creatures". A place without a scene, or a link that already shows the scene such as a place card, shows the name and the counts alone.

#### Scenario: Calendar events at a place
- **WHEN** a place is an area the calendar names
- **THEN** its page lists every event that can happen there with how often a day brings it there, the game's text and a link to its entry on Calendar Events, and the catalog fails when a calendar area matches no place

#### Scenario: Cards in a section
- **WHEN** a section of a place page holds more cards than one line
- **THEN** cards fill upper rows first and wrap at up to four per row without widening cards in a partial row. Short cards sit two to a phone screen where they fit. A creature card pairs a round head portrait with the linked name, such as Goblin Bonker on Pine Forest camp.

#### Scenario: Divine Bond
- **WHEN** effect pages are published
- **THEN** the Divine Favor row "Applies Divine Bond to creatures it hits" links Divine Bond to its page, which lists the ways to apply it and what creatures give when they die with it
