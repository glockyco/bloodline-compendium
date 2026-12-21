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

## Quest landmarks and profile photographs

The waypoints run on December 20 used build 24464547. It loaded levels directly, positioned the pawn and used the quest manager for setup. The interaction checks used the bound input handlers. The satchel used the merchant conversation. These checks cover what to look for at the target. They do not establish walking directions from the level entrance.

- Five Fingers reached five on visible civilians using Sneak and Interact. The immediate second attempt on the first civilian gave no additional credit. The earlier handler-only check cannot establish reachability because some workers can be hidden or unloaded. The verified locations are examples.
- Liquid Assets hid the case and disabled collision before activation. Activating the quest revealed the case on the same barrel. The Dwarven Cache left the chest visible but disabled collision before activation. Interact at each prompt advanced its objective from zero to one. The two containers need different advice.
- The photographed mushroom gave one Goblin Mold Mushroom through Interact. Count the inventory before delivery. The earlier potion run verified the pictured station. The named merchant beside the well credited the satchel. Marek walks, so his photo is a sighting.
- The reader prefers enough context for orientation when it helps. Retain the banner and pillars, well, rack or walkway when legible. Favor a closer frame when foliage hides the subject. Dornscheidt's Bot has two linked materials and no single verified gathering site. Keep the item sources until a photo answers a specific question.

