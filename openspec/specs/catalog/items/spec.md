# catalog/items Specification

## Purpose
The item catalog decides what the site says about each item, based only on the records of one build.

## Requirements

### Requirement: Inventory items
The catalog SHALL contain every Blueprint class under the game's item base class that a player can hold in the inventory and that has a display name. Placed interactables that share the base class, such as workbenches and containers, SHALL NOT be items.

#### Scenario: Workbench
- **WHEN** a class under the item base class is a workbench
- **THEN** the catalog has no item for it

#### Scenario: Named inventory item
- **WHEN** a class under the item base class is an inventory item with a display name
- **THEN** the catalog has an item for it

### Requirement: Item identity
Each item class SHALL be identified internally by its Blueprint class path. The [item-page spec](../../site/item-page/spec.md) defines public identity and addresses.

#### Scenario: Duplicate display names
- **WHEN** different item classes have the same display name
- **THEN** the catalog can resolve each class path independently, even when those classes share a page or version

### Requirement: Item facts
The catalog SHALL publish item facts supported by records of the build and by evidence of how the game uses them. A fact that the evidence cannot determine SHALL be marked unknown, not guessed.

#### Scenario: Weapon components
- **WHEN** a component's contribution to an assembled weapon differs from the item's inherited weapon stats
- **THEN** its entry shows the contribution and identifies its part type

#### Scenario: Unknown fact
- **WHEN** a fact depends on a field that the records leave out
- **THEN** the entry marks the fact unknown

### Requirement: Item sources
Each item SHALL list its sources with the details needed to use them, as far as the evidence establishes. Consumed inputs SHALL be kept apart from the item given. The [applied item facts spec](../applied-item-facts/spec.md) defines when a chance can be published.

#### Scenario: Item sold by a vendor
- **WHEN** a vendor placed in a level stocks an item
- **THEN** the item lists the vendor, the level and the price as a source

#### Scenario: Crafted item
- **WHEN** a recipe produces an item
- **THEN** the item lists the recipe with its ingredients, their quantities and the output count

### Requirement: Items without a known source
An item SHALL be published whether or not a source is known. An item without a known source SHALL say so.

#### Scenario: No known source
- **WHEN** no source in the records gives an item
- **THEN** the item is published, states that no source is known, and appears among the coverage gaps

### Requirement: Reviewed exclusions
Content that is not part of the game SHALL be excluded only through a reviewed entry with a reason and evidence. Placements in an excluded level SHALL NOT be sources.

#### Scenario: Test level
- **WHEN** an item is placed in an excluded test level
- **THEN** the item lists no source in that level

#### Scenario: Stale exclusion
- **WHEN** an exclusion names a level or class that the build lacks
- **THEN** the catalog fails and names the entry

### Requirement: Item icons
Each item SHALL have its icon decoded from the game's texture, or SHALL be marked as having no icon.

#### Scenario: Missing texture
- **WHEN** an item's icon texture cannot be found or decoded
- **THEN** the item is marked as having no icon, no other image stands in for it, and it appears among the coverage gaps

### Requirement: Coverage gaps
The catalog SHALL report each known gap in item facts, sources or assets, and each extraction failure that can affect coverage.

#### Scenario: Unread package
- **WHEN** extraction records a package as a gap
- **THEN** the coverage gaps name the package and the error

### Requirement: Reverse item uses
The catalog SHALL derive a reverse use for each item consumed by a confirmed source. The use SHALL identify what the input obtains, how much it consumes and any conditions that apply, without treating the input as an acquisition output.

#### Scenario: Currency purchase
- **WHEN** a shop consumes an inventory currency item to buy another item
- **THEN** the currency item's uses identify the purchased item and its price

### Requirement: Reviewed release identity
The catalog SHALL resolve each Steam build through a reviewed release mapping, carrying the release name, release date, patch-note URL and separate data-update date. Cataloging an unmapped build SHALL fail rather than guess release information.

#### Scenario: Unknown release
- **WHEN** the extracted Steam build has no reviewed release mapping
- **THEN** cataloging fails and identifies the missing build
