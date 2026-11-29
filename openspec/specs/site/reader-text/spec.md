# site/reader-text Specification

## Purpose
Defines how the site's own words present game facts, unknowns and explanations to players, so that every sentence helps a player decide something about the game.

## Requirements

### Requirement: Text about the game, not the reference
Item pages, lists, tooltips and tools SHALL describe the game: what an item does, how to get it and what it is for. Statements about the reference itself, its data or its methods, such as disclaimers that a source may be incomplete, SHALL appear only on About.

#### Scenario: Acquisition answer
- **WHEN** a reader opens an item with known sources
- **THEN** no sentence below the sources says that sources may be incomplete or that locations may be unreachable

### Requirement: No pipeline terms in player text
Player-facing text, including labels and accessibility text, SHALL use game terms rather than terms from the data pipeline. Game names and quoted game text SHALL keep their wording.

#### Scenario: Describing a loot chance
- **WHEN** a table explains how likely an item is to drop
- **THEN** its heading names the chance and its event in terms a player can use

### Requirement: No internal identifiers in player text
Player-facing text SHALL NOT show internal identifiers or raw errors. A console command SHALL show the name a player must type. Function citations for developers SHALL be kept apart from the player explanation.

#### Scenario: Dialogue state in a condition
- **WHEN** a condition comes from a dialogue state whose action is unknown
- **THEN** the explanation does not show the state's name

### Requirement: Uncertainty attached to its fact
An unknown or doubtful value SHALL be identified where it appears. When its reason is known, the page SHALL explain what it means for the player and make the reason accessible by hover, focus and tap if it sits behind a hint. A caveat shared by several rows SHALL be stated once for those rows.

#### Scenario: Unknown drop chance
- **WHEN** an enemy's drop has no established chance and a reason is available
- **THEN** the chance cell reads Unknown and its reason is available on hover, focus and tap

#### Scenario: Recipe its station does not list
- **WHEN** the game files hold a recipe that its station's list leaves out
- **THEN** the page shows the recipe and its ingredients separately from confirmed ways to get it and names the station that omits it

#### Scenario: Ways without a place
- **WHEN** several creatures that drop an item have no known location
- **THEN** their rows appear last under one heading that explains why they have no fixed place, while a single row without a group explains it beside the row

### Requirement: Casing and plurals
Site-authored titles, headings, column headers and buttons SHALL use Title Case. Sentences and hints SHALL use sentence case, and counts SHALL agree with their nouns.

#### Scenario: One ingredient
- **WHEN** a recipe uses one Iron Ingot
- **THEN** the page reads 1 Iron Ingot, not 1 items

### Requirement: Chances name what they measure
A sentence SHALL name the event a chance refers to and express rare nonzero chances as an approximate frequency. Chance columns SHALL show probabilities as percentages and offer the equivalent frequency for nonzero, uncertain chances on hover, focus and tap.

#### Scenario: Rare container loot in a sentence
- **WHEN** a sentence gives a rare container drop chance
- **THEN** it describes how many containers give the item on average rather than giving a bare percentage

#### Scenario: Chance column
- **WHEN** a table cell shows a chance greater than zero and less than certainty
- **THEN** the cell shows a percentage and its hint gives the equivalent frequency