After regenerating the catalog for this build, run the previous four selections and then the following from the root with the waypoints run directory. Keep PNGs, derived files and sidecars in artifacts.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-20T20-29-04-405Z-waypoints marek-osterhout=marek5 thomas-dornscheidt=thomas6 pembroke-wells=pembroke6 marcus-reed=marcus11 an-honest-mistake=merchant5 five-fingers=worker126b mold-on-the-walls=mold25c potion-basics=table8 liquid-assets=liquidwide the-dwarven-cache=cache7
```

## Company jobs on build 24464547

In the isolated company run, start from a disposable character. Use dialogue for the satchel and invitation and supply the five pocket credits for setup. Open levels directly and position the player for interaction. Read the prompt and quest state before and after each pickup, then save, return and check the money and completion count through the final reply. Do not infer received XP from the configured line when a level changes.

- Lorcan offered The First Heist after joining. The Millshade banner reads Lord Thomlin's Estate. The shield disappeared and credit changed from zero to one. Gold went from 315 to 415 to 1,415. Talking to Lorcan again opened The Duke's Letter.
- In Elderglen, BlockedDoor2 did not allow lockpicking. BlockedDoor_2 beside the banner did. The letter vanished on interaction with the red seal. Gold went from 1,415 to 1,615 to 3,615.
- In 2026-12-20T21-02-27-480Z-first-priest, go to Father Cillian directly after accepting Baird's invitation. The journal showed A Matter of Faith with no Lorcan job taken. On returning to the level he repeated the vault directions. Advancing through the final line already selected the only reply. A subsequent attempt to click the same reply found no button.
- In Karraq, BlockedDoor5_2 offered lockpicking. Use the blue tiled gallery as a landmark. Interacting with the box on the round table removed it and set the objective to one. Father Cillian paid 200, bringing the balance to 3,815. All three completion counts went from zero to one.
- The lab used the placed speakers, direct travel, detached views, interior lighting and repositioning. These checks cover door prompts and objective interactions separately. They do not establish a safe path past guards or a successful lockpicking attempt.

Regenerate portraits with all four runs together. Add these scenes after the earlier selections. Both images for each quest use the same live objective as their camera reference. Review the route in the actual frame as the actor match alone cannot establish what is visible.

```sh
node tools/runtime/people-portraits.mjs artifacts/24464547/runtime/2026-12-20T19-00-17-517Z-placed-people artifacts/24464547/runtime/2026-12-20T19-37-32-527Z-stronghold-guides artifacts/24464547/runtime/2026-12-20T20-00-07-041Z-fingers artifacts/24464547/runtime/2026-12-20T20-48-24-010Z-company
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-20T20-48-24-010Z-company lorcan-kavanagh=lorcan2 father-cillian=cillian1 the-first-heist:approach=shield16 the-first-heist=shield6 the-dukes-letter:approach=letter32 the-dukes-letter=letter6 a-matter-of-faith:approach=relic14 a-matter-of-faith=relic5
```

### Company follow-ups on build 24464547

Use the private guild-leads run below. Direct level travel, lab positioning, initial Five Fingers credit, supplied lockpicks and dialogue activation shorten setup. The game handled objective interaction, answers, inventory and currency. Read balances between lines to separate level rewards. The counts below are quest payments. XP is configured only.

- Joining via Baird starts Alina's request. Speaking to her paid 15. The key below the statue advanced the next stage. Returning paid 50 and put Key Daggers in inventory. At Monlodir the right-hand plate raised the bars only while occupied. Crouch, walk and sprint attempts failed. The middle chest was verified from a separate starting position. The closing dialogue paid 5,000 before the last 100. Total 5,165.
- Silas needs two independent counters. Check the upright stamp at the counter and purple sticks at the desk by observed counter changes, ignoring the scratch photo names. Returning paid 100. After showing Aldwyn the letter, taking the sapphire and reporting back paid 200. Yasir in the inn advanced delivery. Silas paid 200 then 4,000. Total 4,500. The internal level names for Karraq and Al'Thumralah point to the opposite display names. Resolve by place identity.
- Crouched movement used movement input between waypoints, with separate control for aiming. Lock tests used the game's movement and test handlers and observed shake and turning animations. No target angles or lock states were set. Interact twice, adjust with A or D and test with the left mouse button. The tutorial distinguishes red and yellow. No fixed angles belong in a walkthrough.
- Millshade went from the path through the front lock to the shield and back. The second lock led to the balcony. Closing that door cleared the stairs. Elderglen went from the flower corridor through the banner lock to the letter, back down to the double doors, then up again to the corridor. The other door stayed blocked. Karraq went from the upper gallery through the vault lock to the box and back to the gallery. No inference about guard immunity, exterior access or every patrol. Keep the palace ascent open.
- Brittlebean map experiment uses two HUD-free overhead frames, alinamap and alinanear. Project placed contacts with scene-projection.mjs at the original 16:9 aspect. Compare both views with the same seven positions. The village opens first. The tighter crop excludes Father Cillian, whose selection returns to the village. Keep an accessible list. These are building locations, not floor-specific directions. Keep overview, map and walkthrough photos independent.

Regenerate portraits from all runs together and select the new stills as follows.

```sh
node tools/runtime/people-portraits.mjs artifacts/24464547/runtime/2026-12-20T19-00-17-517Z-placed-people artifacts/24464547/runtime/2026-12-20T19-37-32-527Z-stronghold-guides artifacts/24464547/runtime/2026-12-20T20-00-07-041Z-fingers artifacts/24464547/runtime/2026-12-20T20-48-24-010Z-company artifacts/24464547/runtime/2026-12-20T21-13-52-134Z-guild-leads
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-20T21-13-52-134Z-guild-leads alina-crowe=alina2 silas-quill=silas2 alinas-lead=alina1 alinas-lead:key=key5 alinas-lead:vault=vault6 official-business=wax5 official-business:wax=seal5 official-business:sapphire=star6 official-business:delivery=yasir4
```

## Elderglen and College checks on 24464547

Use the disposable teachers-bomith run below. The lab opened levels directly, positioned the character and used the placed speakers’ dialogue handlers. Movement into the chamber used character movement. The engineering menu was opened from the workbench handler. Each craft used the game button. Neither engineering job nor admission used supplied quest progress.

- Engineering 101 started with five Blaststone. One craft gave five Blastpowder. The first hand-in paid 25 gold and the next lesson supplied five Stone. A single grenade did not unlock the final reply. Two more batches of powder covered the other four crafts. Hand-in paid 50 gold. Inventory retained five grenades and two Blaststone. Check counts from event invocations on each line. Corn has its own quest restriction.
- The chamber failed with 100 and 200 current mana. The lab then set both mana values to 500. The live timeline ran 30 seconds with a target of 150. The crystal turned green, Esophi accepted the player, the completion count became one and gold went from 340 to 390. The counter alone was inconclusive during the transition. In ExecuteUbergraph_TheMagesCollege_MainHall, statements 8043–8229 subtract 350 from current mana and clamp to zero and maximum. Statements 40148–40277 round the interpolation, 40552 checks for depletion and 41024 requires positive mana. The 351 recommendation is derived for whole numbers. No exact boundary run or equipment route is claimed.
- Eight first assignments come from the placed speakers’ start events and quest objectives. Solenne distinguishes five gems from one Insight. Cairnbrook’s Chiselstone appeared as one Hollowstone class in inventory. Keep shop requirements sourced from the graph. Completion, payments and later lessons remain separate checks.

Reload the level if a closed conversation leaves the lab pawn’s dialogue flag set. Check the actual lines before advancing. The eight post-admission conversations were read on fresh level loads. The chamber photographs used the level’s Show Main Hall, Hide Courtyard, Hide Library and Inside events to restore the normal interior after direct travel. Reject floating props and quest markers. The camera uses daytime and fill where needed.

```sh
node tools/runtime/people-portraits.mjs artifacts/24464547/runtime/2026-12-20T19-00-17-517Z-placed-people artifacts/24464547/runtime/2026-12-20T19-37-32-527Z-stronghold-guides artifacts/24464547/runtime/2026-12-20T20-00-07-041Z-fingers artifacts/24464547/runtime/2026-12-20T20-48-24-010Z-company artifacts/24464547/runtime/2026-12-20T21-13-52-134Z-guild-leads artifacts/24464547/runtime/2026-12-20T22-45-30-287Z-teachers-bomith
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-20T22-45-30-287Z-teachers-bomith esophi=teach15 the-chamber-of-dissolution=chamber8 professor-cairnbrook=teach24 master-solenne=teach34 master-crikhael=teach41 master-orick=teach51 master-daskir=teach63 master-mooren=teach73 master-dorn=teach83 professor-falcrest=teach93 bomith-gearbeard=teach011 engineering-101=teach012 an-explosive-start=teach09
```

## College practicals on build 24464547

Use the ignored run below for the dialogue, objective counters, inventory, captures and hand-ins. The lab used a fresh character, supplied admission progress, spoke to Esophi, moved to each subject and saved and reloaded the hall between conversations. These observations cover handlers and quest state. They do not measure travel time or difficulty. Listed XP comes from the quest rows. The XP snapshot did not increase on the final fossil or wand hand-in, so do not equate the listed XP with the observed change.

- After taking advice, a cleared clump gave no credit. Returning to Cairnbrook and accepting the assignment enabled credit. The small tool, aimed by the lab, advanced the counter from 49 to 50 before the stone was clear. Exiting and handing in paid 20 gold and supplied five Chiselstones. Breaking a human fossil gave no credit. For the successful round the lab cleared dirt with the clump damage handler and let the station resolve the find on a final strike. Both fossils remained after the hand-in for 35 gold. Reopening dialogue offered human, creature, treasure and gear choices. Do not infer odds, guaranteed grades or a particular exchange rate.
- Supply pine in the lab. Use the focus table dropdowns and Craft button in order and check each part before and after the conversation. The focus and shaft each use one log. Falcrest supplied three ingots and three Emberglass for the core. One remaining log failed to cover the pine grip. Three worked. A blank weapon name stopped assembly. Naming it consumed all four parts and produced a custom weapon. The four hand-ins paid 20, 20, 20 and 50 gold.
- Use the cauldron gain and penalty handlers. At five points the progress meter reset and both Insight and the objective increased by one. Test a penalty between gains, finish three cycles and return for 35 gold. Solenne starts a search for five pages.
- Start the classroom quiz at the back seat with the teacher handler. Answer using the live buttons and the current answer data. Ten consecutive successes finished BasicTheory automatically for 50 gold. One conversation with Crikhael completed BasicTheory1 for another 50 even though that row specifies ten. Preserve both keys and link the return to the same guide.
- Open the rune game from Orick's study chair. Use the card click handlers, pairing by live rune image. Eight pairs gave zero credit. Nine gave one. Repeat for two more boards and return to Orick for 25 gold.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T11-49-58-335Z-college-practicals excavation-practicum=digroom focus-fundamentals=focusc an-alchemists-lesson=potd basic-theory=seat1 runic-resonance=bookf
```

