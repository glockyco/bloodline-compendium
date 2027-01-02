---
name: runtime-checks
description: Use when a fact about The Bloodline needs an observation in the running game, when rechecking a known issue or a game update, or when capturing screenshots or model renders.
---

# Runtime checks

Run lab commands with `bun tools/runtime/lab.mjs <command>` inside `nix develop`. Without arguments the lab lists its commands. It drives a separate copy of the game so it can record observations without touching the Steam installation or its saves.

## Start a session

1. Run `prepare` before the first launch, after a game update, or after changing the [bridge](../../../tools/runtime/bridge/main.lua). Keep `labDirectory` outside the Steam library so the lab copy stays separate.
2. Use `launch` for game values and item tooltip reads. Use `launch render` for screenshots, model renders or checks that need drawn poses. Both run off screen.
3. At the main menu, run `new-save <name>` to create a character. Pick an unused name of at most 20 characters. The game truncates longer names and loads an existing name instead of creating a character. Then run `close-tutorials` to dismiss popups that pause play.
4. Use `begin <label>` to put a separate observation in its own run without restarting the game or resetting the save. Keep the run path that `launch` or `begin` returns so the evidence can be found. Run `quit` when finished. It stops only the process the lab started.

Use `launch window` only to test what needs the real cursor. Hovering needs an operating system mouse move, not a move from the player controller. Ask before using this mode because it takes focus and the mouse. See the [desktop helper header](../../../tools/runtime/desktop.swift) for window IDs and mouse input. `screencapture -l <window id>` captures just the game window.

When replacing the UE4SS pin, try a stable release first because experimental releases can drop old archives. See the compatibility note beside the [pin](../../../tools/runtime/lab.mjs).

## Recheck a prepared build

When Steam has moved on, set `BLOODLINE_LAB_BUILD` to the numeric build ID for every command from `status` through `quit`. The archived lab copy must already be prepared and its saved Steam manifest must match the app, build and installed depots in `artifacts/<build>/records/build.json`. Check the selected build and copy with `status`. Use a fresh character. Unset the variable before preparing the installed game. Never use observations from a different build to certify a release.

## Quest checks and location shots

- Record the active objective, completion count, currency, level and XP before and after the hand-in. An objective can reset on completion. Check the completion count before calling it lost progress. Count the delivered items too, because some replies only check the quantity and leave the items with the player, and the guide says so. Separate the hand-in from later dialogue and check whether postponing a decision changes the replies on return.
- Distinguish what the action established. Calling a civilian’s pickpocket handler tests quest credit. It skips approaching the target and pressing the key. A direct level change tests the destination only. Save first with `eval tools/runtime/checks/save-game.lua` when progress must survive travel.
- For directions, capture a landmark from the player’s approach and verify the target up close. Wait for the level fade to clear. Keep a UI shot when a marker matters, then use `capture-screen <name> noui` for the article. Open the saved file and check that the landmark is identifiable at phone width. Keep the run and its hashes outside Git.

### Framing a location or character

Decide what the player should recognize at the final display size. A building needs its silhouette, approach and one nearby reference. A character benefits from a visible face, gesture and workplace. For a container, keep enough of the room to distinguish it from similar containers.

Use [scene-camera.lua](../../../tools/runtime/checks/scene-camera.lua) with the full world, a placed actor in `landmarks`, `landmarkRequired: true`, an XYZ offset, aim height and field of view. The camera hides the pawn. The separate `noui` option hides the HUD. Use a candidate from either side and one from farther back when the first shot hides the roof, cuts a face or puts the camera inside scenery. Check the target after the level settles because an actor can move away from its starting position.

For the photo behind a creature, run `bun tools/runtime/creature-scene-sweep.mjs <build>`, name the best capture of each place in [creature-scene-choices.json](../../../tools/runtime/creature-scene-choices.json) and publish with `bun tools/runtime/publish-creature-scenes.mjs <build>`. For portraits of merchants and other people on place pages, run `bun tools/runtime/people-portrait-sweep.mjs <build> --first`, look at the captures, then run it without `--first` and publish with `bun tools/runtime/publish-people-portraits.mjs <build>`. Both start the render game themselves and restart it every five levels, because it takes about 13 GB and grows as it visits levels.

