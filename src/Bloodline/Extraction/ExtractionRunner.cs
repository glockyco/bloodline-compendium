using System.Diagnostics;
using System.Text.Json.Nodes;
using Bloodline.Code;
using Bloodline.Configuration;
using Bloodline.Output;
using Bloodline.Records;
using CUE4Parse.FileProvider;
using CUE4Parse.UE4.AssetRegistry;
using CUE4Parse.UE4.AssetRegistry.Objects;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Assets.Exports;
using CUE4Parse.UE4.Assets.Exports.Animation;
using CUE4Parse.UE4.Assets.Exports.Engine;
using CUE4Parse.UE4.Assets.Exports.SkeletalMesh;
using CUE4Parse.UE4.Assets.Objects;
using CUE4Parse.UE4.Objects.Engine;
using CUE4Parse.UE4.Objects.UObject;
using CUE4Parse.UE4.Versions;

namespace Bloodline.Extraction;

internal sealed class ExtractionRunner
{
    internal const string ItemBase =
        "/Game/BloodlinesAlpha/Interactables/BP_BaseItemAsset.BP_BaseItemAsset_C";
    private readonly DefaultFileProvider provider;
    private readonly GapCollector gaps;
    private readonly PropertyEncoder encoder;
    private readonly MapDeltas deltas;
    private readonly CodeExtractor code;
    private const string CreatureClass =
        "/Game/AIBehaviorToolkit/Blueprints/Goblin_Base.Goblin_Base_C";
    private readonly Dictionary<string, FAssetData> classes;
    private readonly Dictionary<string, FAssetData[]> types;
    private readonly Dictionary<string, UObject> typeCache = new(StringComparer.Ordinal);
    private readonly Dictionary<string, ClassRecord> merged = new(StringComparer.Ordinal);
    private readonly HashSet<string> loading = new(StringComparer.Ordinal);
    private readonly Dictionary<string, Exception> failed = new(StringComparer.Ordinal);
    private readonly Dictionary<string, int> unsupported = new(StringComparer.Ordinal);

    private ExtractionRunner(DefaultFileProvider provider, FAssetData[] assets, GapCollector gaps)
    {
        this.provider = provider;
        this.gaps = gaps;
        code = new CodeExtractor(assets);
        classes = assets
            .Where(asset => Tag(asset, "GeneratedClass") != null)
            .ToDictionary(
                asset => Reference(Tag(asset, "GeneratedClass")!),
                StringComparer.Ordinal
            );
        types = assets
            .Where(asset => asset.AssetClass.Text is "UserDefinedStruct" or "UserDefinedEnum")
            .GroupBy(asset => asset.AssetName.Text, StringComparer.Ordinal)
            .ToDictionary(group => group.Key, group => group.ToArray(), StringComparer.Ordinal);
        ConfigureMapStructTypes(assets);
        encoder = new PropertyEncoder(resolveType: ResolveType);
        deltas = new MapDeltas(provider);
    }

    /// <summary>Opens the installed game's files with their scripts, as extraction and script reading need.</summary>
    internal static DefaultFileProvider OpenGameFiles(InstallationSnapshot snapshot)
    {
        // An object that does not parse completely must fail, so that it is left out of the records and listed as a gap
        // instead of being written with half of its values.
        CUE4Parse.Globals.FatalObjectSerializationErrors = true;
        var provider = new DefaultFileProvider(
            snapshot.PaksDirectory,
            SearchOption.TopDirectoryOnly,
            new VersionContainer(EGame.GAME_UE4_27),
            StringComparer.OrdinalIgnoreCase
        );
        provider.Initialize();
        provider.ReadScriptData = true;
        provider.Mount();
        provider.PostMount();
        provider.LoadVirtualPaths();
        return provider;
    }