### Library desk on the same build

The first run stopped responding during widget inspection. Repeat on the fresh college-library character below. Supply admission progress as above and speak to Dorn. Without a nearby book the study chair displays the bookshelf instructions. Use the level's book spawn handler at the desk and open study through BuildableChair10. Select Pyromancy. Supply the matching visible symbols to the widget's next-rune handler in word order. Each complete word gave one objective increment. Five different words worked with one tome. The gold balance rose by 50 during study before speaking to Dorn. His conversation paid another 35, completed the quest and described the next assignment. Keep the study reward separate from the hand-in. Direct travel put the shelf actors below the library, so the exact pickup and carry path remains open.

The shelf and chair pair in [College practicals](#college-practicals-on-build-24464547) supersedes the earlier desk-only capture from `2026-12-21T12-21-39-493Z-college-library`.

### Five locations per assignment on 24464547

See `artifacts/24464547/runtime/2026-12-21T14-51-12-075Z-college-campus/run.jsonl`. On CampusAudit03, seed admission progress, talk to Esophi, load the Main Hall and position the pawn with the lab. For floors and pages, invoke the placed object's bound interaction dispatcher. A generic interaction did not advance the repair counter. These checks cover credit and hand-ins. Ordinary input, targeting and walking between rooms still need a separate pass.

- Repair 7 first. Reload at 1/5 and check that 7 stays inactive. Repair 8, 6_2, 9 and 10. Daskir paid 35 gold (300 to 335) and offered ten rocks.
- Run the hall's hourly checks at noon, 19:59 and 20:00. Five spirits appeared at 20:00. Send Prayer Detected to 1 and Absorb to 2. Reload at noon. At 05:01 none appeared and at 04:58 only 3, 4 and 5 remained. Absorb 4 and bless 3 and 5. Confirm three Divine Favor, two Spirit Essence, 75 gold (335 to 410) and the next request for 20 Spirit Essence. Treat listed XP separately.
- Repeat the cauldron gain handler to reach three Insight. Hand in to Solenne and check automatic acceptance. Collect page 5 and reload at 1/5. Collect the other four. Solenne paid 35 gold (445 to 480) and mentioned the board. Grading remains unverified.

Reproduce the photo selection with the active objectives. Cleared objects can return the world origin.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T14-51-12-075Z-college-campus stonework-study=arch6 stonework-study:basin=gate7 stonework-study:wall=east8 stonework-study:stairs=tile9 stonework-study:scrolls=arch10 echoes-in-the-halls=spirit1a echoes-in-the-halls:barrel=spirit2b echoes-in-the-halls:gallery=spirit3a echoes-in-the-halls:windows=spirit4b echoes-in-the-halls:counter=spirit5b the-masters-notes=note5c the-masters-notes:bench=note2c the-masters-notes:alcove=note1g the-masters-notes:door=note3e the-masters-notes:candle=note4a
```

### Normal controls and College boards on 24464547

Use `artifacts/24464547/runtime/2026-12-21T15-37-52-919Z-render/run.jsonl`, CampusWalk04. The lab positioned a disposable character near teachers, supplied admission progress, advanced the cauldron setup and reloaded between conversations. Movement used the pawn's movement input with collision. Use the actual door mesh center when aiming, since a door's origin can be at the hinge. Verify the prompt and the next counter. No floor or page handler was dispatched directly.

- From Daskir walk to the bookcase, through the lower door to the basin and opposite wall, then through the double doors into the Main Hall. Repair the tiles downstairs and upstairs. The five Interact actions increased FixStoneFloors from zero to five. Looking at the desk from a distance showed no prompt. At close range the uneven edge can be hard to see.
- Daskir paid 35 and the journal asked for Conjure Rock. Supply the skill, bind it to a real slot and cast in class. Ignore failed casts. SummonRocks advanced to 10 without an attack. Return for 25 gold and 50 XP, then open the Geomancy board.
- Supply Absorb and Final Rites on hotbar slots. Position near each numbered goal at night. Aim and cast through the controller. Absorb on 1, 3 and 4 and Final Rites on 2 and 5 gave 3 Spirit Essence and 2 Divine Favor. The fourth view was obstructed. This verifies cast credit, not an uninterrupted route through the upper rooms. Mooren paid 75. Supplement the stack to 19. Only Not yet was available. With 20, Here you go completed Studies in Spirit Essence and paid 50. All 20 remained after saving and reloading. The quantity condition on dialogue node 21 matches this. No removal event runs on that reply. The XP field did not increase for either hand-in.
- From the Elixarium collect page 5 and try the board. It did not open. Use the upper door, reach the garden bench, climb the library-side stairs and collect the floor page. Check the nearby candlelit table and cross to the classroom-side alcove. Return through the upper door. All five pickups advanced FindLostNotes. The first return conversation did not start. Reload and approach from the hallway. The talk prompt, 35 gold, 75 XP and Alchemy board then worked.
- Each teacher's board opened to its named window. Four Alchemy offers included repeated objectives. Upgrade and accept the second one. After 5 progress events, rewards were still pending. At 6, the assignment manager removed the job and awarded 24 XP and 12 College XP before any return visit. Events used Update Assignment Progress with Use Heated Ingredients. Recheck real ingredient preparation separately. For the pricing discrepancy use the registry entry and `tools/runtime/checks/issues.sh alchemy-board`. The code index resolves the price comparison and button binding. The computed upgrade branch is only partly parsed.

Select the wide doorway photo for Alchemy, the red chairs for Geomancy and the purple banners for Necromancy.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T15-37-52-919Z-render shaping-stone:board=geomancyhall studies-in-spirit-essence:board=necrowide the-masters-notes:board=alchemyhall
```

## College practicals on build 24464547

Use the ignored runs below. Admission, prerequisite objectives, spell access, mana refills, stationary enemies and starting positions were supplied on disposable characters. These checks cover gameplay triggers and route segments. They do not measure difficulty or time to reach the College.

- In the first run, start each practical through its teacher's dialogue. Damage alone did not advance either combat counter. Two ignitions on one living target counted. Dorn still required a conversation at ten and paid 40 gold. Ten lethal Ice Shards completed Crikhael's quest immediately. His board opened before another conversation. The listed XP and quest gold come from quest data, separate from combat rewards.
- Aim Spark at the white centers. The two courtyard rings and upper hall ring gave three credits. Repeating a resolved ring gave none. Orick paid 35 gold. Check all three board prompts against the named windows.
- Accept Craft Potions and reload. Supply Gildleaf and Bone Dust. Heat the Bone Dust and craft the same recipe three times in one station session. The job advanced twice, then disappeared. XP rose from 75 to 99 and College XP from 200 to 212. The earlier heated-ingredient job used supplied progress.
- In the second run, spend supplied level points through the level-up buttons. Ten Intelligence increases gave a 350 maximum. Walk into the chamber at 350 and fail. Add one Willpower for a 355 maximum and hold current mana at 351 through the entry sample. Release the control and let the chamber drain for 30 seconds. One mana remained and Esophi paid 50 gold. This isolates current mana from capacity.
- Use the upper courtyard door. Walk upstairs, interact with the Pyromancy bookcase beside the steps and pick up the red book with the physics pickup handler. Carry the same actor to the candlelit table and drop it by a study chair. Interact with the seat and select Pyromancy from Nearby books. Confirm the rune exercise opens.
- Set night and walk from the lawn to the barrel and up to the gallery. The navigation path ends outside the dormitory. Stage inside to check the fourth cast, then retrace the approach on foot in sections. The wooden door at the end of the Cryomancy corridor opens despite the diagonal beam. Follow the red carpet beside the fountain to the tall windows. Return through the same door and descend to the Main Hall entrance. Climb the stairs to the counter and cast Absorb there for 5/5. This was not a continuous run.

- For the shop test, supply both excavation objectives, take the actual dialogue choices and reopen after a reload. Compare all three currency windows with their dialogue offers. Three fragmented and three weathered human fossils gave a balance of zero. Pressing purchase left the inventory unchanged. Supply three pristine human fossils and press the same button. The robe top count rose from zero to one, currency fell from three to zero and gold stayed at 385. Creature and treasure prices are window checks only.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T17-11-46-300Z-render a-lesson-in-cold-precision:board=cryodoor trial-by-ember:board=pyrodoor celestial-current:board=elecdoor celestial-current=orb0b
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T17-25-22-902Z-render celestial-current:garden=orbgarden celestial-current:hall=orbarch
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T17-25-22-902Z-render foundations-of-flame=libraryshelf foundations-of-flame:approach=librarydesk
```

## Stronghold trades on 24464547

Used disposable game characters, positioned near placed actors. Opened dialogue and station menus through game handlers, selected the bound replies and crafting controls and checked inventories and quest counters. Save and reload separated some visits. These checks cover the interactions in sections. They do not measure travel time or verify an uninterrupted controller route.

- Charles gave one carrot, cabbage and potato. Add all three before cooking even if Cook lights up early. Returning with Basic Stew paid 50 gold and 25 XP and led straight into the second lesson with eight Wheat. Cooking two Wheat four times yielded four Flour. Cooking those together made one Bread. After the second hand-in both meals remained, with 350 gold and 50 XP from a 250 gold start.
- Follow CrackingStone_Improved and its five linked continuations. Interact at the small stone and coal deposits. At eight the pile was unfinished. The ninth triggered the return. The level counted nine deposits while the journal counted one pile. Theo supplied ten ore. The oven showed Copper Ingot under Smelting Level 1 before and during the job. The counter advanced after each Craft, consuming three ore and one coal each time. In a separate post-quest check add one ore to the remaining one. With two ore and five coal the button was enabled but clicking produced no inventory change.
- Theo gave ten Pine Logs and asked for a shortsword. Weapon Components → One Handed Sword → Blade → Copper Shortblade used all three ingots. Return to Theo became available immediately. The shortsword reply completed the last stage, leaving the blade and ten logs. Quest rows total 60 gold and 75 XP. The actual gold change was 250 to 320 including the extra mining award. Keep crafting and other earnings separate from quest rewards.
- A return objective can pay automatically on conversation. Basic Theory and the smithy still require a visit. Only the reviewed final Cryomancy kill skips it. Check the last step and the person's role together.

## Interface review on 24464547

Reviewed all 34 guides. Kept UI for 21 decisions or examples on 17 routes. Use the private build's guide-interfaces.json and run logs for the selected frames and the [capture procedure](../../../tools/runtime/guide-interfaces.md) for reproduction. These are crops of game frames with no controls redrawn.

- Smithy and kitchen. Show the expanded smelting tier and the exact component selectors. For stew, three slots suffice. For bread, distinguish the two wheat slots from the four flour slots. A fresh lab character given eight wheat used the actual fire and ingredient controls. One Cook left six wheat and one flour. The earlier lesson run verified the hand-ins and the loaf.
- Use the potion preparation slots, grenade requirements, wand selector and naming field where players must choose between several controls. Keep the two wand parts that repeat the selector in text.
- Show a rune board before Begin, a nearby book and its symbol key, the fossil health gauge, cauldron targets and the vault lock. Avoid quiz answer spoilers, stale interaction prompts and repeated lock frames.
- All six boards use examples. On small screens show a single offer from the same frame and open the full set on activation. Do not infer the debit from a displayed upgrade price. The Alchemy discrepancy remains in the issue registry.
- Other routes retain directions and available location photos. Prefer the actual landmarks for pickups, visits, enemies and travel. Reassess whenever controls or objectives change.

## Elderglen · 24464547 · 21 December

The private render run 2026-12-21T19-56-11-037Z-render used a disposable character. Positioning, level travel, inventory setup, conversation entry, skill binding and balance changes were lab operations. Read live replies, spell effects, counters, inventory and gold. These checks do not establish walking routes, resource drop rates or combat difficulty.

- Korfil gave ten Blessed Blaststones. Using the crypt urn brought the ashes objective to 1/1. His return dialogue paid 200 gold and described the recipe scroll. The configured 200 XP was not confirmed in the live balance. Meeting Bomith paid 20 gold without first completing Engineering 101.
- The forge dialogue changed after Korfil arrived. Nine Hetrum Ore gave no delivery reply, ten did. The other route worked with one Ethereal Archstone. Each delivery paid 50 gold and left the selected stack intact. Bomith crafted in dialogue for another 50. The priest and Father Linn endings each paid the last 50. The three stage total only includes one material choice. The alternate finish requires joining the church, not simply learning Final Rites.
- The front door progressed False Hope. Examining the skeleton in isolation did not. The book, Father Linn and Bishop Grove completed the remaining stages. Gold went from 520 to 580. Volunteering unlocked the first trial and taught Final Rites.
- At the shovel grave Final Rites gave 1/1. The next dialogue taught Arcane Bolt. At the church, a bolt before prayer and prayer alone both failed to advance the counter. Prayer followed by a bolt cleared each site. The same sequence counted in the woods while enemies were active. The first run ended in death. Repeat verification preserved 1/1 on return before accepting the title. Do not rely on the dialogue option alone as proof of completion. Hand-ins paid 15, 25 and 25 gold separately from site rewards.
- Opening the Church of Arosa board after joining produced four offers. A fresh purification offer stayed at nine sites at 499 gold. At 500 it changed to eighteen, doubled both experience amounts and tithes and left 500 gold. Recheck the balance on a new build. The board belongs to the issuing town even when the final objective is in another level.
- Preserve the two kitchen scene views with the cooking controls. Retain the material and priest replies and one board example on phones with all four offers on enlargement. The private guide-interfaces.json holds the reviewed crops.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T19-56-11-037Z-render korfil-silvergrog=kshade bishop-grove=gbalc2 false-hope=bhouse false-hope:journal=deskbook2 blessings-for-the-dead=prnew corrupted-grounds=chyard2 the-forest-grave:approach=oldgrave the-forest-grave:board=arosa father-linn=linnaisle ashes-of-silvergrog=crypt1 the-spellweaver=paired2 the-basics-of-cooking=roomfire the-basics-of-cooking-2=tablefire
node tools/runtime/guide-interfaces.mjs artifacts/24464547
```

## Morrim, Gina and place navigation on 24464547

Private lab run 2026-12-21T20-37-05-980Z-render used a disposable character, positioned travel, dialogue entry and supplied counts. Both jobs started through replies. Keep PNGs, inventory and dialogue records out of Git.

- SlimeForGearbeard checked Deliver_Greenslimes_Morrim. Nine offered only the negative reply. Ten gave 150 gold and all ten remained in inventory immediately after the conversation. No blueprint was awarded then. In the woods the inventory rose from 35 to 41 to 47 across isolated batches of six standard and six small green slimes killed through their death handlers. Counting loose loot alone missed the drops. No spawn rate or guaranteed yield inferred.
- The smelting level was set to three. Invoking the recipe and craft handlers left four raw pieces unchanged and converted five to one ingot. The captured menu did not show an enabled craft button, so these checks establish conversion only. The Poison Grenade input and copper smelting links come from recipe data.
- TheMissingMiner used Find_GineCarversBrother. The entrance volume beside QuestGoalLocation2_4 took the player into the cave. Interacting with the remains opened the journal and advanced progress. A coal node yielded two chunks and Hollowstone. The deposits varied across loads. No mining requirement. From 250 gold, comfort and accept ended at 525, neutral and refuse at 325, rude at 525 with no purse prompt. XP values are the listed amounts.
- Count people by identity across item sources and placed guides. Keep item filtering limited to matching sources. In Brittlebean seven people include three item sources and the ten local quests have a separate shortcut. In Elderglen three civilian placements with identical Dewdrop offers share one card and retain their count. A route image should include approach landmarks. Keep a tight detail when it identifies a small objective. Supersede the three earlier selections below after rebuilding the earlier runs.

```sh
node tools/runtime/guide-scenes.mjs artifacts/24464547/runtime/2026-12-21T20-37-05-980Z-render false-hope=hpath morrim-gearbeard=morpath gina-carver=ginaroad the-missing-miner:approach=crmouth3 the-missing-miner=giledge corrupted-grounds=chwide0 official-business=sealwide2
node tools/runtime/guide-interfaces.mjs artifacts/24464547
```
