using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>
/// Check canonical versions while they still have separate sources. This only tests item dependencies.
/// Access to a location, prerequisites and sufficient quantities remain separate questions.
/// </summary>
internal static class AcquisitionPaths
{
    private static IEnumerable<EntityReference> Requirements(Source source)
    {
        foreach (var input in source.Inputs)
            yield return input.Item;
        if (source.Price?.Currency is { } currency)
            yield return currency;
    }

    public static void Check(IReadOnlyList<ItemPage> items, Coverage coverage)
    {
        var pending = items
            .Where(item => item.Status == ItemStatus.Obtainable)
            .Select(item => new
            {
                Item = item,
                Routes = item
                    .Sources.Where(source => !source.Unconfirmed)
                    .Select(source => Requirements(source).ToArray())
                    .ToArray(),
            })
            .ToList();
        var reached = new HashSet<string>(StringComparer.Ordinal);
        bool Available(EntityReference input) => input.Key is { } key && reached.Contains(key);

        // Start with input-free routes. A cycle can open only through an independent alternative.
        while (pending.Count > 0)
        {
            var removed = pending.RemoveAll(candidate =>
            {
                if (!candidate.Routes.Any(route => route.All(Available)))
                    return false;
                reached.Add(candidate.Item.Key);
                return true;
            });
            if (removed == 0)
                break;
        }

        foreach (var candidate in pending)
        {
            var missing = candidate
                .Routes.SelectMany(route => route)
                .Where(input => !Available(input))
                .Select(input =>
                    input.Fragment is null ? input.Name : $"{input.Name} (#{input.Fragment})"
                )
                .Distinct(StringComparer.Ordinal)
                .Order(StringComparer.Ordinal);
            coverage.Add(
                GapKind.UnreachableItemInputs,
                candidate.Item.Name,
                CatalogGraph.Reference(candidate.Item),
                candidate.Routes.Length == 0 ? "No confirmed source" : string.Join(", ", missing)
            );
        }
    }
}
