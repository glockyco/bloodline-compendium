using System.Text.Json.Nodes;
using Bloodline.Code;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>
/// What sarcophagi, coffins, cages and the events of the Necropolis scatter on the ground, read with
/// <c>bloodline script</c>. Their scripts build the pool, so no property of the object holds it.
/// </summary>
internal sealed class ScriptedLootMechanism : ISourceMechanism
{
    private const string List = "ScriptedLootMechanism";
    private const string Drop = "/Game/Blueprints/Loot_Dropped.Loot_Dropped_C";
    private const string Structures = "/Game/Overworld/Villages/VillageBuildings/";
    private const string Events = Structures + "Necropolis_Structures/Necropolis_Events/";
    private const string Items = "/Game/BloodlinesAlpha/Interactables/";
    private const string Crafting = Items + "Crafting_Items/";
    private const string Undead = Crafting + "NecromancerThemedItems/";
    private const string Parts = Crafting + "WeaponComponents/";

    private const string Skull = Items + "Skull.Skull_C";
    private const string Bones = Crafting + "Human_Bones.Human_Bones_C";
    private const string BoneDust = Items + "BoneDust_Item.BoneDust_Item_C";
    private const string BagOfGold = Items + "BagOfGold100gp.BagOfGold100gp_C";
    private const string Dagger = Items + "Weapons/Daggers/BronzeDagger.BronzeDagger_C";
    private const string DivineFavor = Crafting + "DivineFavor.DivineFavor_C";
    private const string EtherealOil = Undead + "EtherealOil.EtherealOil_C";
    private const string DeathSeal = Undead + "DeathSeal.DeathSeal_C";
    private const string SpiritEssence = Undead + "SpiritEssence.SpiritEssence_C";
    private const string PreachersGem = Undead + "PreachersGem.PreachersGem_C";

    /// <summary>
    /// The object at <see cref="Package"/> whose <see cref="Function"/> scatters <see cref="Picks"/> of
    /// <see cref="Pool"/>. <see cref="PlacedAs"/> is the object that levels hold when it spawns this one.
    /// </summary>
    private sealed record Loot(
        string Package,
        string Function,
        string Fingerprint,
        string Name,
        string Text,
        PickCount Picks,
        params (string Item, double Weight)[] Pool
    )
    {
        public string? PlacedAs { get; init; }
    }

    /// <summary>
    /// A loop whose counter starts at one and runs while it is at most a bound drawn again on every pass. A
    /// container's counter starts at zero, so its count for bounds one lower is the same.
    /// </summary>
    private static PickCount Between(int minimum, int maximum) =>
        PickCount.Container(minimum - 1, maximum - 1);

    /// <summary>What the coffin puzzle and the Scriptkeepers share.</summary>
    private static readonly (string Item, double Weight)[] Remains =
    [
        (EtherealOil, 5),
        (DeathSeal, 2),
        (Bones, 25),
        (Skull, 25),
        (DivineFavor, 5),
        (SpiritEssence, 15),
        (Undead + "HumanTooth.HumanTooth_C", 25),
        (PreachersGem, 5),
    ];

    private static readonly Loot[] Objects =
    [
        new(
            Structures + "Destroyable_Structures/Destroyable_Coffin",
            "Spawn Loot",
            "cdddfe5a63fa",
            "Breakable Coffin",
            "Break the coffin.",
            Between(1, 2),
            (Skull, 5),
            (Bones, 5),
            (Dagger, 1),
            (BagOfGold, 1)
        ),
        new(
            Structures + "GenericDungeon_StructuresAndEvents/Lootables/Sarcophagus_Human",
            "Open (Transform)__FinishedFunc",
            "c301e7b22261",
            "Sarcophagus",
            "Open the sarcophagus.",
            Between(3, 5),
            (Skull, 5),
            (Bones, 5),
            (Dagger, 1),
            (Crafting + "Ore_And_Ingots/RubyGem.RubyGem_C", 0.1),
            (Items + "GoldCoin.GoldCoin_C", 1),
            (BagOfGold, 0.05),
            (BoneDust, 0.2),
            (Crafting + "Ore_And_Ingots/BonemetalIngot.BonemetalIngot_C", 0.02),
            (Items + "Weapons/1HandedWeapons/1HSWORD_RustyLongsword.1HSWORD_RustyLongsword_C", 0.1),
            (DivineFavor, 0.1),
            (SpiritEssence, 0.1),
            (EtherealOil, 0.1),
            (Parts + "WC_BonemetalCrossguard.WC_BonemetalCrossguard_C", 0.05),
            (Parts + "WC_BoneMetalGrip.WC_BoneMetalGrip_C", 0.05),
            (Parts + "WC_BonemetalKnuckleGuard.WC_BonemetalKnuckleGuard_C", 0.01)
        ),
        // The cage draws one of two skeletons or none, and a cage without one drops nothing.
        new(
            Structures + "Necropolis_Structures/Hanging_Cage",
            "Hit",
            "d3625cd36664",
            "Hanging Cage",
            "Break the cage. A cage without a skeleton in it is empty.",
            PickCount.Sometimes(2.0 / 3),
            (EtherealOil, 10),
            (BoneDust, 20),
            (Bones, 35),
            (Skull, 35)
        ),
        new(
            Events + "Closable_Coffin",
            "Completed",
            "1df837bd5f4e",
            "Coffin Puzzle",
            "Close the 4 coffins in the right order. Each of them then drops loot.",
            Between(1, 3),
            Remains
        )
        {
            PlacedAs = Events + "Coffin_Puzzle_Spawner",
        },
        // A Scriptkeeper spawns the circle around itself, and its symbols lie only where Scriptkeepers patrol.
        new(
            Events + "Scriptkeeper_EventRadius",
            "Complete",
            "f617cab31c06",
            "Scriptkeeper's Symbol",
            "Pick up a symbol that matches the one a Scriptkeeper shows and bring it to them.",
            PickCount.Fixed(5),
            Remains
        )
        {
            PlacedAs = Events + "ScriptkeeperSymbol_Script",
        },
        new(
            Events + "LostWhisp_Destination",
            "Complete Event",
            "116284ef1653",
            "Lost Wisp",
            "Lead a lost wisp back to its body.",
            Between(3, 8),
            (EtherealOil, 10),
            (DeathSeal, 5),
            (DivineFavor, 5),
            (SpiritEssence, 15),
            (PreachersGem, 1)
        ),
    ];

