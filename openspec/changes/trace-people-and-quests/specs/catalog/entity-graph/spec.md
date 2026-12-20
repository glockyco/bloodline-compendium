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
