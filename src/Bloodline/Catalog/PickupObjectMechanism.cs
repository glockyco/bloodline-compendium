using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class PickupObjectMechanism : ISourceMechanism
{
    internal const string LootItem =
        "/Game/BloodlinesAlpha/Interactables/LootItem_Pickup.LootItem_Pickup_C";

    // Placements of these classes are there and visible whenever their level loads on a new game. An
    // InteractableObject that needs a quest can be absent, and QuestBasedInteractionObject hides until its quest is
    // active, so both keep an unknown chance.
    private static readonly string[] AlwaysPresent =
    [
        ItemIdentity.Interactable,
        "/Game/BloodlinesAlpha/Interactables/TagBasedInteractionObject.TagBasedInteractionObject_C",
        "/Game/BloodlinesAlpha/Interactables/HearthsongCandle.HearthsongCandle_C",
        LootItem,
    ];
    private const string Scarecrow =
        "/Game/BloodlinesAlpha/Interactables/ScarecrowIntObj.ScarecrowIntObj_C";
    private const string Soulfly =
        "/Game/BloodlinesAlpha/Interactables/BugInteractionObjects/Soulfly.Soulfly_C";
    private const string TreeHopper =
        "/Game/BloodlinesAlpha/Interactables/BugInteractionObjects/TreeHopperBug.TreeHopperBug_C";

    private static readonly (string Class, string Field, int? Quantity)[] Collectibles =
    [
        (
            "/Game/BloodlinesAlpha/Interactables/CragstoneShard.CragstoneShard_C",
            "Cragstone Shard",
            null
        ),
        (
            "/Game/BloodlinesAlpha/Interactables/Frostvein_Stone.Frostvein_Stone_C",
            "Frostvein Chunk",
            null
        ),
        ("/Game/Blueprints/SpiritStone.SpiritStone_C", "Item To Add", null),
        (
            "/Game/BloodlinesAlpha/Interactables/BugInteractionObjects/Illumiscuttle_Pickup.Illumiscuttle_Pickup_C",
            "Illumiscuttle",
            1
        ),
        (Soulfly, "Bug Ref", 1),
        (TreeHopper, "Bug Ref", 1),
        ("/Game/PuzzleProps/Betwixt_Petals_Pickup.Betwixt_Petals_Pickup_C", "Petals", null),
        (
            "/Game/BloodlinesAlpha/Interactables/EmberboughLeaf_Pickup.EmberboughLeaf_Pickup_C",
            "Emberbough Leaf",
            null
        ),
        ("/Game/Halloween_Assets/GhostgreenApple.GhostGreenApple_C", "Ghost Green Apple", 1),
    ];

    // An object without its own name is the item lying there, so it takes the item's name.
    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        MerchantTrade.CheckReadings(context);
        var strawRead =
            ReadFunction.Find(
                context,
                Scarecrow.Split('.')[0] + ":ExecuteUbergraph_ScarecrowIntObj",
                "7373a334a89c",
                nameof(PickupObjectMechanism)
            )
            is not null;
        foreach (var (path, properties, places) in LootRecords.Instances(context, IsPickupObject))
        {
            var type = context.Classes[path];
            if (RecordValues.AnyReference(properties["Item"]) is { } item)
            {
                var usesItemQuantity = type.Path == LootItem || type.Ancestors.Contains(LootItem);
                var count = RecordValues.Integer(properties["Amount of Items"]);
                var multiple = RecordValues.Boolean(properties["Multiple Items?"]);
                if (!usesItemQuantity && multiple == true && count is <= 0)
                    continue;
                Amount? amount;
                IReadOnlyList<string> notes = [];
                if (usesItemQuantity || multiple == false || count is null && multiple is null)
                    amount = LootRecords.Quantity(context, item);
                else if (multiple == true)
                    amount = count is > 0 and <= int.MaxValue
                        ? new Amount((int)count.Value, (int)count.Value)
                        : null;
                else
                {
                    amount = null;
                    notes =
                    [
                        $"The listed amount is {count} {(count == 1 ? "item" : "items")}, but whether multiple items are granted is unknown.",
                    ];
                }
                var scarecrow = strawRead && type.Path == Scarecrow;
                if (scarecrow)
                    amount = new Amount(1, 3);
                yield return Grant(
                    item,
                    amount,
                    places,
                    WorldSourceData.Reference(
                        EntityKind.Pickup,
                        path,
                        scarecrow
                            ? "Scarecrow"
                            : WorldSourceData.Name(properties, path, context.ItemLink(item).Name)
                    ),
                    [
                        .. WorldSourceData.Conditions(
                            context,
                            properties,
                            places.Count == 1 ? places[0].Key : null
                        ),
                        // BP_QuestItem_FetchQuest:ReceiveTick shows the object only while its quest is active.
                        .. type.Path == FetchQuestItem
                            ? [WorldSourceData.QuestCondition(context, properties, "active")]
                            : Array.Empty<RelationCondition>(),
                        .. RequiresActiveQuest(context, type, properties)
                            ?
                            [
                                WorldSourceData.QuestCondition(
                                    context,
                                    properties,
                                    "active",
                                    "Required Quest"
                                ),
                            ]
                            : Array.Empty<RelationCondition>(),
                    ],
                    notes,
                    AlwaysPresent.Contains(path)
                        && RecordValues.Boolean(properties["Need Quest?"]) != true,
                    scarecrow
                        ?
                        [
                            "Fieldscourges disguise themselves as scarecrows. Interact with the scarecrow to take the straw.",
                        ]
                        : null
                );
            }
            foreach (var rule in Collectibles)
            {
                if (type.Path != rule.Class && !type.Ancestors.Contains(rule.Class))
                    continue;
                if (RecordValues.AnyReference(properties[rule.Field]) is not { } collectible)
                    continue;
                var amount = rule.Quantity is { } quantity
                    ? new Amount(quantity, quantity)
                    : LootRecords.Quantity(context, collectible);
                yield return Grant(
                    collectible,
                    amount,
                    places,
                    WorldSourceData.Reference(
                        EntityKind.Pickup,
                        path,
                        WorldSourceData.Name(properties, path, context.ItemLink(collectible).Name)
                    ),
                    WorldSourceData.Conditions(
                        context,
                        properties,
                        places.Count == 1 ? places[0].Key : null
                    ),
                    triggers: rule.Class switch
                    {
                        Soulfly
                            when places.Any(place =>
                                place.Key == "/Game/Overworld/OpenWorldAreas/Glennheim_Hills"
                            ) =>
                        [
                            "Look for moving blue lights around the roots of the Boarheart Stump. Get close and interact with a light as it passes. Soulflies can be absent on a visit.",
                        ],
                        TreeHopper =>
                        [
                            "Look up in the branches. Watch where the insect pauses, then get close and interact with it.",
                        ],
                        _ => [],
                    }
                );
            }
        }
    }

    private const string FetchQuestItem =
        "/Game/BloodlinesAlpha/Interactables/BP_QuestItem_FetchQuest.BP_QuestItem_FetchQuest_C";

    /// <summary>
    /// A QuestBasedInteractionObject takes no interaction unless its Required Quest is active. Whether it also hides
    /// then is a setting of its own.
    /// </summary>
    private static bool RequiresActiveQuest(
        CatalogContext context,
        ClassRecord type,
        JsonObject properties
    )
    {
        const string Package = "/Game/BloodlinesAlpha/Interactables/QuestBasedInteractionObject";
        const string Class = Package + ".QuestBasedInteractionObject_C";
        return (type.Path == Class || type.Ancestors.Contains(Class))
            && RecordValues.String(properties["Required Quest"]) is { } quest
            && quest != "None"
            && ReadFunction.Find(
                context,
                Package + ":ExecuteUbergraph_QuestBasedInteractionObject",
                "d9ae737fb7a2",
                nameof(PickupObjectMechanism)
            )
                is not null;
    }

    private static bool IsPickupObject(ClassRecord type) =>
        type.Path == ItemIdentity.Interactable
        || type.Ancestors.Contains(ItemIdentity.Interactable)
        || type.Path == LootItem
        || type.Ancestors.Contains(LootItem)
        || type.Path == FetchQuestItem
        || Collectibles.Any(rule => type.Path == rule.Class || type.Ancestors.Contains(rule.Class));

    private static EntitySource Grant(
        string item,
        Amount? amount,
        IReadOnlyList<EntityReference> places,
        EntityReference entity,
        IReadOnlyList<RelationCondition> conditions,
        IReadOnlyList<string>? notes = null,
        bool present = false,
        IReadOnlyList<string>? triggers = null
    ) =>
        new(
            item,
            new Source(
                SourceKind.Pickup,
                "World pickup",
                places,
                null,
                amount,
                [],
                places.Count == 0
                    ?
                    [
                        .. notes ?? [],
                        "It can lie in the world as a pickup, but none is placed anywhere.",
                    ]
                    : notes ?? []
            )
            {
                Entity = entity,
                Triggers = triggers ?? [],
                Conditions = conditions,
                Unconfirmed = places.Count == 0,
                Odds =
                    present && places.Count > 0 ? new Odds(OddsEvent.LootSpot, 1, 1, null) : null,
            }
        );
}