Compare candidates at the size of the actual card or step. Reject frames where the viewer needs a map marker to see the subject. For a reviewed speaker or hand-in use `node tools/runtime/guide-scenes.mjs <run> <guide-slug>=<shot-name>` from the repository root. Capture immediately after the camera command so the publisher can validate their relationship. Keep the local pose sidecar for retakes. Open the built page and its enlarged image to check both rendered files.

## Drive the game

Use the game's bound handlers rather than clicking by screen position, so the check calls the same code as the player's action. Writing a gameplay field skips that code, so do it only to set up a check or to supply a called function's inputs. Name it in the `-- lab setup:` line and restore the inputs afterwards. Read the [command headers](../../../tools/runtime/commands/) for arguments. The run records a command's `-- lab setup:` annotation when it does something a player could not, such as `give` or `take-damage`.

- Run `open-sheet` before `equip`, `use`, `unequip-all` or a tooltip read. Use only the slots the current sheet shows because replaced slots can stay alive and no longer respond. The `open-sheet` header explains how to refresh the grid.
- Use `read-tooltips` to inspect the current inventory or `tooltip-batch` to read a list of items. For a screenshot of several tooltips, use `place-tooltips` before capturing, then `clear-tooltips`. Use a disposable inventory because `tooltip-batch` and `clear-tooltips` can empty it.
- Read the game state with `player`, or use `sample` for values before, during and after an action. To check what a function returns, inspect its parameters with `params` and invoke it with `call`.
- For a custom check, use `eval <file> [json]`. The run records the Lua it executes. Use the [shared helpers](../../../tools/runtime/commands/_prelude.lua) to skip class defaults and templates when looking for live objects, and use `field` for struct fields whose stored names carry GUID suffixes.

## What an observation must show

Use the running game to check what it does or shows. A published fact is a value read from the game's data, a formula read from its code, an observation from the running game, or unknown. Only a lab run is an observation, and a value that a run measured stays one when it stands in for a formula.

- For what the player sees, capture the rendered interface. A shown-only inventory tooltip read also counts because it excludes text inside hidden or collapsed boxes. Do not use headless bound text, such as character sheet values, as evidence of what is shown. It can still hold the design-time text.
- For what the game does, such as damage dealt, armor applied or health restored, record the game's live values. Read the values behind the interface rather than measuring from a screenshot.
- Cite an existing run on the same build, or one that [carry-evidence.mjs](../../../tools/runtime/carry-evidence.mjs) carried over, if it answers the question. Repeat on a new save when the result can vary with position, timing, equip order or chance. A fixed value read from the game's data does not need a second run.

## Checks

