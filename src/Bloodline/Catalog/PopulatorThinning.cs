using Bloodline.Records;

namespace Bloodline.Catalog;

/// <summary>
/// The chance that a placed object is still there once its area has loaded. A <c>RepeatableDungeonPopulator</c> in the
/// level goes through every object of some classes when it begins play and removes each one its chance does not keep, so
/// the roll repeats on each visit. It rolls for a lootable object only when the object has the tag SpawnLoot.
/// </summary>
internal sealed class PopulatorThinning(CatalogContext context)
{
    private const string Package = "/Game/ChallengeLocations/RepeatableDungeonPopulator";
    private const string Populator = Package + ".RepeatableDungeonPopulator_C";
    internal const string UndeadRitual = "/Game/PuzzleProps/UndeadRitual";

    private static readonly (string Class, string Chance)[] Rolls =
    [
        ("OreBeatle_1_C", "Orebeetle Spawn Chances"),
        ("FairyChest_C", "Fairy House Spawn Chances"),
        ("ChallengeOrb_C", "XP Orb Spawn Chances"),
        ("PrayerShrine_C", "Prayer Shrine Spawn Chances"),
        ("DwarvenPowerPod_C", "Dwarven Mining Machine Spawn Chances"),
        ("UndeadRitual_C", "Undead Ritual Spawn Chance"),
        ("FishingSpot_C", "Fishing Spot Spawn Chances"),
        ("DiggingSpot_C", "Digging Spot Chance"),
        ("UnholyCorruptionSite_C", "Unholy Corruption Site Spawn Chance"),
        ("AppleBasketChallenge_C", "Apple Basket Challenge Spawn Chance"),
    ];

    /// <summary>The placements of one level, without those that are never there, each with its chance.</summary>
    public IEnumerable<Placement> Apply(IReadOnlyList<Placement> level)
    {
        if (
            level.FirstOrDefault(placement => placement.Actor.Class == Populator)
            is not { } populator
        )
            return level;
        return level
            .Select(placement =>
                Setting(placement, populator) is { } setting
                    ? placement with
                    {
                        Presence = RecordValues.Number(populator.Properties[setting])
                            ?? throw new InvalidDataException(
                                $"The populator of {placement.Level} has no {setting}. Read it again and update {nameof(PopulatorThinning)}."
                            ),
                    }
                    : placement
            )
            .Where(placement => placement.Presence > 0);
    }

    private string? Setting(Placement placement, Placement populator)
    {
        var setting = Rolls
            .FirstOrDefault(roll =>
                WorldSourceData.IsClass(context, placement.Actor.Class, roll.Class)
            )
            .Chance;
        if (
            setting is null
            && WorldSourceData.IsClass(context, placement.Actor.Class, "LootableObject_C")
            && RecordValues.Boolean(populator.Properties["Spawn Lootable Objects?"]) == true
            && RecordValues
                .Elements(placement.Properties["Tags"])
                .Any(tag =>
                    string.Equals(
                        RecordValues.String(tag),
                        "SpawnLoot",
                        StringComparison.OrdinalIgnoreCase
                    )
                )
        )
            setting = "Lootable Object Spawn Chance";
        return
            setting is not null
            && ReadFunction.Find(
                context,
                Package + ":ExecuteUbergraph_RepeatableDungeonPopulator",
                "c79b0fd79378",
                nameof(PopulatorThinning)
            )
                is not null
            ? setting
            : null;
    }

    /// <summary>How many of these there can be in a place and how likely each is, or null when all always stand.</summary>
    public static string? Text(string name, IReadOnlyCollection<Placement> placements)
    {
        var chance = placements.Select(placement => placement.Presence).Distinct().Single();
        if (chance >= 1)
            return null;
        var percent = (chance * 100).ToString(
            "0.##",
            System.Globalization.CultureInfo.InvariantCulture
        );
        return placements.Count == 1
            ? $"{name} can appear at 1 spot here, with a {percent}% chance on each visit."
            : $"{name} can appear at {placements.Count} spots here, each with a {percent}% chance on each visit.";
    }
}
