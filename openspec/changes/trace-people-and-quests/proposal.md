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