    /// <summary>
    /// Scripts that leave a Loot_Dropped and are no way of their own to get an item, or that another mechanism
    /// covers. Every other one fails the catalog until it is read.
    /// </summary>
    private static readonly HashSet<string> Elsewhere = new(StringComparer.Ordinal)
    {
        // The drop itself.
        "Loot_Dropped",
        // PickupObjectMechanism, FarmingMechanism and ScriptedRewardMechanism.
        "Fenraen",
        "FarmingPlot_Base",
        "ThePillarsOfMisrafal",
        "TheScorchedCoast",
        // It brings an Askillian Cloth Headwrap with the invitation to a quest. The item's page does not say so yet.
        "DeliveryBird",
        // Parts of a device the player built, left when it breaks.
        "Engineers_AutoFlintlockTurret",
        "Engineers_Springboard",
        "CopperPistolDrone",
        // Only Greg Hammond's conversation sets its item, his family's pickaxe, and DialogueGrantMechanism names him.
        "BeginAmbush_Highwayman",
    };

    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        RequireEveryDropRead(context);
        foreach (var loot in Objects)
        {
            if (
                ReadFunction.Find(
                    context,
                    loot.Package + ":" + loot.Function,
                    loot.Fingerprint,
                    List
                )
                is not { } function
            )
                continue;
            foreach (var (item, _) in loot.Pool)
                if (!context.Items.ContainsKey(item))
                    throw new InvalidDataException(
                        $"{item} is gone. Read {loot.Name} again and update {List}."
                    );
            var placedAs = loot.PlacedAs ?? loot.Package;
            var levels = context
                .Placements.Where(placement => placement.Actor.Class.Split('.')[0] == placedAs)
                .GroupBy(placement => placement.Level, StringComparer.OrdinalIgnoreCase)
                .ToArray();
            if (levels.Length == 0)
                throw new InvalidDataException(
                    $"No level in play holds {loot.Name}. Update {List}."
                );
            var pool = new JsonObject
            {
                ["$map"] = new JsonArray([
                    .. loot.Pool.Select(entry =>
                        (JsonNode)
                            new JsonArray(
                                new JsonObject { ["$ref"] = entry.Item },
                                JsonValue.Create(entry.Weight)
                            )
                    ),
                ]),
            };
            foreach (var level in levels)
            foreach (var presence in level.Select(placement => placement.Presence).Distinct())
            foreach (
                var source in LootRecords.Pool(
                    context,
                    pool,
                    SourceKind.ContainerLoot,
                    loot.Name,
                    [context.Places.Get(level.Key)],
                    [],
                    WorldSourceData.Reference(EntityKind.Container, function.Owner, loot.Name),
                    OddsEvent.Container,
                    loot.Picks
                )
            )
                yield return source with
                {
                    Container = new ContainerDetails(presence, null),
                    Source = source.Source with { Triggers = [loot.Text] },
                };
        }
    }

    private static void RequireEveryDropRead(CatalogContext context)
    {
        var read = Objects
            .Select(loot => loot.Package.Split('/')[^1])
            .Concat(EnemyDropMechanism.ScriptsRead)
            .Concat(Elsewhere)
            .ToHashSet(StringComparer.Ordinal);
        var unread = (context.Records.Code?.Functions ?? [])
            .Where(function =>
                function.Reads.Any(target =>
                    target.Kind == CodeTargetKind.Object && target.Path == Drop
                ) && !read.Contains(function.Package.Split('/')[^1])
            )
            .Select(function => function.Citation)
            .ToArray();
        if (unread.Length > 0)
            throw new InvalidDataException(
                $"These scripts leave loot that the catalog does not cover: {string.Join(", ", unread)}. Read them and add them to {List} or EnemyDropMechanism."
            );
    }
}
