# site/item-browsing Specification

## Purpose
Defines how players find and compare items in the item list and through search.

## Requirements

### Requirement: Filters by question
The item list SHALL let readers filter by what an item is, what it does and how or where to get it, using game terms. The category filter SHALL come before its refinements and item traits before acquisition filters.

#### Scenario: Finding armor
- **WHEN** a reader browses armor
- **THEN** they can narrow it by its slot before choosing how to get it

### Requirement: Filter values follow other selections
A filter SHALL show only values that match items under the other active filters, keep selected values visible, and show counts that follow the other filters.

#### Scenario: Weapons selected
- **WHEN** a reader selects the Weapons category
- **THEN** the weapon type filter shows only weapon types with matching items and no armor slot, food or part values appear

### Requirement: Large filters offer narrowing
A filter with many values SHALL offer a field to find options within that filter. Short filters SHALL list their options without a narrowing field.

#### Scenario: Long place list
- **WHEN** a reader types part of a place name in a long place filter
- **THEN** its options narrow without changing item results until the reader selects an option

### Requirement: Category filters appear when relevant
Category-specific filters SHALL appear when their category is selected, when the results belong only to their categories, or when the filter already has a selection.

#### Scenario: Weapon filter applicability
- WHEN Weapons is selected
- THEN the applicable weapon filters appear

### Requirement: Columns for the category
The list SHALL show comparison columns relevant to the category being browsed. Each row SHALL show the item's icon in a slot beside its name.

#### Scenario: Healing food
- **WHEN** a reader selects Food and sorts by healing
- **THEN** the food that heals most comes first and its healing shows in its row

### Requirement: Specialized weapon columns
By default, the list SHALL show a stat specific to some weapons only when every listed weapon has it. The Damage column SHALL show a ranged weapon's body-hit damage, as on its game card.

#### Scenario: Comparing ranged weapons
- **WHEN** a reader narrows Weapons to bows with headshot values
- **THEN** Headshot appears beside Damage, and Damage still shows the body hit

### Requirement: Stat selections control columns
Selecting a stat filter SHALL add its column, and the stat picker SHALL offer the stats of the selected category.

#### Scenario: Selecting a healing stat
- WHEN a reader selects a healing stat filter for Food
- THEN the list adds its healing column and the picker offers Food stats

### Requirement: Stat filters offer all or any matching
Several stat filters SHALL match all or any of them as the reader chooses.

#### Scenario: Any selected stat
- WHEN a reader chooses to match any of several stat filters
- THEN an item matching one of them remains in the list

### Requirement: Columns sort by meaning
All columns SHALL sort by meaning, so speed words sort from slowest to fastest.

#### Scenario: Speed sort
- **WHEN** a reader sorts weapons by speed
- **THEN** Slow comes before Below Average, Average and Above Average, and Fast comes last

### Requirement: Shareable list state
Filters and sort order SHALL be recoverable from the list's address. The controls SHALL remain responsive with the complete catalog.

#### Scenario: Sharing a filtered list
- **WHEN** another reader opens a link copied after filtering and sorting the item list
- **THEN** the same filters and sort order are restored

### Requirement: Columns identify units and missing values
A column SHALL name its unit, and a cell without a value SHALL say whether the value is unknown or does not apply.

#### Scenario: Unknown stat
- WHEN a stat value is unknown
- THEN its cell says it is unknown and its column names the unit

### Requirement: Narrow lists keep item names visible
On tablet widths the item name SHALL stay visible while the other columns scroll. On phones a row SHALL show its name with its type and any status note stacked beside its icon, then each stat and the sell value on its own line, label left and value right, as relation tables read on phones.

#### Scenario: Scrolling a narrow list
- WHEN a reader scrolls the columns on a narrow screen
- THEN the item name stays visible

### Requirement: Filters that agree
A place filter combined with a way-to-get filter SHALL match an item only through a source of a selected way in a selected place. Filter counts SHALL stay on one line, and a skip link SHALL lead past the filters to the results.

#### Scenario: Buying ingots in one place
- **WHEN** a reader selects Materials, Merchants and Elderglen Woods
- **THEN** only materials sold by a merchant in Elderglen Woods remain, and Copper Ingot, sold only in Squalls End, does not

### Requirement: Every item findable
Name search SHALL find every item and identify items without a known source in their rows. Browsing SHALL hide such items by default and offer a counted action to reveal them. Category counts on the home page and the item list SHALL agree.

#### Scenario: Coconut
- **WHEN** a reader searches the list for Coconut
- **THEN** Coconut appears with a note that no way to get it is known

### Requirement: Search opens lists
Site search SHALL offer filtered lists for category and type words, such as swords, boots or food, alongside individual items.

#### Scenario: Searching swords
- **WHEN** a reader searches for swords
- **THEN** the results include the item list filtered to one-handed and two-handed swords