    public static void Run(LocalConfiguration configuration)
    {
        var clock = Stopwatch.StartNew();
        using var memory = new PeakMemorySample();
        var snapshot = InstallationSnapshot.Capture(configuration);
        var build = snapshot.Manifest.Build;
        var layout = new RecordLayout(configuration.OutputDirectory, build.BuildId);
        using var output = new AtomicRecordsDirectory(layout.RecordsDirectory);
        var root = output.DirectoryPath;
        var gaps = new GapCollector(configuration.SteamLibrary, configuration.OutputDirectory);
        using var provider = OpenGameFiles(snapshot);
        var registry = provider.Files.Single(pair =>
            pair.Key.EndsWith("/AssetRegistry.bin", StringComparison.OrdinalIgnoreCase)
        );
        using var registryReader = registry.Value.CreateReader();
        var assets = new FAssetRegistryState(registryReader).PreallocatedAssetDataBuffers;
        var runner = new ExtractionRunner(provider, assets, gaps);
        var counts = runner.WriteRecords(root, assets);
        var codeIndex = runner.code.Complete();
        CodeIndexWriter.Write(Path.Combine(root, "code", "index.json"), codeIndex);
        counts["functions"] = codeIndex.Functions.Count;
        var icons = Icons.IconExtractor.Extract(
            provider,
            ItemIconTexturePaths(runner.merged.Values)
                .Concat(runner.iconTextures)
                .Distinct(StringComparer.Ordinal)
                .Order(StringComparer.Ordinal)
                .ToArray(),
            Path.Combine(root, "icons")
        );
        CanonicalJson.Write(Path.Combine(root, "textures.json"), icons.Textures);
        foreach (var gap in icons.Gaps)
            gaps.Add(gap.Package, gap.Object, gap.Error);
        counts["textures"] = icons.Textures.Count;
        var packages = PackageIndex.Read(snapshot.MainContainerPath);
        CanonicalJson.Write(Path.Combine(root, "packages.json"), packages);
        counts["packages"] = packages.Count;
        var animations = runner.AttackAnimations(assets, packages);
        CanonicalJson.Write(Path.Combine(root, "animations.json"), animations);
        counts["animations"] = animations.Count;
        var skeletons = runner.Skeletons();
        CanonicalJson.Write(Path.Combine(root, "skeletons.json"), skeletons);
        counts["skeletons"] = skeletons.Count;
        CanonicalJson.Write(Path.Combine(root, "build.json"), build);
        CanonicalJson.Write(Path.Combine(root, "gaps.json"), gaps.Records);
        snapshot.AssertUnchanged();
        output.Commit();
        var bytes = Directory
            .EnumerateFiles(layout.RecordsDirectory, "*", SearchOption.AllDirectories)
            .Sum(file => new FileInfo(file).Length);
        Console.WriteLine(
            $"Steam build {build.BuildId}: {string.Join(", ", counts.Select(pair => $"{pair.Key}={pair.Value}"))}"
        );
        Console.WriteLine(
            $"Item descendants={runner.merged.Values.Count(record => record.Ancestors.Contains(ItemBase, StringComparer.Ordinal))}"
        );
        foreach (
            var reason in gaps
                .Records.GroupBy(gap => gap.Error.Split(':', 2)[0])
                .OrderBy(group => group.Key, StringComparer.Ordinal)
        )
        {
            Console.WriteLine($"Gap {reason.Key}: {reason.Count()}");
        }
        foreach (var type in runner.unsupported.OrderBy(pair => pair.Key, StringComparer.Ordinal))
        {
            Console.WriteLine($"Unsupported {type.Key}: {type.Value}");
        }
        Console.WriteLine(
            $"Records {bytes:N0} bytes. Duration {clock.Elapsed.TotalSeconds:F2}s. Peak sampled memory {memory.Bytes:N0} bytes."
        );
    }

