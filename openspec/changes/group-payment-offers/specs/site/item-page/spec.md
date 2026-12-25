## ADDED Requirements

### Requirement: Purchases by merchant and location
Buys SHALL group only the current item version's payments by seller key and locations. A name alone SHALL NOT establish identity. Each group SHALL name the merchant and link known places. The price heading SHALL name the currency and each product SHALL link to the matching offer. The section count SHALL count offers.

#### Scenario: Same-name merchants
- **WHEN** two Chapter Quartermasters sell Chapter Boots for Divine Favor in Hammerstead and Runehill
- **THEN** each town has a separate merchant table and its own link to the corresponding price on Chapter Boots

#### Scenario: A merchant with several currencies
- **WHEN** Professor Cairnbrook sells different products for three payment items
- **THEN** each page shows only what its payment item buys

### Requirement: Payment conditions and direct arrivals
The section SHALL show a requirement once when it applies to every offer. Other conditions SHALL remain beside their offers. A direct link SHALL reveal and focus the target row with its seller, known places, currency, price and all applicable conditions.

#### Scenario: Partial restriction
- **WHEN** one seller requires a quest and another does not
- **THEN** the quest appears only on the restricted offers

#### Scenario: Linked offer in a long list
- **WHEN** a reader follows a price to a payment beyond its group's initial rows
- **THEN** the matching row opens in view with a return link to that exact price
