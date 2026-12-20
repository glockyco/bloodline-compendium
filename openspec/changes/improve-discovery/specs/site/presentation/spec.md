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
