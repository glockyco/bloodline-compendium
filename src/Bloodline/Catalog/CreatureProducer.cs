using Bloodline.Output;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed record CreatureOutput(CreatureIndex Index, IReadOnlyList<CreaturePage> Pages)
{
    public IReadOnlyList<(string Owner, string Text)> LinkedTexts { get; init; } = [];

    public IReadOnlyDictionary<string, string[]> PortraitClasses { get; init; } =
        new Dictionary<string, string[]>();
}

/// <summary>
/// Produces a page per creature name from the item pages' Dropped by and Pickpocketed from sources: every item it gives, by the same
/// relation the item page shows, the areas and events those sources name, and the fight variants of the classes
/// that carry the name.
/// </summary>
internal static class CreatureProducer
{
    public static CreatureOutput Produce(
        IEnumerable<ItemPage> items,
        CatalogContext context,
        ILookup<string, string> classes,
        Coverage coverage,
        Func<string, EntityReference?> publishedReference,
        IReadOnlySet<string> startableQuests,
        IReadOnlyDictionary<string, Dictionary<string, CreaturePortraitSet>>? portraits
    )
    {
        var drops = items
            .SelectMany(item =>
                item.Sources.Where(source =>
                        source.Kind is SourceKind.EnemyDrop or SourceKind.Pickpocketing
                        && source.Entity.Key is not null
                    )
                    .Select(source => (Item: CatalogGraph.Reference(item), Source: source))
            )
            .GroupBy(entry => entry.Source.Entity.Key!, StringComparer.Ordinal);
        var pages = new List<CreaturePage>();
        var portraitClasses = new Dictionary<string, string[]>(StringComparer.Ordinal);
        var fights = new CreatureFightReader(
            context,
            coverage,
            publishedReference,
            startableQuests
        );
        foreach (var group in drops)
        {
            var creature = group.First().Source.Entity;
            var slug = creature.Slug ?? ItemIdentity.Slug(creature.Name);
            var paths = classes[creature.Name]
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Order(StringComparer.Ordinal)
                .ToArray();
            portraitClasses.Add(slug, paths);
            var available = portraits?.GetValueOrDefault(slug);
            Dictionary<string, CreaturePortraitSet>? portraitsByClass = null;
            if (available is not null)
            {
                foreach (var path in paths)
                {
                    if (available.TryGetValue(path, out var portrait))
                        (portraitsByClass ??= new(StringComparer.Ordinal)).Add(path, portrait);
                }
            }
            // Rows that read the same, such as one item from two classes of one name, are one row.
            var rows = group
                .GroupBy(
                    entry =>
                        CanonicalJson.Serialize(
                            new
                            {
                                entry.Item.Key,
                                entry.Source.Odds,
                                entry.Source.Amount,
                                entry.Source.Notes,
                                Exploding = entry.Source.Triggers.Contains(
                                    EnemyDropMechanism.Exploding
                                ),
                                entry.Source.Conditions,
                                entry.Source.Unconfirmed,
                            }
                        ),
                    StringComparer.Ordinal
                )
                .Select(same =>
                {
                    var (item, source) = same.First();
                    return new CreatureDrop(
                        item,
                        [.. same.Select(entry => entry.Source.RelationId).Distinct()],
                        source.Odds,
                        source.Amount,
                        // The creature page says once that the creature is placed nowhere, so its rows do not.
                        [
                            .. source.Triggers.Where(trigger =>
                                trigger == EnemyDropMechanism.Exploding
                            ),
                            .. source.Notes.Where(note => note != EnemyDropMechanism.Absent),
                        ]
                    )
                    {
                        Conditions = source.Conditions,
                        Places =
                        [
                            .. same.SelectMany(entry => entry.Source.Places)
                                .DistinctBy(place => place.Key ?? place.Name)
                                .OrderBy(place => place.Name, StringComparer.OrdinalIgnoreCase),
                        ],
                        Events =
                        [
                            .. same.SelectMany(entry => entry.Source.Events)
                                .DistinctBy(entry => (entry.Kind, entry.Name)),
                        ],
                        Unconfirmed = source.Unconfirmed,
                    };
                })
                .OrderBy(drop => drop.Unconfirmed)
                .ThenByDescending(drop => drop.Odds?.Chance ?? 0)
                .ThenBy(drop => drop.Item.Name, StringComparer.OrdinalIgnoreCase)
                .ToArray();
            var sources = group.Select(entry => entry.Source).ToArray();
            pages.Add(
                new CreaturePage(
                    creature.Key!,
                    slug,
                    creature.Name,
                    rows,
                    [
                        .. sources
                            .SelectMany(source => source.Places)
                            .DistinctBy(place => place.Key ?? place.Name)
                            .OrderBy(place => place.Name, StringComparer.OrdinalIgnoreCase),
                    ],
                    [
                        .. sources
                            .SelectMany(source => source.Events)
                            .DistinctBy(entry => (entry.Kind, entry.Name))
                            .OrderBy(entry => entry.Name, StringComparer.OrdinalIgnoreCase),
                    ]
                )
                {
                    Unconfirmed = sources.All(source => source.Unconfirmed),
                    Notes = KnownIssues.RegistryNotes(context.Records.Issues, creature.Key!)
                        is { Count: > 0 } notes
                        ? notes
                        : null,
                    Fight = fights.Read(creature.Name, paths, portraitsByClass),
                    Portraits = portraitsByClass
                        ?.Values.DistinctBy(set =>
                            set.Images.Count == 1
                                ? set.Images[0].Hash
                                : string.Join(
                                    ' ',
                                    set.Images.Select(image => image.Hash)
                                        .Order(StringComparer.Ordinal)
                                )
                        )
                        .ToArray(),
                }
            );
        }
        var ordered = pages.OrderBy(page => page.Name, StringComparer.OrdinalIgnoreCase).ToArray();
        return new CreatureOutput(
            new CreatureIndex([
                .. ordered.Select(page => new CreatureSummary(
                    page.Key,
                    page.Slug,
                    page.Name,
                    page.Drops.Where(drop => drop.Odds?.Event != OddsEvent.Pickpocket)
                        .Select(drop => drop.Item.Key)
                        .Distinct()
                        .Count(),
                    page.Places.Count
                )
                {
                    Unconfirmed = page.Unconfirmed,
                    Fight = page.Fight,
                    Portraits = page.Portraits,
                }),
            ]),
            ordered
        )
        {
            LinkedTexts = [.. fights.LinkedTexts()],
            PortraitClasses = portraitClasses,
        };
    }
}