    private Dictionary<string, int> WriteRecords(string root, FAssetData[] assets)
    {
        var counts = new Dictionary<string, int>(StringComparer.Ordinal)
        {
            ["classes"] = 0,
            ["tables"] = 0,
            ["enums"] = 0,
            ["levels"] = 0,
            ["dialogues"] = 0,
        };
        foreach (var path in classes.Keys.Order(StringComparer.Ordinal))
        {
            if (gaps.TryRead(path.Split('.')[0], path, () => Class(path), out var record))
            {
                Write("classes", path.Split('.')[0], record!);
            }
        }
        foreach (var asset in assets.OrderBy(asset => asset.ObjectPath, StringComparer.Ordinal))
        {
            var kind = asset.AssetClass.Text switch
            {
                "DataTable" => "tables",
                "UserDefinedEnum" => "enums",
                "World" => "levels",
                "Dialogue" => "dialogues",
                _ => null,
            };
            if (kind == null)
                continue;
            var packageName = asset.PackageName.Text;
            if (
                !gaps.TryRead(
                    packageName,
                    null,
                    () => provider.LoadPackage(packageName),
                    out var package
                )
            )
                continue;
            if (
                gaps.TryRead<object>(
                    packageName,
                    asset.ObjectPath,
                    () =>
                        kind switch
                        {
                            "tables" => Table(
                                package!.GetExport<UDataTable>(asset.AssetName.Text),
                                asset.ObjectPath
                            ),
                            "enums" => new EnumRecord(
                                asset.ObjectPath,
                                encoder.EnumEntries(
                                    package!.GetExport<UUserDefinedEnum>(asset.AssetName.Text)
                                )
                            ),
                            "levels" => Level(package!, asset),
                            "dialogues" => Dialogue(package!, asset),
                            _ => throw new InvalidOperationException(kind),
                        },
                    out var record
                )
            )
                Write(kind, packageName, record!);
            if (kind == "levels")
                GC.Collect();
        }
        return counts;

        void Write(string kind, string path, object record)
        {
            ReportUnsupported(path, record);
            CanonicalJson.Write(RecordLayout.PackageFile(Path.Combine(root, kind), path), record);
            counts[kind]++;
        }
    }

    /// <summary>
    /// The animations that a class's behaviour component plays to attack and the montages that a creature's own package
    /// loads, with the events they raise.
    /// </summary>
    private IReadOnlyList<AnimationRecord> AttackAnimations(
        FAssetData[] assets,
        IReadOnlyList<PackageRecord> packages
    )
    {
        var montages = assets
            .Where(asset => asset.AssetClass.Text == "AnimMontage")
            .ToDictionary(
                asset => asset.PackageName.Text,
                asset => $"{asset.PackageName.Text}.{asset.AssetName.Text}",
                StringComparer.OrdinalIgnoreCase
            );
        var loaded = packages.ToDictionary(
            package => package.Path,
            package => package.Imports,
            StringComparer.OrdinalIgnoreCase
        );
        var players = merged
            .Values.Where(record =>
                record.Ancestors.Contains(CreatureClass, StringComparer.Ordinal)
            )
            .SelectMany(record =>
                (loaded.GetValueOrDefault(record.Path.Split('.')[0]) ?? [])
                    .Select(position => montages.GetValueOrDefault(packages[position].Path))
                    .OfType<string>()
                    .Select(montage => (Montage: montage, Player: record.Path))
            )
            .ToLookup(pair => pair.Montage, pair => pair.Player, StringComparer.Ordinal);
        var records = new List<AnimationRecord>();
        foreach (
            var path in merged
                .Values.SelectMany(record => record.Components?.Values ?? [])
                .SelectMany(component => component.Properties)
                .Where(pair =>
                    pair.Key is "AttackMeleeBehaviorConfig" or "AttackRangedBehaviorConfig"
                )
                .SelectMany(pair => pair.Value?["Animations"] as JsonArray ?? [])
                .Select(animation => (string?)animation?["$ref"])
                .OfType<string>()
                .Concat(players.Select(group => group.Key))
                .Distinct(StringComparer.Ordinal)
                .Order(StringComparer.Ordinal)
        )
            if (
                gaps.TryRead(
                    path.Split('.')[0],
                    path,
                    () =>
                    {
                        var animation = provider.LoadPackageObject<UAnimSequenceBase>(path);
                        return new AnimationRecord(
                            path,
                            Events(animation),
                            [.. players[path].Order(StringComparer.Ordinal)],
                            animation.Skeleton?.ResolvedObject?.GetPathName()
                        );
                    },
                    out var record
                )
            )
                records.Add(record!);
        return records;
    }

