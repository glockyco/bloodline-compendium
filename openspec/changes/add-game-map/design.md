## Context

See the [proposal](proposal.md) for scope and the [map comparison](../../../artifacts/design/process/trial/100-game-map.md) for the order of work. The [generated map](../../../artifacts/24464547/map.json) holds the package classifications and counts.

## Goals / Non-Goals

**Goals:**

- One list of everything in the game files, complete by construction, with a state per part.
- States that follow from the catalog's own output where they can.
- A registry short enough to review, which a game update cannot silently outgrow.

**Non-Goals:**

- Recording every property the catalog reads. A package is the unit, and a fact's citations name its functions.
- Deciding which systems get pages. The map lists what is open, and each mechanic is compared before it is built.

## Decisions

### A package is the unit

A package holds one class, table, conversation, level or enum with its functions. Functions and properties are too many to classify by hand, and a folder is too coarse to notice a new class.

### The registry classifies by what a class is first, and by where it lies second

The first matching registry rule wins. Prefer ancestry because a class keeps its role wherever it lives. Use record kind and path rules for packages without a useful ancestor, then refine those groups as their systems are read. This keeps the registry short and makes new packages inherit a system only where a rule already covers them.

### Described and named are derived from output

Derive both states from catalog output instead of maintaining a second record of what the site covers. A mention or citation makes a package named, even if its folder is set aside. A page of its own makes it described. A mechanic page counts only the packages it explains as a whole, so one rule from a shared class does not imply coverage of the rest.

### The systems stand in the map, not in the maintainer report

Build the map after writing site data, since it uses that output to determine coverage. Keep the system breakdown in the map rather than adding a second account to the earlier maintainer report.

### Systems come from the registry, windows and placed objects from the records

Use windows and placed actors as clues to what a player can meet, not as proof that the player can interact with it. Objects that open a window or respond to overlap do not share a reliable interactable base class. Group both clues by system so a mechanic can be spotted even when nothing else in that system points to it.

### An open package does not fail the classification check

Open packages are known work. Unclassified packages fail the check because no rule accounts for them. The [coverage spec](specs/verification/game-coverage/spec.md) also requires rejecting pages that claim to describe packages that no longer exist.

## Risks / Trade-offs

- A folder-wide rule can hide a class that matters to players. Listing set-aside classes placed in levels gives reviewers a way to find them.
- A mention can look like evidence of a reading. The cited-function count distinguishes a reference to a package from a fact that rests on its code.

## Guild payment evidence

Use the [guild checks](../../../.agents/skills/runtime-checks/SKILL.md#guilds) when rechecking 6.10 and 8.2. The recorded inputs and outputs for Steam build 24464547 are in `artifacts/24464547/runtime/2026-12-20T10-59-29-993Z-guild-final/run.jsonl`. Match successful entries by their recorded Lua against the check files. Earlier exploratory calls in the run are separate observations.

Keep achievement-board and paper contracts separate. Compare each accepted board job with its inventory delta. The paper check measures gold and tokens independently. The older economy audit's statement that gold serves only as a calculation input conflicts with the Lionsmane observations. Do not extend the paper result to the Church without evidence of a playable route.

Membership is a temporary input. The board test supplies objective events, the paper test invokes completion directly, and the shop test opens each preset and supplies the shortfall after checking refusal. These checks cover payment logic. They leave ordinary quest progression, dialogue access and visible reward text for separate review.

### Joining through dialogue

Repeat on build 24464547 with a fresh character in Elderglen. See `artifacts/24464547/runtime/2026-12-20T16-02-43-282Z-guild-dialogue/run.jsonl`. Use `design-facts.lua` with `talk` set to the actor class below and `reply` set to a visible choice or Continue. Inspect the active speaker between steps.

1. Talk to `MarcusReed_C`. He refuses nonmembers access to quartermaster goods. Ask where to join and finish the conversation.
2. Talk to `AlfonsLagerfeld_C`. Ask to join, agree to the interview, identify yourself as the Harbinger, confirm and accept ordinary recruit status. Finish the welcome and decline the optional briefing. An early attempt to talk to Marcus during the briefing still showed Alfons's replies.
3. Talk to Marcus again. Accept the offer to trade. Check the live `CustomCurrencyShop_C` grid as in `guild-shops.lua`, omitting shop creation and purchase. The saved membership flag was true and the six entries included the Lionsmane Axe for 300 Iuba.

The lab opened the level and called Force Talk on placed actors. The game handled enrollment and opened the shop without any membership edit or direct shop setup. This verifies one route. It does not establish walking directions, exclusive enrollment options, other merchants' requirements or how long earning 300 Iuba takes.
