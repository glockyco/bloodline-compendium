// Calls every event that hands out a unique item in its own level and writes what the player got to
// artifacts/<build>/runtime/scripted-rewards.json. Run it after a game update that changed one of these scripts:
//   bun tools/runtime/scripted-reward-sweep.mjs <build> [part of a case name]
import { join } from "node:path";
import { check, startGame, travel } from "./sweep-game.mjs";

const areas = "/Game/Overworld/OpenWorldAreas/";
const fjord = `${areas}Lonland_Explorable_Areas/DrakthulFjord`;
const pass = `${areas}Lonland_Explorable_Areas/ThePalePass`;
const wolfdover = `${areas}Wolfdover_Timberland`;
const glennheim = `${areas}Glennheim_Hills`;
const creatures = "/Game/AIBehaviorToolkit/Blueprints/";
const misrafal = `${areas}Askil_Explorable_Areas/ThePillarsOfMisrafal`;
const bound = (level, actor, index, event) =>
  `BndEvt__${level}_${actor}_K2Node_ActorBoundEvent_${index}_${event}__DelegateSignature`;
const completed = "Completed Event Dispatcher";
const firstCompletion = "First Completion Dispatcher";
const interaction = "Interaction Dispatcher";

const cases = [
  [
    "Brew Brawlers",
    fjord,
    { call: bound("DrakthulFjord", "SongLockManager_2", 53, completed) },
  ],
  [
    "Oathsworn Wings",
    fjord,
    {
      call: bound(
        "DrakthulFjord",
        "Prayer_Detector2_5",
        48,
        "Prayer Event Dispatcher",
      ),
      require: { tags: [1, 2, 3, 4].map((n) => `Donated_Oathsworn_0${n}`) },
    },
  ],
  [
    "Scorchrune Gauntlets",
    fjord,
    {
      call: bound(
        "DrakthulFjord",
        "CombatChallengeTrigger_2",
        52,
        firstCompletion,
      ),
    },
  ],
  ["The Pale Crown", fjord, { call: "Complete Combat Challenge" }],
  [
    "Frostplate Helm",
    pass,
    {
      call: bound(
        "ThePalePass",
        "CombatChallengeTrigger_2",
        107,
        firstCompletion,
      ),
    },
  ],
  [
    "Grippers",
    pass,
    { call: bound("ThePalePass", "Spirit_Guide_Manager3_5", 80, completed) },
  ],
  [
    "Soles of the Veiled Sprint",
    pass,
    { call: bound("ThePalePass", "Spirit_Guide_Manager_2", 100, completed) },
  ],
  [
    "Grove Warden's Boots",
    wolfdover,
    {
      call: bound(
        "Wolfdover_Timberland",
        "LightPath_Manager_2",
        5,
        "Completed",
      ),
    },
  ],
  [
    "Grove Warden's Armguards",
    wolfdover,
    {
      call: bound("Wolfdover_Timberland", "LightPath_Manager2", 6, "Completed"),
    },
  ],
  [
    "Grove Warden's Greaves",
    wolfdover,
    {
      call: bound("Wolfdover_Timberland", "LightPath_Manager3", 7, "Completed"),
    },
  ],
  [
    "Grove Warden's Plate",
    wolfdover,
    {
      call: bound("Wolfdover_Timberland", "LightPath_Manager4", 8, "Completed"),
    },
  ],
  ["Warpwood Bolter", wolfdover, { call: "Finished Puzzle" }],
  [
    "Fairy Wings",
    wolfdover,
    {
      owner: "Fairy_Actor_C",
      name: "Fairy_Actor10",
      touch: "component",
      wait: 25,
      call: "BndEvt__Fairy_Actor_Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
      require: {
        every: { Fairy_Actor_C: { Completed: true } },
        fields: { Completed: false },
        tagFields: ["Met Fairy Tag"],
      },
    },
  ],
  [
    "Feral Maw",
    glennheim,
    { call: bound("Glennheim_Hills", "Spirit_Guide_Manager_2", 24, completed) },
  ],
  [
    "The Silver Pinion",
    glennheim,
    {
      owner: "TalkingRaven_C",
      touch: "component",
      wait: 20,
      call: "BndEvt__TalkingRaven_Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
      require: {
        every: { ReturnedRaven_C: { Returned: true } },
        fields: { "Ready to Complete": true },
      },
    },
  ],
  [
    "Forager's Sash",
    glennheim,
    { owner: "TiedUpNPC_C", call: "Fall To Ground__FinishedFunc" },
  ],
  [
    "Marcus' Ring",
    "/Game/Cities/Woodhurst/WoodhurstDungeons",
    {
      call: "BndEvt__TriggerSphere_1_K2Node_ActorBoundEvent_0_ActorBeginOverlapSignature__DelegateSignature",
      touch: "actor",
    },
  ],
  [
    "The Greenwarden",
    `${areas}ParfordLake`,
    {
      call: bound("ParfordLake", "GeneralInteractionObject2_2", 7, interaction),
      require: { levels: { Druid: 5, "Two Handed": 5 } },
    },
  ],
  [
    "The Serpentine Blade",
    misrafal,
    {
      call: bound(
        "ThePillarsOfMisrafal",
        "GeneralInteractionObject8_4",
        1,
        interaction,
      ),
    },
  ],
  [
    "Spear of Chaos",
    misrafal,
    {
      call: "Check Temple Crystals",
      require: { every: { TimedTargetPuzzle_C: { Active: true } } },
    },
  ],
  [
    "Emberlight Staff",
    `${areas}TheCollapsedCrag`,
    { call: "Timeline_1__FinishedFunc", wait: 15 },
  ],
  [
    "Magma Mantid",
    `${areas}TheCollapsedCrag`,
    { owner: "MagmaMantid_C", prompt: "Interaction Ref", call: "Grab bug" },
  ],
  [
    "The Marching Sword in Thronhild",
    `${areas}Lonland_Cities/LonlandCity_Thronhild`,
    {
      call: bound(
        "WhitebrookHaven",
        "SpecialTag_InteractionObject_Actor_2",
        7,
        interaction,
      ),
    },
  ],
  [
    "Fogroach",
    `${areas}Lonland_Cities/LonlandCity_Thronhild`,
    { owner: "Fogroach_C", prompt: "Interaction Ref", call: "Grab bug" },
  ],
  [
    "The Marching Sword in Whitebrook Haven",
    `${areas}WhitebrookHaven`,
    {
      call: bound(
        "WhitebrookHaven",
        "SpecialTag_InteractionObject_Actor_2",
        7,
        interaction,
      ),
    },
  ],
  [
    "Molten Core",
    "/Game/ChallengeLocations/MinesOfMonlodir/EntranceToMonlodir",
    {
      owner: "MassiveCannonball_Object_C",
      call: "Pick Up",
    },
  ],
  [
    "Rescued Fae",
    `${areas}KhenmooreWoods`,
    { owner: "Stuck_Fae_C", call: "Assist Fae", wait: 6 },
  ],
  // The Three Sisters Forest, where the bow rises, needs more memory than the headless limit.
  [
    "One Above Death",
    `${areas}ParfordLake`,
    {
      spawn:
        "/Game/CustomWeapons/OneAboveDeath/OneAboveDeathActor.OneAboveDeathActor_C",
      call: "Retrieve One Above Death",
      require: { player: "Player Ref" },
    },
  ],
  [
    "Jester's Jumpstart",
    fjord,
    {
      call: "BndEvt__DrakthulFjord_TriggerBox_1_K2Node_ActorBoundEvent_57_ActorBeginOverlapSignature__DelegateSignature",
      touch: "actor",
      stand: "TriggerBox_1",
      wait: 26,
      require: { fields: { "Successful Jumps": 9 } },
    },
  ],
  [
    "Roanan's Chorus",
    wolfdover,
    {
      owner: "Fenraen_C",
      stand: "owner",
      form: "/Game/Mounts/Player_WolfForm.Player_WolfForm_C",
      wait: 50,
    },
  ],
  [
    "Fairy Staff",
    `${areas}KhenmooreWoods`,
    {
      owner: "FairyChest_C",
      touch: "component",
      wait: 5,
      call: "BndEvt__Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
      require: { fields: { Locked: false } },
    },
  ],
  [
    "Marrowbane",
    `${areas}Askil_Explorable_Areas/TheScorchedCoast`,
    {
      spawn: `${creatures}Undead_CryptTarge.Undead_CryptTarge_C`,
      as: "JarvolHaln",
      call: "Killed Jarvol Haln",
    },
  ],
  [
    "Lever Handle",
    `${areas}TombOfTheBetrayer`,
    {
      owner: "Generic_Gate_C",
      name: "Generic_Gate4",
      call: "Spawn Lever Piece",
    },
  ],
  // A visit keeps each of the seven beetles with a chance of 10%, so about half of the visits have none.
  [
    "Ore Beetle",
    `${areas}KhenmooreWoods`,
    {
      owner: "OreBeatle_1_C",
      call: "BndEvt__Sphere1_K2Node_ComponentBoundEvent_2_ComponentBeginOverlapSignature__DelegateSignature",
      touch: "component",
    },
    20,
  ],
  ...[
    "SandSerpent",
    "LesserSandSerpent",
    "Gloomkin",
    "Geodite_Chilled",
    "Geodite_Scorched",
  ].map((name) => [
    `Drop of ${name}`,
    `${areas}ParfordLake`,
    { spawn: `${creatures}${name}.${name}_C`, call: "Drop Loot" },
  ]),
  [
    "Drop of ThreeSistersDisciple",
    `${areas}ParfordLake`,
    {
      spawn: `${creatures}ThreeSistersDisciple.ThreeSistersDisciple_C`,
      call: "CustomEvent",
      times: 20,
    },
  ],
  // Several of these drops depend on chance, so each script runs 20 times.
  ...[
    ["Bandit_HeavySwordsman", "Drop Loot"],
    ["Bandit_Cutter", "Drop Loot"],
    ["Highwayman_Offensive", "Drop Loot"],
    ["Raider_Arakh", "Drop Loot"],
    ["Raider_Geomancer", "Drop Loot"],
    ["Herald_Emberbound", "Drop Loot"],
    ["LobGob", "Custom Death Event"],
    ["Goblin_StitchSnitch", "Custom Death Event"],
    ["Undead_CryptTarge", "Custom Death Event"],
    ["Undead_Neckslasher", "Custom Death Event"],
    ["Fieldscourge", "Turn into Scarecrow"],
    ["Raven_NPC", "Spawn Feathers"],
  ].map(([name, event]) => [
    `Death of ${name}`,
    `${areas}ParfordLake`,
    { spawn: `${creatures}${name}.${name}_C`, call: event, times: 20, wait: 5 },
  ]),
  ...[
    ["Destroyable_Structures/Destroyable_Coffin", "Spawn Loot"],
    ["GenericDungeon_StructuresAndEvents/Lootables/Sarcophagus_Human", "Open"],
    [
      "Necropolis_Structures/Necropolis_Events/Scriptkeeper_EventRadius",
      "Complete",
    ],
    ["Necropolis_Structures/Necropolis_Events/Closable_Coffin", "Completed"],
  ].map(([path, event]) => {
    const name = path.split("/").at(-1);
    return [
      `Loot of ${name}`,
      `${areas}ParfordLake`,
      {
        spawn: `/Game/Overworld/Villages/VillageBuildings/${path}.${name}_C`,
        call: event,
        wait: 10,
      },
    ];
  }),
  [
    "Loot of LostWhisp_Destination",
    `${areas}TheNecropolis`,
    {
      owner: "LostWhisp_Destination_C",
      call: "Complete Event",
      player: true,
      wait: 10,
    },
  ],
  // A third of the cages have no skeleton and drop nothing, so the check breaks every cage of the level.
  [
    "Loot of Hanging_Cage",
    `${areas}TheNecropolis_StreetsOfDornhurst`,
    { owner: "Hanging_Cage_C", call: "Hit", each: true, wait: 10 },
  ],
  [
    "Death Seal",
    `${areas}TheNecropolis`,
    { owner: "Deathseal_Brazier_C", prompt: "Scroll Ref", call: "CustomEvent" },
  ],
];

const [build, part = ""] = process.argv.slice(2);
if (!build) throw new Error("Pass the build, such as 27245304");
const path = join("artifacts", build, "runtime", "scripted-rewards.json");
const results = (await Bun.file(path).exists())
  ? await Bun.file(path).json()
  : {};
const chosen = cases.filter(([name]) =>
  name.toLowerCase().includes(part.toLowerCase()),
);
if (!chosen.length) throw new Error(`No case is named ${part}`);
startGame("headless", 5);
let current;
for (const [name, level, args, visits = 1] of chosen) {
  for (let visit = 1; visit <= visits; visit++) {
    try {
      if (visit > 1) await travel(`${areas}ParfordLake`);
      if (visit > 1 || level !== current) await travel(level);
      current = level;
      results[name] = { place: level, ...check("scripted-reward", args) };
      break;
    } catch (error) {
      current = undefined;
      results[name] = { place: level, error: String(error).slice(0, 500) };
      if (!String(error).includes(`No live ${args.owner}`)) break;
    }
  }
  const { runs, error } = results[name];
  console.log(name, error ?? JSON.stringify(runs));
  await Bun.write(path, `${JSON.stringify(results, null, 2)}\n`);
}