    /// <summary>The body meshes and animation Blueprints that creatures use, with their skeletons.</summary>
    private IReadOnlyList<SkeletonRecord> Skeletons()
    {
        var bodies = merged
            .Values.Where(record =>
                record.Path == CreatureClass
                || record.Ancestors.Contains(CreatureClass, StringComparer.Ordinal)
            )
            .Select(record => record.Components?.GetValueOrDefault("CharacterMesh0")?.Properties)
            .OfType<JsonObject>()
            .ToArray();
        return
        [
            .. Paths("SkeletalMesh")
                .Select(path => new SkeletonRecord(
                    path,
                    Skeleton(path, asset => (asset as USkeletalMesh)?.Skeleton)
                )),
            .. Paths("AnimClass")
                .Select(path => new SkeletonRecord(
                    path,
                    Skeleton(path, asset => asset.GetOrDefault<FPackageIndex>("TargetSkeleton"))
                )),
        ];

        IEnumerable<string> Paths(string property) =>
            bodies
                .Select(body => (string?)body[property]?["$ref"])
                .OfType<string>()
                .Distinct(StringComparer.Ordinal)
                .Order(StringComparer.Ordinal);

        string? Skeleton(string path, Func<UObject, FPackageIndex?> read) =>
            provider.TryLoadPackageObject(path, out var asset)
                ? read(asset)?.ResolvedObject?.GetPathName()
                : null;
    }

    /// <summary>
    /// The named events an animation raises, with those of the sequences a montage plays. An event with an object of
    /// its own, such as a sound, runs that object instead of the animation Blueprint.
    /// </summary>
    private static string[] Events(UAnimSequenceBase animation) =>
        [
            .. Named(animation),
            .. (animation as UAnimMontage)
                ?.SlotAnimTracks.SelectMany(slot => slot.AnimTrack.AnimSegments)
                .Select(segment => segment.AnimReference.ResolvedObject?.Load())
                .OfType<UAnimSequenceBase>()
                .SelectMany(Named)
                ?? [],
        ];

    private static IEnumerable<string> Named(UAnimSequenceBase animation) =>
        (animation.Notifies ?? [])
            .Where(notify =>
                notify.Notify?.IsNull != false && notify.NotifyStateClass?.IsNull != false
            )
            .OrderBy(notify => notify.LinkValue)
            .Select(notify => notify.NotifyName?.Text)
            .OfType<string>();

    private ClassRecord Class(string path)
    {
        if (merged.TryGetValue(path, out var found))
            return found;
        if (failed.TryGetValue(path, out var failure))
            throw new InvalidDataException($"Class defaults unavailable for {path}", failure);
        if (!loading.Add(path))
            throw new InvalidDataException($"Blueprint parent cycle at {path}");
        try
        {
            var asset = classes.GetValueOrDefault(path)
                ?? throw new InvalidDataException($"Blueprint class not in asset registry: {path}");
            var package = provider.LoadPackage(asset.PackageName.Text);
            code.ReadPackage(
                package,
                asset.PackageName.Text,
                asset.AssetClass.Text == "WidgetBlueprint"
            );
            var generated = package.GetExport<UClass>(path.Split('.')[^1]);
            MapStructMetadata.Register(generated, provider.Versions);
            var parent = generated.SuperStruct.ResolvedObject?.GetPathName();
            var ancestors = new List<string>();
            var inherited = new JsonObject();
            IReadOnlyDictionary<string, ComponentRecord>? inheritedComponents = null;
            if (parent != null)
            {
                ancestors.Add(parent);
                if (!parent.StartsWith("/Script/", StringComparison.Ordinal))
                {
                    var parentRecord = Class(parent);
                    inherited = parentRecord.Properties;
                    inheritedComponents = parentRecord.Components;
                    ancestors.AddRange(parentRecord.Ancestors);
                }
            }
            var declarations = generated
                .ChildProperties?.OfType<FProperty>()
                .Where(property => !PropertyEncoder.IsEventBinding(property))
                .ToArray()
                ?? [];
            var fieldNames = FieldNames.Resolve(
                declarations.Select(property => property.Name.Text)
            );
            var zero = new JsonObject();
            foreach (var property in declarations)
                zero[fieldNames[property.Name.Text]] = encoder.Zero(property);
            var cdo = generated.ClassDefaultObject.ResolvedObject?.Load()
                ?? throw new InvalidDataException($"Missing class default object for {path}");
            var properties = RecordMerge.OverlayProperties(
                inherited,
                DefaultChain.Merge([
                    new DefaultLayer(
                        zero,
                        encoder.Properties(
                            cdo.Properties,
                            generated,
                            deltas.For(package)(package.GetExportIndex(cdo.Name))
                        )
                    ),
                ])
            );
            var widget = asset.AssetClass.Text == "WidgetBlueprint";
            var record = new ClassRecord(
                path,
                ancestors,
                properties,
                widget ? Widgets(package, path) : null
            )
            {
                Bindings = widget ? Bindings(generated) : null,
                Components = Components(package, path, inheritedComponents),
            };
            merged.Add(path, record);
            return record;
        }
        catch (Exception error) when (error is not OutOfMemoryException)
        {
            failed[path] = error;
            throw;
        }
        finally
        {
            loading.Remove(path);
        }
    }

