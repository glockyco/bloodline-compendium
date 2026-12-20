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
                    RecordValues.Integer(RecordValues.At(values, "Reward.Gold")),
                    RecordValues.Integer(RecordValues.At(values, "Reward.XP"))
                )
            );
        }
        var byId = stages.ToDictionary(stage => stage.Row, StringComparer.OrdinalIgnoreCase);
        var events = context
            .Records.Dialogues.SelectMany(dialogue => ReadEvents(context, dialogue, byId))
            .ToArray();
        return new(context.Records.Build.BuildId, speakers, stages, events);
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
    long? ConfiguredGold,
    long? ConfiguredXp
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
