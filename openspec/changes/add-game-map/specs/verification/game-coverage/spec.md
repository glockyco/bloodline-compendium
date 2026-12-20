## ADDED Requirements

### Requirement: Map of the whole game
Cataloging SHALL write a map that lists every package of the build's records, which are classes, tables, conversations, levels, enums and code, with its kinds, its number of functions, whether it is a window, the system it belongs to and its state.

#### Scenario: Package count
- **WHEN** cataloging finishes for a build
- **THEN** the map holds as many packages as the build's records name, and each has a system and a state

### Requirement: States that cannot go stale
A package SHALL have the state named when site data or a fact citation names it, or the catalog reads one of its functions by fingerprint, and no page of its own explains it. Cataloging SHALL derive the states itself. The registry SHALL set every other package aside with a reason or leave it open, and SHALL NOT mark a package described or named.

#### Scenario: Newly named system
- **WHEN** a change makes the site name a package that the registry leaves open
- **THEN** the next map lists the package as named without a registry edit

#### Scenario: Set aside with a reason
- **WHEN** the registry sets a folder of animation code aside
- **THEN** the map lists each of its packages as set aside with that reason

### Requirement: Described by a page of its own
A package SHALL have the state described when an entity page of its kind explains it, or a mechanic page lists it among the packages it explains.

#### Scenario: Named until a page explains it
- **WHEN** item pages show a stable as the place that sells a mount and no page explains stables
- **THEN** the map lists the stable's packages as named, not described

#### Scenario: Page that outlived an update
- **WHEN** a mechanic page lists a package the build does not hold
- **THEN** cataloging fails and names the package

### Requirement: No unclassified package
Cataloging SHALL fail and name the packages when a package belongs to no system of the registry.

#### Scenario: Game update adds a folder
- **WHEN** a new build holds packages under a folder that no registry entry covers
- **THEN** cataloging fails and lists those packages

### Requirement: The player's side
Every window and every class with an actor in a level SHALL belong to a system, and the map SHALL list for each system its open windows and its open classes that stand in a level. The map SHALL also list every set-aside class that stands in a level.

#### Scenario: Window of an open system
- **WHEN** a window belongs to a system and nothing names it
- **THEN** the map lists the window among that system's open windows

#### Scenario: World object in a set-aside folder
- **WHEN** a rule sets a folder of building meshes aside and a class in it stands in a level
- **THEN** the map lists that class among the system's set-aside classes that stand in a level

### Requirement: Open systems in the map
The map SHALL list every system with the number of its packages and functions that are described, named, set aside and open, ordered by open functions, largest first.

#### Scenario: Untouched system
- **WHEN** no page or fact names any package of the mounts system
- **THEN** the map lists mounts with all of its packages and functions as open

### Requirement: Traceable item inputs
The maintainer report SHALL identify each obtainable item version with no path through confirmed sources to starting items. A source requires every ingredient and item payment. A source with no such inputs can start a path. This check SHALL leave player availability unchanged.

#### Scenario: An isolated cycle
- **WHEN** a crop requires itself and its only other source is unconfirmed
- **THEN** the report names the crop and its missing starting input

#### Scenario: Another way in
- **WHEN** a confirmed source supplies a member of the cycle without inputs
- **THEN** that source opens the cycle and the report omits every item now reachable

### Requirement: Required dialogue conditions
The catalog SHALL show Lionsmane membership on a dialogue route only when a verified membership check blocks every path from the opening to that event for nonmembers. It SHALL preserve independent alternatives.

#### Scenario: An optional member reply
- **WHEN** another path reaches the same trade event without the check
- **THEN** the offer has no membership requirement from that reply

#### Scenario: A mandatory member reply
- **WHEN** all paths to a shop require the verified member reply
- **THEN** the products and their payment relations carry the membership requirement

### Requirement: Guild board rewards
The catalog SHALL connect the two verified Elderglen achievement boards to their currencies through the assignment manager, with the membership each requires. The item page SHALL link to the specific board on the place page, where the reward links back to the item.

#### Scenario: Variable payment
- **WHEN** a verified board offers jobs with varying payouts
- **THEN** its currency names the board and location without promising a fixed amount

#### Scenario: Similar boards
- **WHEN** a board uses a different completion path, has no weighted jobs or lies outside the verified area
- **THEN** the Elderglen finding supplies no reward for that board

### Requirement: Exchange summaries
Short item previews and page descriptions SHALL preserve shared contract and currency shop restrictions when summarizing those sources.

#### Scenario: An independent seller
- **WHEN** only one of two sellers checks guild membership
- **THEN** their collective summary does not require membership
