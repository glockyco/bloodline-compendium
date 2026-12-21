using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>Candidate evidence for review, outside the site's publication graph. A placement does
/// not guarantee a spawn and a path through dialogue links can still have unmet conditions.</summary>
internal sealed record PeopleQuestIndex(
    long BuildId,
    IReadOnlyList<PlacedSpeaker> Speakers,
    IReadOnlyList<QuestStage> Stages,
    IReadOnlyList<QuestConversation> Events
)
{
    public static PeopleQuestIndex Build(CatalogContext context)
    {
        var speakers = new List<PlacedSpeaker>();
        foreach (var placement in context.Placements)
        {
            var properties = placement.Properties;
            if (
                RecordValues.AnyReference(properties["Dialogue"]) is not { } dialogue
                || RecordValues.Text(properties["Full Name"])?.Trim() is not { Length: > 0 } name
            )
                continue;
            speakers.Add(
                new PlacedSpeaker(
                    placement.Level + ":PersistentLevel." + placement.Actor.Name,
                    placement.Actor.Class,
                    WorldSourceData.PlacementEntity(context, placement, EntityKind.Person, name),
                    context.Places.HasName(placement.Level)
                        ? context.Places.Get(placement.Level)
                        : null,
                    dialogue
                )
            );
        }
        var stages = new List<QuestStage>();
        foreach (
            var table in context.Records.Tables.Where(t =>
                WorldSourceData.IsTable(t, "DT_UQC_Quests")
            )
        )
        foreach (var row in table.Rows)
        {
            var values = row.Values;
            var objectives = RecordValues
                .MapEntries(values["Objectives"])
                .Select(entry => new QuestTarget(
                    RecordValues.String(entry.Key),
                    RecordValues.Text(RecordValues.At(entry.Value, "DisplayName")),
                    RecordValues.Integer(RecordValues.At(entry.Value, "RequiredProgress"))
                ))
                .ToArray();
            stages.Add(
                new QuestStage(
                    table.Path + ":" + row.Name,
                    row.Name,
                    RecordValues.Text(values["DisplayName"]),
                    RecordValues.Text(values["FinishQuestInfo"]),
                    objectives,
                    RecordValues.Boolean(values["FinishAutomaticallyOnObjectivesCompleted"])
                        == true,
                    RecordValues.Integer(RecordValues.At(values, "Reward.Gold")),
                    RecordValues.Integer(RecordValues.At(values, "Reward.XP")),
                    RecordValues
                        .Elements(values["AcceptNewQuestsOnFinished"])
                        .Select(RecordValues.String)
                        .OfType<string>()
                        .ToArray()
                )
            );
        }
        var byId = stages.ToDictionary(stage => stage.Row, StringComparer.OrdinalIgnoreCase);
        var events = context
            .Records.Dialogues.SelectMany(dialogue => ReadEvents(context, dialogue, byId))
            .ToArray();
        return new(context.Records.Build.BuildId, speakers, stages, events);
    }

    public PlacedSpeaker ReviewedSpeaker(string actor, string town)
    {
        var matches = Speakers
            .Where(s =>
                s.Placement.EndsWith(":PersistentLevel." + actor, StringComparison.Ordinal)
                && s.Place?.Name == town
            )
            .ToArray();
        if (matches.Length != 1 || string.IsNullOrEmpty(matches[0].Person.Key))
            throw new InvalidDataException(
                $"Expected one identified {actor} in {town}, found {matches.Length}."
            );
        return matches[0];
    }

    // A continuation may have no start event of its own. Never infer one from a shared title or numeric suffix.
    public QuestStage[] ReviewedSequence(params string[] rows)
    {
        if (
            rows.Length == 0
            || rows.Distinct(StringComparer.OrdinalIgnoreCase).Count() != rows.Length
        )
            throw new InvalidDataException("A quest sequence needs distinct stages.");
        var stages = rows.Select(row => Stages.Single(s => s.Row == row)).ToArray();
        for (var i = 1; i < stages.Length; i++)
        {
            var prior = stages[i - 1];
            var current = stages[i];
            if (
                prior.Title != current.Title
                || !prior.AcceptedOnFinish.Contains(current.Row, StringComparer.OrdinalIgnoreCase)
            )
                throw new InvalidDataException(
                    $"Review continuation from {prior.Row} to {current.Row}."
                );
        }
        return stages;
    }

    private static IEnumerable<QuestConversation> ReadEvents(
        CatalogContext context,
        AssetRecord dialogue,
        Dictionary<string, QuestStage> stages
    )
    {
        var nodes = RecordValues
            .Elements(dialogue.Properties["Data"])
            .OfType<System.Text.Json.Nodes.JsonObject>()
            .Where(node => RecordValues.Integer(node["id"]) != null)
            .ToLookup(node => RecordValues.Integer(node["id"])!.Value);
        var objects = dialogue.Objects.ToDictionary(o => o.Path, StringComparer.OrdinalIgnoreCase);
        var visited = new HashSet<long>();
        var pending = new Queue<long>();
        pending.Enqueue(0);
        while (pending.TryDequeue(out var id))
        {
            if (!visited.Add(id))
                continue;
            foreach (var node in nodes[id])
            {
                foreach (
                    var link in RecordValues
                        .Elements(node["Links"])
                        .Select(RecordValues.Integer)
                        .OfType<long>()
                )
                    pending.Enqueue(link);
                foreach (
                    var reference in RecordValues
                        .Elements(node["Events"])
                        .Select(RecordValues.AnyReference)
                        .OfType<string>()
                )
                {
                    if (!objects.TryGetValue(reference, out var obj))
                        continue;
                    var role = ItemIdentity.ClassName(obj.Class) switch
                    {
                        "AddQuestDialogue" => "start",
                        "CompleteQuest" => "finish",
                        _ => null,
                    };
                    if (role is null)
                        continue;
                    var properties = context.Classes.TryGetValue(obj.Class, out var type)
                        ? RecordMerge.OverlayProperties(type.Properties, obj.Properties)
                        : obj.Properties;
                    var row = RecordValues.String(properties["Quest"]);
                    yield return new(
                        dialogue.Path,
                        id,
                        reference,
                        role,
                        row,
                        row is null ? null : stages.GetValueOrDefault(row)?.Key
                    );
                }
            }
        }
    }
}

internal sealed record PlacedSpeaker(
    string Placement,
    string ActorClass,
    EntityReference Person,
    EntityReference? Place,
    string Dialogue
);

internal sealed record QuestStage(
    string Key,
    string Row,
    string? Title,
    string? Finish,
    IReadOnlyList<QuestTarget> Objectives,
    bool AutoCompletes,
    long? ConfiguredGold,
    long? ConfiguredXp,
    IReadOnlyList<string> AcceptedOnFinish
);

internal sealed record QuestTarget(string? Id, string? Text, long? Required);

internal sealed record QuestConversation(
    string Dialogue,
    long Node,
    string Event,
    string Role,
    string? Row,
    string? QuestKey
);