    /// <summary>
    /// The component templates of a Blueprint class merged over its parent's: those its construction script adds and
    /// those it overrides of a parent's, which the editor names <c>&lt;component&gt;_GEN_VARIABLE</c> below the
    /// generated class. Components that a native parent creates lie below the class's default object under their own
    /// names. Each holds only the values the templates set, as a placed actor does.
    /// </summary>
    private IReadOnlyDictionary<string, ComponentRecord>? Components(
        IPackage package,
        string path,
        IReadOnlyDictionary<string, ComponentRecord>? inherited
    )
    {
        const string Suffix = "_GEN_VARIABLE";
        var generatedName = path.Split('.')[^1];
        var components = new SortedDictionary<string, ComponentRecord>(
            inherited?.ToDictionary() ?? [],
            StringComparer.Ordinal
        );
        var removed = deltas.For(package);
        for (var i = 0; i < package.ExportsLazy.Length; i++)
        {
            var info = package.ResolvePackageIndex(new FPackageIndex(package, i + 1));
            if (info == null)
                continue;
            var native = info.Outer?.Name.Text == "Default__" + generatedName;
            if (!native && !info.Name.Text.EndsWith(Suffix, StringComparison.Ordinal))
                continue;
            var owner = info.Outer;
            while (!native && owner != null && owner.Name.Text != generatedName)
                owner = owner.Outer;
            var classPath = info.Class?.GetPathName();
            if (owner == null || classPath == null)
                continue;
            var name = native ? info.Name.Text : info.Name.Text[..^Suffix.Length];
            if (
                gaps.TryRead(
                    path,
                    info.GetPathName(),
                    () =>
                    {
                        var template = package.ExportsLazy[i].Value;
                        return template.Class?.Load() is UStruct declaration
                            ? encoder.Properties(template.Properties, declaration, removed(i))
                            : encoder.Properties(template.Properties, removed(i));
                    },
                    out var values
                )
            )
                components[name] = new ComponentRecord(
                    classPath,
                    components.TryGetValue(name, out var parentTemplate)
                        ? RecordMerge.OverlayProperties(parentTemplate.Properties, values!)
                        : values!
                );
        }
        return components.Count == 0 ? null : components;
    }

    /// <summary>
    /// The functions a widget Blueprint binds to its widgets' events, such as a button's click, which name the
    /// button and the handler that the game runs for it. Handler names alone can mislead, because the editor keeps
    /// a copied handler's old name.
    /// </summary>
    private static IReadOnlyList<DelegateBinding>? Bindings(UClass generated)
    {
        var bindings = new List<DelegateBinding>();
        foreach (
            var owner in generated
                .GetOrDefault<FPackageIndex[]>("DynamicBindingObjects", [])
                .Select(index => index.ResolvedObject?.Load())
                .OfType<UObject>()
        )
        {
            foreach (
                var entry in owner
                    .GetOrDefault<FScriptStruct[]>("ComponentDelegateBindings", [])
                    .Select(element => element.StructType)
                    .OfType<FStructFallback>()
            )
            {
                bindings.Add(
                    new DelegateBinding(
                        entry.GetOrDefault<FName>("ComponentPropertyName").Text,
                        entry.GetOrDefault<FName>("DelegatePropertyName").Text,
                        entry.GetOrDefault<FName>("FunctionNameToBind").Text
                    )
                );
            }
        }
        return bindings.Count == 0
            ? null
            : bindings
                .OrderBy(binding => binding.Component, StringComparer.Ordinal)
                .ThenBy(binding => binding.Event, StringComparer.Ordinal)
                .ThenBy(binding => binding.Function, StringComparer.Ordinal)
                .ToArray();
    }

