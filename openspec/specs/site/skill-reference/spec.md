# site/skill-reference Specification

## Purpose
Shows disciplines, skills, passives and spellsongs to players the way the game's skill window presents them, with where each comes from.

## Requirements

### Requirement: Discipline pages read as tree windows
Each discipline SHALL show its skills, passives and spellsongs in the game's order. Skill and passive rows SHALL identify the level that unlocks them. On phones the panels SHALL stack with skills first.

#### Scenario: Finding a skill by level
- **WHEN** a reader opens Pyromancy
- **THEN** each row names its Pyromancy level and holds that level's skills as linked icons

#### Scenario: Passive in a row with a different label
- **WHEN** a passive requires a lower level than the row the skill window shows it in
- **THEN** the page lists it under the level it requires

### Requirement: Discipline list
The discipline list SHALL introduce the list and group its cards by the game's skill window categories. Each card SHALL show the discipline's icon, name and counts. A category link SHALL open that category in the list.

#### Scenario: Opening a category from a discipline
- **WHEN** a reader follows the category link on a discipline page
- **THEN** the discipline list opens with the matching category selected

### Requirement: Discipline facts
A discipline page SHALL state its category, explain how it levels or what level it checks, and say what its level unlocks and what points it grants where those rules apply. A known issue affecting the discipline SHALL appear in its Bugs section.

#### Scenario: Discipline with a defect
- **WHEN** a reader opens Blood Magic while its points defect is a known issue
- **THEN** the intro names the defect in place of a number of points per level, and the Bugs section lists it

### Requirement: Skill pages
Each skill SHALL have a page with its game card and facts, then every way to get it with its condition and cost, then the discipline row that holds it. A skill without a source SHALL state its status.

#### Scenario: Tree skill
- **WHEN** a reader opens a skill that a tree holds
- **THEN** the page names the discipline, the required level and the skill point it costs, linked to the discipline's row

#### Scenario: Skill the game does not offer
- **WHEN** a reader opens a skill that only an older tree holds
- **THEN** the page states that the game does not offer it and still shows its facts

### Requirement: Skill list
The site SHALL list every skill with filters for discipline, how to get it and availability, sorted by name or required level, with shareable address state. Skills without a source SHALL be hidden by default behind one counted reveal, and name search SHALL find them.

#### Scenario: Hidden skills
- **WHEN** a reader opens the skill list
- **THEN** skills without a source are left out and a counted action shows them

### Requirement: Passives and spellsongs on their discipline
Each passive and spellsong SHALL have a linkable anchor on its discipline page. Its preview SHALL show rank costs for a passive and tune, charges and experience for a spellsong.

#### Scenario: Link to a passive
- **WHEN** a reader follows a link to a passive
- **THEN** the discipline page opens at that passive with its tooltip facts visible

### Requirement: Skill and discipline preview facts
Skill and discipline links SHALL follow the [shared preview contract](../presentation/spec.md#requirement-entity-tooltips). A skill preview SHALL show its tooltip and first known way to get it, or its status if none is known. A discipline preview SHALL show its category and what it contains.

#### Scenario: Skill link
- **WHEN** a reader focuses a skill link in the list
- **THEN** its tooltip appears with the first way to learn it and any requirement for that way

### Requirement: Resource pages
Each gathering resource SHALL have a page listing its items and their chances, and where it appears with the average number of spots per visit. Where measured, the page SHALL show the required level, yield, experience, bonus chance by level and what happens to a used spot.

#### Scenario: A measured deposit
- **WHEN** a reader opens a deposit with measured harvests
- **THEN** they can find its possible drops, the mining level it requires, yield per spot, experience per hit and average deposits per visit by area

#### Scenario: A spot that can become different resources
- **WHEN** a spot can become one of several resources at random
- **THEN** its contribution to each resource's area average reflects that resource's chance, and the page explains that the spot can change between visits

### Requirement: Gathering rows on item pages
An item page SHALL name each resource it is gathered from in one row that links the resource page, with the chance per harvest, the level it needs and the number of areas.

#### Scenario: From an item to its resource
- **WHEN** a reader opens Chunk of Coal and follows Coal Deposit in its gathering row
- **THEN** the Coal Deposit page opens and lists Chunk of Coal by the same row
