# site/item-reference Specification

## Purpose
The item reference lets players find any item and see what it does and where it comes from for the current game build, including what is still unknown.

The [item browsing](../item-browsing/spec.md) and [item page](../item-page/spec.md) specifications define how readers find items and what item pages show. The [presentation](../presentation/spec.md) specification defines their shared layout and visual style.

## Requirements

### Requirement: Missing item facts remain explicit
Missing facts and icons SHALL remain explicit. The page SHALL NOT add a blank decorative panel in their place.

#### Scenario: Item with no icon
- **WHEN** a reader opens an item without a published icon
- **THEN** the item remains identifiable by name and the page does not show a broken image

### Requirement: Relation table length controls disclosure
Long relation tables MAY show fewer rows initially. Every row SHALL be available in the static page, including without JavaScript. Tables that must be read together SHALL remain expanded.

#### Scenario: Recipes that use a common material
- **WHEN** a reader opens a long list of uses
- **THEN** they can expand the list to see the remaining rows, or read all rows without JavaScript

### Requirement: Search
Readers SHALL be able to search for any reference entry with a page by name from every page, without a search server. Each result SHALL link its page and identify its kind.

#### Scenario: Searching by the start of a word
- **WHEN** a reader types the start of a word in an item's or a skill's name
- **THEN** matching entries appear with their kind and links

### Requirement: Build label
Every page SHALL identify the reviewed game release and link to release information. See [support pages](../support-pages/spec.md) for the About page.

#### Scenario: Checking which game release applies
- **WHEN** a reader checks the release label on an item page
- **THEN** the label identifies the reviewed release and links to its patch notes

### Requirement: Site navigation
The header SHALL give direct access to the main browse lists, search and support. The footer SHALL link every browse list and the public support pages and actions.

#### Scenario: New kind to browse
- **WHEN** the site publishes a new kind with a browse list
- **THEN** readers can reach that list from the footer

### Requirement: Publication provenance
Each built site SHALL include a build information file naming the code commit and the Steam app ID, build ID and depot manifest IDs it was built from. The file SHALL NOT contain record data. A production build SHALL refuse a working tree with uncommitted changes.

#### Scenario: Tracing a deployment
- **WHEN** the deployed site's build information file is read
- **THEN** it names the code commit, Steam build ID and depot manifest IDs used for that deployment

#### Scenario: Uncommitted changes
- **WHEN** a production build runs on a working tree with uncommitted changes
- **THEN** the build fails and names the changed files

### Requirement: Static delivery within limits
The site SHALL be fully prerendered static files. The build SHALL fail when the file count or any file size exceeds the hosting limits.

#### Scenario: Too many files
- **WHEN** a build would produce more files than the configured limit
- **THEN** the build fails and reports the count by directory

### Requirement: Discoverable factual pages
Each indexable page SHALL have a unique factual title and description, a canonical address and appropriate sharing metadata. Search-facing breadcrumbs SHALL match the visible breadcrumbs. Search metadata MAY call the site a wiki but SHALL NOT imply that it is official or replace its name.

#### Scenario: Item versions share a name
- **WHEN** two item versions use the same page
- **THEN** the page has one canonical address and a title using the plain item name

### Requirement: Publication graph acceptance
The predeployment gate SHALL verify internal links, item references, icon resources, sitemap membership and unique page metadata. Browser acceptance SHALL include automated accessibility checks and desktop and phone review. Fixture acceptance SHALL NOT substitute for real-data review.

#### Scenario: Broken item target
- **WHEN** a built item relation points to an absent page or icon
- **THEN** the predeployment gate fails and names the referring page and target

### Requirement: Shared item links preview the render
A shared link to an item page SHALL preview the item's render, large and centred on the site's night colour, where the item has one. An item without a render SHALL preview its icon as a small square, and other pages the emblem banner.

#### Scenario: A sword shared in a chat
- **WHEN** a reader shares the address of a sword that has a render
- **THEN** the link preview shows the sword's render as a large image

#### Scenario: A food without a model
- **WHEN** a reader shares the address of a food the game draws no model for
- **THEN** the link preview shows the food's icon beside the text
