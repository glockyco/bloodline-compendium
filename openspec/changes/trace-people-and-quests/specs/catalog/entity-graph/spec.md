## ADDED Requirements

### Requirement: Placed speakers and quest evidence
The catalog SHALL retain placement identity, effective dialogue and named place for speakers. It SHALL distinguish quest rows by key and record start and finish events only on linked paths from the dialogue root. This evidence SHALL stay private until availability, conditions and outcomes have been checked.

#### Scenario: An actor overrides a class conversation
- **WHEN** a placed character overrides a shared class's name and dialogue
- **THEN** the placement names that character and its own conversation

#### Scenario: A disconnected event
- **WHEN** a quest event belongs only to a disconnected dialogue line
- **THEN** it contributes no start or finish evidence

#### Scenario: Duplicate titles
- **WHEN** two stages have the same title
- **THEN** their objectives and configured rewards remain attached to their own row keys

### Requirement: Reviewed guide destinations
The site SHALL publish reviewed people and quests as discoverable destinations with previews. Existing references SHALL resolve by role and key. Unreviewed sources SHALL remain readable without a destination. Shop prices SHALL follow the same rules as on item pages.

#### Scenario: An approved merchant and a namesake
- **WHEN** only one merchant with a given display name has a profile
- **THEN** only references to that merchant's key link to the profile

#### Scenario: A quest pays in stages
- **WHEN** completion, later dialogue and an optional choice have different outcomes
- **THEN** the walkthrough distinguishes the outcomes and labels configured experience separately

#### Scenario: A payment uses an item as currency
- **WHEN** a reader follows an offer from a character to a product or currency
- **THEN** the page focuses that specific payment and its seller links back to the profile

#### Scenario: An assignment supplies its own ingredients
- **WHEN** a verified conversation supplies ingredients for a crafting lesson
- **THEN** the guide shows the dialogue quantities and tested preparations, and the item pages identify a supplied ingredient

#### Scenario: A speaker offers a second job
- **WHEN** one reviewed quest leads into another
- **THEN** each quest links to the other by identity and both appear on the same profile
