using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>
/// What puzzles, challenges and scenes give when a player completes them, read with <c>bloodline script</c>. The
/// script of the level or of the object in it hands the item over, so no container or pickup holds it.
/// <c>tools/runtime/scripted-reward-sweep.mjs</c> calls each of these events in the lab and records what arrives.
/// </summary>
internal sealed class ScriptedRewardMechanism : ISourceMechanism
{
    private const string List = "ScriptedRewardMechanism";
    private const string Areas = "/Game/Overworld/OpenWorldAreas/";
    private const string Fjord = Areas + "Lonland_Explorable_Areas/DrakthulFjord";
    private const string PalePass = Areas + "Lonland_Explorable_Areas/ThePalePass";
    private const string Wolfdover = Areas + "Wolfdover_Timberland";
    private const string Glennheim = Areas + "Glennheim_Hills";
    private const string Misrafal = Areas + "Askil_Explorable_Areas/ThePillarsOfMisrafal";
    private const string Thronhild = Areas + "Lonland_Cities/LonlandCity_Thronhild";
    private const string Whitebrook = Areas + "WhitebrookHaven";
    private const string Arema =
        "/Game/AdvancedLocomotionV3/Italian_City_2019-07-31-18-08-03_2019-10-14-17-40-40_Auto2";
    private const string Structures =
        "/Game/Overworld/Villages/VillageBuildings/BanditEventsAndStructures/";
    private const string Fairy = Structures + "Fairy_Actor";
    private const string Interactables = "/Game/BloodlinesAlpha/Interactables/";
    private const string Plume =
        Interactables + "Crafting_Items/MagicalItems/OathswornPlume.OathswornPlume_C";

    private const string StoneFight = "Touch the stone to start the challenge and win the fight.";
    private const string MarchingSword =
        "You can take the sword in only one place. Once you have it, the other one is gone.";

    /// <summary>
    /// One item that <see cref="Function"/> of <see cref="Package"/> gives. The package is a level, which is then the
    /// place, or an object, whose placements are. <see cref="Item"/> is the class path of an item the code names, or
    /// the field of the package's class that holds it.
    /// </summary>
    private sealed record Reward(
        string Package,
        string Function,
        string Fingerprint,
        string Item,
        string Name,
        string Text
    )
    {
        public SourceKind Kind { get; init; } = SourceKind.Reward;
        public EntityKind Giver { get; init; } = EntityKind.Challenge;

        /// <summary>The disciplines whose levels the event checks, with the level it asks for.</summary>
        public IReadOnlyList<(string Discipline, int Level)> Levels { get; init; } = [];

        /// <summary>The row of a quest the event checks, which has to be active or completed.</summary>
        public string? Quest { get; init; }

        public string? Season { get; init; }

        public Func<CatalogContext, IReadOnlyList<ItemAmount>> Inputs { get; init; } = _ => [];
    }

    private static string Bound(string level, string actor, int index, string dispatcher) =>
        $"BndEvt__{level}_{actor}_K2Node_ActorBoundEvent_{index}_{dispatcher}__DelegateSignature";

    private static Reward Cradle(
        string field,
        string manager,
        int index,
        string fingerprint,
        string order
    ) =>
        new(
            Wolfdover,
            Bound("Wolfdover_Timberland", manager, index, "Completed"),
            fingerprint,
            field,
            "The Warden's Cradle",
            $"Wear the [Grovewarden Mask](item:grovewarden-mask) at the Warden's Cradle and follow the lights. This is the {order} of 4 rewards. Return to the Cradle for each."
        );

