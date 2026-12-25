using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class ScriptedRewardMechanismTests
{
    private const string Fairy =
        "/Game/Overworld/Villages/VillageBuildings/BanditEventsAndStructures/Fairy_Actor";
    private const string Meeting =
        "BndEvt__Fairy_Actor_Sphere_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature";
    private const string Wings = "/Game/Invented/Wings.Wings_C";
    private const string Grove = "/Game/Invented/Grove";

    [Fact]
    public void RewardStandsWhereItsObjectIsPlacedAndAsksForWhatTheOthersWant()
    {
        var reward = Assert.Single(new ScriptedRewardMechanism().FindSources(Context()));
        Assert.Equal(Wings, reward.Key);
        Assert.Equal(SourceKind.Reward, reward.Source.Kind);
        Assert.Equal(new Amount(1, 1), reward.Source.Amount);
        Assert.Equal(Grove, Assert.Single(reward.Source.Places).Key);
        // Two fairies ask for ale, one keeps the class's own request, and their leader's request does not count.
        Assert.Equal(
            [("Ale", 2), ("Leaf", 1)],
            reward
                .Source.Inputs.Select(input => (input.Item.Name, input.Quantity))
                .OrderBy(input => input.Name)
        );
    }

    [Fact]
    public void AnUpdateThatChangesTheScriptFailsTheCatalog() =>
        Assert.Throws<InvalidDataException>(() =>
            new ScriptedRewardMechanism()
                .FindSources(Context(fingerprint: "000000000000"))
                .ToArray()
        );

    [Fact]
    public void AnObjectThatNoLevelHoldsFailsTheCatalog() =>
        Assert.Throws<InvalidDataException>(() =>
            new ScriptedRewardMechanism().FindSources(Context(placed: false)).ToArray()
        );

    private static JsonObject Parse(string json) => JsonNode.Parse(json)!.AsObject();

    private static ClassRecord Item(string name) =>
        new(
            $"/Game/Invented/{name}.{name}_C",
            [ItemIdentity.BaseItem],
            new JsonObject
            {
                ["ItemInfo"] = new JsonObject
                {
                    ["ItemName"] = new JsonObject { ["$text"] = name },
                },
            }
        );

    private static CatalogContext Context(string fingerprint = "9e1621590518", bool placed = true)
    {
        const string Class = Fairy + ".Fairy_Actor_C";
        const string Ale = """{"Required Item":{"$ref":"/Game/Invented/Ale.Ale_C"}}""";
        ClassRecord[] classes =
        [
            Item("Wings"),
            Item("Ale"),
            Item("Leaf"),
            new(
                Class,
                [],
                Parse(
                    """{"Fairy Wing Ref":{"$ref":"/Game/Invented/Wings.Wings_C"},"Required Item":{"$ref":"/Game/Invented/Leaf.Leaf_C"}}"""
                )
            ),
        ];
        ActorRecord[] fairies =
        [
            new("First", Class, Parse(Ale)),
            new("Second", Class, Parse(Ale)),
            new("Third", Class, Parse("{}")),
            new("Leader", Class, Parse("""{"Elder Fairy":true}""")),
        ];
        var records = new CatalogRecords(
            new BuildRecord(1, 1, []),
            classes,
            [],
            [],
            [new LevelRecord(Grove, [], placed ? fairies : [])],
            [],
            [],
            []
        )
        {
            Code = new CodeIndex(
                [
                    new CodeFunction(
                        Fairy,
                        Class,
                        Meeting,
                        false,
                        fingerprint,
                        CodeParseStatus.Complete,
                        [],
                        [],
                        [],
                        []
                    ),
                ],
                [],
                []
            ),
        };
        return new CatalogContext(records, new ItemProducer(records, null, null).Initial, []);
    }
}
