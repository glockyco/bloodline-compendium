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
            var (path, properties, places) in LootRecords.Instances(context, type =>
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
            foreach (var (field, picks) in Pools(context, path))
            foreach (
                var source in LootRecords.Pool(
                    context,
                    properties[field],
                    kind,
                    name,
                    sourcePlaces,
                    RollNotes(field),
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
                    ? source with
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
                : source;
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
            foreach (var (field, picks) in Pools(context, path))
            foreach (
                var source in LootRecords.Pool(
                    context,
                    type.Properties[field],
                    kind,
                    name,
                    places,
                    RollNotes(field),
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
                    ? source
                    : source with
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

    private static IReadOnlyList<string> RollNotes(string field) =>
        field == "Loot Table"
            ? []
            : ["Comes from a separate roll, in addition to the normal drop."];

    // Goblin_Base:Die picks once from the normal pool for every enemy. The rare pool drops only where a death
    // event spawns a Loot_Dropped with it, which then picks once, and these are the classes whose Drop Loot does
    // so with the authored pool, with the chance it gates the drop by. Bandit_Cutter, LobGob, Goblin_Archer,
    // Undead_Lancer and Herald_Emberbound also drop a rare pool, but replace it with their own weapon on
    // construction, and Fenraen's pool is what it digs up. Items that can be dropped is read only by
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

    private static IEnumerable<(string Field, PickCount Picks)> Pools(
        CatalogContext context,
        string path
    )
    {
        yield return ("Loot Table", PickCount.Fixed(1));
        var classes = context.Classes.TryGetValue(path, out var type)
            ? type.Ancestors.Prepend(path)
            : [path];
        foreach (var name in classes.Select(ItemIdentity.ClassName))
        {
            if (RareDrops.TryGetValue(name, out var chance))
            {
                yield return ("Rare Pickup Loot", PickCount.Sometimes(chance));
                yield break;
            }
        }
    }
}
