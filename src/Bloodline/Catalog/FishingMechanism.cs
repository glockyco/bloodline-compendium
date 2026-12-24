using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class FishingMechanism : ISourceMechanism
{
    private static readonly string[] DifficultyPools =
    [
        "Beginner Loot Table",
        "Easy Loot Table",
        "Medium Loot Table",
        "Hard Loot Table",
        "Expert Loot Table",
    ];

    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        var defaults = context.Classes.Values.FirstOrDefault(type =>
            ItemIdentity.ClassName(type.Path) == "Fishing_Minigame"
        );
        var spots = context
            .Placements.Where(placement =>
                WorldSourceData.IsClass(context, placement.Actor.Class, "FishingSpot_C")
            )
            .ToArray();
        var placedPools = new HashSet<string>(StringComparer.Ordinal);
        // A spawner with Spawn Special Loot Spot? spawns one spot that fishes from its Specific Loot Table, as
        // FishingSpotSpawner's script sets Use Specific Loot table? and the table on that spot.
        if (
            ReadFunction.Find(
                context,
                "/Game/ISW/Blueprint/FishingSpotSpawner:ExecuteUbergraph_FishingSpotSpawner",
                "41b8ca6ad8a3",
                "FishingMechanism"
            )
            is not null
        )
            foreach (
                var spawner in context.Placements.Where(placement =>
                    placement.Actor.Class.Split('.')[0] == "/Game/ISW/Blueprint/FishingSpotSpawner"
                    && RecordValues.Boolean(placement.Properties["Spawn Special Loot Spot?"])
                        == true
                )
            )
            foreach (
                var source in Sources(
                    spawner.Properties["Specific Loot Table"],
                    "Fishing spot",
                    [context.Places.Get(spawner.Level)],
                    [],
                    WorldSourceData.Reference(
                        EntityKind.Activity,
                        "/Game/BloodlinesAlpha/Interactables/FishingSpot.FishingSpot_C",
                        "Fishing"
                    ),
                    WorldSourceData.Conditions(context, spawner.Properties, spawner.Level)
                )
            )
                yield return source;
        foreach (var spot in spots)
        {
            var properties = spot.Properties;
            if (WorldSourceData.Integer(properties["Remaining Fish"]) is <= 0)
            {
                continue;
            }
            RelationCondition[] conditions =
            [
                .. WorldSourceData.Conditions(context, properties, spot.Level),
                .. RodCondition(context, properties) is { } rod
                    ? [rod]
                    : Array.Empty<RelationCondition>(),
            ];
            var notes = new List<string>();
            var minimum = RecordValues.Number(properties["Min Difficulty"]);
            var maximum = RecordValues.Number(properties["Max Difficulty"]);
            if (minimum is { } low && maximum is { } high)
            {
                notes.Add(
                    low == high
                        ? FormattableString.Invariant($"Fishing difficulty {low}.")
                        : FormattableString.Invariant($"Fishing difficulty {low} to {high}.")
                );
            }
            if (RecordValues.Number(properties["Remaining Fish"]) is { } remaining)
            {
                notes.Add(FormattableString.Invariant($"Holds {remaining} fish."));
            }
            if (RecordValues.Boolean(properties["Use Specific Loot table?"]) == true)
            {
                foreach (
                    var source in Sources(
                        properties["Specific Loot Table"],
                        "Fishing spot",
                        [context.Places.Get(spot.Level)],
                        notes,
                        WorldSourceData.Reference(EntityKind.Activity, spot.Actor.Class, "Fishing"),
                        conditions
                    )
                )
                {
                    yield return source;
                }
                continue;
            }
            if (defaults is null)
            {
                continue;
            }
            if (RecordValues.Boolean(properties["Lava Fish"]) == true)
            {
                placedPools.Add("Standard Lava Loot");
                foreach (
                    var source in Sources(
                        defaults.Properties["Standard Lava Loot"],
                        "Lava fishing",
                        [context.Places.Get(spot.Level)],
                        notes,
                        WorldSourceData.Reference(EntityKind.Activity, spot.Actor.Class, "Fishing"),
                        [
                            .. conditions,
                            new RelationCondition(
                                ConditionKind.Unknown,
                                null,
                                null,
                                "Lava catch availability is unknown"
                            ),
                        ],
                        confirmedChoice: false
                    )
                )
                {
                    yield return source;
                }
                continue;
            }
            var min = WorldSourceData.Integer(properties["Min Difficulty"]);
            var max = WorldSourceData.Integer(properties["Max Difficulty"]);
            for (var difficulty = 1; difficulty <= DifficultyPools.Length; difficulty++)
            {
                if (difficulty < min || difficulty > max)
                {
                    continue;
                }
                var pool = DifficultyPools[difficulty - 1];
                placedPools.Add(pool);
                foreach (
                    var source in Sources(
                        defaults.Properties[pool],
                        SourceName(pool),
                        [context.Places.Get(spot.Level)],
                        notes,
                        WorldSourceData.Reference(EntityKind.Activity, spot.Actor.Class, "Fishing"),
                        conditions
                    )
                )
                {
                    yield return source;
                }
            }
        }
        if (defaults is not null)
        {
            // Unplaced authored pools remain visible without inventing a location.
            foreach (var pool in DifficultyPools.Append("Standard Lava Loot"))
            {
                if (placedPools.Contains(pool))
                {
                    continue;
                }
                foreach (
                    var source in Sources(
                        defaults.Properties[pool],
                        SourceName(pool),
                        [],
                        [
                            "Possible fishing catches. Availability depends on the spot being active and its difficulty.",
                        ],
                        WorldSourceData.Reference(EntityKind.Activity, defaults.Path, "Fishing"),
                        [
                            new RelationCondition(
                                ConditionKind.GameState,
                                null,
                                null,
                                "Requires an active fishing spot with the matching difficulty"
                            ),
                        ],
                        confirmedChoice: pool != "Standard Lava Loot"
                    )
                )
                {
                    yield return source;
                }
            }
        }
    }

    /// <summary>
    /// The rod a sand or lava spot asks for before any fishing starts. Vazorrig Fishbane's dialogue sets the sand
    /// rod's tag in the reply that leads to the quest. No script that was read ever grants the Magma Rod.
    /// </summary>
    private static RelationCondition? RodCondition(CatalogContext context, JsonObject properties)
    {
        var lava = RecordValues.Boolean(properties["Lava Fish"]) == true;
        if (
            !lava && RecordValues.Boolean(properties["Sand Fish"]) != true
            || ReadFunction.Find(
                context,
                "/Game/BloodlinesAlpha/Interactables/FishingSpot:ExecuteUbergraph_FishingSpot",
                "276d298c3e04",
                nameof(FishingMechanism)
            )
                is null
        )
            return null;
        return new(
            ConditionKind.GameState,
            null,
            null,
            lava
                ? "Requires a Magma Rod, and no way to get one is known"
                : "Requires the sand fishing rod, which Vazorrig Fishbane in The Flowing Sands gives you when you agree to help him in An Angler's Revenge"
        );
    }

    private static string SourceName(string difficulty) =>
        difficulty switch
        {
            "Beginner Loot Table" => "Fishing, beginner difficulty",
            "Easy Loot Table" => "Fishing, easy difficulty",
            "Medium Loot Table" => "Fishing, medium difficulty",
            "Hard Loot Table" => "Fishing, hard difficulty",
            "Expert Loot Table" => "Fishing, expert difficulty",
            _ => "Lava fishing",
        };

    private static IEnumerable<EntitySource> Sources(
        JsonNode? pool,
        string name,
        IReadOnlyList<EntityReference> places,
        IReadOnlyList<string> notes,
        EntityReference entity,
        IReadOnlyList<RelationCondition> conditions,
        bool confirmedChoice = true
    )
    {
        foreach (var (item, weight) in WorldSourceData.Pool(pool))
        {
            var chance = WeightTotals.Chance(weight);
            yield return new EntitySource(
                item,
                new Source(SourceKind.Fishing, name, places, null, null, [], notes)
                {
                    Entity = entity,
                    Conditions = conditions,
                    // Fishing_Minigame:Catch Fish picks once from the pool for each fish caught.
                    Odds =
                        confirmedChoice && chance is { } perCatch
                            ? LootOdds.Of(OddsEvent.Catch, perCatch, PickCount.Fixed(1))
                            : LootOdds.Unknown(
                                OddsEvent.Catch,
                                "How lava fishing chooses its catch is unknown."
                            ),
                }
            );
        }
    }
}
