using System.CommandLine;
using System.Text.Json;
using Bloodline.Catalog;
using Bloodline.Output;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Code;

/// <summary>A published fact that cites a changed function: its entity's kind and key and the fact's name.</summary>
internal sealed record CitedFact(EntityKind Kind, string Key, string Fact);

internal sealed record CitationChange(
    string Function,
    string PreviousFingerprint,
    string? CurrentFingerprint,
    CodeParseStatus? ParseStatus,
    IReadOnlyList<CitedFact> Facts
);

internal sealed record BuildComparison(
    long PreviousBuild,
    long CurrentBuild,
    IReadOnlyList<CitationChange> ChangedCitations,
    IReadOnlyList<PackageChange> ChangedCode
);

/// <summary>The functions of a package that the update added, removed or changed, cited or not.</summary>
internal sealed record PackageChange(string Package, IReadOnlyList<string> Functions);

internal static class CompareCommand
{
    public static BuildComparison Compare(string previousDirectory, string currentDirectory)
    {
        var previous = CanonicalJson.Read<ClaimReport>(
            Path.Combine(previousDirectory, "claims.json")
        );
        var current = CanonicalJson.Read<BuildRecord>(
            Path.Combine(currentDirectory, "records", "build.json")
        );
        return Compare(
            previous,
            current.BuildId,
            ReadCode(previousDirectory),
            ReadCode(currentDirectory)
        );
    }

    private static CodeIndex ReadCode(string directory) =>
        CanonicalJson.Read<CodeIndex>(Path.Combine(directory, "records", "code", "index.json"));

    public static BuildComparison Compare(
        ClaimReport previous,
        long currentBuild,
        CodeIndex previousCode,
        CodeIndex current
    )
    {
        var functions = current.Functions.ToDictionary(
            function => function.Citation,
            StringComparer.Ordinal
        );
        var changes = previous
            .Facts.SelectMany(fact =>
                fact.Citations.Select(citation => (Fact: fact, Citation: citation))
            )
            .GroupBy(entry => entry.Citation.Function, StringComparer.Ordinal)
            .OrderBy(group => group.Key, StringComparer.Ordinal)
            .Select(group =>
            {
                var before = group.First().Citation.Fingerprint;
                var after = functions.GetValueOrDefault(group.Key);
                return after?.Fingerprint == before && after.ParseStatus == CodeParseStatus.Complete
                    ? null
                    : new CitationChange(
                        group.Key,
                        before,
                        after?.Fingerprint,
                        after?.ParseStatus,
                        group
                            .Select(entry => new CitedFact(
                                entry.Fact.Kind,
                                entry.Fact.Key,
                                entry.Fact.Fact
                            ))
                            .Distinct()
                            .OrderBy(fact => fact.Kind)
                            .ThenBy(fact => fact.Key, StringComparer.Ordinal)
                            .ThenBy(fact => fact.Fact, StringComparer.Ordinal)
                            .ToArray()
                    );
            })
            .OfType<CitationChange>()
            .ToArray();
        return new BuildComparison(
            previous.Build,
            currentBuild,
            changes,
            ChangedCode(previousCode, current)
        );
    }

    private static PackageChange[] ChangedCode(CodeIndex previous, CodeIndex current)
    {
        var before = previous.Functions.ToDictionary(f => f.Citation, StringComparer.Ordinal);
        var after = current.Functions.ToDictionary(f => f.Citation, StringComparer.Ordinal);
        return before
            .Values.Concat(after.Values)
            .DistinctBy(function => function.Citation, StringComparer.Ordinal)
            .Where(function =>
                before.GetValueOrDefault(function.Citation)?.Fingerprint
                != after.GetValueOrDefault(function.Citation)?.Fingerprint
            )
            .GroupBy(function => function.Package, StringComparer.Ordinal)
            .OrderBy(group => group.Key, StringComparer.Ordinal)
            .Select(group => new PackageChange(
                group.Key,
                group.Select(function => function.Name).Order(StringComparer.Ordinal).ToArray()
            ))
            .ToArray();
    }

    public static Command CreateCommand()
    {
        var previous = new Argument<DirectoryInfo>("previous")
        {
            Description = "Previous build's output directory.",
        };
        var current = new Argument<DirectoryInfo>("current")
        {
            Description = "Current build's output directory.",
        };
        var output = new Option<FileInfo?>("--output")
        {
            Description = "Write the JSON report to this file instead of stdout.",
        };
        var command = new Command(
            "compare",
            "List the functions an update changed and the facts that cite them."
        )
        {
            previous,
            current,
            output,
        };
        command.SetAction(parse =>
        {
            try
            {
                var comparison = Compare(
                    parse.GetValue(previous)!.FullName,
                    parse.GetValue(current)!.FullName
                );
                if (parse.GetValue(output) is { } file)
                    CanonicalJson.Write(file.FullName, comparison);
                else
                    Console.Write(CanonicalJson.Serialize(comparison));
                return 0;
            }
            catch (Exception error)
                when (error
                        is IOException
                            or JsonException
                            or InvalidDataException
                            or InvalidOperationException
                )
            {
                Console.Error.WriteLine(error.Message);
                return 2;
            }
        });
        return command;
    }
}
