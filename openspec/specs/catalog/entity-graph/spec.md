# catalog/entity-graph Specification

## Purpose
Defines how the catalog publishes game content as one graph of entities that refer to each other, so every page can link to every related thing the game connects it to.

## Requirements

### Requirement: Stable entity identity
Every published entity SHALL have a kind, a key and a display name. An entity that represents a single game record SHALL retain its game identifier as its key, independent of its displayed name or address. Each page SHALL have a readable slug unique within its kind. Versions that share a page SHALL resolve to the correct entry on that page.

#### Scenario: Renamed item
- **WHEN** a game update changes an item's display name but not its class
- **THEN** the item keeps its key and its slug follows the new name

#### Scenario: Shared item name
- **WHEN** two distinct items share a name and a page under the [item-page spec](../../site/item-page/spec.md)
- **THEN** references to either item still reach the correct version

#### Scenario: Identifier stored in a save
- **WHEN** a save lists an inventory item by its class path
- **THEN** that class path is the key of the item's entity

### Requirement: Typed references
Wherever published data names another entity, it SHALL carry a reference with that entity's kind and key instead of display text. A reference to a kind without published pages SHALL still carry its kind and key and SHALL render as unlinked text. A reference the catalog cannot resolve SHALL carry a label and no key, and SHALL appear in coverage.

#### Scenario: Merchant source before NPC pages exist
- **WHEN** an item is sold by a merchant and NPC pages are not yet published
- **THEN** the item page names the merchant without a link and the site data holds the merchant's kind and key

#### Scenario: Publishing a new kind
- **WHEN** NPC pages are published
- **THEN** every existing reference to an NPC becomes a link without changes to the pages that hold them

### Requirement: Reverse relations
The catalog SHALL compute each relation once and publish both directions, so a page lists the entities that refer to it, such as the items a merchant sells or the recipes that use an item. Each relation SHALL have a named kind with a reader label for each direction.

#### Scenario: Item sold by a merchant
- **WHEN** a merchant's stock includes an item
- **THEN** the item lists the merchant as a source and the merchant lists the item as stock, from the same relation

### Requirement: Conditions on relations
A relation the game makes conditional SHALL carry typed conditions. A condition the catalog cannot read SHALL be reported as unknown, not omitted. Wherever the relation is shown, its conditions SHALL be visible.

#### Scenario: Seasonal merchant
- **WHEN** a merchant sells an item only during a calendar event
- **THEN** the item's source names the event, and so does the merchant's stock list

#### Scenario: Unreadable condition
- **WHEN** a dialogue grants an item behind a check the catalog cannot read
- **THEN** the source shows an unknown condition and coverage lists it

### Requirement: One registry of kinds
Each entity kind SHALL be registered once. The site SHALL use that registry to find pages and anchored entries, resolve links and previews, and provide search filters, sitemap entries and page metadata.

#### Scenario: Registered kind with published pages
- **WHEN** a kind is registered with published pages
- **THEN** those pages appear in search with their kind filter and in the sitemap, and references link to them without changes to the pages that contain the references

#### Scenario: Kind shown on another kind's page
- **WHEN** a kind is registered as shown on its discipline's page
- **THEN** every reference to one of its entities links to that page's anchor for it and shows its tooltip

### Requirement: Graph integrity
Before publication, the catalog and the built site SHALL reject a reference to a key that does not exist, a link to a kind without pages, a link to an anchor its host page lacks, a duplicate key or slug, a relation published in one direction only, and a page whose relations are missing from its static HTML.

#### Scenario: Dangling reference
- **WHEN** a source refers to a key that no entity has
- **THEN** the catalog fails and names the referring entity and the missing key

#### Scenario: Missing anchor
- **WHEN** a link leads to a passive whose discipline page has no anchor for it
- **THEN** publication fails and names the link and the missing anchor
