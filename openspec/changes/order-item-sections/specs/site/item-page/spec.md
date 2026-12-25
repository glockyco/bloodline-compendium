## MODIFIED Requirements

### Requirement: Console command
Every item page SHALL place Console Command after its confirmed sources, Used For, outgoing Harvested from Kills and Buys, in that order, omitting absent sections. Unconfirmed sources and Bugs SHALL remain after Console Command. If the console can give the item, the section SHALL identify spawning as a cheat and let the reader reveal the command, how to enter it, a copy button and how to request more. Otherwise it SHALL say the command cannot give the item.

#### Scenario: Item the console can give
- **WHEN** a reader opens Basic Iron Spatha and shows the command
- **THEN** the page shows `AddItem BasicIronSpatha` with a Copy button

#### Scenario: Item the console cannot give
- **WHEN** a reader opens Cooked Rabbit Meat
- **THEN** the Console Command section says the `AddItem` command cannot give it

#### Scenario: An ingredient accepted as payment
- **WHEN** a reader opens Iron Ore
- **THEN** Used For precedes Buys and both precede Console Command
- **AND** unconfirmed ways follow Console Command
