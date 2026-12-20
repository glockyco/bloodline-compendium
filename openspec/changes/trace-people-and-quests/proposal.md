## Why

A shop name, a conversation and a quest title can each refer to several actors or stages. Readers need a route from a person to the right objective and back.

## What Changes

- Build a private evidence index from placed speakers, reachable conversation events and quest rows.
- Check examples in the game before choosing the layout for pages and previews.
- Separate a configured reward from an observed payout or a later choice.

## Impact

- Affected specs: catalog/entity-graph
- Affected code: catalog, dialogue analysis, runtime verification and reference pages, previews and navigation

## Where findings live

Use the ignored build's people-quests.json for candidates and runtime runs for observations. Keep comparison evidence under artifacts/design.

## Reviewed slice

The first set pairs compact character profiles with numbered quest walkthroughs. The private evidence includes the render, cache-test, guild-dialogue and placed-people runs from December 20 on build 24464547. The lab supplied materials and quest state for the hand-ins. The chest check invoked the bound interaction directly. Those observations support the interaction and payout order but do not establish every approach route or prerequisite.

Keep the site data and portrait captures on the same build. After generating the catalog, run `node tools/runtime/people-portraits.mjs <run-directory>` inside the development shell. Each PNG must come from the level placement, be named for the approved slug and match its recorded hash. Keep the run and its outputs outside Git.

## Stronghold and Brittlebean follow-up

Use the December 20 stronghold-guides run for the next three portraits and four walkthroughs. Pass both the placed-people and stronghold-guides directories to the portrait tool. The run log records the direct dialogue calls, the nine and ten mushroom threshold, the potion table and the quest manager readings. The satchel progressed through the merchant's reply. Five Fingers credit was supplied before joining through Baird.

After saving, the lab opened the destination levels directly and positioned the character beside each container. Interact at the on-screen prompt advanced each objective. Liquid Assets paid 100 gold and later 750. The next job paid 200 and later 1,500. Experience remains the listed value. The full routes and late collection after leaving are open questions.
