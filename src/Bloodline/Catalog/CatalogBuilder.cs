using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed record CatalogResult(
    ItemIndex Index,
    IReadOnlyList<ItemPage> Items,
    MaintainerReport Report,
    int NamedPlaces,
    EntityGraph Graph
)
{
    public PeopleQuestIndex? PeopleQuests { get; init; }
    public GuideIndex Guides { get; init; } = new([], []);
    public IReadOnlyList<FactClaim> Claims { get; init; } = [];

    /// <summary>The functions whose reading the catalog holds by fingerprint, by citation.</summary>
    public IReadOnlyCollection<string> Readings { get; init; } = [];

    /// <summary>The comparison with in-game tooltips, null when no lab run of the build read any.</summary>
    public TooltipReport? Tooltips { get; init; }

    /// <summary>The known game issues, each with the published pages that note it.</summary>
    public IReadOnlyList<PublishedIssue> Issues { get; init; } = [];

    public ProfessionOutput Professions { get; init; } = new(new ProfessionIndex([]), []);
    public ResourceOutput Resources { get; init; } = new(new ResourceIndex([]), []);
    public CreatureOutput Creatures { get; init; } = new(new CreatureIndex([]), []);
    public PlaceOutput Places { get; init; } = new(new PlaceIndex([]), []);
    public IReadOnlyDictionary<string, string[]> PlaceLevels { get; init; } =
        new Dictionary<string, string[]>();

    public CraftingData Crafting { get; init; } = new([], []);

    public MechanicOutput Mechanics { get; init; } = new(new MechanicIndex([]), []);

    /// <summary>The link targets that text written for the site uses, as <c>links.json</c>.</summary>
    public IReadOnlyDictionary<string, EntityReference> Links { get; init; } =
        new Dictionary<string, EntityReference>();

    /// <summary>Disciplines and skills with their lists.</summary>
    public SkillOutput Skills { get; init; } =
        new(
            new DisciplineIndex([]),
            [],
            new SkillIndex([], []),
            [],
            [],
            new Dictionary<string, EntityReference>()
        );
}

