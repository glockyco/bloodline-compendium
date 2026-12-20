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

### Requirement: Search for a task or contact
The built search SHALL offer reviewed activities in playing order and keep literal titles ahead of aliases. Only a published destination may own a search suggestion.

#### Scenario: Joining the Company
- **WHEN** a player asks how to join the thieves guild
- **THEN** the first three results are An "Honest" Mistake, Five Fingers and Vouched For, each with a short action cue
- **AND** an exact search for a quest title retains the usual contacts and place

#### Scenario: An intermediate contact
- **WHEN** a reader searches for a reviewed contact at a particular step
- **THEN** the result leads to that step and includes its location
- **AND** the same article without the step does not appear again from full text

#### Scenario: A search resource fails
- **WHEN** the full-text module fails
- **THEN** a known title or activity can still open its destination
- **AND** if only the title bucket fails the reader can still use full text
