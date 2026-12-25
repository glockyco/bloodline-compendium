## MODIFIED Requirements

### Requirement: Entity tooltips
Contextual links SHALL show the entry's preview on hover, keyboard focus and first touch. Previews SHALL load on demand without loading the destination. A second touch SHALL follow the link. Links SHALL work without JavaScript. Desktop previews SHALL open beside the link or, if neither side fits, above or below. Phone previews SHALL dock at the edge away from the link. Scrolling and overflow-hidden containers SHALL NOT clip previews or hints.

#### Scenario: Item linked from a recipe
- **WHEN** a reader focuses a recipe ingredient
- **THEN** its item card and facts appear together in one preview, without the sell price that the item page shows in Details

#### Scenario: Variable chance in a loot table
- **WHEN** a reader opens the Varies hint in Found as Random Loot
- **THEN** the whole hint appears, including any part that extends outside the table

### Requirement: One preview presenter
Entity links SHALL show previews through one presenter that picks each kind's tooltip, and a kind SHALL get previews only by registering its tooltip and its preview data, so that pages that already link the kind need no change. Every kind with pages SHALL register a preview, and publication SHALL fail for a kind with pages but no preview.

#### Scenario: A kind without previews
- **WHEN** a kind is registered with pages but without a tooltip and preview data
- **THEN** publication fails and names the kind

#### Scenario: Resource linked from an item
- **WHEN** a reader hovers or focuses the Iron Deposit link on Iron Ore
- **THEN** a card framed as item previews are shows "Needs Mining level 10, can give 2 different items", the line the resource list card shows

#### Scenario: Profession and mechanic previews
- **WHEN** a reader hovers a profession or mechanic link
- **THEN** the card shows a profession's station, levels and "Makes" with its item count, or a mechanic's introduction, inside the frame

## ADDED Requirements

### Requirement: One style for entity names
An entity name that links SHALL show in the link colour and underlined, with or without an icon, at the weight of its place in the row. An entity name without a page SHALL show in the text colour of its place and never in the link colour. A layout check SHALL read the computed style of every entity name on the review pages and fail on any style outside these, naming the page and the name.

#### Scenario: A linked name with an icon
- **WHEN** a Used For row shows Lightborn Wand Core with its icon
- **THEN** the name is underlined in the link colour, as an inline link without an icon is

#### Scenario: A person without a page
- **WHEN** a dialogue row names The Mad Monk and people have no pages
- **THEN** the name shows in the row's text colour, and a name in the link colour fails the layout check

### Requirement: Creature list views
The Creatures index SHALL put its summary below the title and its Table and Gallery switch in the title row. Both views SHALL share name, place, level range and sort state. The level filter SHALL keep a creature if any level at which it can appear falls within the inclusive bounds. Whole-body gallery portraits SHALL use the same blue-purple backing as the detail portrait and home sample. Gallery SHALL omit place counts from its cards and summary.

#### Scenario: Looking for creatures by level
- **WHEN** a reader filters the Table by Goblin and levels 2 to 5, then switches to Gallery
- **THEN** the same creatures stay in the results, including Goblin Looter, labelled by its level floor rather than the filter range.

### Requirement: A remembered list view
A list with a Table and Gallery switch SHALL open in the view last chosen on that list in the same browser, and SHALL NOT show the other view first while the page loads.

#### Scenario: Returning to a gallery
- **WHEN** a reader chooses Gallery on the Places list and opens the list again later
- **THEN** the gallery shows and the table never appears, while the Creatures list still opens in its table

### Requirement: Place list views
Places SHALL show the Table and Gallery switch in the title row and a summary below. Both views SHALL share name, What Is There and sort state. What Is There SHALL filter by every place section, including skills to learn and events. Table columns SHALL count People, Creatures, Resources and Containers as the place page does, leaving zeros blank. Gallery cards SHALL show the scene, name and the same counts, each on one line.

#### Scenario: Finding a place with a fishing spot
- **WHEN** a reader ticks Fishing under What Is There and switches to Gallery
- **THEN** only places with a fishing spot remain, each card showing its scene and counts such as "1 person" and "24 creatures"

### Requirement: World samples on Home
Home SHALL link each Creatures, Places and Resources sample to its full list. Pictured, placed creatures span level bands and illustrated resources span gathering categories. Pictured places span area types without repeating a place through its sub-areas. World samples SHALL span at most two rows at full page width.

#### Scenario: Browsing places from Home
- **WHEN** six places have pictures and a reader opens Home at desktop width
- **THEN** Places shows all six pictured places in two rows, four followed by two, and links to all places. At widths with two columns, all six places fill three rows.

### Requirement: Consistent card widths
Cards in a grid SHALL keep the same width at a given viewport width. Cards SHALL fill upper rows first, leaving any unused space at the end of the final row.

#### Scenario: Opening the full list of Goblin Looter places
- **WHEN** a reader expands the Goblin Looter's place cards
- **THEN** its first card and the cards in its partial final row have the same width.

### Requirement: Browse navigation
The header SHALL group the kind links under one Browse button with Lucide icons.

#### Scenario: Opening Browse
- **WHEN** a reader opens Browse in the header
- **THEN** Creatures and Places appear in the World group beside their paw and pin icons.

### Requirement: Creature pictogram credits
Use Lucide for creature concepts it can represent clearly and vendored game-icons.net artwork where it has no fitting shape. Keep the text beside each pictogram. About SHALL name the game-icons.net artwork and its creators, link the source and licence, and say how it was adapted.

#### Scenario: Recognising a kick
- **WHEN** a reader checks whether a creature kicks objects
- **THEN** the behaviour sentence is paired with Boot Kick, and About credits Lorc for it.

### Requirement: Return to a merchant offer
An item price and its matching Buys entry SHALL link to the same payment in both directions. After navigation or reload the enhanced page SHALL focus and reveal that row, preserving version selection. Browser history SHALL retain its own scroll position. An unknown payment SHALL leave the normal page usable.

#### Scenario: Two merchants accept the same currency
- **WHEN** a reader follows the second merchant's price to the currency and follows that entry back
- **THEN** both landings show the second merchant's offer even when the tables sort differently

#### Scenario: Merchants share a name and a price
- **WHEN** a reader compares the same product at two Chapter Quartermasters in Buys
- **THEN** each merchant shows the linked place of that specific offer
