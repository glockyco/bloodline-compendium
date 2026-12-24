---
name: game-issues
description: Triage disagreements between the catalog, game code and the running game. Use for tooltip differences, reproduced game defects, rechecks after updates or reports to the game's developer.
---

# Game issues

## Who owns a disagreement

Assign responsibility before recording the finding. When the game stores a value in more than one place, publish the one its gameplay code uses. Cite the function that reads it and confirm the value in the lab. A value that only the interface shows differently is a possible issue until a run reproduces it.

| Finding                                                                | Action                                                                                                |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| The catalog publishes a value the game does not apply                  | Fix the producer and add a regression test on invented data.                                          |
| A tool misreads correct behaviour                                      | Fix the tool.                                                                                         |
| A lab run shows the game contradicting its own code, data or interface | Add a game issue to `issues/known-issues.json`.                                                       |
| Code suggests a defect no run has reproduced                           | Record an open question in the change's design.                                                       |
| The cause is unknown                                                   | Use the catalog's maintainer report. It lists unexplained tooltip differences without a manual entry. |

Keep the applied value on the item page. If the different tooltip value is a reproduced defect, note it separately.

## Add an entry

1. Observe each claim and every entity the issue notes on the build it names. A matching data condition can also include entities that behave correctly. Follow [runtime-checks](../runtime-checks/SKILL.md) for what counts as an observation. A batch check such as `tools/runtime/checks/noted-armor.mjs` can cover many entities in one run. Add the reproduction to `tools/runtime/checks/issues.sh` so it is repeated after updates.
2. Use `KnownIssue` in [`SiteDataModel.cs`](../../../src/Bloodline/SiteData/SiteDataModel.cs) for fields. Follow `compare-options` for the player-facing wording and these rules:
   - Write the title in Title Case and name the action that fails, such as Equipping Knee Guards Does Not Update Armor, because a later armor change does update it.
   - When groups of items or places behave differently, say so in the title and give each group one `effectDetails` line with a sentence-case label. Keep a group on one line even when it occurs in several places.
   - Write steps that a player can follow without mods, each with its action and its result in separate fields.

   Use each build's `records/code/index.json` for citations. Start with `"report": "notReported"` and `"reportUrl": null`.
3. For item tooltip defects, see [`TooltipCheck.cs`](../../../src/Bloodline/Catalog/TooltipCheck.cs) and `KnownIssues.Attach`. Add a detector in [`KnownIssues.cs`](../../../src/Bloodline/Catalog/KnownIssues.cs) for other item defects. For kinds using `KnownIssues.RegistryNotes`, key the notes by entity in the registry.
4. Run `catalog` and verify the entry on Known Issues and an affected page. Missing issue references and invalid function citations are catalog errors. Name the reproducing runs in the commit body, not the entry.

## Recheck after a game update

After extracting and cataloging the new build, run the tooltip sweep, the [known issue sweep](../../../tools/runtime/known-issue-sweep.mjs) and the other [runtime checks](../runtime-checks/SKILL.md#checks). Add the build to `builds` for defects that still reproduce. A verdict of "missed" or "failed" says nothing about the defect. Investigate changed results, repeating variable checks as needed. Remove a fixed issue together with its notes, tooltip cause or detector. Review the new catalog's maintainer report for unexplained differences.

## Report to the developer

Use [`scripts/issue-report.mjs`](../../../scripts/issue-report.mjs) to draft the Discord report. Follow the posting approval rule in [AGENTS.md](../../../AGENTS.md). After posting, set `report` to `reported` and `reportUrl` to the message link.