    /// <summary>
    /// The widgets of a widget Blueprint's widget tree that hold game data, keyed by their path below the generated
    /// class, such as <c>WidgetTree.BlazingFire</c>: those whose class is a Blueprint class, and text widgets with
    /// their text. Each holds only the values the tree sets on it, with the panel that holds it and its index among
    /// that panel's children.
    /// </summary>
    private IReadOnlyList<WidgetRecord>? Widgets(IPackage package, string path)
    {
        var generatedName = path.Split('.')[^1];
        var widgets = new List<WidgetRecord>();
        var removed = deltas.For(package);
        for (var i = 0; i < package.ExportsLazy.Length; i++)
        {
            var info = package.ResolvePackageIndex(new FPackageIndex(package, i + 1));
            var tree = info?.Outer;
            if (
                info == null
                || tree?.Name.Text != "WidgetTree"
                || tree.Outer?.Name.Text != generatedName
            )
                continue;
            var classPath = info.Class?.GetPathName();
            if (classPath == null)
                continue;
            // Blueprint widgets and text widgets hold what a player reads. Other native widgets, such as panels,
            // keep only their place, so a reader can follow a widget up to the row that holds it.
            var holdsData = classes.ContainsKey(classPath) || TextWidgets.Contains(classPath);
            if (
                gaps.TryRead(
                    path,
                    info.GetPathName(),
                    () =>
                    {
                        var widget = package.ExportsLazy[i].Value;
                        var values = widget.Class?.Load() is UStruct declaration
                            ? encoder.Properties(widget.Properties, declaration, removed(i))
                            : encoder.Properties(widget.Properties, removed(i));
                        // A widget's slot names the panel that holds it, and the panel's slot list gives its order.
                        var slot = widget
                            .GetOrDefault<FPackageIndex?>("Slot")
                            ?.ResolvedObject?.Load();
                        var panel = slot
                            ?.GetOrDefault<FPackageIndex?>("Parent")
                            ?.ResolvedObject?.Load();
                        int? position = null;
                        if (panel != null && slot != null)
                        {
                            var slots = panel.GetOrDefault<FPackageIndex[]>("Slots", []);
                            var index = Array.FindIndex(slots, candidate =>
                                candidate.ResolvedObject?.Name.Text == slot.Name
                            );
                            position = index < 0 ? null : index;
                        }
                        return new WidgetRecord(
                            $"WidgetTree.{info.Name.Text}",
                            classPath,
                            !holdsData ? []
                                : classes.ContainsKey(classPath)
                                    ? DefaultChain.Placement(Class(classPath).Properties, values)
                                : values,
                            panel == null ? null : $"WidgetTree.{panel.Name}",
                            position
                        );
                    },
                    out var record
                )
            )
            {
                // A widget's Icon Image brush is the picture it shows, such as a passive's icon in a skill tree.
                if (
                    record!
                        .Properties["Icon Image"]
                        ?["ResourceObject"]?[RecordFormat.Reference]?.GetValue<string>() is
                    { } icon
                )
                    iconTextures.Add(icon);
                widgets.Add(record);
            }
        }
        return widgets.All(widget => widget.Properties.Count == 0)
            ? null
            : widgets.OrderBy(widget => widget.Path, StringComparer.Ordinal).ToArray();
    }

    /// <summary>Native widget classes whose text a player reads, such as a tree row's level label.</summary>
    private static readonly HashSet<string> TextWidgets = new(StringComparer.Ordinal)
    {
        "/Script/UMG.TextBlock",
        "/Script/UMG.RichTextBlock",
    };

