using Bloodline.Code;
using Bloodline.Output;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed record CreatureMoveEntry(
    string Class,
    CreatureOrdinaryHit OrdinaryHit,
    IReadOnlyList<CreatureAttackReading> Attacks,
    IReadOnlyList<CreatureDefenceReading> Defences,
    IReadOnlyList<string> Quests,
    IReadOnlyList<string[]> Code
);

/// <summary>
/// An attack read from a creature's code. One with <see cref="TakesDamage"/> takes the creature's Damage at its level
/// instead of a fixed amount, and one that <see cref="IgnoresArmor"/> takes health without the player's TakeDamage.
/// </summary>
internal sealed record CreatureAttackReading(
    string Name,
    string? Damage,
    string? Reach,
    IReadOnlyList<string> Notes,
    IReadOnlyList<string> Evidence,
    bool TakesDamage = false,
    bool IgnoresArmor = false
);

internal sealed record CreatureDefenceReading(
    string Label,
    string Line,
    string Value,
    string? Detail,
    IReadOnlyList<string> Evidence
);

internal static class CreatureMovesContent
{
    public static IReadOnlyList<CreatureMoveEntry> Load(string path) =>
        File.Exists(path) ? CanonicalJson.Read<CreatureMoveEntry[]>(path) : [];

    public static IReadOnlyDictionary<string, CreatureMoveEntry> Current(
        CatalogContext context,
        CreatureCode code,
        Coverage coverage
    )
    {
        var entries = new Dictionary<string, CreatureMoveEntry>(StringComparer.OrdinalIgnoreCase);
        foreach (var entry in context.Records.CreatureMoves)
        {
            var stale =
                !context.Classes.ContainsKey(entry.Class) ? "The class is missing."
                : entry.Code.Count == 0 ? "No function fingerprints are listed."
                : null;
            foreach (var pair in entry.Code)
            {
                var mismatch =
                    pair is [var citation, var fingerprint]
                    && !string.IsNullOrWhiteSpace(citation)
                    && fingerprint is { Length: 12 }
                    && fingerprint.All(Uri.IsHexDigit)
                        ? code.Mismatch(citation, fingerprint)
                        : "A code entry must name a function and its 12-character fingerprint.";
                if (mismatch is not null)
                    stale = stale is null ? mismatch : $"{stale} {mismatch}";
            }
            if (stale is not null)
            {
                coverage.Add(
                    GapKind.UnknownFact,
                    "Stale creature moves",
                    null,
                    $"{entry.Class}: {stale} Read it again and update creature-moves.json."
                );
                continue;
            }
            entries.Add(entry.Class, entry);
            foreach (var pair in entry.Code)
                context.Readings.Add(pair[0]);
        }
        return entries;
    }
}

internal sealed class CreatureCode(CatalogContext context, Coverage coverage)
{
    private readonly Dictionary<(string Package, string Name), CodeFunction> functions = (
        context.Records.Code?.Functions ?? []
    ).ToDictionary(entry => (entry.Package, entry.Name));
    private readonly Dictionary<string, bool> checkedRules = new(StringComparer.Ordinal);

    public string? Mismatch(string citation, string fingerprint)
    {
        var separator = citation.IndexOf(':');
        if (
            separator < 0
            || !functions.TryGetValue(
                (citation[..separator], citation[(separator + 1)..]),
                out var function
            )
        )
            return $"{citation} is missing.";
        return function.Fingerprint.StartsWith(fingerprint, StringComparison.OrdinalIgnoreCase)
            ? null
            : $"{citation} changed.";
    }

    /// <summary>
    /// The functions a function calls, or null when the index does not hold it. A function it finds counts as read.
    /// </summary>
    public IReadOnlyList<string>? Calls(string package, string name)
    {
        if (!functions.TryGetValue((package, name), out var function))
            return null;
        context.Readings.Add(function.Citation);
        return function.Calls;
    }

    /// <summary>The function a class or its nearest parent holds under a name, which counts as read.</summary>
    public CodeFunction? Inherited(IEnumerable<string> classes, string name)
    {
        foreach (var path in classes)
            if (functions.TryGetValue((path.Split('.')[0], name), out var function))
            {
                context.Readings.Add(function.Citation);
                return function;
            }
        return null;
    }

    public bool Holds(params (string Citation, string Fingerprint)[] rules)
    {
        var allHold = true;
        foreach (var (citation, fingerprint) in rules)
        {
            if (!checkedRules.TryGetValue(citation, out var holds))
            {
                var mismatch = Mismatch(citation, fingerprint);
                holds = mismatch is null;
                checkedRules.Add(citation, holds);
                if (mismatch is null)
                    context.Readings.Add(citation);
                else
                    coverage.Add(
                        GapKind.UnknownFact,
                        "Stale creature fight rule",
                        null,
                        $"{mismatch} Read it again and update CreatureFightReader."
                    );
            }
            allHold &= holds;
        }
        return allHold;
    }
}