    private static readonly Reward[] Rewards =
    [
        new(
            Fjord,
            Bound("DrakthulFjord", "SongLockManager_2", 53, "Completed Event Dispatcher"),
            "9583bb2b8f5f",
            "Brew Brawlers Ref",
            "The Brew-bard's Challenge",
            "Play the 6 notes of the song lock in the right order."
        ),
        // The overlap starts the challenge, whose timer then counts the jumps and gives the item at the tenth.
        new(
            Fjord,
            Bound("DrakthulFjord", "TriggerBox_1", 57, "ActorBeginOverlapSignature"),
            "aabf667569cc",
            "Jesters Jumpstart Ref",
            "The Jumping Challenge",
            "Step on the platform and jump over 10 rings. A hit or leaving the platform ends the attempt."
        ),
        new(
            Fjord,
            Bound("DrakthulFjord", "Prayer_Detector2_5", 48, "Prayer Event Dispatcher"),
            "c1764705d2f5",
            "Angel Wings Ref",
            "The Oathsworn Graves",
            "Place an Oathsworn Plume on each of the 4 graves to open a door, then pray in the room behind it."
        )
        {
            Inputs = context => [new ItemAmount(context.ItemLink(Plume), 4)],
        },
        new(
            Fjord,
            Bound("DrakthulFjord", "CombatChallengeTrigger_2", 52, "First Completion Dispatcher"),
            "e2fe7aab101c",
            "Scorchrune Gauntlet Ref",
            "Trial of the Scorched Circle",
            StoneFight
        ),
        new(
            Fjord,
            "Complete Combat Challenge",
            "1741e1895e0a",
            "The Pale Crown Ref",
            "The Waves of Undead",
            "Touch the stone to start the challenge and defeat every wave."
        ),
        new(
            PalePass,
            Bound("ThePalePass", "CombatChallengeTrigger_2", 107, "First Completion Dispatcher"),
            "d6d12fa90efa",
            "FrostplateHelmRef",
            "Challenge of the Ironhides",
            StoneFight
        ),
        new(
            PalePass,
            Bound("ThePalePass", "Spirit_Guide_Manager3_5", 80, "Completed Event Dispatcher"),
            "8a0c43ffaf74",
            "Gripper Ref",
            "The Lone Spirit",
            "Guide the single spirit to its resting place."
        ),
        // The call gives the amount 0. The boots still arrive in the pack and can be worn, and count as 1 after that.
        new(
            PalePass,
            Bound("ThePalePass", "Spirit_Guide_Manager_2", 100, "Completed Event Dispatcher"),
            "8b9ab49f072b",
            "BootsVeiledSprint Ref",
            "The Three Spirits",
            "Guide the 3 spirits to their resting places."
        ),
        Cradle("Grove Warden Boots", "LightPath_Manager_2", 5, "dcd148f9d982", "first"),
        Cradle("Grove Warden Gauntlets", "LightPath_Manager2", 6, "eb5109478be0", "second"),
        Cradle("Grove Warden Guards", "LightPath_Manager3", 7, "14d2b9a17fbd", "third"),
        Cradle("Grove Warden Plate", "LightPath_Manager4", 8, "d2170d3576be", "last"),
        new(
            Wolfdover,
            "Finished Puzzle",
            "eb43ab126160",
            Interactables + "Weapons/Bows/WarpWoodBolter.WarpWoodBolter_C",
            "The Four Switches",
            "Hit the 4 target switches in the right order. A chest with the crossbow appears."
        ),
        new(
            Fairy,
            "BndEvt__Fairy_Actor_Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
            "9e1621590518",
            "Fairy Wing Ref",
            "Thimble",
            "Speak to Thimble, bring each of the 9 other fairies the item they ask for, then return to Thimble."
        )
        {
            Giver = EntityKind.Person,
            Inputs = Requests,
        },
        new(
            "/Game/AIBehaviorToolkit/Blueprints/Fenraen",
            "OnSuccess_27C989BD408973E4864363A055C13FE6",
            "3561aea5ef7e",
            Interactables + "Weapons/Shields/Roanans_Spellbook.Roanans_Spellbook_C",
            "Roanan",
            "Turn into a wolf with [Roanan's Call](skill:roanan-s-call) and approach the giant wolf Roanan without attacking him. He leads you to a spot and digs up the spellbook."
        )
        {
            Giver = EntityKind.Person,
        },
        new(
            Glennheim,
            Bound("Glennheim_Hills", "Spirit_Guide_Manager_2", 24, "Completed Event Dispatcher"),
            "59bf19d02210",
            "Boar Tusk Ref",
            "The Three Spirits",
            "Guide the 3 spirits to their resting places."
        ),
        new(
            Structures + "TalkingRaven",
            "BndEvt__TalkingRaven_Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
            "bfa63ecb8ea7",
            "Silver Pinion Ref",
            "The Talking Raven",
            "Free the 10 lost ravens of the area, then return to the talking raven."
        )
        {
            Giver = EntityKind.Person,
        },
        new(
            Structures + "TiedUpNPC",
            "Fall To Ground__FinishedFunc",
            "e16c9284d15e",
            "Foragers Sash",
            "The Hanging Hostage",
            "Shoot the rope he hangs from. He also gives you 250 gold."
        )
        {
            Giver = EntityKind.Person,
        },
        new(
            "/Game/Cities/Woodhurst/WoodhurstDungeons",
            "BndEvt__TriggerSphere_1_K2Node_ActorBoundEvent_0_ActorBeginOverlapSignature__DelegateSignature",
            "0ed7e471eabf",
            "Marcus Item",
            "Marcus Whitefield",
            "You take the ring when you reach Marcus in the dungeons."
        )
        {
            Giver = EntityKind.Person,
        },
        new(
            Areas + "ParfordLake",
            Bound("ParfordLake", "GeneralInteractionObject2_2", 7, "Interaction Dispatcher"),
            "658888dde8d1",
            "Greenwarden",
            "The Axe in the Stone",
            "Pull the axe out of the stone."
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
            Levels = [("Druidism", 5), ("Two Handed Weapons", 5)],
        },
        new(
            Misrafal,
            Bound(
                "ThePillarsOfMisrafal",
                "GeneralInteractionObject8_4",
                1,
                "Interaction Dispatcher"
            ),
            "a16d62e9e44f",
            "The Serpentine Blade",
            "The Serpentine Blade",
            "It lies in the Temple of the Envenomed."
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
        },
        new(
            Misrafal,
            "Check Temple Crystals",
            "1dcc43f22a67",
            Interactables + "Weapons/Spears/SpearOfChaos.SpearOfChaos_C",
            "The Temple Crystals",
            "Strike the 3 crystals so that all of them are active at the same time. The spear then appears."
        ),
        new(
            Areas + "TheCollapsedCrag",
            "Timeline_1__FinishedFunc",
            "bf92b4b4ece2",
            "Emberlight Staff",
            "The Burning Crown",
            "Bring the 3 staff pieces to the throne in Salanut's Study and reach for the burning crown."
        )
        {
            Quest = "Rekindling2",
        },
        new(
            Thronhild,
            Bound(
                "WhitebrookHaven",
                "SpecialTag_InteractionObject_Actor_2",
                7,
                "Interaction Dispatcher"
            ),
            "cb0b2e4da69d",
            "MarchingSword_Item",
            "The Marching Sword",
            MarchingSword
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
        },
        new(
            Whitebrook,
            Bound(
                "WhitebrookHaven",
                "SpecialTag_InteractionObject_Actor_2",
                7,
                "Interaction Dispatcher"
            ),
            "aa80d451672c",
            "MarchingSword_Item",
            "The Marching Sword",
            MarchingSword
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
        },
        new(
            Areas + "Askil_Explorable_Areas/TheScorchedCoast",
            "Killed Jarvol Haln",
            "a0d75323f67a",
            Interactables + "Weapons/Copper1HWeapons/Marrowbane.Marrowbane_C",
            "Jarvol Haln",
            "Defeat Jarvol Haln."
        ),
        new(
            "/Game/PuzzleProps/FairyChest",
            "BndEvt__Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
            "d9a2114313d6",
            Interactables + "Weapons/Halberds/FairyStaff.FairyStaff_C",
            "Fairy House",
            "Catch the fairy to unlock its house, then return to the house. It also holds 150 gold."
        ),
        new(
            "/Game/CustomWeapons/OneAboveDeath/OneAboveDeathActor",
            "Retrieve One Above Death",
            "c88ea1b40d8a",
            "One Above Death",
            "One Above Death",
            "Sit on the throne and speak with The Impaled. The bow then rises from the ground."
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
        },
        new(
            "/Game/Overworld/Villages/VillageBuildings/Dwarven_Structures_And_Events/DwarvenThemedEnemies/MassiveCannonball_Object",
            "Pick Up",
            "ef151a7e0429",
            "Item",
            "Hot Cannonballs",
            "Take one from a pile of glowing cannonballs."
        )
        {
            Kind = SourceKind.Pickup,
            Giver = EntityKind.Pickup,
        },
        new(
            Arema,
            "Spawn Candles",
            "1afa473331f7",
            "SpiritOfTheSeasonRef",
            "Hearthsong Candles",
            "Touch the candles in the city. Each of the 25 gives you 1 ember."
        )
        {
            Season =
                "Available during Hearthsong: Klilulf in the game calendar or December in the real-world calendar",
        },
    ];

    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        foreach (var reward in Rewards)
        {
            if (
                ReadFunction.Find(
                    context,
                    reward.Package + ":" + reward.Function,
                    reward.Fingerprint,
                    List
                )
                is not { } function
            )
                continue;
            var item =
                reward.Item[0] == '/'
                    ? reward.Item
                    : RecordValues.AnyReference(
                        context.Classes[function.Owner].Properties[reward.Item]
                    );
            if (item is null || !context.Items.ContainsKey(item))
                throw new InvalidDataException(
                    $"{reward.Name} gives no item through {reward.Item}. Read {function.Citation} again and update {List}."
                );
            // A reward whose object is not always there tells for each place how likely that is.
            var ways = context.Records.Levels.Any(level => level.Path == reward.Package)
                ? [([context.Places.Get(reward.Package)], null)]
                : context
                    .Placements.Where(placement => placement.Actor.Class == function.Owner)
                    .GroupBy(placement => placement.Level, StringComparer.OrdinalIgnoreCase)
                    .Select(level =>
                        (
                            Place: context.Places.Get(level.Key),
                            Spots: PopulatorThinning.Text($"A {reward.Name}", [.. level])
                        )
                    )
                    .GroupBy(way => way.Spots)
                    .Select(group =>
                        (
                            Places: group.Select(way => way.Place).Distinct().ToArray(),
                            Spots: group.Key
                        )
                    )
                    .ToArray();
            if (ways.Length == 0)
                throw new InvalidDataException(
                    $"No level in play holds {reward.Name}. Update {List}."
                );
            foreach (var (places, spots) in ways)
                yield return new EntitySource(
                    item,
                    new Source(
                        reward.Kind,
                        reward.Name,
                        places,
                        null,
                        new Amount(1, 1),
                        reward.Inputs(context),
                        []
                    )
                    {
                        Entity = WorldSourceData.Reference(
                            reward.Giver,
                            reward.Giver == EntityKind.Pickup
                                ? function.Owner
                                : $"{function.Owner}:{reward.Name}",
                            reward.Name
                        ),
                        Triggers = spots is null ? [reward.Text] : [reward.Text, spots],
                        Conditions = Conditions(context, reward),
                    }
                );
        }
    }

    private static IReadOnlyList<RelationCondition> Conditions(
        CatalogContext context,
        Reward reward
    )
    {
        var conditions = new List<RelationCondition>();
        foreach (var (name, level) in reward.Levels)
        {
            var discipline = SkillProducer.DisciplineReference(
                context.SkillTrees.All.Single(tree => tree.Name == name)
            );
            conditions.Add(
                new(
                    ConditionKind.DisciplineLevel,
                    discipline,
                    level,
                    $"Requires {discipline.Name} level {level}"
                )
            );
        }
        if (reward.Quest is { } quest)
            conditions.Add(
                WorldSourceData.QuestCondition(
                    context,
                    new JsonObject { ["Quest Needed"] = quest },
                    "active or completed"
                )
            );
        if (reward.Season is { } season)
            conditions.Add(new(ConditionKind.CalendarEvent, null, null, season));
        return conditions;
    }

    /// <summary>What the fairies other than their leader ask for, each fairy once.</summary>
    private static IReadOnlyList<ItemAmount> Requests(CatalogContext context) =>
        [
            .. context
                .Placements.Where(placement =>
                    placement.Actor.Class.Split('.')[0] == Fairy
                    && RecordValues.Boolean(placement.Properties["Elder Fairy"]) != true
                )
                .Select(placement =>
                    RecordValues.AnyReference(placement.Properties["Required Item"])
                    ?? throw new InvalidDataException(
                        $"{placement.Actor.Name} asks for nothing. Update {List}."
                    )
                )
                .GroupBy(item => item, StringComparer.OrdinalIgnoreCase)
                .Select(requests => new ItemAmount(
                    context.ItemLink(requests.Key),
                    requests.Count()
                )),
        ];
}
