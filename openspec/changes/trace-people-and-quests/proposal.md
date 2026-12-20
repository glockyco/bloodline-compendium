## Why

A shop name, a conversation and a quest title can each refer to several actors or stages. Readers need a route from a person to the right objective and back.

## What Changes

- Build a private evidence index from placed speakers, reachable conversation events and quest rows.
- Check examples in the game before choosing the layout for pages and previews.
- Separate a configured reward from an observed payout or a later choice.

## Impact

- Affected specs: catalog/entity-graph
- Affected code: catalog, dialogue analysis, runtime verification and future reference pages

## Where findings live

Use the ignored build's people-quests.json for candidates and runtime runs for observations. Keep comparison evidence under artifacts/design.
