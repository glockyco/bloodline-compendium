# site/presentation Specification

## Purpose
Defines the shared presentation every page is built from, so spacing, type, colour, alignment and wording stay consistent as the site grows.

## Requirements

### Requirement: Consistent visual identity
Pages SHALL use shared visual styles and a dark theme drawn from the game's art. Changes to the theme SHALL NOT change game facts or navigation.

#### Scenario: Theme change
- **WHEN** the site's theme changes
- **THEN** shared controls and surfaces change together and the facts and links they present do not change

### Requirement: Shared primitives
Repeated controls, cards, lists and other common elements SHALL use shared primitives. Cards in a row SHALL align corresponding content despite differences in text length, and content SHALL stay inside its padding.

#### Scenario: Descriptions of different length
- **WHEN** one card's description wraps to two lines and its neighbour's fits on one
- **THEN** the icon rows of both cards start at the same height

### Requirement: Readable, accessible layouts
Pages SHALL keep text readable and controls operable at desktop and phone widths without sideways page scrolling. Fixture checks SHALL cover shared primitives with demanding content and detect overflow, misalignment and accessibility violations.

#### Scenario: Overflowing slot row
- **WHEN** an icon row extends past its card's padding
- **THEN** the layout check fails and names the element

### Requirement: Game-familiar item facts
Item facts SHALL appear in the order and wording of the game's own tooltip, with the game's typeface for item names, while showing the catalog's verified values rather than any interface value the catalog has found wrong.

#### Scenario: Weapon tooltip
- **WHEN** a reader opens a weapon page
- **THEN** its tooltip shows the name, icon, speed word, damage and description in the game's order

### Requirement: Entity tooltips
Contextual links to a reference entry SHALL show a preview in the appropriate tooltip style on hover, keyboard focus and first touch. Previews SHALL load on demand without loading the destination. A second touch SHALL follow the link, and links SHALL still work without JavaScript.

#### Scenario: Item linked from a recipe
- **WHEN** a reader focuses a recipe ingredient
- **THEN** its item card and facts appear together in one preview

### Requirement: One stat vocabulary
The same stat SHALL use the same game term, unit and number format in tooltips, tables, filters and tools.

#### Scenario: Armor in two places
- **WHEN** an item tooltip and a list column both show armor
- **THEN** both use the same label, unit and number format

### Requirement: Voice rules
Site-authored text SHALL use the game's own terms for labels and state facts plainly: no filler that claims ease, no marketing phrases, no cute labels, no defensive asides about what the site lacks, no exclamation marks, no semicolons between clauses, no em or en dashes, ellipsis characters or arrows, and straight quotes only.

#### Scenario: Site-authored label
- WHEN the site labels a game fact
- THEN it uses the game's term without filler

### Requirement: Game quotations retain their wording
Text quoted from the game SHALL keep its wording and be excluded from the site's voice checks.

#### Scenario: Quoted game punctuation
- WHEN marked game text contains punctuation the voice rules forbid in site-authored text
- THEN the wording is retained and the voice rules skip it

### Requirement: Built pages enforce the voice rules
A check over every built page SHALL fail on the constructions listed in the repository's voice rules file and name the page and the passage.

#### Scenario: Banned phrase
- **WHEN** a page contains a banned construction
- **THEN** the voice check fails and names the page and phrase

### Requirement: Spacing by role
Related surfaces and table cells SHALL use a shared inset so their content starts at the same edge.

#### Scenario: Stacked item sections
- **WHEN** a prose panel and a table appear in stacked sections
- **THEN** their text starts the same distance from the edge of each surface

### Requirement: One section anatomy
Every content section SHALL place its heading, count and controls above one surface. Dividers between entries SHALL span the surface's full width. A group row in a table SHALL read as the heading of the rows below it and SHALL NOT repeat in those rows.

#### Scenario: Containers grouped by place
- **WHEN** an item's containers are grouped by place
- **THEN** each place appears once as a subheading and its rows do not list it again

### Requirement: Content-sized columns
Table columns SHALL size to their content and wrap at spaces. Numeric columns SHALL right-align their headings, values and secondary lines and identify what their numbers measure. A unit shared by every row SHALL appear in the column heading.

#### Scenario: Long chance
- **WHEN** a container chance reads "about 1 in 1,400"
- **THEN** it stays inside the table, right-aligned under a heading that names its event

### Requirement: Layout check on real data
Layout checks SHALL cover both fixture and demanding real-data pages at desktop and phone widths. Failures SHALL name the page, width and element. CI SHALL check fixtures and UI changes SHALL pass the check on the real-data preview before commit.

#### Scenario: Separator without a space
- **WHEN** a place list renders "Ancient Mines,Elderglen"
- **THEN** the layout check fails and names the page and the list

### Requirement: One preview presenter
Publication SHALL require a working link preview for every kind with pages or linkable entries hosted on another kind's page.

#### Scenario: A kind without previews
- **WHEN** a new kind with linkable pages has no preview
- **THEN** publication fails and names the kind

### Requirement: Search for every kind with pages
Every page of a kind with pages SHALL be indexed for search with its kind's filter from the kind registry, and publication SHALL fail on an entity page without it.

#### Scenario: Entity page without a search body
- **WHEN** a built entity page lacks the search body or carries another kind's filter
- **THEN** the publication gate fails and names the page and the filter it needs