    private TableRecord Table(UDataTable table, string path)
    {
        if (table.RowMap == null)
            throw new InvalidDataException($"DataTable {path} did not deserialize its rows");
        var pointer = table.GetOrDefault<FPackageIndex?>("RowStruct");
        var scriptStruct = pointer?.ResolvedObject?.Load() as UStruct;
        code.RegisterTable(path, pointer?.ResolvedObject?.GetPathName() ?? table.RowStructName);
        var defaults =
            scriptStruct == null ? new JsonObject() : encoder.StructDefaults(scriptStruct);
        var rows = table
            .RowMap.Select(row => new TableRow(
                row.Key.Text,
                RecordMerge.OverlayProperties(
                    defaults,
                    scriptStruct == null
                        ? encoder.Properties(row.Value.Properties)
                        : encoder.Properties(row.Value.Properties, scriptStruct)
                )
            ))
            .ToArray();
        // A row's Icon is the picture the game shows for it, such as a skill's icon on the skill bar.
        foreach (var row in rows)
        {
            if (row.Values["Icon"]?[RecordFormat.Reference]?.GetValue<string>() is { } icon)
                iconTextures.Add(icon);
        }
        return new TableRecord(
            path,
            pointer?.ResolvedObject?.GetPathName() ?? table.RowStructName,
            rows
        );
    }

    /// <summary>Icon textures besides item images: table rows' Icon fields and widgets' Icon Image brushes.</summary>
    private readonly HashSet<string> iconTextures = new(StringComparer.Ordinal);

    private LevelRecord Level(IPackage package, FAssetData asset)
    {
        code.ReadPackage(package, asset.PackageName.Text, false);
        var world = package.GetExport<UWorld>(asset.AssetName.Text);
        var streaming = new List<string>();
        foreach (var reference in world.StreamingLevels ?? [])
        {
            var name = reference.ResolvedObject?.GetPathName() ?? reference.Name;
            if (
                gaps.TryRead(
                    asset.PackageName.Text,
                    name,
                    () => reference.ResolvedObject?.Load(),
                    out var value
                )
                && value != null
            )
            {
                var properties = encoder.Properties(value.Properties);
                var target = properties["WorldAsset"]
                    ?[RecordFormat.SoftReference]?.GetValue<string>()
                    ?? properties["PackageName"]?.GetValue<string>();
                if (!string.IsNullOrEmpty(target) && target != "None")
                    streaming.Add(target.Split('.')[0]);
            }
        }
        var actors = new List<ActorRecord>();
        var removed = deltas.For(package);
        for (var i = 0; i < package.ExportsLazy.Length; i++)
        {
            var info = package.ResolvePackageIndex(new FPackageIndex(package, i + 1));
            if (info?.Outer?.Name.Text != "PersistentLevel")
                continue;
            var classPath = info.Class?.GetPathName();
            if (classPath == null || !classes.ContainsKey(classPath))
                continue;
            if (
                gaps.TryRead(
                    asset.PackageName.Text,
                    info.GetPathName(),
                    () =>
                    {
                        var actor = package.ExportsLazy[i].Value;
                        var defaults = Class(classPath).Properties;
                        var declaration =
                            actor.Class?.Load() as UStruct
                            ?? throw new InvalidDataException(
                                $"Missing Blueprint declaration for {classPath}"
                            );
                        return new ActorRecord(
                            actor.Name,
                            classPath,
                            DefaultChain.Placement(
                                defaults,
                                encoder.Properties(actor.Properties, declaration, removed(i))
                            )
                        );
                    },
                    out var record
                )
            )
                actors.Add(record!);
        }
        return new LevelRecord(asset.PackageName.Text, streaming, actors);
    }