internal static class CatalogBuilder
{
    public static CatalogResult Build(
        CatalogRecords records,
        IReadOnlyList<Exclusion>? exclusions = null,
        IReadOnlyList<ISourceMechanism>? mechanisms = null,
        string? iconsDirectory = null,
        IReadOnlyDictionary<string, IReadOnlyList<ItemRender>>? renders = null,
        IReadOnlyDictionary<string, Dictionary<string, CreaturePortraitSet>>? creaturePortraits =
            null
    )
    {
        exclusions ??= Exclusions.Reviewed;
        mechanisms ??=
        [
            new PickupMechanism(),
            new ShopMechanism(),
            new CurrencyShopMechanism(),
            new CraftingMechanism(),
            new ChiselingMechanism(),
            new SpecialKeyChestMechanism(),
            new EventObjectMechanism(),
            new StableMechanism(),
            new GuildContractMechanism(),
            new ChristmasPresentMechanism(),
            new DebuffKillMechanism(),
            new CookingMechanism(),
            new DialogueGrantMechanism(),
            new FishingMechanism(),
            new GatheringMechanism(),
            new FarmingMechanism(),
            new BountyNoteMechanism(),
            new SettlementDeliveryMechanism(),
            new PickupObjectMechanism(),
            new ScriptedRewardMechanism(),
            new ScriptedLootMechanism(),
            new ContainerLootMechanism(),
            new RandomLootMechanism(),
            new EnemyDropMechanism(),
            new SkillTreeMechanism(),
            new SkillBookMechanism(),
            new NoteSheetMechanism(),
            new SkillEventMechanism(),
        ];
        Exclusions.Validate(records, exclusions);
        var coverage = new Coverage();
        var itemProducer = new ItemProducer(records, iconsDirectory, renders);
        var context = new CatalogContext(records, itemProducer.Initial, exclusions);
        // The tables a mechanic page takes from the records stand in for their names from here on.
        records = records with { Mechanics = EventTables.Fill(records.Mechanics, context) };
        var candidates = mechanisms
            .SelectMany(mechanism => mechanism.FindSources(context))
            .Where(candidate => !context.IsExcludedClass(candidate.Key))
            .Select(context.SpawnSites.Arriving)
            .ToArray();
        var prepared = itemProducer.Prepare(
            context,
            candidates
                .Where(candidate => candidate.Kind == EntityKind.Item)
                .ToLookup(candidate => candidate.Key, StringComparer.OrdinalIgnoreCase),
            coverage
        );
        var skillProducer = new SkillProducer(context, iconsDirectory);
        var skillsPrepared = skillProducer.Prepare(
            candidates
                .Where(candidate => candidate.Kind != EntityKind.Item)
                .ToLookup(candidate => (candidate.Kind, candidate.Key)),
            coverage
        );
        foreach (
            var place in context.Places.All.Where(place =>
                place.Key is { } key
                && !context.ExcludedLevels.Contains(key)
                && !context.Places.HasName(key)
            )
        )
            coverage.Add(GapKind.PlaceWithoutName, new GapEntry(place.Name, place, place.Key));
        foreach (var gap in records.Gaps)
            coverage.Add(
                GapKind.UnreadObject,
                gap.Object ?? gap.Package,
                null,
                gap.Package + ": " + gap.Error
            );
        // Issue causes cite code as facts do, so they fail on the same missing or partly parsed functions.
        if (records.Code is { } code)
        {
            foreach (var issue in records.Issues.Issues)
                ClaimCitations.Resolve("Known issue " + issue.Id, issue.Citations, code);
        }
        var peopleQuests = PeopleQuestIndex.Build(context);
        var guides = GuideProducer.Review(peopleQuests, records.GuideReviews);
        var graphResult = CatalogGraph.Build(
            prepared.Grouped.Entities,
            // Mechanic pages are written by hand, so the graph learns them from their content. Places enter the graph
            // through what names them, so test and menu levels that nothing names get no page.
            records.Mechanics.Select(MechanicProducer.Reference).Concat(guides.References),
            prepared.Grouped.References,
            skillsPrepared.GraphEntities
        );
        coverage.Canonicalize(reference => ItemProducer.Canonical(prepared, reference));
        AcquisitionPaths.Check(graphResult.Items, coverage);
        var items = itemProducer.Finish(prepared, graphResult.Items, coverage);
        SharedNames(graphResult.Graph, coverage);
        foreach (var item in graphResult.Items)
            SourceGaps(CatalogGraph.Reference(item), item.Name, item.Sources, coverage);
        var skills = skillProducer.Finish(skillsPrepared, graphResult);
        SkillTooltipCheck.Compare(skills.Entries, records.SkillTooltips, coverage);
        TreeCheck.Compare(skills.Disciplines, skills.References, records.Trees, coverage);
        HarvestCheck.Compare(context, records.Censuses, coverage);
        var skillClaims = new FactClaims(records.Code, records.Build.BuildId);
        SkillProducer.Claim(skills, skillClaims);
        var professions = ProfessionProducer.Produce(items.Items);
        var resources = ResourceProducer.Produce(
            items.Items,
            GatheringMechanism.Spots(context),
            records.HarvestPresets
        );
        // Keep the source class before names are merged in the graph.
        var creatures = CreatureProducer.Produce(
            items.Items,
            context,
            candidates
                .Select(candidate => candidate.Source.Entity)
                .Where(entity => entity.Kind == EntityKind.Creature && entity.Key is not null)
                .ToLookup(
                    entity => entity.Name,
                    entity => entity.Key!.Split('#')[0],
                    StringComparer.Ordinal
                ),
            coverage,
            path =>
                skills.References.GetValueOrDefault(path)
                ?? prepared.Grouped.References.GetValueOrDefault(path),
            peopleQuests.Startable(),
            creaturePortraits
        );
        var placePages = PlaceProducer.Produce(
            items.Items,
            graphResult
                .Graph.Entities.Select(document => document.Entity)
                .Where(entity => entity.Kind == EntityKind.Place && entity.Key is not null)
                // A resource's areas are places too, though its page names them outside the graph.
                .Concat(
                    resources.Pages.SelectMany(page => page.Places.Select(place => place.Place))
                ),
            graphResult.Graph.Relations,
            context.Events
        );
        var levelsByPlace = context
            .Places.All.Where(place => place.Key is not null)
            .ToLookup(place => place.Name, place => place.Key!, StringComparer.Ordinal);
        // The Known Issues page lists every page of every kind that notes an issue.
        var issues = KnownIssues.Publish(
            records.Issues,
            [
                .. items.Items.Select(item => (CatalogGraph.Reference(item), item.Notes)),
                .. skills.Disciplines.Select(page =>
                    (SkillProducer.DisciplineReference(page), page.Notes)
                ),
                .. skills.Skills.Select(skill =>
                    (EntityVersions.Reference(skill, EntityKind.Skill), skill.Notes)
                ),
                .. creatures
                    .Pages.Where(page => page.Notes is not null)
                    .Select(page => (WorldSourceData.Creature(page.Name), page.Notes!)),
            ],
            prepared
                .Grouped.References.Concat(skills.References)
                .ToDictionary(
                    pair => pair.Key,
                    pair => pair.Value,
                    StringComparer.OrdinalIgnoreCase
                )
        );
        foreach (var skill in skills.Skills)
            SourceGaps(
                EntityVersions.Reference(skill, EntityKind.Skill),
                skill.Name,
                skill.Sources,
                coverage
            );
        EntityReference[] overviews =
        [
            .. skills.Disciplines.Select(SkillProducer.DisciplineReference),
            .. professions.Pages.Select(page => Professions.Reference(page.Name)),
            .. resources.Pages.Select(page => WorldSourceData.Resource(page.Name)),
            .. records.Mechanics.Select(MechanicProducer.Reference),
        ];
        UnlinkedMentions(records, overviews, coverage);
        return new CatalogResult(
            items.Index,
            items.Items,
            coverage.Report(items.Statuses),
            context.Places.NamedCount,
            graphResult.Graph
        )
        {
            PeopleQuests = peopleQuests,
            Guides = guides.Publish(graphResult.Graph),
            Claims = [.. items.Claims, .. skillClaims.Claims],
            Crafting = WeaponAssembly.Produce(context, items.Items),
            Readings = context.Readings,
            Tooltips = items.Tooltips,
            Issues = issues,
            Professions = professions,
            Resources = resources,
            Creatures = creatures,
            Places = placePages,
            PlaceLevels = placePages.Pages.ToDictionary(
                place => place.Slug,
                place => levelsByPlace[place.Name].Order(StringComparer.Ordinal).ToArray(),
                StringComparer.Ordinal
            ),
            Mechanics = MechanicProducer.Produce(records.Mechanics),
            Links = Links(
                records,
                [
                    .. items.Items.Select(CatalogGraph.Reference),
                    .. skills.Skills.Select(skill =>
                        EntityVersions.Reference(skill, EntityKind.Skill)
                    ),
                    .. creatures.Pages.Select(page => WorldSourceData.Creature(page.Name)),
                    .. placePages.Pages.Select(page => WorldSourceData.Place(page.Name)),
                    // Resolve the placed speaker even on builds without a reviewed profile.
                    // EntityLink uses the dialogue key to find the guide when available.
                    .. peopleQuests.Speakers.Select(s => s.Person),
                ],
                overviews,
                items
                    .Items.SelectMany(item =>
                        item.Sources.SelectMany(source =>
                            source.Triggers.Select(trigger => ("A source of " + item.Name, trigger))
                        )
                    )
                    .Concat(creatures.LinkedTexts)
            ),
            Skills = skills,
        };
    }

