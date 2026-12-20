## ADDED Requirements

### Requirement: Exact search destinations
Search SHALL put matching directory names, Character Planner or Planner, category titles and exact entity titles ahead of incidental text. It SHALL preserve distinct destinations, deduplicate identical URLs and keep prefix matching. Enter SHALL follow the selected query's result.

#### Scenario: An item and a part
- **WHEN** a reader enters Lionsmane Axe
- **THEN** the axe precedes Lionsmane Axe Head

#### Scenario: A directory and an incidental mention
- **WHEN** a reader searches for Places and presses Enter after results arrive
- **THEN** the Places directory opens

#### Scenario: The planner
- **WHEN** a reader enters Planner or Character Planner
- **THEN** the first result opens the character planner

### Requirement: Punctuation in names
Search SHALL rank exact spellings ahead of alternate spellings and both ahead of incidental text. Shared search and list name filters SHALL accept omitted apostrophes, hyphens replaced by spaces or removed, and words inside parentheses typed without the brackets. Distinct destinations SHALL retain their displayed names.

#### Scenario: An omitted apostrophe
- **WHEN** a player types Bandits Axe
- **THEN** Bandit's Axe precedes Bandit Axe Head

#### Scenario: Two spellings in the catalog
- **WHEN** a player types Blacksmiths Hammer
- **THEN** Blacksmiths Hammer appears before Blacksmith's Hammer and either item can be opened

#### Scenario: A qualifier in a hyphenated name
- **WHEN** a player types Jack O Lantern Helm Angry
- **THEN** the angry helm appears before incidental mentions and stays distinct from the happy helm
