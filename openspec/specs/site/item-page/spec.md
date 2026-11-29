# site/item-page Specification

## Purpose
Defines what an item page shows and in which order, so that its first screen answers how to get the item and what it is, and each further section answers one player question.

Link previews follow the [shared preview contract](../presentation/spec.md#requirement-entity-tooltips).

## Requirements

### Requirement: Ways to get an item first
An item page SHALL open with the game card and any available Details. Recipes and confirmed ways to get the item SHALL precede its uses and what it buys. The page SHALL NOT repeat those ways in a summary.

#### Scenario: Iron Ore
- **WHEN** a reader opens Iron Ore
- **THEN** Sold by and the other source sections follow Details, and Used For and Buys follow them

#### Scenario: Item page on a phone
- **WHEN** a reader opens an item page on a phone
- **THEN** the game card appears before the main content and its ways to get the item appear before Used For and Buys

### Requirement: Search descriptions describe every named source
A level, price or chance in a search description's way to get the item SHALL hold for every source it names, and it SHALL show their range otherwise.

#### Scenario: Sellers with different prices
- **WHEN** an item has sellers with different prices
- **THEN** the description gives a price for a single named seller or a range covering all sellers it names

### Requirement: Recipe line
A confirmed recipe SHALL show its ingredients with quantities, any station and skill requirements, output and known crafting experience without requiring a disclosure.

#### Scenario: Crafting a food
- **WHEN** a reader opens a crafted food
- **THEN** its ingredients, requirements, yield and crafting experience are visible without opening anything

### Requirement: Uses
Recipe and construction uses SHALL identify what they make, their requirements and the quantity they consume without repeating the current item's name. The skill and level SHALL read together, separate from the quantity.

#### Scenario: A crafting material
- **WHEN** a reader opens an item used in a recipe
- **THEN** the row links the product and distinguishes its required level from the quantity consumed

### Requirement: Long lists of uses can be filtered
Long lists of uses SHALL let readers find a product by name and narrow the list by profession, product type and required level where those filters apply.

#### Scenario: Iron Ingot
- **WHEN** a reader enters their profession level in Iron Ingot's Used For section
- **THEN** recipes above that level leave the list

### Requirement: Items shown with their icons
Item listings SHALL put each available icon beside the item's name in one link. A recipe ingredient's quantity SHALL be part of that link.

#### Scenario: Recipe ingredient on a phone
- **WHEN** a reader taps an ingredient's icon, name or quantity
- **THEN** each part works as the same item link

### Requirement: Sources grouped and explained
Detailed sources SHALL be grouped by how to get the item and by place where a shared heading avoids repeating a place name. Numbers SHALL name what they measure. A condition SHALL appear with the source it restricts.

#### Scenario: Container loot
- **WHEN** several containers that give the item share a place and other containers are elsewhere
- **THEN** the containers are grouped by place and each shows its chance per container

### Requirement: Applied and displayed values
The game card, Details and link previews SHALL show applied values, not incorrect tooltip values. The Bugs section SHALL show the difference.

#### Scenario: Armor with a misleading tooltip
- **WHEN** a reader opens armor that adds no armor despite a positive tooltip value
- **THEN** its card and preview show the applied armor and its Bugs section names the tooltip value

### Requirement: Bugs section
An item with known issues or tooltip differences SHALL end with a Bugs section that uses the page's list style. Each known issue SHALL have one row giving its effect on this item, including any tooltip difference it explains, followed by any workaround and a link to the issue. The row SHALL NOT repeat the issue title or the affected list.

#### Scenario: Issue with a workaround
- **WHEN** a reader opens an item with a known issue that has a workaround
- **THEN** the effect appears first, the workaround appears on a separate labelled line, and the link follows

### Requirement: Tooltip differences not covered by a note
Each tooltip difference not explained in a known issue row on the page SHALL have its own row stating what the tooltip shows and what the game applies.

#### Scenario: Two distinct problems
- **WHEN** an item has a known issue and a tooltip difference the issue does not explain
- **THEN** the Bugs section shows them in separate rows without duplicating the issue

### Requirement: Status without a known source
An item without a confirmed way to get it SHALL distinguish unavailability in normal play from a lack of known sources, which may leave quest or event rewards possible. How to Get It SHALL show that status, and the page SHALL still show known facts and uses.

#### Scenario: Item not obtainable in normal play
- **WHEN** a reader opens a test-only item
- **THEN** How to Get It says it cannot be obtained in normal play

### Requirement: One page per in-game name
Items with the same game name SHALL use one page at the plain name's address and SHALL keep the plain name wherever it is shown. Old qualified addresses SHALL NOT redirect.

#### Scenario: Shared name in search
- **WHEN** two distinguishable versions share a game name
- **THEN** both use the same plainly named page and an old qualified address reaches the missing-page view

### Requirement: Indistinguishable copies share their information
Copies with no player-visible difference in identity or behaviour SHALL merge without losing any of their sources, recipes, uses or bug notes.

#### Scenario: Indistinguishable copies
- **WHEN** copies of an item differ only in where one can get them
- **THEN** one item page and one list row represent the copies, and the page shows all their sources

### Requirement: Distinguishable versions
A shared name with distinguishable versions SHALL offer tabs below the title. Each tab SHALL show the version's icon when available, and its text label MAY be omitted only when the icons distinguish the versions. Every tab SHALL have a distinct accessible name and a visible selection state.

#### Scenario: Distinct icons
- **WHEN** the icons distinguish the versions
- **THEN** a reader can distinguish the tabs by icon and assistive technology can distinguish them by name

### Requirement: Version tabs work by keyboard
Version controls SHALL expose a tab list, tabs and their panels to assistive technology. The selected tab SHALL be the only tab in the tab order. The arrow keys, Home and End SHALL move selection and visible focus between tabs.

#### Scenario: Switching versions by keyboard
- **WHEN** a reader focuses the version tabs and presses End
- **THEN** the last tab receives focus and its content replaces the previous version

### Requirement: Version order follows category
Without a version fragment, the first tab SHALL be selected. Weapon versions SHALL precede armor versions, followed by other categories in item list order, with notes last. Versions in the same category SHALL keep a stable order.

#### Scenario: Shield before its note
- **WHEN** a reader opens Shield of Burnsley without a fragment
- **THEN** the shield version is selected and its tab precedes the note

### Requirement: Whole-version content
Choosing a tab SHALL switch the whole item version, including its facts, ways to get it, uses and issue notes. Every version SHALL be present in the static page and the first SHALL be readable without JavaScript.

#### Scenario: Versions with different damage
- **WHEN** a reader selects another damage version
- **THEN** its card, details and related sections change together without changing the item name

### Requirement: Version links
Each distinguishable version SHALL have a stable link. Opening it SHALL select that version and previewing it SHALL show the same version. Switching versions SHALL update the address.

#### Scenario: Following an item from a recipe
- **WHEN** a reader previews and follows a recipe ingredient that identifies an exact version
- **THEN** the preview and the page both show that version

### Requirement: Versions in browsing and search
The item list SHALL link each distinguishable version separately under its plain name. Search SHALL return one result per name. Version labels SHALL appear only on the item page's tabs.

#### Scenario: Searching a shared name
- **WHEN** a reader searches for Copper Flintlock Pistol
- **THEN** search returns one page and the item list retains two rows named Copper Flintlock Pistol, without version labels

### Requirement: Version labels identify the difference
Each version SHALL be identifiable by a player-visible difference from the others, preferring type or a displayed stat and using acquisition or sale value when needed. Sale value SHALL mean the neutral merchant price, as it does elsewhere on the page. The build SHALL reject versions it cannot label distinctly.

#### Scenario: Versions differ in price alone
- **WHEN** sale value is the only difference between versions
- **THEN** their tabs distinguish them by what a merchant pays, not by an internal name

### Requirement: A heading keeps its count
A wrapping section heading SHALL keep its count badge beside its last word rather than at the far edge of the row.

#### Scenario: Bounty heading on a phone
- **WHEN** "Obtained from Bounty Notes" wraps on Shield of Burnsley's note version
- **THEN** its count follows "Notes" on the same line

### Requirement: The item's render
A published render SHALL fit its column above Details. Without a render, the main column SHALL start with Details if present. When both bodies have renders, the male body SHALL appear first and a labelled control SHALL switch bodies without leaving the page.

#### Scenario: A torso piece
- **WHEN** a reader opens armor with renders on both bodies and chooses the female body
- **THEN** the render changes and the control marks that body as selected

#### Scenario: Item with one render
- **WHEN** a reader opens an item with one render
- **THEN** the render appears above its Details without a body choice

### Requirement: Console command
Every item page SHALL place Console Command after its confirmed ways to get the item. If the console can give the item, the section SHALL identify spawning as a cheat and let the reader reveal the command, how to enter it, a copy button and how to request more. Otherwise it SHALL say the command cannot give the item.

#### Scenario: Item the console can give
- **WHEN** a reader opens Basic Iron Spatha and shows the command
- **THEN** the page shows `AddItem BasicIronSpatha` with a Copy button

#### Scenario: Item the console cannot give
- **WHEN** a reader opens Cooked Rabbit Meat
- **THEN** the Console Command section says the `AddItem` command cannot give it

