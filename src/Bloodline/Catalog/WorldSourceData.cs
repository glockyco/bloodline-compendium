using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal static class WorldSourceData
{
    private static readonly string[] NameFields = ["Full Name", "Name", "ItemInfo.ItemName"];

    public static EntityReference Reference(EntityKind kind, string? key, string name) =>
        kind == EntityKind.Resource
            ? Resource(name)
            : new(
                kind,
                key is not null && NamedByInstance(kind, key) ? Named(key, name) : key,
                name,
                null,
                null
            );

    /// <summary>
    /// A gathering resource is the thing a player meets by its name, such as Abyssberry Bush, whichever class or table
    /// gives it, so its name is its identity and its page.
    /// </summary>
    public static EntityReference Resource(string name) =>
        new(EntityKind.Resource, "Resource:" + name, name, ItemIdentity.Slug(name), null);

    /// <summary>
    /// A creature is what a player meets by its name, such as Wolf, whichever of its classes stands in the world, so
    /// its name is its identity and its page.
    /// </summary>
    public static EntityReference Creature(string name) =>
        new(EntityKind.Creature, "Creature:" + name, name, ItemIdentity.Slug(name), null);

    /// <summary>
    /// A place is the area a player knows by its name, whichever of its levels holds a thing, so its name is its
    /// identity and its page.
    /// </summary>
    public static EntityReference Place(string name) =>
        new(EntityKind.Place, "Place:" + name, name, ItemIdentity.Slug(name), null);

    // Containers and pickup objects share one class across objects the player meets under different names, such as a
    // Miner's Crate and a Cabinet, so the name the player sees is part of their identity.
    private static bool NamedByInstance(EntityKind kind, string key) =>
        kind is EntityKind.Container or EntityKind.Pickup
        && key.EndsWith("_C", StringComparison.Ordinal);

    private static string Named(string key, string name) => key + "#" + name;

    /// <summary>Limits a source to a completed settlement building, naming the building so pages can link it.</summary>
    public static RelationCondition BuildingCondition(EntityReference building) =>
        new(
            ConditionKind.Building,
            building,
            null,
            "Available once your settlement has "
                + ("AEIOU".Contains(building.Name[0]) ? "an " : "a ")
                + building.Name
        );

    public static EntityReference PlacementEntity(
        CatalogContext context,
        Placement placement,
        EntityKind kind,
        string? name = null
    )
    {
        var className = ItemIdentity.ClassName(placement.Actor.Class);
        // Shared actor classes do not identify their individual speakers.
        var shared =
            kind is EntityKind.Person or EntityKind.Merchant
            && (
                className is "ShopKeeper_Base" or "Civilian_Spawner" or "Guard_Spawner"
                || context.SharedPeopleClasses.Contains(placement.Actor.Class)
            );
        var display = name ?? Name(placement.Properties, placement.Actor.Class);
        // A dialogue that differently named people share, such as several quartermasters, identifies none of them.
        var key = shared
            ? RecordValues.AnyReference(placement.Properties["Dialogue"]) is { } dialogue
            && !context.SharedDialogues.Contains(dialogue)
                ? dialogue
                : placement.Level + ":PersistentLevel." + placement.Actor.Name
            : placement.Actor.Class;
        return Reference(kind, key, display);
    }

    public static EntityReference TableEntity(
        CatalogContext context,
        EntityKind kind,
        string tableName,
        string? rowName,
        string? label = null,
        string nameField = "DisplayName"
    )
    {
        var match = context
            .Records.Tables.Where(table => IsTable(table, tableName))
            .SelectMany(table => table.Rows.Select(row => (Table: table, Row: row)))
            .FirstOrDefault(entry =>
                string.Equals(entry.Row.Name, rowName, StringComparison.OrdinalIgnoreCase)
            );
        return Reference(
            kind,
            match.Row is null ? null : match.Table.Path + ":" + match.Row.Name,
            match.Row is null
                ? label ?? (rowName is null ? "Unknown" : ItemIdentity.Readable(rowName))
                : RecordValues.Text(match.Row.Values[nameField])
                    ?? RecordValues.String(match.Row.Values[nameField])
                    ?? label
                    ?? ItemIdentity.Readable(match.Row.Name)
        );
    }

    public static IReadOnlyList<RelationCondition> Conditions(
        CatalogContext context,
        JsonObject properties,
        string? level = null
    )
    {
        var conditions = new List<RelationCondition>();
        if (
            RecordValues
                .Elements(properties["Tags"])
                .Any(tag => RecordValues.String(tag) == "Halloween Decor")
        )
        {
            // Woodhurst_C:ExecuteUbergraph_Woodhurst destroys tagged actors unless either calendar window is active.
            conditions.Add(
                level == "/Game/Cities/Woodhurst/Woodhurst"
                    ? new(
                        ConditionKind.CalendarEvent,
                        Reference(EntityKind.CalendarEvent, null, "Hallowed Eve"),
                        null,
                        "Available during Hallowed Eve: Truill in the game calendar or October in the real-world calendar"
                    )
                    : new(
                        ConditionKind.Unknown,
                        null,
                        null,
                        "Availability of content tagged \"Halloween Decor\" is unknown"
                    )
            );
        }
        return conditions;
    }

    // The member reply opened the shop only after enrollment in the Elderglen dialogue run.
    // Match the exact condition class and code, never a speaker, shop preset or a similarly named check.
    private static RelationCondition? GuildMembership(
        CatalogContext context,
        InnerObjectRecord instance
    )
    {
        const string package = "/Game/Dialogue/JoinedLionsmane";
        if (instance.Class != package + ".JoinedLionsmane_C" || instance.Properties.Count != 0)
            return null;
        var check = ReadFunction.Find(
            context,
            package + ":IsConditionMet",
            "c81ddf4fcf8d",
            nameof(WorldSourceData)
        );
        return check?.Owner == instance.Class
            ? new RelationCondition(
                ConditionKind.GameState,
                null,
                null,
                "Requires Lionsmane membership"
            )
            : null;
    }

    public static DialogueRequirements DialogueConditions(
        CatalogContext context,
        AssetRecord dialogue,
        InnerObjectRecord grant
    )
    {
        var result = new List<RelationCondition>();
        var unresolved = new List<string>();
        InnerObjectRecord? ReadObject(JsonNode? value)
        {
            var path = RecordValues.AnyReference(value);
            return dialogue.Objects.FirstOrDefault(obj =>
                string.Equals(obj.Path, path, StringComparison.OrdinalIgnoreCase)
            );
        }

        JsonObject Properties(InnerObjectRecord instance) =>
            context.Classes.TryGetValue(instance.Class, out var defaults)
                ? RecordMerge.OverlayProperties(defaults.Properties, instance.Properties)
                : instance.Properties;

        var data = RecordValues.Elements(dialogue.Properties["Data"]).ToArray();
        var nodes = data.Where(node =>
                RecordValues
                    .Elements(RecordValues.At(node, "Events"))
                    .Any(evt =>
                        string.Equals(
                            RecordValues.AnyReference(evt),
                            grant.Path,
                            StringComparison.OrdinalIgnoreCase
                        )
                    )
            )
            .ToArray();
        var eventIds = nodes
            .Select(node => RecordValues.Integer(RecordValues.At(node, "id")))
            .OfType<long>()
            .ToHashSet();
        var visited = new HashSet<long>(eventIds);
        var pending = new Queue<long>(eventIds);
        var predecessors = new Dictionary<long, List<JsonNode?>>();
        foreach (var node in data)
        foreach (var link in RecordValues.Elements(RecordValues.At(node, "Links")))
        {
            if (RecordValues.Integer(link) is not { } id)
                continue;
            if (!predecessors.TryGetValue(id, out var previous))
                predecessors.Add(id, previous = []);
            previous.Add(node);
        }
        var requiredChecks = new Dictionary<RelationCondition, HashSet<long>>();
        void RecordGate(RelationCondition condition, long parent)
        {
            if (!requiredChecks.TryGetValue(condition, out var gates))
                requiredChecks.Add(condition, gates = []);
            gates.Add(parent);
        }

        while (pending.TryDequeue(out var id))
        {
            if (!predecessors.TryGetValue(id, out var previous))
                continue;
            foreach (var node in previous)
            {
                if (
                    RecordValues.Integer(RecordValues.At(node, "id")) is not { } parent
                    || !visited.Add(parent)
                )
                    continue;
                pending.Enqueue(parent);
                foreach (var check in RecordValues.Elements(RecordValues.At(node, "Conditions")))
                {
                    var instance = ReadObject(check);
                    var kind = instance is null ? null : ItemIdentity.ClassName(instance.Class);
                    if (instance is not null && QuestState(kind) is { } state)
                    {
                        var quest = QuestCondition(context, Properties(instance), state);
                        if (quest.Entity?.Key is null)
                        {
                            unresolved.Add(
                                "An earlier line checks a quest that could not be read."
                            );
                            continue;
                        }
                        RecordGate(quest, parent);
                    }
                    else if (
                        instance is not null
                        && GuildMembership(context, instance) is { } membership
                    )
                    {
                        RecordGate(membership, parent);
                    }
                    else
                    {
                        unresolved.Add(
                            "Earlier lines of the conversation have checks whose path is not read."
                        );
                    }
                }
            }
        }
        if (requiredChecks.Count > 0)
        {
            // Different replies can require the same condition. Only report it if removing all lines
            // that check it cuts every route from the opening to the grant, including paths around loops.
            bool ReachesOpening(IReadOnlySet<long>? blocked)
            {
                var seen = new HashSet<long>();
                var search = new Queue<long>(eventIds);
                while (search.TryDequeue(out var target))
                {
                    if (blocked?.Contains(target) == true || !seen.Add(target))
                        continue;
                    if (target == 0)
                        return true;
                    if (!predecessors.TryGetValue(target, out var previous))
                        continue;
                    foreach (var prior in previous)
                    {
                        if (RecordValues.Integer(RecordValues.At(prior, "id")) is { } id)
                            search.Enqueue(id);
                    }
                }
                return false;
            }

            if (ReachesOpening(null))
            {
                foreach (var (condition, gates) in requiredChecks)
                {
                    if (!ReachesOpening(gates))
                        result.Add(condition);
                }
            }
            else
            {
                unresolved.Add(
                    "Earlier lines of the conversation have checks whose path is not read."
                );
            }
        }
        foreach (var node in nodes)
        {
            if (RecordValues.At(node, "Conditions") is not null and not JsonArray)
                unresolved.Add("The line's checks could not be read.");
        }
        foreach (var node in nodes)
        foreach (var condition in RecordValues.Elements(RecordValues.At(node, "Conditions")))
        {
            var instance = ReadObject(condition);
            if (instance is null)
            {
                unresolved.Add(
                    "A check of the line could not be read: " + RecordValues.AnyReference(condition)
                );
                continue;
            }
            var properties = Properties(instance);
            var type = ItemIdentity.ClassName(instance.Class);
            if (type == "PlayerHasEnoughMoney")
            {
                var money = RecordValues.Number(properties["Required Money"]);
                if (money is <= 0)
                    continue;
                result.Add(
                    new(
                        money is null ? ConditionKind.Unknown : ConditionKind.GameState,
                        null,
                        money,
                        money is { } value
                            ? FormattableString.Invariant($"Requires at least {value} gold")
                            : "Requires an unknown amount of gold"
                    )
                );
            }
            else if (QuestState(type) is { } state)
            {
                result.Add(QuestCondition(context, properties, state));
            }
            else if (type is "CheckIfDialogueTagIsValid" or "CheckIfDialogueTagIsNOTValid")
            {
                var tag = RecordValues.String(properties["Tag to Find"]);
                var (resolved, shown) = TagCondition(
                    context,
                    dialogue,
                    tag,
                    type == "CheckIfDialogueTagIsValid"
                );
                if (shown is not null)
                    result.Add(shown);
                else if (!resolved)
                    unresolved.Add(
                        $"Dialogue tag {tag ?? "without a name"} is set by no conversation that is read."
                    );
            }
            else if (type is "ObjectivesAreCompleted" or "ObjectivesAreNOTCompleted")
            {
                var quest = TableEntity(
                    context,
                    EntityKind.Quest,
                    "DT_UQC_Quests",
                    RecordValues.String(properties["Quest"])
                );
                var amount = RecordValues.Number(properties["Required Amount"]);
                var objective = RecordValues.String(properties["Objective"]) ?? "unknown";
                result.Add(
                    new(
                        amount is null || objective == "unknown"
                            ? ConditionKind.Unknown
                            : ConditionKind.QuestStage,
                        quest,
                        amount,
                        $"Requires objective \"{objective}\" of \"{quest.Name}\" to be {(type == "ObjectivesAreCompleted" ? "completed" : "incomplete")}"
                    )
                );
            }
            else if (type is "EqualOrGreaterFishingLevel" or "EXACT_FishingLevel")
            {
                var level = RecordValues.Number(properties["Required Fishing Level"]);
                result.Add(
                    new(
                        level is null ? ConditionKind.Unknown : ConditionKind.ProficiencyLevel,
                        level is null ? null : Professions.Reference("Fishing"),
                        level,
                        level is null
                            ? "The required fishing level is unknown"
                            : FormattableString.Invariant(
                                $"Requires Fishing level {(type == "EXACT_FishingLevel" ? "exactly " : "at least ")}{level}"
                            )
                    )
                );
            }
            else if (type == "ChapterRankCheck")
            {
                var rank = RecordValues.Number(properties["Required Rank"]);
                result.Add(
                    new(
                        rank is null ? ConditionKind.Unknown : ConditionKind.GuildRank,
                        null,
                        rank,
                        rank is null
                            ? "The required chapter rank is unknown"
                            : FormattableString.Invariant($"Requires chapter rank {rank}")
                    )
                );
            }
            else if (type == "CheckIfIsHallowedEve")
            {
                var required = RecordValues.Boolean(properties["Required Result"]);
                result.Add(
                    required is null
                        ? new(
                            ConditionKind.Unknown,
                            null,
                            null,
                            "The required Hallowed Eve calendar state is unknown"
                        )
                        : new(
                            ConditionKind.CalendarEvent,
                            Reference(EntityKind.CalendarEvent, null, "Hallowed Eve"),
                            required.Value ? 1 : 0,
                            required.Value
                                ? "Available during Hallowed Eve"
                                : "Available outside Hallowed Eve"
                        )
                );
            }
            else
            {
                unresolved.Add("Unread dialogue check " + type + ".");
            }
        }
        // A route can check that a quest is active and later that it is completed, as handing a quest in does. A
        // reader then needs only the later state, and both together read as a contradiction.
        result.RemoveAll(condition =>
            condition.Kind == ConditionKind.Quest
            && condition.Label.EndsWith(" to be active", StringComparison.Ordinal)
            && result.Any(other =>
                other.Kind == ConditionKind.Quest
                && other.Entity?.Key == condition.Entity?.Key
                && other.Label.EndsWith(" to be completed", StringComparison.Ordinal)
            )
        );
        return new(result.Distinct().ToArray(), unresolved.Distinct().ToArray());
    }

    private static string? QuestState(string? type) =>
        type switch
        {
            "Quest_is_Active" => "active",
            "Quest_is_NOT_Active" => "not active",
            "Quest_is_COMPLETED" => "completed",
            "Quest_is_NOT_completed" => "not completed",
            _ => null,
        };

    internal static RelationCondition QuestCondition(
        CatalogContext context,
        JsonObject properties,
        string state,
        string field = "Quest Needed"
    )
    {
        var quest = TableEntity(
            context,
            EntityKind.Quest,
            "DT_UQC_Quests",
            RecordValues.String(properties[field])
        );
        return new(
            ConditionKind.Quest,
            quest,
            null,
            state.StartsWith("not ", StringComparison.Ordinal)
                ? $"Requires the quest \"{quest.Name}\" not to be {state[4..]}"
                : $"Requires the quest \"{quest.Name}\" to be {state}"
        );
    }

    // A tag check names the conversation that sets the tag. A conversation that sets its own tag meets a check
    // that it is set on the way, and a check that it is unset is how it gives something only once.
    private static (bool Resolved, RelationCondition? Shown) TagCondition(
        CatalogContext context,
        AssetRecord dialogue,
        string? tag,
        bool set
    )
    {
        if (tag is null)
            return (false, null);
        var setters = context.Tags.Setters(tag);
        if (setters.Count == 0)
            return (false, null);
        if (setters.Contains(DialogueTags.Package(dialogue.Path)))
            return set
                ? (true, null)
                : (true, new(ConditionKind.GameState, null, null, "Given only once"));
        var names = setters
            .SelectMany(context.Tags.Speakers)
            .Distinct(StringComparer.Ordinal)
            .Order(StringComparer.Ordinal)
            .ToArray();
        if (names.Length == 0)
            return (false, null);
        var who =
            names.Length <= 2 ? string.Join(" or ", names) : names[0] + " or another character";
        return (
            true,
            new(
                ConditionKind.GameState,
                null,
                null,
                set ? $"Requires talking to {who} first" : $"Only until you talk to {who}"
            )
        );
    }

    public static bool IsClass(CatalogContext context, string path, string name) =>
        ItemIdentity.ClassName(path) == ItemIdentity.ClassName(name)
        || (
            context.Classes.TryGetValue(path, out var type)
            && type.Ancestors.Any(parent =>
                ItemIdentity.ClassName(parent) == ItemIdentity.ClassName(name)
            )
        );

    /// <summary>The name an object shows, else <paramref name="fallback"/>, else a reading of its class.</summary>
    public static string Name(JsonObject properties, string path, string? fallback = null)
    {
        foreach (var field in NameFields)
        {
            var value = RecordValues.At(properties, field);
            var name = RecordValues.Text(value) ?? RecordValues.String(value);
            if (!string.IsNullOrWhiteSpace(name))
            {
                return name;
            }
        }
        if (fallback is not null)
        {
            return fallback;
        }
        return ItemIdentity.ClassName(path) switch
        {
            "ShopKeeper_Base" => "Shopkeeper",
            "Civilian_Spawner" => "Civilian",
            "Guard_Spawner" => "Guard",
            "CompanyOfThievesScoutSpawner" or "CompanyOfTheives_Thief_Scout" =>
                "Company of Thieves scout",
            var name => ItemIdentity.Readable(name),
        };
    }

    public static bool IsTable(TableRecord table, string name) =>
        table.Path.Split('/').Last().Split('.')[0] == name;

    public static int? Integer(JsonNode? value) =>
        RecordValues.Integer(value) is { } number && number is >= int.MinValue and <= int.MaxValue
            ? (int)number
            : null;

    public static int? EnumIndex(CatalogContext context, JsonNode? value)
    {
        var name = RecordValues.EnumValue(value);
        if (name is null)
        {
            return Integer(value);
        }
        var separator = name.IndexOf("::", StringComparison.Ordinal);
        if (separator < 0)
        {
            return null;
        }
        var enumName = name[..separator];
        var entryName = name[(separator + 2)..];
        var entry = context
            .Records.Enums.Where(type => ItemIdentity.ClassName(type.Path) == enumName)
            .SelectMany(type => type.Entries)
            .FirstOrDefault(entry => entry.Name == name || entry.Name == entryName);
        return entry?.Value is >= int.MinValue and <= int.MaxValue ? (int)entry.Value : null;
    }

    public static IEnumerable<(string Item, Weight Weight)> Pool(JsonNode? pool)
    {
        var entries = RecordValues.MapEntries(pool).ToArray();
        var total = WeightTotals.Sum(entries.Select(pair => pair.Value));
        foreach (var (key, value) in entries)
        {
            if (
                RecordValues.AnyReference(key) is { } item
                && RecordValues.Number(value) is > 0 and var weight
            )
            {
                yield return (item, new Weight(weight, total));
            }
        }
    }

    public static IEnumerable<string> References(JsonNode? node)
    {
        if (RecordValues.AnyReference(node) is { } reference)
        {
            yield return reference;
        }
        else if (node is JsonObject obj)
        {
            foreach (var child in obj.SelectMany(pair => References(pair.Value)))
            {
                yield return child;
            }
        }
        else if (node is JsonArray array)
        {
            foreach (var child in array.SelectMany(References))
            {
                yield return child;
            }
        }
    }
}
