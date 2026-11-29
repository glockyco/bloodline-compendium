# site/known-issues Specification

## Purpose
Defines how reproduced defects in the game itself are recorded, shown to readers where they meet them, and prepared for the game's developer.

## Requirements

### Requirement: Issue registry
Reproduced game defects SHALL live in one typed registry. Each entry SHALL state the effect on players, any workaround, steps a player can follow without mods, expected and observed behaviour, the cause with code citations, which parts were observed and which derived, the builds it was confirmed on, and its report status. A page note or check SHALL fail to build when it names an entry that does not exist.

#### Scenario: Removed entry
- **WHEN** an entry is removed but a page note still names it
- **THEN** the build fails and names the note

### Requirement: Notes where readers meet the issue
Pages showing a value or rule an issue affects SHALL show one note in a shared style, with the issue's summary and a link to its entry.

#### Scenario: Affected item
- **WHEN** a reader opens an item whose tooltip shows a value the game does not apply
- **THEN** the page states the applied value and notes the issue with a link

### Requirement: Known Issues page
Known Issues SHALL list every registered issue and start with links to their entries. Each entry SHALL present its player effect, any workaround and affected items before separate, initially collapsed sections for reproduction steps and developer details. The page SHALL be linked from About and the footer and included in search and the sitemap.

#### Scenario: Opening an entry from the index
- **WHEN** a reader chooses an issue from the list at the top of the page
- **THEN** the link reaches its player effect and any workaround or affected items without opening the disclosures

### Requirement: Titles and summaries distinguish outcomes
Issue headings and index labels SHALL match and use Title Case. They SHALL name the failing action when a later action restores the effect and distinguish different outcomes or affected groups. Summaries SHALL give separate groups their own lines with sentence-case labels, keeping a group together across places.

#### Scenario: Potions with different outcomes
- **WHEN** an issue covers potions that do nothing and potions that have the wrong effect
- **THEN** the heading distinguishes the outcomes and the summary lists each group under its own label

### Requirement: Reproduction steps pair action and result
Each numbered step SHALL show the player action first and its result on a separate line within that step.

#### Scenario: Checking armor after equipping guards
- **WHEN** a reader expands the steps for the knee guards issue
- **THEN** the step that equips the guards shows what to check on the next line before the following step

### Requirement: Recheck after each update
After a game update, every entry SHALL be rechecked. Entries that no longer reproduce SHALL be removed with their notes, and entries that still reproduce SHALL record the new build.

#### Scenario: Fixed by a patch
- **WHEN** a build fixes a recorded defect
- **THEN** the entry and its notes are removed in the update