    /// <summary>
    /// Lists every page of text written for the site that names a discipline, profession or mechanic without linking
    /// it, so a writer links the first mention. Skill and item names stay out, because many are everyday words.
    /// </summary>
    private static void UnlinkedMentions(
        CatalogRecords records,
        IReadOnlyList<EntityReference> named,
        Coverage coverage
    )
    {
        IEnumerable<(string Page, IReadOnlyList<string> Texts, EntityReference? Self)> pages =
        [
            .. records.Issues.Issues.Select(issue =>
                (
                    "Known issue " + issue.Id,
                    (IReadOnlyList<string>)[.. KnownIssues.Texts(issue)],
                    (EntityReference?)null
                )
            ),
            .. records.Mechanics.Select(page =>
                (
                    "Mechanic " + page.Name,
                    (IReadOnlyList<string>)[.. MechanicProducer.Texts(page)],
                    (EntityReference?)MechanicProducer.Reference(page)
                )
            ),
        ];
        foreach (var (page, texts, self) in pages)
        foreach (var mention in LinkedText.Unlinked(texts, named, self))
            coverage.Add(
                GapKind.UnlinkedMention,
                page,
                mention,
                $"Names {mention.Name} without linking it."
            );
    }

    /// <summary>
    /// The link targets text written for the site uses. Issue, mechanic and source trigger text is checked here, and
    /// every target it uses is listed. The site's own text, such as section intros, links overview pages, so every
    /// discipline, profession and mechanic is listed too, and the site fails on a target the list lacks.
    /// </summary>
    private static IReadOnlyDictionary<string, EntityReference> Links(
        CatalogRecords records,
        IReadOnlyList<EntityReference> entities,
        IReadOnlyList<EntityReference> overviews,
        IEnumerable<(string Owner, string Text)> texts
    )
    {
        var targets = LinkedText.Targets([.. entities, .. overviews]);
        var used = new SortedDictionary<string, EntityReference>(StringComparer.Ordinal);
        foreach (var (target, reference) in KnownIssues.Links(records.Issues, targets))
            used[target] = reference;
        MechanicProducer.Links(records.Mechanics, targets, used);
        foreach (var (owner, text) in texts)
            LinkedText.Resolve(owner, text, targets, used);
        foreach (var overview in overviews)
            used[LinkedText.Target(overview)] = overview;
        return used;
    }