    private AssetRecord Dialogue(IPackage package, FAssetData asset)
    {
        var dialogue = package.GetExport(asset.AssetName.Text);
        var objects = new List<InnerObjectRecord>();
        var removed = deltas.For(package);
        for (var i = 0; i < package.ExportsLazy.Length; i++)
        {
            var info = package.ResolvePackageIndex(new FPackageIndex(package, i + 1));
            if (info == null || info.Name.Text == asset.AssetName.Text)
                continue;
            var outer = info.Outer;
            while (outer != null && outer.Name.Text != asset.AssetName.Text)
                outer = outer.Outer;
            if (outer == null)
                continue;
            var classPath = info.Class?.GetPathName()
                ?? throw new InvalidDataException($"Missing class for {info.GetPathName()}");
            if (
                gaps.TryRead(
                    asset.PackageName.Text,
                    info.GetPathName(),
                    () =>
                    {
                        var inner = package.ExportsLazy[i].Value;
                        var defaults = classes.ContainsKey(classPath)
                            ? Class(classPath).Properties
                            : new JsonObject();
                        return new InnerObjectRecord(
                            info.GetPathName(),
                            classPath,
                            DefaultChain.Placement(
                                defaults,
                                inner.Class?.Load() is UStruct declaration
                                    ? encoder.Properties(inner.Properties, declaration, removed(i))
                                    : encoder.Properties(inner.Properties, removed(i))
                            )
                        );
                    },
                    out var record
                )
            )
                objects.Add(record!);
        }
        return new AssetRecord(
            asset.ObjectPath,
            dialogue.Class?.GetPathName() ?? dialogue.ExportType,
            encoder.Properties(dialogue.Properties),
            objects
        );
    }

    private void ConfigureMapStructTypes(IEnumerable<FAssetData> assets)
    {
        foreach (var asset in assets.Where(asset => asset.AssetClass.Text == "UserDefinedStruct"))
        {
            if (
                gaps.TryRead(
                    asset.PackageName.Text,
                    asset.ObjectPath,
                    () =>
                        provider
                            .LoadPackage(asset.PackageName.Text)
                            .GetExport<UUserDefinedStruct>(asset.AssetName.Text),
                    out var declaration
                )
            )
            {
                MapStructMetadata.Register(declaration!, provider.Versions);
            }
        }
    }

    private UObject? ResolveType(string name)
    {
        if (typeCache.TryGetValue(name, out var found))
            return found;
        var shortName = name.Split('.').Last();
        if (!types.TryGetValue(shortName, out var candidates))
            return null;
        var matches = name.StartsWith('/')
            ? candidates.Where(asset => asset.ObjectPath == name).ToArray()
            : candidates;
        if (matches.Length != 1)
            throw new InvalidDataException($"Ambiguous or missing property type {name}");
        var asset = matches[0];
        var value = provider.LoadPackage(asset.PackageName.Text).GetExport(asset.AssetName.Text);
        typeCache.Add(name, value);
        return value;
    }

    private void ReportUnsupported(string package, object record)
    {
        switch (record)
        {
            case ClassRecord generated:
                Properties(generated.Path, generated.Properties);
                foreach (var widget in generated.Widgets ?? [])
                    Properties($"{generated.Path}:{widget.Path}", widget.Properties);
                break;
            case TableRecord table:
                for (var index = 0; index < table.Rows.Count; index++)
                    Properties(table.Path, table.Rows[index].Values, $"/rows/{index}/values");
                break;
            case LevelRecord level:
                foreach (var actor in level.Actors)
                    Properties(actor.Name, actor.Properties);
                break;
            case AssetRecord asset:
                Properties(asset.Path, asset.Properties);
                foreach (var inner in asset.Objects)
                    Properties(inner.Path, inner.Properties);
                break;
        }

        void Properties(string name, JsonObject values, string prefix = "")
        {
            foreach (var value in UnsupportedValues.Find(values))
            {
                unsupported[value.Type] = unsupported.GetValueOrDefault(value.Type) + 1;
                gaps.Add(package, name, $"Unsupported property {value.Type}: {prefix}{value.Path}");
            }
        }
    }

    internal static IReadOnlyCollection<string> ItemIconTexturePaths(
        IEnumerable<ClassRecord> records
    ) =>
        records
            .Where(record =>
                record.Path == ItemBase
                || record.Ancestors.Contains(ItemBase, StringComparer.Ordinal)
            )
            .Select(record =>
                record
                    .Properties["ItemInfo"]
                    ?["ItemImage"]?[RecordFormat.Reference]?.GetValue<string>()
            )
            .OfType<string>()
            .Distinct(StringComparer.Ordinal)
            .Order(StringComparer.Ordinal)
            .ToArray();

    private static string? Tag(FAssetData asset, string name) =>
        asset
            .TagsAndValues.Where(pair => pair.Key.Text == name)
            .Select(pair => pair.Value)
            .SingleOrDefault();

    private static string Reference(string value) =>
        value.Contains('\'') ? value.Split('\'')[1] : value;
}
