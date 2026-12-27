## 1. Evidence

- [ ] 1.1 Locate the crafted armor classes and the functions that apply weapon assembly, armorsmithing, attunement, enchanting and recipe learning, and record them with statement citations in `artifacts/24464547/runtime/crafting-trace.md`
- [x] 1.2 Craft a recipe weapon and an assembled weapon through Craft, Auto Craft and the minigame, read each copy's grade and its stored and equipped damage, speed and value, and observe a hit, in runs `craft-quality`, `craft-quality-assembly` and `craft-quality-blank`
- [x] 1.3 Find which parts the crafting window accepts. It offers every owned part of a slot's kind and ignores `TypeFilters`, and `tools/runtime/checks/weapon-assembly.lua` reads its lists and sums
- [ ] 1.4 Craft armor at each armorsmithing quality and read its armor, attune a rune at attunement level 1, and enchant a weapon and read its value in the running game, repeating a result that a random roll can change
- [ ] 1.5 Cook a meal and craft a potion with a treated ingredient, such as chopped Gildleaf, and record which treatments each window applies and what the result applies when eaten or drunk
- [x] 1.6 Check which crafting defects a player can reproduce. Record the grade D spear's lower damage in Theo Macgowan's Trading tooltip. Copper Claymore's extra "Quality: S" weapon requires a hidden handler and is not a known issue.
- [ ] 1.7 Record each result with its run in `artifacts/24464547/runtime/craft-quality.md` and as a check script under `tools/runtime/checks/`
- [ ] 1.8 Check which window shows a crafted weapon's stored damage. The reproduced grade D spear issue shows Theo Macgowan's Trading tooltip reading the stored damage while the character sheet rounds the applied value. Publish the stored damage for the windows that show it.
- [ ] 1.9 At the Focus Assembly Table, assemble a four-part wand, open the grip recipes with unequal Weaponsmithing and Focus Crafting levels, and craft a Galeheart Wand Focus and read the class and name granted. At the Necromancer's Altar in the Three Sisters Forest, craft Undead Thrall and Suicide Skeleton and read the materials taken. Read [Crafting options](../../../artifacts/audits/missed-sources/crafting-options.md), "The Focus Assembly Table builds a named wand from four parts", "The Focus Assembly Table also offers wand grips, using Weaponsmithing levels", "Choosing Galeheart in the recipe window awards the Emberglass Wand Focus class" and "The Necromancer's Altar can grant an Undead Thrall or Suicide Skeleton using the wrong recipe". Name the table as a second station on wand grip pages, publish the altar's two products as the lab shows them, and record a reproduced Galeheart or altar defect through the game-issues skill

## 2. Catalog

- [x] 2.1 Read the hand-mapped recipes of `Crafting:Get Correct Item`, and verify Copper Claymore's 25 damage version gains its recipe and Round Mace goes to the report
- [ ] 2.2 `crafting.json` holds the weapon types, their part kinds and what every part adds. Add the lab-confirmed quality grades and multipliers, and verify a greatsword's parts and its damage at one grade. Publish for each grade the minigame result it needs and both factors, and verify the spear whose parts sum to 15 damage: at grade F it stores 7 damage and hits for 12
- [ ] 2.3 Add armorsmithing qualities, levels, armor by class and quality, rune slots, how they change the experience for crafting the piece, and material costs, and verify one quality's armor against the run
- [ ] 2.4 Add rune attunement and enchanting rules confirmed by the lab, and verify the break chance at attunement level 1. Link the Arcane Enchantment and Arcane Pulse rows under Harvested from Kills on Divine Favor to where they are published
- [ ] 2.5 Read how a recipe becomes available to the player and publish it as the recipe's learning, and verify Apple Pie
- [ ] 2.6 Publish ingredient treatments as the lab applied them, and verify Gildleaf's chopped effect

## 3. Rules and pages

- [ ] 3.1 Add weapon assembly, armorsmithing and armor rules to `site/src/lib/rules/` with worded steps, citations and recorded-run checks, and verify them against the lab runs with `rules:check`
- [ ] 3.2 Show part, quality and armor facts on item pages with the rule's arithmetic, and verify Angled Iron Blade and the Winter Warden Cuirass. Name on each part page the weapon families the part fits. An armor page shows how much damage the piece removes and what it costs in walking speed, and the reader can enter their other armor and their level in its armor class. Verify with the Winter Warden Cuirass alone at heavy armor level 1: a hit of 20 becomes 17.4 and walking speed falls from 350 to 307
- [ ] 3.3 Build the weapon builder from `CraftingData` with its state in the address and links from part pages, and verify a shared greatsword address. The reader chooses a weapon family, a part for each part kind and a grade, and sees the finished weapon's damage, speed and value with the arithmetic. A part page's link opens the builder with that part chosen

## 4. Integration

- [ ] 4.1 Run every check, rebuild real data, review the weapon builder, part, armor and profession pages on real data at 1440, 768 and 390 px, and record the review in the commit bodies