    /// <summary>
    /// Entities of kinds without pages that share a name, which need a decision before their kind gets pages.
    /// </summary>
    private static void SharedNames(EntityGraph graph, Coverage coverage)
    {
        var withoutPages = EntityKinds
            .All.Where(kind => !kind.HasPages)
            .Select(kind => kind.Kind)
            .ToHashSet();
        foreach (
            var shared in graph
                .Entities.Select(document => document.Entity)
                .Where(entity => withoutPages.Contains(entity.Kind) && entity.Key is not null)
                .GroupBy(entity => (entity.Kind, entity.Name))
                .Where(group => group.Count() > 1)
        )
        {
            foreach (var entity in shared.OrderBy(entity => entity.Key, StringComparer.Ordinal))
                coverage.Add(
                    GapKind.SharedName,
                    entity.Kind + ": " + entity.Name,
                    entity,
                    entity.Key
                );
        }
    }

    /// <summary>The unknown conditions and unresolved references in one entity's sources.</summary>
    private static void SourceGaps(
        EntityReference entity,
        string name,
        IReadOnlyList<Source> sources,
        Coverage coverage
    )
    {
        foreach (var source in sources)
        {
            foreach (var condition in source.Conditions.Where(c => c.Kind == ConditionKind.Unknown))
                coverage.Add(
                    GapKind.UnknownCondition,
                    new GapEntry(name, entity, source.Name + ": " + condition.Label)
                    {
                        Source = source.Kind,
                    }
                );
        }
        foreach (var reference in References(sources).Where(reference => reference.Key is null))
            coverage.Add(
                GapKind.UnresolvedReference,
                name,
                entity,
                reference.Kind + ": " + reference.Name
            );
    }

    private static IEnumerable<EntityReference> References(IEnumerable<Source> sources)
    {
        foreach (var source in sources)
        {
            yield return source.Entity;
            foreach (var place in source.Places)
                yield return place;
            foreach (var input in source.Inputs)
                yield return input.Item;
            if (source.Price?.Currency is { } currency)
                yield return currency;
            foreach (var condition in source.Conditions)
            {
                if (condition.Entity is { } entity)
                    yield return entity;
            }
        }
    }
}
