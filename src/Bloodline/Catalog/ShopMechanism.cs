using System.Text.Json.Nodes;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class ShopMechanism : ISourceMechanism
{
    public IEnumerable<EntitySource> FindSources(CatalogContext context)
    {
        var shops = context
            .Records.Tables.Where(table => ItemIdentity.ClassName(table.Path) == "DT_AllShops")
            .SelectMany(table => table.Rows)
            .ToDictionary(row => row.Name, StringComparer.OrdinalIgnoreCase);
        // Only the settlement gives a finished building its shopkeeper. The ones that stand in Elderglen and Wolfdover
        // Timberland have none (check placed-building-shops).
        foreach (
            var building in context.Records.Classes.Where(type =>
                type.Path.Contains(
                    "/Construction_Buildings/Buildings_Finished/",
                    StringComparison.OrdinalIgnoreCase
                ) && !context.IsExcludedClass(type.Path)
            )
        )
        {
            foreach (var field in new[] { "Shop Contents", "Vendor Contents" })
            {
                foreach (
                    var item in Stock(building.Properties[field])
                        .Where(item => Offered(context, item))
                )
                {
                    var vendor = WorldSourceData.Reference(
                        EntityKind.Building,
                        building.Path,
                        VendorName(building.Properties, building.Path)
                    );
                    var sale = Sale(
                        context,
                        item,
                        vendor,
                        [],
                        [WorldSourceData.BuildingCondition(vendor)]
                    );
                    // Finished buildings stand only in the player's settlement.
                    yield return sale with
                    {
                        Source = sale.Source with { Settlement = true },
                    };
                }
            }
        }
        foreach (var sale in VisitingDruid(context))
            yield return sale;
        foreach (
            var shop in Events(context)
                .Where(entry =>
                    ItemIdentity.ClassName(entry.Instance.Class)
                        is "OPENdialogueSHOP"
                            or "OPENdialogueSHOP_New"
                )
                .GroupBy(entry => entry.Placement)
        )
        {
            var placement = shop.Key;
            IEnumerable<string> Wares(InnerObjectRecord reply, JsonObject properties)
            {
                if (ItemIdentity.ClassName(reply.Class) == "OPENdialogueSHOP_New")
                    // The event replaces its serialized preview stock with the selected table row.
                    return
                        RecordValues.String(properties["Shop Name"]) is { } selector
                        && shops.TryGetValue(selector, out var row)
                        ? Stock(row.Values["ShopContents"])
                        : [];
                // The older event adds the list on the merchant's figure to its own. Nothing else sells that list, so
                // a figure without this reply has wares that no player can buy.
                return Stock(properties["Shop Items"])
                    .Concat(Stock(placement.Properties["Shop Contents"]));
            }
            var entity = WorldSourceData.PlacementEntity(
                context,
                placement,
                EntityKind.Merchant,
                VendorName(placement.Properties, placement.Actor.Class)
            );
            var standing = WorldSourceData.Conditions(
                context,
                placement.Properties,
                placement.Level
            );
            var offers = shop.SelectMany(entry =>
                {
                    var requirements = WorldSourceData.DialogueConditions(
                        context,
                        entry.Dialogue,
                        entry.Instance
                    );
                    return Wares(entry.Instance, entry.Properties)
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .Select(item => (Item: item, Requirements: requirements));
                })
                .GroupBy(offer => offer.Item, StringComparer.OrdinalIgnoreCase);
            foreach (var offer in offers)
            {
                // Several replies can sell a ware. A buyer needs what all of them ask for.
                var replies = offer.Select(entry => entry.Requirements).ToArray();
                yield return Sale(
                    context,
                    offer.Key,
                    entity,
                    [context.Places.Get(placement.Level)],
                    [
                        .. standing,
                        .. replies[0]
                            .Shown.Where(condition =>
                                replies.All(reply => reply.Shown.Contains(condition))
                            ),
                    ]
                ) with
                {
                    Unresolved =
                    [
                        .. replies[0]
                            .Unresolved.Where(check =>
                                replies.All(reply => reply.Unresolved.Contains(check))
                            ),
                    ],
                };
            }
        }
    }

    /// <summary>
    /// The druid that a Merchant Spawn decoration can bring to the settlement. The decoration's script draws 8 offers
    /// from the 8 that <c>Set Shop Map</c> writes for the Druid theme, so the druid always sells all of them. No
    /// other theme brings a merchant.
    /// </summary>
    private static IEnumerable<EntitySource> VisitingDruid(CatalogContext context)
    {
        const string Spawnpoint =
            "/Game/Cities/HarbingerStronghold/Decorations/Dec_Merchant_Spawnpoint";
        const string Items = "/Game/BloodlinesAlpha/Interactables/";
        const string Logs = Items + "Crafting_Items/";
        string[] offers =
        [
            Logs + "Pine_Log.Pine_Log_C",
            Logs + "Birch_Log.Birch_Log_C",
            Logs + "Ash_Log.Ash_Log_C",
            Logs + "Palm_Log.Palm_Log_C",
            Logs + "Yew_Log.Yew_Log_C",
            Items + "Weapons/1HandedWeapons/Pine_Wand.Pine_Wand_C",
            Items
                + "Weapons/1HandedWeapons/1HSword_TestersInstakiller.1HSword_TestersInstakiller_C",
            Items + "Weapons/Lutes/AcornLute.AcornLute_C",
        ];
        if (
            ReadFunction.Find(
                context,
                Spawnpoint + ":Set Shop Map",
                "52da4b1b5b4a",
                nameof(VisitingDruid)
            )
                is null
            || ReadFunction.Find(
                context,
                Spawnpoint + ":ExecuteUbergraph_Dec_Merchant_Spawnpoint",
                "7443d44ea9dc",
                nameof(VisitingDruid)
            )
                is null
        )
            yield break;
        var druid = WorldSourceData.Reference(
            EntityKind.Merchant,
            Spawnpoint + ":Druid",
            "Visiting Druid"
        );
        foreach (var item in offers.Where(item => Offered(context, item)))
        {
            var sale = Sale(context, item, druid, [], []);
            yield return sale with
            {
                Source = sale.Source with
                {
                    Settlement = true,
                    Triggers =
                    [
                        "Place a Merchant Spawn decoration. The more druid decorations you have, the likelier a druid visits, up to 65%.",
                    ],
                },
            };
        }
    }

    // A settlement building hands its shopkeeper each item's default item info, and the shop event offers only
    // entries whose item class is set, so an item whose defaults leave it empty never appears in that shop.
    private static bool Offered(CatalogContext context, string item) =>
        context.Classes.TryGetValue(item, out var type)
        && RecordValues.At(type.Properties, "ItemInfo.ItemClass") is JsonObject;

    // Window_Trading_Shop:Get Current City names a city only in these persistent levels, and Get City Respect
    // reads saved respect only for them. Every other level, settlements included, trades at neutral respect.
    private static readonly HashSet<string> RespectLevels = new(StringComparer.OrdinalIgnoreCase)
    {
        "Elderglen_Improved",
        "Italian_City_2019-07-31-18-08-03_2019-10-14-17-40-40_Auto2",
        "Khenmoore",
        "Woodhurst",
    };

    private static EntitySource Sale(
        CatalogContext context,
        string item,
        EntityReference entity,
        IReadOnlyList<EntityReference> places,
        IReadOnlyList<RelationCondition> conditions
    )
    {
        var value = context.Classes.TryGetValue(item, out var type)
            ? RecordValues.Integer(RecordValues.At(type.Properties, "ItemInfo.ItemValue"))
            : null;
        // Every merchant's dialogue opens Window_Trading_Shop through OPENdialogueSHOP, and that window prices by
        // respect. The settlement Blacksmith's Discount Multiplier is read only by the unused Shop_Window_Base.
        var city = places.FirstOrDefault(place =>
            place.Key is { } key && RespectLevels.Contains(key.Split('/')[^1].Split('.')[0])
        );
        return new EntitySource(
            item,
            new Source(
                SourceKind.Shop,
                entity.Name,
                places,
                value is { } price
                    ? new Price(checked((int)price), null) { Rule = PriceRule.Trading, City = city }
                    : null,
                new Amount(1, 1),
                [],
                []
            )
            {
                Entity = entity,
                Conditions = conditions,
            }
        );
    }

    private static IEnumerable<string> Stock(JsonNode? node)
    {
        foreach (var entry in RecordValues.Elements(node))
        {
            var item = RecordValues.AnyReference(entry)
                ?? RecordValues.AnyReference(RecordValues.At(entry, "ItemClass"));
            if (item is not null)
            {
                yield return item;
            }
        }
    }

    internal static string VendorName(JsonObject properties, string classPath)
    {
        foreach (var field in new[] { "Full Name", "Building Name" })
        {
            var name = RecordValues.Text(properties[field])
                ?? RecordValues.String(properties[field]);
            if (!string.IsNullOrWhiteSpace(name))
            {
                return name;
            }
        }
        if (
            classPath.Contains(
                "/Construction_Buildings/Buildings_Finished/",
                StringComparison.OrdinalIgnoreCase
            )
        )
        {
            var building = ItemIdentity.ClassName(classPath);
            var name = building switch
            {
                "WizardTower_Finished" => "Wizard Tower",
                "Fletcher_Finished" => "Fletcher",
                "Residence_02" => "Residence",
                "EngineerWorkshop" => "Engineers Workshop",
                _ => ItemIdentity.Readable(
                    building.EndsWith("_Finished", StringComparison.Ordinal)
                        ? building[..^"_Finished".Length]
                        : building
                ),
            };
            return name;
        }
        return WorldSourceData.Name(properties, classPath);
    }

    internal static IEnumerable<(
        Placement Placement,
        AssetRecord Dialogue,
        InnerObjectRecord Instance,
        JsonObject Properties
    )> Events(CatalogContext context)
    {
        var dialogues = context.Records.Dialogues.ToDictionary(
            asset => asset.Path.Split('.')[0],
            StringComparer.OrdinalIgnoreCase
        );
        foreach (var placement in context.Placements)
        {
            var reference = RecordValues.AnyReference(placement.Properties["Dialogue"]);
            if (
                reference is null
                || !dialogues.TryGetValue(reference.Split('.')[0], out var dialogue)
            )
            {
                continue;
            }
            var active = Conversations.Events(Conversations.Reachable(dialogue));
            foreach (
                var instance in dialogue.Objects.Where(instance => active.Contains(instance.Path))
            )
            {
                if (context.IsExcludedClass(instance.Class))
                {
                    continue;
                }
                var properties = context.Classes.TryGetValue(instance.Class, out var type)
                    ? RecordMerge.OverlayProperties(type.Properties, instance.Properties)
                    : instance.Properties;
                yield return (placement, dialogue, instance, properties);
            }
        }
    }
}
