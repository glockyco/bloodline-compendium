using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>
/// Only the two achievement boards exercised by guild-contracts.lua. Their generated jobs pay different
/// quantities. Paper assignments use another completion path and town boards do not establish guild rewards.
/// </summary>
internal sealed class GuildContractMechanism : ISourceMechanism
{
    private const string Board =
        "/Game/BloodlinesAlpha/Interactables/AssignmentBoard_AchievementBased";
    private const string Manager = "/Game/BloodlinesAlpha/UI/CharacterSheet/AssignmentManager";
    private const string Elderglen = "/Game/AdvancedLocomotionV3/Elderglen_Improved";

    private static readonly (string Citation, string Fingerprint)[] Functions =
    [
        (Board + ":Check if is guild board and if player is in guild", "d5d6f5880869"),
        (Board + ":Open Assignments", "b13f6fd5d920"),
        (Manager + ":Choose Assignments (AchievementAssignments)", "8663b8f64844"),
        (Manager + ":Choose Guild Reward", "5c8c32a3e008"),
        (Manager + ":Progress Single Assignment Objective", "41f838eec627"),
        (Manager + ":Complete Achievement-Based Assignment", "552fe6c9a8a3"),
        (Manager + ":ExecuteUbergraph_AssignmentManager", "2365376f0bfa"),
    ];

    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        if (!context.Classes.TryGetValue(Manager + ".AssignmentManager_C", out var manager))
            yield break;
        foreach (var (citation, fingerprint) in Functions)
            if (
                ReadFunction.Find(context, citation, fingerprint, nameof(GuildContractMechanism))
                is null
            )
                yield break;
        foreach (var placement in context.Placements)
            if (Reward(placement, manager, context.Places) is { } source)
                yield return source;
    }

    internal static EntitySource? Reward(Placement placement, ClassRecord manager, Places places)
    {
        if (
            placement.Level != Elderglen
            || placement.Actor.Class != Board + ".AssignmentBoard_AchievementBased_C"
        )
            return null;
        var title = RecordValues.Text(placement.Properties["Assignment Window Title"]);
        var (field, guild) = title switch
        {
            "Lionsmane Contract Board" => ("Lionsmane Iuba", "Lionsmane"),
            "Church of Arosa" => ("Tithe Reference", "Church of Arosa"),
            _ => (null, null),
        };
        if (
            field is null
            || title is null
            || !RecordValues
                .MapEntries(placement.Properties["Assignment Types"])
                .Any(entry =>
                    !string.IsNullOrWhiteSpace(RecordValues.String(entry.Key))
                    && RecordValues.Number(entry.Value) > 0
                )
        )
            return null;
        var currency = RecordValues.AnyReference(manager.Properties[field])
            ?? throw new InvalidDataException(
                $"Missing {field} for {title}. Check the guild payout."
            );
        var place = places.Get(placement.Level);
        var host = WorldSourceData.Place(place.Name);
        var board = new EntityReference(
            EntityKind.ContractBoard,
            $"{host.Key}:Board:{title}",
            title,
            null,
            null
        )
        {
            Host = host,
            Fragment = "board-" + ItemIdentity.Slug(title),
        };
        return new EntitySource(
            currency,
            new Source(SourceKind.Contract, title, [place], null, null, [], [])
            {
                Entity = board,
                Conditions =
                [
                    new RelationCondition(
                        ConditionKind.GameState,
                        null,
                        null,
                        $"Requires {guild} membership"
                    ),
                ],
            }
        );
    }
}
