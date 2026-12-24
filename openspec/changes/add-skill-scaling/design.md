## Context

The [static trace](../../../artifacts/24464547/runtime/skill-scaling.md) follows each skill to the code that applies its hits. The [lab evidence](../../../artifacts/24464547/runtime/skill-damage.md) records which hits and costs were observed, and links to their runs. The trace identifies what to test, not what to publish on its own.

## Goals / Non-Goals

**Goals:**

- A player can read on a skill page what makes its damage grow, and by how much at full ranks.
- A player can read on a passive which skills it affects.
- The planner shows the damage and mana cost a build's skills have.
- Every published coefficient rests on a lab measurement, and every lab-confirmed mismatch with a description is a known issue.

**Non-Goals:**

- Damage per second, rotations or combat simulation.
- Damage-over-time totals, which depend on the target's status handling. Pages state the tick and duration the code supplies, where the lab confirms them.
- Enemy armor and resistances, which arrive with creatures.

## Decisions

### Inputs, not formulas per skill

Represent damage as a base and typed inputs instead of a formula per skill. Shared rules let the reference and planner evaluate the same input in the same way and explain the result. Keep an unverified input unknown rather than computing it from a helper that may not reach the hit.

### Lab before publishing

Verify each input through a cast that changes that input and measures what lands or what the cast spends. Use the [trace's lab plan](../../../artifacts/24464547/runtime/skill-scaling.md#lab-measurement-plan) to choose the controls. For damage, compare individual hits against the same undefended target, not the sum of all hits or the damage assigned to a spawned actor.

### One sentence per skill, published only where measured

Use one sentence with links and the combined effect, rather than repeating the discipline page's passive table on every skill page. It appears only when a lab run saw one of the skill's hits rise by the full bonus of its discipline's damage passives.

A helper can compute the bonus without passing it on, or pass it on to only one of several hits. Use the [rank sweep](../../../tools/runtime/checks/skill-ranks.sh) to confirm that a hit uses the full bonus. Isolate casts across skills so a lingering effect cannot be mistaken for a later skill's damage. A cast that does not land is not evidence of fixed damage.

Keep the inverse relation in catalog data so the passive reference can list affected skills without repeating each passive's bonus.

### Applied base, not the tooltip's

Use the base the hit applies, not the tooltip's base, so the game card and the planner can use the same applied value. Use the existing Bugs section for a reproduced mismatch rather than adding a second link beside the game card.

### Mismatches are game issues

Use the [game-issues skill](../../../.agents/skills/game-issues/SKILL.md) to distinguish a reproduced game defect from an unconfirmed result. Put the reproduction in the [issue registry](../../../issues/known-issues.json) and keep the measured value on the page.

### Evidence applies to the build it measures

Publish melee scaling as observed, not as expected after a balance update. Record the results again on each new build, because `rules:check` compares only with results of the same build.

## Risks / Trade-offs

- A skill can hit through several actors, ticks and branches, so one "damage" per skill can mislead. Pages list each scaled hit by what the player sees, such as the projectile and the burning ground, where the lab separates them.
- Headless casting may not reproduce held input. Use render mode when the check needs the normal input path.

## Open Questions

- For [task 1.6](tasks.md#1-evidence), hold the normal hotbar input for Walking Capacitor and distinguish its hit branches. The [channel attempt](../../../artifacts/24464547/runtime/skill-damage.md#other-tooltip-base-candidates) explains why a single cast request does not settle its base.
- For [task 1.7](tasks.md#1-evidence), vary mana passive ranks in a dedicated run. The [damage sweep](../../../artifacts/24464547/runtime/skill-damage.md#other-tooltip-base-candidates) found unexpected deductions for Lightning Fury, Thunderous Smite and Ice Spike, but did not test their mana paths.
- The [fixed-hit issue](../../../issues/known-issues.json) records spells that ignore damage passives. Whether the developer intended those exceptions does not change what the reference reports.
- How older passives such as Holy Retribution and Death's Embrace reach the skills of their trees in play.
- Whether Bestial Fury raises shapeshift damage at all.