After each game update, re-run the checks below on the new build and follow the [known issue recheck procedure](../game-issues/SKILL.md#recheck-after-a-game-update). Start with a new save for each check so earlier actions do not affect it. Read each script's header for arguments, required launch mode and what to compare. Run Lua checks through `eval` and run the shell and Bun scripts from the repository root.

### Items and combat

- [Tooltip sweep](../../../tools/runtime/tooltip-sweep.mjs): the tooltip text players see for published items.
- [Armor values](../../../tools/runtime/checks/armor.sh) and [armor slots](../../../tools/runtime/checks/armor-slots.sh): which equipment values and slots affect damage and speed.
- [Knee armor](../../../tools/runtime/checks/knees.sh): when knee armor starts to count.
- [Noted armor](../../../tools/runtime/checks/noted-armor.mjs): which individual armor items reproduce the known armor issues.
- [Food](../../../tools/runtime/checks/food.sh): immediate healing and health regeneration around a meal.
- [Ranged hits](../../../tools/runtime/checks/ranged.lua): damage from a shot using the game's bound inputs.
- [Known issue sweep](../../../tools/runtime/known-issue-sweep.mjs): repeats the known issues and gives a verdict for each. Run it once with `headless` and once with `render`, never beside another sweep, because there is only one lab game.
- [Issue screenshots](../../../tools/runtime/checks/issues.sh): the known issue cases with a picture of each step.
- [Hand frames](../../../tools/runtime/checks/hand-frame.lua) and [part sockets](../../../tools/runtime/checks/part-sockets.lua): held-item orientation for renders and how weapon parts join.

### Skills and crafting

- [Skill trees](../../../tools/runtime/checks/skill-trees.lua), [skill tooltips](../../../tools/runtime/checks/skill-tooltips.lua) and [skill ranks](../../../tools/runtime/checks/skill-ranks.sh): tree contents, tooltip facts and whether damage passives apply.
- [Input keys](../../../tools/runtime/checks/input-keys.lua): the keys the game maps to actions.
- [Progression](../../../tools/runtime/checks/progression.lua): levels, points, passive costs, skill unlocks, attributes and the hotbar.
- [Rule sweep](../../../tools/runtime/rule-sweep.mjs): the experience, price, level and attribute results that `bun run rules:check` compares with the site's rules.
- [Crafting tiers](../../../tools/runtime/checks/crafting-tiers.lua): what each crafting station offers at each level.

### Guilds

On a fresh headless character, use `eval tools/runtime/checks/placed-pickups.lua '{"open":"/Game/AdvancedLocomotionV3/Elderglen_Improved"}'` and wait for `probe` to show the Elderglen world and a live pawn.

- [Guild boards](../../../tools/runtime/checks/guild-contracts.lua). For each of `lionsmane` and `arosa`, run `open` then `complete` as described in the check. Compare the membership control, accepted reward, objective count and token delta. The lab supplies progress events.
- [Guild shops](../../../tools/runtime/checks/guild-shops.lua). After the board checks, run once per guild. Match the reward class to the payment class. Compare refusal below the price with the exact-price purchase. This opens the shop preset directly and skips merchant dialogue.
- [Paper contracts](../../../tools/runtime/checks/paper-contract.lua). Run with `{"action":"open"}` then `{"action":"finish"}`. Compare gold and Iuba separately. This isolates the completion handler using the game-generated contract. It does not test the objective.

### Levels, resources and events

- [Placed pickups](../../../tools/runtime/checks/placed-pickups.lua) and [completed tags](../../../tools/runtime/checks/completed-tags.lua): which pickups are in play and what the game records when they are taken.
- [Level triggers](../../../tools/runtime/checks/level-triggers.lua): where trigger volumes sit relative to named places.
- [Live maps](../../../tools/runtime/checks/live-maps.lua): what a placed actor's map property contains after inheritance.
- [Creature hits](../../../tools/runtime/checks/creature-hits.lua) and [creature hit sweep](../../../tools/runtime/creature-hit-sweep.mjs): the health a creature's hits take from an unarmored player who does not block. The catalog reads most ordinary hits from the attack animations. Fight a creature only to see whether an attack lands or which attack an amount belongs to, because a fight takes up to 90 seconds and often misses. Two attacks that land in one frame are recorded as one hit.
- [Creature hitbox](../../../tools/runtime/checks/creature-hitbox.lua) and [creature hitbox sweep](../../../tools/runtime/creature-hitbox-sweep.mjs): what a touch of a creature's open hitbox takes, in about 3 seconds per creature. Use it to test the catalog's hitbox rule on every creature after an update.
- [Harvest census](../../../tools/runtime/checks/harvest-census.lua) and [harvest sweep](../../../tools/runtime/harvest-sweep.mjs): which harvestables are in play in one level or across the build.
- [Harvest presets](../../../tools/runtime/checks/harvest-presets.lua) and [harvest yield](../../../tools/runtime/checks/harvest-yield.lua): loot and level requirements, experience and bonus chances.
- [Crop yield](../../../tools/runtime/checks/crop-yield.lua): how many items a crop gives at each Farming level.
- [Gold payout](../../../tools/runtime/checks/gold-payout.lua): which ways of collecting a Bag of Gold or Gold Coin pay into the wallet, and what a pickpocketed and a killed civilian give.
- [Fishing pool](../../../tools/runtime/checks/fishing-pool.lua): which catch table a cast uses at normal, special, sand and lava spots.
- [Scripted rewards](../../../tools/runtime/scripted-reward-sweep.mjs): what each puzzle, challenge, scene and creature script hands out, and that a reward with a requirement needs it. The sweep calls the event in its own level. Run it when the catalog says that a function it holds as read changed.
- [Lever handles](../../../tools/runtime/checks/lever-handles.lua): how far from its gate each handle lands in the Tomb of the Betrayer.
- [Creature animation](../../../tools/runtime/checks/creature-animation.lua): which creatures the game creates no animation for.
- [Outcrops](../../../tools/runtime/checks/outcrops.lua) and [populators](../../../tools/runtime/checks/populators.lua): which resources a dungeon spawns and which spawn settings are live.
- [World map events](../../../tools/runtime/checks/world-map-events.lua), [camp map events](../../../tools/runtime/checks/camp-map-events.lua) and [calendar events](../../../tools/runtime/checks/calendar-events.lua): events that appear, what camps spawn and where the calendar schedules events.

Run `catalog` again after the checks so it can compare the new observations with the published facts. Use the [game issues skill](../game-issues/SKILL.md#who-owns-a-disagreement) to assign ownership when a result differs.

## Captures

- `capture-screen <name>` keeps an engine screenshot with the interface. Add `noui` for the scene alone.
- `capture-model {"item": "<class path>", "name": "<name>"}` renders an item alone, with a transparent background, at a clear noon, in the light of the character sheet's own preview. Armor shows as the preview character wears it, weapons and other items as their own model, and a weapon part needs `"part": {"mesh", "materials", "scale"}` from its `WeaponComponentTable` row. `openspec/changes/archive/2026-11-01-establish-reference-architecture/design.md` records the presentation and `openspec/changes/archive/2026-11-22-add-item-renders/design.md` what each kind of item shows.
- `capture-creature {"creature": "<class path>", "name": "<name>"}` spawns a live creature and renders its idle pose with its equipment and a transparent background. The command samples a fixed frame from a reviewed sequence on the creature's actual skeleton, because an animation Blueprint's idle may crouch, aim or run a spawn montage. Walking creatures stand on a studio floor. Flying and swimming creatures keep their movement mode. The sweep fails when the sequence cannot play on the rig, the body stays in its reference pose, or the creature does not settle. Kept captures record pose, subject bounds, head position and confirmed crit spot sockets. The sweep and publisher are in [CONTRIBUTING.md](../../../CONTRIBUTING.md#run-the-game-for-pictures-and-counts).
- Review the creature publisher's contact sheet for incomplete bodies, bind poses and non-idle poses. Record each rejected PNG's SHA-256 and reason as described in the [publisher header](../../../tools/runtime/publish-creature-renders.mjs), then publish again.
- `new-save <name> female` creates the character with the female body, so worn armor renders its female meshes.
- `render-sweep.mjs <build> [female]` renders every published item and `publish-renders.mjs <build>` checks and publishes the renders, as [CONTRIBUTING.md](../../../CONTRIBUTING.md#run-the-game-for-pictures-and-counts) describes.
- `eval tools/runtime/checks/item-meshes.lua {"items": [...]}` lists the meshes each item's own actor draws, which tells items without a model apart from failed renders.

Captures need `launch render`.

## Troubleshooting

- If launch times out waiting for the bridge, check `ue4ss/UE4SS.log` in the lab copy for startup errors.
- `No live <class>` means no instance matched. Use `probe` to check the loaded world, pawn and requested classes before trying the command again.

## Lessons from quest photographs

- A detached camera does not bring distant actors into the player's interaction range. Look for an actual visible subject and a prompt, then compare the objective or inventory before and after Interact. A direct handler may run even on a hidden actor.
- For a wandering actor use `actorRelative: true` with X forward, Y right and Z up. Inspect the saved frame for floating world markers even with the HUD hidden. Favor context when it identifies a place, and move closer when foreground objects conceal the target.
- For dark interiors try a modest `fill` with `offset` from the subject and `intensity`. Compare with the unlit view. The camera clears the last lab light between shots. Keep UI evidence separate. Check both the built thumbnail and full-size image against the selected sidecar.
