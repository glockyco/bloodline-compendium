using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>
/// What the anvil and the focus assembly table build from weapon parts: the weapon types, the four part kinds each
/// takes and what every part adds.
/// </summary>
internal static class WeaponAssembly
{
    private const string Window = "/Game/BloodlinesAlpha/Crafting";

    /// <summary>
    /// How the window assembles a weapon. <c>Populate Component Dropdown Boxes</c> offers every owned part of a slot's
    /// kind and never reads the part table's <c>TypeFilters</c>. The two sums add the four parts.
    /// </summary>
    private static readonly (string Function, string Fingerprint)[] Rules =
    [
        ("Populate Component Dropdown Boxes", "849fc65206d6"),
        ("Assign Component Names and Types", "5f4bd883b7bf"),
        ("Get Overall Damage", "0d2518315247"),
        ("Get Overall Speed", "f469cc6528c9"),
    ];

    public static CraftingData Produce(CatalogContext context, IReadOnlyList<ItemPage> items)
    {
        if (
            Rules.Any(rule =>
                ReadFunction.Find(
                    context,
                    $"{Window}:{rule.Function}",
                    rule.Fingerprint,
                    nameof(WeaponAssembly)
                )
                    is null
            )
        )
            return new([], []);
        var weapons = Weapons(context);
        var kinds = weapons
            .SelectMany(weapon => weapon.PartKinds)
            .ToHashSet(StringComparer.Ordinal);
        var parts = items
            .Where(item => item.Facts.Any(fact => fact.Stat == Stat.DamageContribution))
            .Select(Part)
            .OrderBy(part => part.Item.Key, StringComparer.Ordinal)
            .ToArray();
        if (parts.FirstOrDefault(part => !kinds.Contains(part.Kind)) is { } stray)
            throw new InvalidDataException(
                $"No weapon type takes {stray.Item.Name}, a {stray.Kind}. Read the crafting window again and update {nameof(WeaponAssembly)}."
            );
        return new(weapons, parts);
    }

    private static WeaponFamily[] Weapons(CatalogContext context)
    {
        var dropdown = context
            .Classes[$"{Window}.Crafting_C"]
            .Widgets!.Single(widget =>
                widget.Path.EndsWith(
                    ".WeaponAssemblyWeaponClass_Dropdown",
                    StringComparison.Ordinal
                )
            );
        return
        [
            .. RecordValues
                .Elements(dropdown.Properties["WeaponComponents"])
                .Select(entry => new WeaponFamily(
                    RecordValues.Text(entry!["WeaponClass"])!,
                    [
                        .. RecordValues
                            .Elements(entry["WeaponParts"])
                            .Select(kind => RecordValues.EnumDisplay(kind)!),
                    ]
                )),
        ];
    }

    private static WeaponPart Part(ItemPage item)
    {
        double? Adds(Stat stat) => item.Facts.Single(fact => fact.Stat == stat).Number;
        // A part made by more than one recipe is available from the lowest level.
        var recipe = item
            .Sources.Where(source => source.Recipe?.Level is not null)
            .MinBy(source => source.Recipe!.Level);
        return new(
            CatalogGraph.Reference(item),
            item.Type,
            Adds(Stat.DamageContribution),
            Adds(Stat.SpeedContribution),
            item.Renders.Count > 0 ? item.Renders[0] : null,
            recipe?.Recipe!.Profession,
            recipe?.Recipe!.Level,
            recipe?.Inputs ?? []
        );
    }
}
