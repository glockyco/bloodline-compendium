## Context

Use the [weapon quality runs](../../../artifacts/24464547/runtime/craft-quality.md) for the difference between recipe weapons and assembled copies. The [issue checks](../../../artifacts/24464547/runtime/issue-checks.md) distinguish behaviour a player can reproduce from behaviour that needs a hidden handler. Reproduced defects, including the Trading damage discrepancy and Foragers Feast, belong in the [issue registry](../../../issues/known-issues.json).

## Goals / Non-Goals

**Goals:**

- A part, quality, armorsmithing quality, rune or enchantment shows on the reference what it does to the finished item, with the rule's arithmetic.
- The weapon builder, the armor pages and `add-equipment-planner`'s Equipment compute from the same rules.
- Every published crafting rule rests on a lab run of the crafted and equipped item.

**Non-Goals:**

- The planner's Equipment and Item Bar, which `add-equipment-planner` adds.
- Combat simulation and damage per second.
- Crafting optimization, such as the cheapest route to an item.
- Station locations belong on place pages. Station types belong with recipes and professions rather than on separate station pages, as the [crafting comparison](../../../artifacts/design/process/trial/77-step-4-review.md) explains.
- Farming mechanics beyond the published yields, growth times and levels, which wait for the mechanics guides.

## Decisions

### Crafting rules and item sources stay separate

Publish a shared crafting model for the weapon builder, the reference and Equipment. Item sources keep explaining how to get an item, including how to learn its recipe. The crafting model explains what a player makes and lets the shared rules evaluate an individual copy without treating every possible assembly as a catalog item.

Only assembly gives a grade. A weapon made from a recipe always has its class's damage, speed and value, so its page keeps those values. A grade scales what the item stores and what the equipped weapon uses by different factors: at grade F, 0.5 for the stored damage and value and 0.8 for the equipped damage and attack speed.

### Reference before the planner

An assembled weapon depends on its parts and the grade of its copy, so Equipment cannot reconstruct it from an item page alone. The reference ships the rules first. [Equipment](../add-equipment-planner/design.md) can then use the weapon builder's editor rather than introducing a second way to choose crafted gear.

### Lab first

Publish a rule after a lab check observes the crafted and equipped item, following the [runtime-checks skill](../../../.agents/skills/runtime-checks/SKILL.md). Verify recipe Craft and the assembly minigame separately. When testing Auto Craft, distinguish a player control from a handler invoked only in the lab.

### Recipes and treatments stay, other cooking and farming do not

Recipe learning answers how to get crafted gear and meals, so it belongs here. Ingredient pages should keep treatment effects only when the cooking or potion window applies them. The planner's Effects section can use those verified results without making this change a guide to other cooking and farming mechanics.

## Risks / Trade-offs

- Keep stored and applied stats distinct. The Trading issue shows why the equipped calculation cannot stand in for every tooltip, even for the same assembled weapon.
- Rune and enchanting values may be random within ranges. Pages then show the range and its odds, not a single number.

## Open Questions

- Which parts fit each weapon, including parts with an empty type filter, and how their contributions combine. The crafting window's acceptance needs checking because the table does not settle those cases.
- Armor by class and quality, required levels, material costs and rune slots per armorsmithing quality.
- Attunement effectiveness and break chance by tier and level, and what enchanting changes.
- How a recipe becomes available to the player.
- Which treatments the cooking and potion windows apply.
