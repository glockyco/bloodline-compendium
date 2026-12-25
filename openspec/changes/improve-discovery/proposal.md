## Why

Production offers the axe head before Lionsmane Axe and misses the planner entirely. Enter follows the first result.

## What Changes

- Prefer exact titles and named destinations in the existing result list.
- Preserve Pagefind for prefix and full-text results and the registry filter for every kind.
- Measure the built result order with real and invented queries.

## Impact

- Affected specs: site/presentation
- Affected code: static indexing, search and browser tests

## Player journeys on 24464547

Browser audit of the local build, using touch at 320 and 390 and keyboard and pointer at 768 and 1440. These are simulated journeys. No analytics, user interviews or new game sessions were used.

- A new player asking for the thieves guild previously saw nothing. The Company name led with a recommendation item. Both now lead with Eamon's satchel job, then Five Fingers and Vouched For. Follow Next quest twice, open Baird, go Back and choose Official Business. A first tap on an entity link previews it and the second opens it. Search results open on the first tap.
- A stuck player searching for Aldwyn Marr or Yasir Al-Karim previously landed at the top of Official Business. Check the visible sapphire and delivery headings after navigation. Preserve the contacts and location for the literal title Alina's Lead. A search for lockpicking should give controls while Lockpick keeps its item.
- A returning crafter asking where to find Iron Ingot can follow the link to Iron Ore and go Back. This checks navigation only. Actual crafting inputs and output still need verification.
- Check zero matches with a single unknown word, then enter a known title. Hyphenated nonsense can still return unrelated full-text suggestions. Full-text outage, failed title requests and delayed earlier queries were checked independently.
- Run the catalog first, then use `node scripts/guide-coverage.mjs artifacts/24464547` inside the development shell. The JSON is private. Compare the placement path against place-levels.json. One public place can cover multiple levels. Shared dialogue, missing speakers and unresolved quest keys require investigation before publication.
