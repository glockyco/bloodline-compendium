## Context

The [armor observations](../archive/2026-11-01-establish-reference-architecture/design.md#what-the-running-game-showed) and [issue registry](../../../issues/known-issues.json) are the evidence for armor and movement totals. The [equipment comparison](../../../artifacts/design/process/trial/77-step-4-review.md) links the character sheet evidence and the earlier planner choices.

## Goals / Non-Goals

**Goals:**

- A shared build shows the gear it wears, with the armor and walking speed the game would give it.
- Found, bought and crafted gear share one slot and one choice of item.

**Non-Goals:**

- Companion and mount choices, which join with the plan's mounts and companions step and its pages.
- What consumables on the Item Bar do to the character, which joins with the planner's Effects section in that same step.
- Per-build social link previews, which the roadmap puts later.

## Decisions

### After the crafting reference

Equipment ships after `add-crafting-reference`, so its slot entries and link sections are designed once for found and crafted gear. Showing found gear first would leave assembled weapons out and need a second design of the same slots.

### Equipment and the Item Bar share an item choice

Keep the Item Bar separate from worn and held gear because the game uses it for a different purpose. Reuse the choice from Equipment so the player finds items the same way. Companion and mount wait for their own reference work because the character sheet suggests separate selection flows that still need checking.

### Slot entries

A slot holds either a found or bought item, by its catalog key and version, or a crafted piece, by its base and the choices `add-crafting-reference` publishes for it. Only the slot's acceptance check decides what the choice offers, and it rests on the lab, not on the item list's categories.

### Pieces, not equip order

A build saves the chosen pieces and not the order they went on, as comparison 77 decided, so the same gear is always the same build. The knee armor issue is named on the build instead. How the Equipment tab shows it is a comparison with the finished tab.

The armor total counts knee guards in full, as the game does once another piece goes on after them. It counts pieces that add no armor in the game, such as Leather Pants, as 0. A total that rests on an unverified rule reads Unknown.

### Armor levels in the build

A build saves its Light, Medium and Heavy Armor levels, as comparison 77 decided, so a shared build reproduces the walking speed its author planned rather than a guessed level.

### Links

Add sections to the existing link version rather than replacing the format. Older planners keep sections they do not understand, so saving or sharing a build there does not discard equipment. Check a full build with crafted pieces against the 1,500 characters of `maxLinkLength` in [link.ts](../../../site/src/lib/planner/link.ts) before fixing the encoding.

## Risks / Trade-offs

- Crafted pieces carry several choices, so a full build may outgrow the link budget. Choices then encode as indexes into the published lists, and the budget measurement decides before release.
- A slot's acceptance may depend on state the sheet checks at equip time, such as a required level. The planner then offers the piece and marks the condition, as it does for skills above their level.

## Open Questions

- Which items each of the 13 slots and the Item Bar take, including Heavy, Support and Mod.
- Whether armor levels change anything besides walking speed.
