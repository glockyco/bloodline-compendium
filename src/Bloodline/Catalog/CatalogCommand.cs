using System.CommandLine;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using Bloodline.Configuration;
using Bloodline.Extraction;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal static class CatalogCommand
{
    public static Command CreateCommand()
    {
        var config = new Option<FileInfo>("--config")
        {
            Description = "Machine-local configuration file.",
            DefaultValueFactory = _ => new FileInfo(LocalConfiguration.DefaultFile),
        };
        var build = new Option<long?>("--build")
        {
            Description = "Steam build ID. Defaults to the installed build.",
        };
        var command = new Command("catalog", "Build item site data from extracted records.")
        {
            config,
            build,
        };
        command.SetAction(parse =>
        {
            try
            {
                var configuration = LocalConfiguration.Load(parse.GetValue(config)!.FullName);
                var buildId = parse.GetValue(build)
                    ?? SteamManifest
                        .Parse(File.ReadAllText(configuration.AppManifest))
                        .Build.BuildId;
                var layout = new RecordLayout(configuration.OutputDirectory, buildId);
                var records = CatalogRecords.Load(layout);
                if (records.Build.BuildId != buildId)
                {
                    throw new InvalidDataException(
                        $"Records in build {buildId} identify build {records.Build.BuildId}."
                    );
                }
                var releases = JsonSerializer.Deserialize<Dictionary<string, SiteRelease>>(
                    File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "releases.json")),
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                ) ?? throw new InvalidDataException("The reviewed release registry is empty.");
                if (
                    !releases.TryGetValue(
                        buildId.ToString(CultureInfo.InvariantCulture),
                        out var release
                    )
                )
                {
                    throw new InvalidDataException(
                        $"Build {buildId} has no reviewed entry in releases.json."
                    );
                }
                var commit = Git("rev-parse", "HEAD").Trim();
                var dirty = Git("status", "--porcelain").Length != 0;
                var timer = Stopwatch.StartNew();
                var catalog = CatalogBuilder.Build(
                    records,
                    iconsDirectory: layout.IconsDirectory,
                    renders: RenderIndex.Load(layout.RendersDirectory),
                    creaturePortraits: RenderIndex.LoadCreaturePortraits(
                        layout.CreatureRendersDirectory
                    )
                );
                var provenance = new SiteBuild(
                    records.Build.AppId,
                    records.Build.BuildId,
                    records
                        .Build.Depots.Select(depot => new SiteDepot(
                            depot.DepotId,
                            depot.ManifestId
                        ))
                        .ToArray(),
                    commit,
                    dirty,
                    release
                );
                CatalogWriter.Write(layout, provenance, catalog);
                // The map marks a package named when the site data just written names it, and described when a
                // page of its own explains it.
                var (map, unclassified) = GameMap.Build(
                    records,
                    GameMapRegistry.Load(Path.Combine(AppContext.BaseDirectory, "game-map.json")),
                    GameMap.NamedPackages(
                        Directory.EnumerateFiles(
                            layout.SiteDirectory,
                            "*.json",
                            SearchOption.AllDirectories
                        )
                    ),
                    catalog.Claims,
                    catalog.Readings,
                    GameMap.DescribedPackages(
                        layout.SiteDirectory,
                        records.Mechanics.SelectMany(page => page.Packages)
                    )
                );
                Bloodline.Output.CanonicalJson.Write(layout.MapFile, map);
                Console.WriteLine(
                    $"Game map: {map.Packages.Count} packages in {map.Systems.Count} systems, {map.Packages.Count(package => package.State == MapState.Described)} described, {map.Packages.Count(package => package.State == MapState.Named)} named, {map.Packages.Count(package => package.State == MapState.SetAside)} set aside, {map.Packages.Count(package => package.State == MapState.Open)} open."
                );
                // A package that no rule covers is one nobody decided anything about, such as a folder a game
                // update added.
                if (unclassified.Count > 0)
                {
                    Console.Error.WriteLine(
                        $"coverage/game-map.json has no system for {unclassified.Count} packages:"
                    );
                    foreach (var package in unclassified)
                        Console.Error.WriteLine(package);
                    Console.Error.WriteLine(
                        "Add a rule to coverage/game-map.json and name its system as a player would. "
                            + "Give setAside a reason only for packages that change how the game looks or sounds. "
                            + "Rerun catalog and check setAsidePlaced in map.json for classes that affect play."
                    );
                    return 1;
                }
                Console.WriteLine(
                    $"Cataloged {catalog.Items.Count} items for build {buildId} in {timer.Elapsed.TotalSeconds.ToString("F2", CultureInfo.InvariantCulture)} seconds."
                );
                foreach (var category in catalog.Index.Categories)
                {
                    Console.WriteLine($"{category.Name}: {category.Count}");
                }
                Console.WriteLine(
                    $"Pickup sources: {catalog.Items.Sum(item => item.Sources.Count(source => source.Kind == SourceKind.Pickup))}"
                );
                Console.WriteLine($"Named places: {catalog.NamedPlaces}");
                foreach (var gap in catalog.Report.Gaps)
                {
                    Console.WriteLine($"{gap.Kind}: {gap.Entries.Count}");
                }
                Console.WriteLine(
                    catalog.Tooltips is { } tooltips
                        ? $"Tooltip check: {tooltips.Compared} compared, {tooltips.Unread.Count} unread, {tooltips.Differences.Count} differences, {tooltips.Differences.Count(difference => difference.Reason is null)} without a known cause."
                        : $"Tooltip check: no lab run of build {buildId} read item tooltips."
                );
                var skillTooltips = records.SkillTooltips.Count(tooltip =>
                    catalog.Skills.Entries.Any(skill => skill.Key == tooltip.Skill)
                );
                Console.WriteLine(
                    skillTooltips > 0
                        ? $"Skill tooltip check: {skillTooltips} compared, {catalog.Report.Gaps.Where(gap => gap.Kind == GapKind.TooltipDifference).SelectMany(gap => gap.Entries).Count(entry => entry.Entity?.Kind == EntityKind.Skill)} differences."
                        : $"Skill tooltip check: no lab run of build {buildId} read skill tooltips."
                );
                var measured = records.SkillRanks.Values.Count(cast =>
                    cast.Zero.Count > 0 && cast.Full.Count > 0
                );
                Console.WriteLine(
                    measured > 0
                        ? $"Skill rank check: {measured} skills measured, {catalog.Skills.Entries.Count(skill => skill.DamageScaling is not null)} of them rise with their damage passives."
                        : $"Skill rank check: no lab run of build {buildId} measured skills, so no skill page names its damage passives. Run tools/runtime/checks/skill-ranks.sh."
                );
                var trees = records.Trees.Count(entry =>
                    catalog.Skills.Disciplines.Any(page => page.Key == entry.Tree)
                );
                Console.WriteLine(
                    trees > 0
                        ? $"Tree check: {trees} slots and passives compared, {catalog.Report.Gaps.Where(gap => gap.Kind == GapKind.TreeDifference).SelectMany(gap => gap.Entries).Count()} differences."
                        : $"Tree check: no lab run of build {buildId} listed the skill trees."
                );
                var harvestDifferences = catalog
                    .Report.Gaps.Where(gap => gap.Kind == GapKind.HarvestDifference)
                    .SelectMany(gap => gap.Entries)
                    .Count();
                Console.WriteLine(
                    records.Censuses.Count > 0
                        ? $"Harvest check: {records.Censuses.Count} levels compared, {harvestDifferences} differences."
                        : $"Harvest check: no lab run of build {buildId} read the harvestables in play."
                );
                // The report names each level and harvestable, so the output is written before the run fails.
                if (harvestDifferences > 0)
                {
                    Console.Error.WriteLine(
                        "A level's harvestables in play differ from what the catalog says it gives. report.json lists them."
                    );
                    return 1;
                }
                return 0;
            }
            catch (Exception error)
                when (error
                        is IOException
                            or JsonException
                            or InvalidDataException
                            or ConfigurationException
                            or InvalidOperationException
                )
            {
                Console.Error.WriteLine(error.Message);
                return 2;
            }
        });
        return command;
    }

    private static string Git(params string[] arguments)
    {
        var start = new ProcessStartInfo("git")
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        foreach (var argument in arguments)
        {
            start.ArgumentList.Add(argument);
        }
        using var process = Process.Start(start)
            ?? throw new InvalidOperationException(
                "Could not start git for publication provenance."
            );
        var output = process.StandardOutput.ReadToEnd();
        var error = process.StandardError.ReadToEnd();
        process.WaitForExit();
        return process.ExitCode == 0
            ? output
            : throw new InvalidOperationException($"Git provenance failed: {error.Trim()}");
    }
}
