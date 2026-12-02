# Design

## Context

See the [proposal](proposal.md) for scope and the [cross-linking comparison](../../../artifacts/design/process/trial/110-cross-linking.md) for the evidence behind the choice to enforce coverage.

## Goals / Non-Goals

Goals: a check that sees every name a reader sees, counts that can only fall, and a page and preview for every kind readers meet.

Non-goals: linking names inside the game's own words, such as item descriptions and quoted dialogue, because the game does not link them and a link would change the quotation. Every mention need not be linked: one link per row or paragraph is enough.

## Decisions

### The unlinked-name check reads the built pages

Check the built HTML with real data so the gate sees site templates and catalog prose together. A catalog-only check misses the text the site writes. Read the kind from the link address where possible instead of putting a second copy on every link. Mark plain names with their kind because they have no address.

### Counts live in a recorded file

Make coverage a gate rather than a report, so a new page can expose gaps without letting them accumulate. Counts can only fall, and a fall requires lowering the record so it cannot be spent on later gaps. Keep counts in the repository and names in the generated report because the names come from game files. Fixtures do not use the ratchet because their names are invented.

### Wanted names are marked in text

Mark a wanted name in the text rather than guessing entity names from prose. The mark gives the build a way to find its uses before there is a page to link. Once the entity exists, treat the mark as stale so those uses become real links.

### Preview checks use the kind registry

The entity kind registry tells publication what needs a preview. Check it against the registered previews for pages and hosted entries so a new kind cannot silently ship without one. The shared presenter lets existing links use a new kind's preview without changing those links.

### One entity name style

Use the same link treatment with or without an icon so readers can tell what opens a page. A plain name keeps its surrounding text style. The [presentation spec](specs/site/presentation/spec.md) defines what the layout check enforces.

### Order of page kinds

Start with creatures because item pages already name them and places and effects can then link to them. The [tasks](tasks.md) give the order for later kinds. Compare standalone recipe pages with entries hosted on the pages of what they make, since both give recipe references a destination.

### Compare before settling a page design

Compare structures before committing to one, so the decision is about how the page should work rather than whether to accept a finished page. Follow the [page-design skill](../../../.agent/skills/page-design/SKILL.md) and its [comparison checks](../../../.omp/agents/comparison-check.md).

### Place pages describe the place

Group a place's content by what a reader can find there rather than by how each thing gives an item. The [place comparison](../../../artifacts/design/process/trial/116-place-pages-things.md) explains why one card per thing leaves room for future kinds such as quests and services. An item finder still answers the narrower question of how to get an item there.

Show calendar events on the places they can affect. Match calendar areas to places in the catalog so differences in the game's names do not need a page-level exception.

### Creature behaviour lines say what a player would not assume

Behaviour shows "Can run away.", "Does not climb after you." and "Can kick objects at you." only on the creatures they describe, and no line for a shield, armor that breaks, a weak spot or a disarm a creature lacks. Terror from Savagery and Mortal Fear make any creature run away, every creature can get crit spots, and nearly every creature on foot climbs after you, so a line that holds for almost every creature tells a player nothing. "Never attacks you." stays because few creatures never attack. The catalog reads each of these from the code that does it, in `CreatureFightReader`.

### Attacks stay a table

Attacks stays a table of each attack's notes, damage and range, Behaviour a list of sentences and Counts For a list of rows. A distance ruler and move cards with damage bars were compared against it and not chosen.

## Risks / Trade-offs

- A common word can also be an entity name. The [coverage spec](specs/catalog/link-coverage/spec.md) defines when to skip ambiguous names. Add a reviewed exception list beside the recorded counts only if a recurring false positive needs one.
- Page kinds can land independently. The ratchet keeps each completed kind's gains while the remaining kinds are still open.

## Open questions

What the code leaves open and no run has settled, including defects it suggests:

- The Undead Summoner (`Undead_Magician`) has a close range retreat in `Close Range Moves`, but nothing binds or calls that event, and nothing calls the Blightbringer's (`Necromancer_Magician`) `Begin Flee`. The bowmen and the pyromancer bind the same event, so both magicians may be meant to retreat.
- Whether a creature that never attacks, such as the Deer, ever enters melee attack or Defend, the only states in which the base scan kicks objects. The component's default transitions lead there, but no code seen switches these animals into them, so their pages leave kicking out.
- The Pig's idle rule to run from a `Friendly` actor has distance 0 and so never fires, while the Deer's and the Camel's use 2500.

## Where findings live

- Requirements: the [entity graph](specs/catalog/entity-graph/spec.md), [link coverage](specs/catalog/link-coverage/spec.md) and [presentation](specs/site/presentation/spec.md) deltas. Page design choices and screenshots live in the [comparisons](../../../artifacts/design/process/trial/). Code readings and lab observations go in the evidence the [page-design skill](../../../.agent/skills/page-design/SKILL.md) names.
- Names that the check reports: [generated link coverage](../../../artifacts/link-coverage.json) after each real-data build. The [recorded counts](../../../coverage/link-coverage.json) hold the ratchet, not the names.
- Open work: [tasks.md](tasks.md).
