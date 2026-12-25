## 1. Evidence

- [ ] 1.1 Equip items into each of the 13 worn and held slots and the Item Bar through the character sheet's own handlers in the running game, record which items each takes and what it refuses, and keep it as a check under `tools/runtime/checks/`
- [ ] 1.2 Read walking speed at several Light, Medium and Heavy Armor levels with the same armor, and record whether the levels change anything else

## 2. Planner

- [ ] 2.1 Write the items each slot and the Item Bar take as planner inputs under the planner route's budget, and verify Winter Warden Cuirass is offered for the chest and refused elsewhere
- [ ] 2.2 Add the Equipment tab with found and crafted gear, armor levels, and armor and walking speed in the summary from the shared rules, and verify the Winter Warden Cuirass, Leather Pants, Broad Knee Guards and a crafted greatsword against the lab runs
- [ ] 2.3 Add the Item Bar tab with Equipment's item choice, and verify a potion on its third slot
- [ ] 2.4 Carry Equipment, armor levels and the Item Bar in build links, saved characters and the text copy, and verify an older link opens unchanged and a full build with crafted pieces stays within 1,500 characters. The text copy lists the armor levels, each piece under its slot with its page link or its crafted choices, and the Item Bar in order
- [ ] 2.5 Name a shared build in the Character summary. While a shared link is open as a preview, the summary shows the active saved character's name above someone else's build. Compare wordings as the compare-options skill describes, and verify with a saved character and a shared link
- [x] 2.6 Make the skill and discipline pages' character cue check skill points as well as levels. `CharacterCue.svelte` says a character "can unlock this skill" when its tree level is enough, even with no skill points left. Compare wordings, and verify with a character that has the level but no points

## 3. Integration

- [ ] 3.1 Run every check, rebuild real data, review the planner on real data at 1440, 768 and 390 px, and record the review in the commit bodies
