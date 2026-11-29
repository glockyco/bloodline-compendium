# catalog/skills Specification

## Purpose
Publishes the game's disciplines, skills, passives and spellsongs with where each comes from, read from the records and checked against the running game.

## Requirements

### Requirement: Disciplines a player reaches
The catalog SHALL publish as disciplines the skill trees that the skill window's menus open, found through the code that opens them, with the category and order of their menu. A tree that no menu opens SHALL NOT be published, and SHALL NOT be listed by name anywhere in the catalog's code.

#### Scenario: Button name differs from its label
- **WHEN** the Magic menu's button named Biomancy reads "Arcane" and opens the Arcane tree
- **THEN** the catalog publishes one discipline for that tree under the label "Arcane"

#### Scenario: Older tree beside a live one
- **WHEN** a tree class exists that no menu opens
- **THEN** it has no discipline and its skills get sources only from what else teaches them

### Requirement: Trees as the game lays them out
Each discipline SHALL list its skill slots and its passives in the rows and order of the game's tree window, each row with the level its label shows. Each slot and passive SHALL carry its own required level, which decides when it unlocks. A slot or passive whose required level differs from its row's label SHALL appear in the maintainer report.

#### Scenario: Row with several skills
- **WHEN** a tree row holds four skills of discipline level 10
- **THEN** the discipline lists that row once with the four skills in the game's order

#### Scenario: Passive in a row of another level
- **WHEN** a passive that requires level 5 sits in the row labelled level 10
- **THEN** the discipline lists it in that row with its own required level of 5, and the maintainer report names it

### Requirement: Every skill the game defines
The catalog SHALL publish every skill class that the skills table or a live tree names, keyed by its class path. A class with several table rows SHALL take its facts from the row the game reads for it, and the other rows SHALL appear in the maintainer report. A table row without a class SHALL appear in the maintainer report and SHALL NOT be published.

#### Scenario: Tree skill without a table row
- **WHEN** a tree slot names a skill class with no table row
- **THEN** the skill is published with its tree source and its facts marked unknown

### Requirement: Where skills come from
Each skill SHALL list every evidenced way a player can learn it in normal play, with the requirements and costs for that way. An unreachable grant SHALL NOT count as a way to learn the skill. Cataloging SHALL fail when a scripted grant has not been reviewed or when the game code behind its review changes.

#### Scenario: Skill book outside the trees
- **WHEN** a placed skill book teaches a skill that no tree holds
- **THEN** the skill lists the book with the level it lies in

#### Scenario: Granting function changes
- **WHEN** a game update changes a function that grants a skill
- **THEN** cataloging fails and names the function until its text is reviewed again

### Requirement: Skills without a source say why
A skill without a source SHALL carry a status: the game does not offer it when only an older tree holds it, or it has no known source when nothing references it.

#### Scenario: Skill only in an older tree
- **WHEN** a skill appears in an older tree and nowhere else
- **THEN** its status says that the game does not offer it

### Requirement: Passives
Each passive SHALL appear in its discipline with the game's description, unlock requirement and rank costs. The cost shown for each rank SHALL match what unlocking it charges. A single-rank passive SHALL show only its one cost.

#### Scenario: Ranked passive
- **WHEN** a passive's cost rises with each rank
- **THEN** the listed costs follow the game's increase from the first rank through the last known rank

### Requirement: Spellsongs
Each spellsong SHALL be published with its name, description as game text, tune, charges and experience, keyed by its table row, with the placed objects that teach it as sources.

#### Scenario: Note sheet in a level
- **WHEN** a note sheet placed in a level names a spellsong
- **THEN** the spellsong lists that note sheet with the level

### Requirement: Proficiency points per level
Each discipline SHALL state the proficiency points a level grants from a shared rule that cites the game's functions and matches recorded lab results. A discipline whose grant the game makes depend on something else SHALL state that through its known issue instead of a number.

#### Scenario: Necromancy level
- **WHEN** Necromancy rises one level
- **THEN** the rule grants 2 Necromancy points

### Requirement: Records checked against the game
When a lab run of the build has read the skill trees, the catalog SHALL compare every slot and passive with what the game built and list each difference in the maintainer report. When a lab run has read skill tooltips, the catalog SHALL compare each tree skill's facts with its tooltip and list each difference without a known cause.

#### Scenario: Value differs from the built tree
- **WHEN** a passive's cost in the records differs from the cost the running game set on it
- **THEN** the maintainer report names the passive, the field and both values

### Requirement: Planner inputs
The catalog SHALL publish the data the planner needs to evaluate builds as one versioned payload separate from page documents, identifying its game build. Unknown values SHALL remain distinct from zero and from no limit.

#### Scenario: Unknown maximum rank
- **WHEN** a passive's maximum rank cannot be read
- **THEN** the payload marks it unknown and the planner allows no ranks beyond what is known
