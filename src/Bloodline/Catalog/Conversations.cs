using System.Text.Json.Nodes;
using Bloodline.Records;

namespace Bloodline.Catalog;

/// <summary>What a player can hear in a conversation. Every reader of dialogue events goes through here.</summary>
internal static class Conversations
{
    /// <summary>
    /// The lines that links lead to from the opening, nearest first. The dialogue window always opens a conversation
    /// at its first entry (MyDialogueWidget:ExecuteUbergraph_MyDialogueWidget reads InDialogue.Data at 0), and many
    /// conversations keep older branches that nothing links to any more.
    /// </summary>
    public static IReadOnlyList<JsonNode> Reachable(AssetRecord dialogue)
    {
        var nodes = RecordValues.Elements(dialogue.Properties["Data"]).OfType<JsonNode>().ToArray();
        if (nodes.Length == 0)
            return [];
        var byId = nodes.Where(node => Id(node) is not null).ToLookup(node => Id(node)!.Value);
        var found = new List<JsonNode>();
        var visited = new HashSet<JsonNode>(ReferenceEqualityComparer.Instance) { nodes[0] };
        var pending = new Queue<JsonNode>([nodes[0]]);
        while (pending.TryDequeue(out var node))
        {
            found.Add(node);
            foreach (
                var link in RecordValues
                    .Elements(RecordValues.At(node, "Links"))
                    .Select(RecordValues.Integer)
                    .OfType<long>()
            )
            foreach (var next in byId[link])
                if (visited.Add(next))
                    pending.Enqueue(next);
        }
        return found;
    }

    /// <summary>The paths of the event objects that the given lines run.</summary>
    public static HashSet<string> Events(IEnumerable<JsonNode> lines) =>
        lines
            .SelectMany(node => RecordValues.Elements(RecordValues.At(node, "Events")))
            .Select(RecordValues.AnyReference)
            .OfType<string>()
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

    public static long? Id(JsonNode node) => RecordValues.Integer(RecordValues.At(node, "id"));
}
