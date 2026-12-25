using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class FishingMechanism : ISourceMechanism
{
    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        var defaults = context.Classes.Values.FirstOrDefault(type =>
            ItemIdentity.ClassName(type.Path) == "Fishing_Minigame"
        );
        // Every cast opens with this table, whatever the spot's difficulty and also in sand and lava. A spot with its
        // own table replaces it right after the window opens. The minigame also holds a table for each difficulty and
        // one for lava, but nothing calls Choose Proper Loot Table, which would pick them.
        _ = ReadFunction.Find(
            context,
            "/Game/BloodlinesAlpha/Fishing_Minigame:ExecuteUbergraph_Fishing_Minigame",
            "57e29bbf800f",
            nameof(FishingMechanism)
        );
        var sharedPool = defaults?.Properties["Beginner Loot Table"];
        var spots = context
            .Placements.Where(placement =>
                WorldSourceData.IsClass(context, placement.Actor.Class, "FishingSpot_C")
            )
            .ToArray();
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
                    [context.Places.Get(spawner.Level)],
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
            foreach (
                var source in Sources(
                    RecordValues.Boolean(properties["Use Specific Loot table?"]) == true
                        ? properties["Specific Loot Table"]
                        : sharedPool,
                    [context.Places.Get(spot.Level)],
                    WorldSourceData.Reference(EntityKind.Activity, spot.Actor.Class, "Fishing"),
                    conditions
                )
            )
            {
                yield return source;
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

    private static IEnumerable<EntitySource> Sources(
        JsonNode? pool,
        IReadOnlyList<EntityReference> places,
        EntityReference entity,
        IReadOnlyList<RelationCondition> conditions
    )
    {
        foreach (var (item, weight) in WorldSourceData.Pool(pool))
        {
            yield return new EntitySource(
                item,
                new Source(SourceKind.Fishing, "Fishing spot", places, null, null, [], [])
                {
                    Entity = entity,
                    Conditions = conditions,
                    // Fishing_Minigame:Catch Fish picks once from the pool for each fish caught.
                    Odds = WeightTotals.Chance(weight) is { } chance
                        ? LootOdds.Of(OddsEvent.Catch, chance, PickCount.Fixed(1))
                        : null,
                }
            );
        }
    }
}
