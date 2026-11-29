# catalog/applied-item-facts Specification

## Purpose
Defines how the catalog publishes prices, odds, ingredient treatments and item status as the game applies them, so that every number on a page is one a player can act on.

## Requirements

### Requirement: Prices follow the shop's pricing rule
The catalog SHALL publish an item's base value and, for each shop source, the rule by which that shop turns the base value into what a player pays and receives: merchants who trade through the trading window by the player's respect in the city that keeps respect where they stand, and at neutral respect elsewhere, and currency shops by their fixed price.

#### Scenario: City shop at neutral respect
- **WHEN** an item with base value 100 is sold in a city shop and the player's respect there is between 0 and 249
- **THEN** the page shows a purchase price of 140 gold and a sale price of 10 gold

#### Scenario: Settlement shop
- **WHEN** the settlement Blacksmith sells an item with base value 100
- **THEN** the source shows 140 gold, because its trading window ignores the building's unused discount

#### Scenario: Zero base value
- **WHEN** a shop offers an item whose base value is 0
- **THEN** the source shows it as free

### Requirement: Purchase prices use the shop rule
A price SHALL NOT be called a purchase price unless it follows the shop's rule.

#### Scenario: Base value without a shop rule
- WHEN only an item's base value is established
- THEN the catalog does not call that value a purchase price

### Requirement: Shop sources offer the item
A shop SHALL NOT be listed as a source of an item it never offers.

#### Scenario: Stock the shop never offers
- **WHEN** a settlement building's stock lists Leather Pants, whose default item info names no item class
- **THEN** the building is not a source of Leather Pants

### Requirement: Odds per event
The catalog SHALL publish a chance only when the game's selection rule and its inputs are known. It SHALL name the event and compute the chance of getting at least one copy using the actual number of picks and including empty outcomes. When the evidence is incomplete, the source SHALL carry no chance and explain why.

#### Scenario: Container with a fixed pick range
- **WHEN** a container's loot loop runs one pick more than its recorded maximum and a lab run confirms it
- **THEN** its chance per container uses the confirmed number of picks

#### Scenario: Settlement delivery
- **WHEN** a building makes 3 weighted picks per delivery from a pool whose weights include empty outcomes
- **THEN** the source states the chance of at least one copy per delivery

#### Scenario: Incomplete selection evidence
- **WHEN** a pool entry has a recorded weight but the rules for picking from the pool are unknown
- **THEN** the source explains that the chance is unknown and does not present the weight as an event probability

#### Scenario: Authored pool that no death path rolls
- **WHEN** an enemy class carries a rare loot pool but its death code never selects from it
- **THEN** the catalog publishes no drop source for that pool and the maintainer report names it

### Requirement: Ingredient treatments as crafting applies them
Potion ingredient treatments SHALL show the effects and values the potion crafting window uses, not effects or values that it ignores.

#### Scenario: Conflicting treatment values
- **WHEN** the crafting window uses a different effect or amount than another record lists for the same treatment
- **THEN** the catalog shows the effect and amount the window uses

### Requirement: Potion effects as drinking applies them
A potion's published effects SHALL reflect what drinking it applies, including how much each effect applies or how long it lasts. The catalog SHALL NOT publish an effect from records that drinking ignores.

#### Scenario: Unapplied healing effect
- **WHEN** a potion's records suggest that it heals but drinking it restores no health and applies no other effect
- **THEN** the potion has no applied effect in the catalog

### Requirement: Weapon damage as hits apply it
A weapon's damage SHALL reflect what its attacks apply in play. A ranged weapon SHALL publish body and head damage per projectile, and its projectiles per shot. A shield SHALL publish its applied block behavior, not ordinary hit damage. Any damage it applies on a charge SHALL be identified separately.

#### Scenario: Crossbow
- **WHEN** the Crossbow's fire code replaces its bolt with one of `ItemInfo.Damage` 85 and a head hit adds the player's `Arrow/Bullet Damage` of 100
- **THEN** its page shows 85 for a body hit and 185 for a head hit

#### Scenario: Powerful Blunderbuss
- **WHEN** its fire code spawns 15 pellets that carry no damage
- **THEN** its page shows 15 pellets that deal 0 on the body and 20 on the head

#### Scenario: Shield block and charge
- **WHEN** a shield reduces stamina loss on a block and deals damage only on a charge
- **THEN** its page shows the block cost, blocks available before that cost applies, and charge damage separately from ordinary hit damage, which is absent

### Requirement: Ranged projectile groups
Projectile groups with different damage or conditions SHALL be shown separately. The first group SHALL supply the card, tooltip comparison and numeric damage columns. The numeric projectile count SHALL include unconditional groups, and conditional groups SHALL carry their condition.

#### Scenario: A shot with mixed damage
- **WHEN** a shot fires one bullet and delayed pellets with different damage
- **THEN** its page shows the bullet and pellets as separate groups with their own damage and counts all of them in the total per shot

#### Scenario: A conditional early bolt
- **WHEN** a crossbow can hit with a different bolt before its usual bolt takes effect
- **THEN** its page shows the generic bolt's damage as a conditional group and the unconditional projectile count remains one

### Requirement: On-hit effects
A weapon that applies an effect when it hits SHALL publish the effect, its chance per hit, its amount and its duration as the code applies them.

#### Scenario: Poison Pike
- **WHEN** Poison Pike's hit code rolls 1 in 5 and poisons for 15 per second over 10 seconds
- **THEN** its page lists Poison with a 20% chance, 15 damage per second and 10 seconds

### Requirement: Item status
Every item SHALL have one status: obtainable through a known source, no known source, or not obtainable in normal play. An item SHALL be marked not obtainable in normal play only when every reference to it lies in an excluded level or other content that the game cannot reach, and the evidence SHALL be listed in the maintainer report.

#### Scenario: Armor only in a test map
- **WHEN** Allseer's Judgement is referenced only by a test map's loot array
- **THEN** its page states that it is not obtainable in normal play

### Requirement: The game's displayed value beside the applied value
Where a lab run read an item's tooltip and it shows another value than the fact the catalog publishes for a known reason, the fact SHALL carry the value the game displays, so the page can show both.

#### Scenario: Armor without a table row
- **WHEN** Leather Pants' tooltip shows ARMOR: 4 and equipping applies 0
- **THEN** its armor fact is 0 and carries the displayed value 4

#### Scenario: Weapon tooltip damage differs from a normal hit
- **WHEN** an observed weapon tooltip shows damage different from its known melee or first projectile group's body damage
- **THEN** its tooltip difference names `weapon-tooltip-damage` and its Bugs row states the applied damage before the tooltip value

#### Scenario: Shield tooltip damage without an applied fact
- **WHEN** a shield's observed tooltip shows Damage
- **THEN** it notes `weapon-tooltip-damage` and carries the tooltip value in its issue note without adding a Damage fact
