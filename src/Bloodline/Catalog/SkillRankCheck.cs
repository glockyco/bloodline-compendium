using System.Text.Json.Nodes;

namespace Bloodline.Catalog;

/// <summary>
/// The damage of each hit that a skill landed on a still enemy in the lab's skill-ranks runs, with its discipline's
/// damage passives at rank 0 and with all of them at their highest rank.
/// <c>tools/runtime/checks/skill-ranks.sh</c> makes these runs.
/// </summary>
internal sealed record SkillRankCast(IReadOnlyList<double> Zero, IReadOnlyList<double> Full)
{
    /// <summary>Whether a hit at full ranks is a hit at rank 0 raised by <paramref name="bonus"/>.</summary>
    public bool Rose(double bonus) =>
        Zero.Any(zero => Full.Any(full => Math.Abs(full - zero * (1 + bonus)) <= zero * 0.005));
}

internal static class SkillRankCheck
{
    /// <summary>
    /// The hits of all of a skill's casts in the build's runs. A cast can land only some of a skill's hits, as
    /// Flamethrower's small burns often miss, so a single pair of casts does not show every hit.
    /// </summary>
    public static IReadOnlyDictionary<string, SkillRankCast> Load(string runtimeDirectory)
    {
        var casts = new Dictionary<string, (List<double> Zero, List<double> Full)>(
            StringComparer.Ordinal
        );
        if (!Directory.Exists(runtimeDirectory))
            return new Dictionary<string, SkillRankCast>();
        foreach (
            var line in Directory
                .EnumerateDirectories(runtimeDirectory, "*-skill-ranks")
                .Order(StringComparer.Ordinal)
                .Select(directory => Path.Combine(directory, "run.jsonl"))
                .Where(File.Exists)
                .SelectMany(File.ReadLines)
                .Where(line => line.Length > 0)
        )
        {
            var entry = JsonNode.Parse(line);
            if (
                entry?["ok"]?.GetValue<bool>() != true
                || entry["args"] is not JsonObject args
                || (args["skill"] as JsonValue)?.GetValue<string>() is not { } skill
                || args["ranks"] is not JsonObject ranks
                || entry["result"] is not JsonObject result
                || result["castAt"] is null
            )
                continue;
            if (!casts.TryGetValue(skill, out var hits))
                casts.Add(skill, hits = ([], []));
            (
                ranks.All(rank => rank.Value!.GetValue<double>() == 0) ? hits.Zero : hits.Full
            ).AddRange(Hits(result));
        }
        return casts.ToDictionary(
            pair => pair.Key,
            pair => new SkillRankCast(pair.Value.Zero, pair.Value.Full),
            StringComparer.Ordinal
        );
    }

    /// <summary>
    /// The damage of each hit the enemy received, which tells apart hits that land in one frame. A hit that reaches
    /// the enemy another way shows only as lost Health, so a cast without received damage gives its Health losses.
    /// A cast without hits writes an empty table, which is no array.
    /// </summary>
    private static IReadOnlyList<double> Hits(JsonObject result)
    {
        double[] Values(string list, string field) =>
            (result[list] as JsonArray ?? [])
                .Select(hit => hit![field]!.GetValue<double>())
                .Where(damage => damage >= 1)
                .ToArray();
        return Values("receives", "damage") is { Length: > 0 } received
            ? received
            : Values("hits", "loss");
    }
}
