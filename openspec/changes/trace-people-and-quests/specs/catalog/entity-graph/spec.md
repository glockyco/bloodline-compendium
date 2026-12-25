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

#### Scenario: Another character accepts the hand-in
- **WHEN** a reviewed quest has different start and finish contacts
- **THEN** the catalog checks their dialogue events independently and both profiles name their role
- **AND** the guide shows Start and Finish below Rewards, links each contact and does not send the player back to the giver

#### Scenario: The player postpones an invitation
- **WHEN** the player can defer and return to accept
- **THEN** the guide distinguishes the open quest from the choice that completes it

#### Scenario: A reviewed landmark helps identify a contact
- **WHEN** a profile or quest uses a landmark photograph
- **THEN** the source is a same-build HUD-free capture at the reviewed placement and the reader can open the full image
- **AND** a missing photograph leaves the text directions usable

#### Scenario: An objective photograph shows a quest interaction
- **WHEN** a quest uses a container, harvestable or other objective instead of a speaker for its photograph
- **THEN** the reviewed level and actor must match the destination and the selected subject must match the live and recorded quest, a required material from its loot, or a separately reviewed interaction placement

#### Scenario: An entrance is hard to distinguish from nearby doors
- **WHEN** a reviewed approach precedes the target
- **THEN** the walkthrough gives directions in a separate numbered step before the interaction
- **AND** each optional photograph must independently match the intended quest and destination
- **AND** a missing photograph leaves the text and step order intact

#### Scenario: Several jobs follow the same invitation
- **WHEN** more than one reviewed job follows a quest
- **THEN** the hand-in lists them as choices and preserves the individual links

#### Scenario: Successive rows share a quest title
- **WHEN** a reviewed sequence of stages belongs to one job
- **THEN** each stage key resolves to the same guide and contributes its configured rewards once
- **AND** objectives in the same stage retain their own directions, destinations and optional photos
- **AND** an unrelated row with an identical title is not merged by title

#### Scenario: A person helps in the middle of a job
- **WHEN** a reviewed step names a contact
- **THEN** the guide uses that person's placed identity at the destination without inferring a profile, shop, start or completion
- **AND** private coverage separates the step from profiles and unresolved placements

### Requirement: First assignments have a verified contact

The publication graph SHALL distinguish an opening assignment from a complete route. Each first assignment SHALL resolve one reviewed placement, its starting dialogue event, a named stage and its objective count, with a link back to admission.

#### Scenario: A player searches for a lesson

- **WHEN** a player searches for an opening assignment with no complete route
- **THEN** the result leads to that teacher’s assignment section
- **AND** the site does not advertise an unverified reward, hand-in or walkthrough

#### Scenario: A conversation invokes a gift repeatedly

- **WHEN** one unpaid line invokes equal grants of the same item multiple times
- **THEN** the source counts each invocation, including repeated references to one event
- **AND** separate replies are never summed

#### Scenario: An opening assignment gains a walkthrough

- **WHEN** a reviewed quest has the opening stage key and the same placed teacher
- **THEN** admission and exact title search link to the walkthrough
- **AND** teacher searches link to the quest list without repeating the assignment
- **AND** a different stage with the same title does not replace the first assignment

#### Scenario: The game completes a quiz before the return conversation

- **WHEN** the quiz automatically completes its first stage and accepts a return stage
- **THEN** the route preserves both keys and payouts and verifies the final conversation against the return stage

#### Scenario: Five locations advance one quest counter

- **WHEN** each photographed stop advances the opening stage's single objective
- **THEN** the number of distinct locations must match the required count
- **AND** the guide and teacher show one completion reward

#### Scenario: A quest ends with another person

- **WHEN** the quest starts and ends with different contacts
- **THEN** the narrow layout shows Start, Rewards, Walkthrough and Finish in order
- **AND** the wide sidebar groups both contacts above Rewards

#### Scenario: An assignment board follows the last conversation

- **WHEN** a reviewed assignment board follows a teacher's quest
- **THEN** show it after the hand-in without adding another required step
- **AND** link searches for that subject's board to the assignment heading
- **AND** require the photographed placement to match the board class, subject and assignment window title

#### Scenario: A delivery checks a stack without consuming it

- **WHEN** the hand-in checks a quantity and the item remains after the conversation
- **THEN** show the required quantity and whether the player keeps it
- **AND** link from the item back to the guide

### Requirement: Interface evidence at the relevant step
The site SHALL distinguish reviewed interface screenshots from location photographs. Each screenshot SHALL come from a verified UI capture on the same build and address a specific choice, input or indicator in the named step. Directions SHALL remain usable without images.

#### Scenario: An interface clarifies a station choice
- **WHEN** a step has both a location photograph and an interface screenshot
- **THEN** preserve the location and show the controls with a caption and text alternative in the same step
- **AND** allow a reader to open the wider image by keyboard or touch

#### Scenario: Several offers fit on the board but the text is too small on a phone
- **WHEN** a board has a reviewed mobile crop
- **THEN** show a readable example on narrow screens with a link to the full board
- **AND** keep assignments outside the required walkthrough

#### Scenario: A reviewed capture is superseded
- **WHEN** the original bytes, capture mode, build or reviewed objective no longer match
- **THEN** reject that selection during image generation
- **AND** omit retired crops from subsequent site asset builds
