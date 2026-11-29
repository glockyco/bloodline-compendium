# site/support-pages Specification

## Purpose
Defines the public pages around the reference and separates them from the private coverage report. The [Known Issues specification](../known-issues/spec.md) defines how the public issue page presents its entries.

## Requirements

### Requirement: Maintainer report instead of Coverage
The site SHALL NOT publish a Coverage page or its private report. The catalog SHALL write a report of its gaps outside the published data. See the [report definition](../../../../src/Bloodline/Catalog/MaintainerReport.cs) for what it records.

#### Scenario: Old Coverage link
- **WHEN** a reader follows a link to /coverage/
- **THEN** they reach the missing-page view, and no page of the site links there

### Requirement: About the reference
About SHALL be linked from the site and included in the sitemap. It SHALL explain in player terms how the reference is made, what it does not cover and that it is unofficial. It SHALL distinguish the reviewed release date from the data update and link the patch notes.

#### Scenario: Checking what the site covers
- **WHEN** a reader opens About
- **THEN** they see what the site reads, what it leaves out and which release those facts cover

### Requirement: Home leads to the reference
The home page SHALL explain what readers can look up, show release information and lead to search, every browse list, the tools and commonly browsed item groups without repeating the full lists.

The hero SHALL show exactly two browse buttons, "Browse Items" and "Browse Skills", until a map is available. Once the map is available, the two buttons SHALL be "Open the Map" and "Browse Items".

#### Scenario: Starting a lookup
- **WHEN** a reader opens the home page
- **THEN** they can search or go directly to a browse list or tool

### Requirement: Missing pages offer a way back
A missing address SHALL open the missing-page view and offer search and links to every browse list.

#### Scenario: Unknown URL
- **WHEN** a reader opens a URL that does not exist
- **THEN** they can search or choose a browse list from the missing-page view

### Requirement: Reporting a wrong fact
Every page SHALL link a form for reporting a wrong fact from its footer, with the page's address filled in, so that a report names the page it is about.

#### Scenario: Report from an item page
- **WHEN** a reader follows the report link on Iron Ingot
- **THEN** the form opens with Iron Ingot's address in its Page field
