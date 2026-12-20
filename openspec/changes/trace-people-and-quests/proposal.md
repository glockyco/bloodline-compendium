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

## Invitation and photographs

Use the December 20 fingers and landmarks runs on 24464547. The first run used a fresh character, direct travel, forced conversations and the civilian pickpocket handler. The quest manager advanced once per unseen worker in Elderglen from zero to five and kept five across travel. No quest credit was supplied. Eamon paid 25 gold, crossing a level. The invitation remained open after deferral and the return conversation offered acceptance again. Joining increased the completion count once and paid 25 gold and 50 XP. Speak to Eamon for his welcome before trading. Another check before joining gave directions to the tall building instead of a trade option. The checks do not establish an approach route, a failure penalty, or whether the same civilian can count twice.

The selected comparison was 146 A. Keep the names and places together beneath Rewards. Profile roles are per person, so a single town can still host both ends. The selected photos show the entrance landmark in the walkthrough and the people at their workplaces on profile pages. Keep the Company rules attributed to Baird.

Pass the fingers directory alongside the first two runs to the portrait tool. For the four local photographs run `node tools/runtime/guide-scenes.mjs <landmarks-run> vouched-for=gate baird-fast-fingers=baird-close eamon-flannery=eamon-fence nessa-flannery=tavern` from the repository root in the development shell. Review each camera pose before publishing again. The local sidecars preserve camera arguments, placement and hashes. The site receives only WebP files.
