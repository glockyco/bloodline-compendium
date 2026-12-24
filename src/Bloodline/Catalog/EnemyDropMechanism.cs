using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class EnemyDropMechanism : ISourceMechanism
{
    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        var sites = context.SpawnSites;
        var placedClasses = context
            .Placements.Select(placement => placement.Actor.Class)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (
            var (path, properties, places, _) in LootRecords.Instances(context, type =>
                type.Properties.ContainsKey("Enemy Name")
                && (
                    type.Properties.ContainsKey("Loot Table")
                    || type.Properties.ContainsKey("Rare Pickup Loot")
                )
                && !IsDamageHelper(type.Path)
            )
        )
        {
            var name = LootRecords.Name(properties, "Enemy Name", path);
            var spawned = !placedClasses.Contains(path) && places.Count > 0;
            var sourcePlaces = places;
            // A creature that no level holds, no spawner lists and nothing in play leads to cannot be met.
            var absent = sourcePlaces.Count == 0 && !context.CanAppear(path);
            var (kind, oddsEvent) = Way(context, path);
            foreach (var (pool, picks, notes, script) in Pools(context, path, properties))
            foreach (
                var source in LootRecords.Pool(
                    context,
                    pool,
                    kind,
                    name,
                    sourcePlaces,
                    notes,
                    WorldSourceData.Reference(EntityKind.Creature, path, name),
                    oddsEvent,
                    picks,
                    conditions: WorldSourceData.Conditions(
                        context,
                        properties,
                        sourcePlaces.Count == 1 ? sourcePlaces[0].Key : null
                    )
                )
            )
                yield return spawned && !sites.IsRead(path)
                    ? Scripted(source, script) with
                    {
                        Unresolved = [SpawnerUnread],
                    }
                : absent
                    ? source with
                    {
                        Source = source.Source with
                        {
                            Unconfirmed = true,
                            Notes = [.. source.Source.Notes, Absent],
                        },
                    }
                : Scripted(source, script);
        }
        foreach (var path in sites.Classes)
        {
            var places = sites.Places(path);
            if (
                IsDamageHelper(path)
                || !context.Classes.TryGetValue(path, out var type)
                || !placedClasses.Contains(path)
            )
                continue;
            var name = LootRecords.Name(type.Properties, "Enemy Name", path);
            var (kind, oddsEvent) = Way(context, path);
            foreach (var (pool, picks, notes, script) in Pools(context, path, type.Properties))
            foreach (
                var source in LootRecords.Pool(
                    context,
                    pool,
                    kind,
                    name,
                    places,
                    notes,
                    WorldSourceData.Reference(EntityKind.Creature, path, name),
                    oddsEvent,
                    picks,
                    conditions: WorldSourceData.Conditions(
                        context,
                        type.Properties,
                        places.Count == 1 ? places[0].Key : null
                    )
                )
            )
                yield return sites.IsRead(path)
                    ? Scripted(source, script)
                    : Scripted(source, script) with
                    {
                        Unresolved = [SpawnerUnread],
                    };
        }
    }

    private const string Civilian =
        "/Game/FriendlyUnits/Civilians_Shopkeepers_Criers/Civilian.Civilian_C";

    // A civilian's Loot Table is its pocket. Its script picks from the table and hands over the item only while the
    // player pickpockets it, once per person, with 5 to 25 gold. Dying gives nothing.
    private static (SourceKind Kind, OddsEvent Event) Way(CatalogContext context, string path)
    {
        var isCivilian =
            path.Equals(Civilian, StringComparison.OrdinalIgnoreCase)
            || context.Classes.TryGetValue(path, out var type)
                && type.Ancestors.Contains(Civilian, StringComparer.OrdinalIgnoreCase);
        if (!isCivilian)
            return (SourceKind.EnemyDrop, OddsEvent.Kill);
        _ = ReadFunction.Find(
            context,
            "/Game/FriendlyUnits/Civilians_Shopkeepers_Criers/Civilian:ExecuteUbergraph_Civilian",
            "a730b8e88bd8",
            nameof(EnemyDropMechanism)
        );
        return (SourceKind.Pickpocketing, OddsEvent.Pickpocket);
    }

    // These are shared damage helpers, not enemies that use their default loot tables.
    private static bool IsDamageHelper(string path) =>
        ItemIdentity.ClassName(path) is "GenericHitbox" or "GhostShip_HItbox";

    /// <summary>The note of a drop whose creature no level, spawner or event places.</summary>
    public const string Absent = "No creature of this kind is placed anywhere in the world.";

    private const string SpawnerUnread =
        "A spawner places this enemy, and when it spawns is not read.";

    private static readonly string[] SeparateRoll =
    [
        "Comes from a separate roll, in addition to the normal drop.",
    ];

    private static EntitySource Scripted(EntitySource source, ScriptedDrop? script) =>
        script is null
            ? source
            : source with
            {
                Source = source.Source with
                {
                    Triggers = script.Trigger is { } trigger ? [trigger] : [],
                    Amount = script.Amount ?? source.Source.Amount,
                },
            };

    // Goblin_Base:Die picks once from the normal pool for every enemy. The rare pool drops only where a death
    // event spawns a Loot_Dropped with it, which then picks once, and these are the classes whose Drop Loot does
    // so with the authored pool, with the chance it gates the drop by. Bandit_Cutter, LobGob and Herald_Emberbound
    // replace the pool in their script, so ScriptedDrops lists them, and Fenraen's pool is what it digs up. Items that can be dropped is read only by
    // Goblin_Soldier:Die, which adds one of them on a 1 in 10 roll, and no level or spawner places a Goblin Soldier.
    private static readonly Dictionary<string, double> RareDrops = new(
        StringComparer.OrdinalIgnoreCase
    )
    {
        ["CopperCrownBandit"] = 1,
        ["Herald_Ashbinder"] = 0.25,
        ["Herald_Ashwarden"] = 0.25,
        ["Herald_Cindersworn"] = 0.25,
    };

    private const string Blueprints = "/Game/AIBehaviorToolkit/Blueprints/";
    private const string Items = "/Game/BloodlinesAlpha/Interactables/";
    private const string Ores = Items + "Crafting_Items/Ore_And_Ingots/";

    /// <summary>What decides whether a Geodite leaves its drop, which its creature page shows too.</summary>
    public const string Exploding = "It leaves this when it explodes, not when you kill it first.";

    private sealed record ScriptedDrop(
        string Creature,
        string Function,
        string Fingerprint,
        PickCount Picks,
        params (string Item, double Weight)[] Pool
    )
    {
        public string? Trigger { get; init; }

        /// <summary>How many the drop holds, where the script leaves several of the same item.</summary>
        public Amount? Amount { get; init; }
    }

    /// <summary>
    /// What a creature's own script drops from a pool that the code builds, besides its Loot Table. Drop Loot runs
    /// when a creature dies and when a Geodite explodes.
    /// </summary>
    private static readonly ScriptedDrop[] ScriptedDrops =
    [
        new(
            "SandSerpent",
            "Drop Loot",
            "1702174695c7",
            PickCount.Fixed(1),
            (Items + "Crafting_Items/SerpentFang.SerpentFang_C", 1)
        ),
        new(
            "LesserSandSerpent",
            "Drop Loot",
            "c5485b1688ab",
            PickCount.Fixed(1),
            (Items + "Crafting_Items/SerpentFang.SerpentFang_C", 1)
        ),
        new(
            "Gloomkin",
            "Drop Loot",
            "e9666f8ad42f",
            PickCount.Fixed(1),
            (Items + "Crafting_Items/Gourdsouls.Gourdsouls_C", 1)
        ),
        new(
            "Gloomkin",
            "Drop Loot",
            "e9666f8ad42f",
            PickCount.Fixed(1),
            (Items + "Crafting_Items/Pumpkin.Pumpkin_C", 1)
        )
        {
            Amount = new Amount(3, 3),
        },
        new(
            "Geodite_Chilled",
            "Drop Loot",
            "b96d5a6f6ec1",
            PickCount.Fixed(1),
            (Ores + "Scorchstone.Scorchstone_C", 0.5),
            (Ores + "ChunkOfCoal.ChunkOfCoal_C", 1)
        )
        {
            Trigger = Exploding,
        },
        new(
            "Geodite_Scorched",
            "Drop Loot",
            "43cd83cac8fb",
            PickCount.Fixed(1),
            (Ores + "Scorchstone.Scorchstone_C", 0.5),
            (Ores + "ChunkOfCoal.ChunkOfCoal_C", 1)
        )
        {
            Trigger = Exploding,
        },
        new(
            "ThreeSistersDisciple",
            "CustomEvent",
            "d7dcfeba5fea",
            PickCount.Sometimes(0.35),
            (Items + "Weapons/1HandedWeapons/ThreeSisters_Shortsword.ThreeSisters_Shortsword_C", 1),
            (Items + "Weapons/Daggers/ThreeSisters_Dagger.ThreeSisters_Dagger_C", 1),
            (Items + "Weapons/Daggers/CopperDaggers.CopperDaggers_C", 1)
        ),
        new(
            "Bandit_HeavySwordsman",
            "Drop Loot",
            "634075830f23",
            PickCount.Fixed(1),
            (Items + "Weapons/2H_Weapons/2HWeapon_KnightlyClaymore.2HWeapon_KnightlyClaymore_C", 1)
        ),
        new(
            "StormwardFaithful",
            "Drop Loot",
            "823c43e7a88f",
            PickCount.Fixed(1),
            (Items + "Weapons/2H_Weapons/2HWeapon_KnightlyClaymore.2HWeapon_KnightlyClaymore_C", 1)
        ),
        // The script gives the Goblin Mace to every weapon mesh but the Goblin Club's, which construction replaces.
        new(
            "Bandit_Cutter",
            "Drop Loot",
            "5197ebf261fb",
            PickCount.Fixed(1),
            (Items + "Weapons/1HandedWeapons/GoblinMace.GoblinMace_C", 1)
        ),
        new(
            "LobGob",
            "Custom Death Event",
            "ea8d14be4812",
            PickCount.Fixed(1),
            (Items + "Weapons/1HandedWeapons/GoblinMace.GoblinMace_C", 1)
        ),
        new(
            "Highwayman_Offensive",
            "Drop Loot",
            "42feaed34d82",
            PickCount.Sometimes(0.35),
            (Items + "Weapons/Daggers/Bandit_Dagger.Bandit_Dagger_C", 1)
        ),
        new(
            "Raider_Arakh",
            "Drop Loot",
            "fea80a40b5ed",
            PickCount.Fixed(1),
            (Items + "Weapons/1HandedWeapons/Iron_Khopesh.Iron_Khopesh_C", 0.5),
            (Items + "Weapons/1HandedWeapons/Bronze_Khopesh.Bronze_Khopesh_C", 1)
        ),
        new(
            "Raider_Geomancer",
            "Drop Loot",
            "ed4d6a633b05",
            PickCount.Sometimes(0.1),
            (Items + "Weapons/Staves/AcolyteGeomancerStaff.AcolyteGeomancerStaff_C", 1)
        ),
        new(
            "Herald_Emberbound",
            "Drop Loot",
            "6582b6f0b0c9",
            PickCount.Sometimes(0.25),
            (Items + "Weapons/Copper1HWeapons/GoblinClub.GoblinClub_C", 1)
        ),
        new(
            "Goblin_StitchSnitch",
            "Custom Death Event",
            "21c1fdb7da6c",
            PickCount.Sometimes(0.5),
            (Items + "Weapons/Daggers/GoblinShivs.GoblinShivs_C", 1)
        ),
        new(
            "Undead_Neckslasher",
            "Custom Death Event",
            "735e49de2ae0",
            PickCount.Fixed(1),
            (Items + "Weapons/Daggers/Undead_Daggers.Undead_Daggers_C", 1)
        ),
        new(
            "Undead_CryptTarge",
            "Custom Death Event",
            "092fefaf6505",
            PickCount.Sometimes(0.35),
            ("/Game/GraveShield.GraveShield_C", 0.15),
            (Items + "Weapons/1HandedWeapons/Undead_Sword.Undead_Sword_C", 0.5)
        ),
        new(
            "Fieldscourge",
            "Turn into Scarecrow",
            "b8ef88609fa1",
            PickCount.Sometimes(0.25),
            (Items + "Weapons/Spears/Barbthresher.Barbthresher_C", 1),
            (Items + "Weapons/Shields/Baleshield.Baleshield_C", 1)
        ),
        new(
            "Raven_NPC",
            "Spawn Feathers",
            "44d3c799aad7",
            PickCount.Fixed(1),
            (Items + "Crafting_Items/Generic_Loot/Feather_Loot.Feather_Loot_C", 1)
        )
        {
            Amount = new Amount(5, 5),
        },
    ];

    /// <summary>The creatures whose scripts leave a drop that this mechanism covers.</summary>
    internal static IEnumerable<string> ScriptsRead =>
        RareDrops.Keys.Concat(ScriptedDrops.Select(drop => drop.Creature));

    private static IEnumerable<(
        JsonNode? Pool,
        PickCount Picks,
        IReadOnlyList<string> Notes,
        ScriptedDrop? Script
    )> Pools(CatalogContext context, string path, JsonObject properties)
    {
        yield return (properties["Loot Table"], PickCount.Fixed(1), [], null);
        foreach (
            var drop in ScriptedDrops.Where(drop =>
                path == $"{Blueprints}{drop.Creature}.{drop.Creature}_C"
            )
        )
        {
            if (
                ReadFunction.Find(
                    context,
                    $"{Blueprints}{drop.Creature}:{drop.Function}",
                    drop.Fingerprint,
                    nameof(EnemyDropMechanism)
                )
                is null
            )
                continue;
            foreach (var (item, _) in drop.Pool)
                if (!context.Items.ContainsKey(item))
                    throw new InvalidDataException(
                        $"{item} is gone. Read {drop.Creature} again and update {nameof(EnemyDropMechanism)}."
                    );
            var pool = new JsonObject
            {
                ["$map"] = new JsonArray([
                    .. drop.Pool.Select(entry =>
                        (JsonNode)
                            new JsonArray(
                                new JsonObject { ["$ref"] = entry.Item },
                                JsonValue.Create(entry.Weight)
                            )
                    ),
                ]),
            };
            yield return (
                pool,
                drop.Picks,
                RecordValues.MapEntries(properties["Loot Table"]).Any() ? SeparateRoll : [],
                drop
            );
        }
        var classes = context.Classes.TryGetValue(path, out var type)
            ? type.Ancestors.Prepend(path)
            : [path];
        foreach (var name in classes.Select(ItemIdentity.ClassName))
        {
            if (RareDrops.TryGetValue(name, out var chance))
            {
                yield return (
                    properties["Rare Pickup Loot"],
                    PickCount.Sometimes(chance),
                    SeparateRoll,
                    null
                );
                yield break;
            }
        }
    }
}
