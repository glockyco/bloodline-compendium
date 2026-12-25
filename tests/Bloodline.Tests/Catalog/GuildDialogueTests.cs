using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class GuildDialogueTests
{
    private const string Package = "/Game/Dialogue/JoinedLionsmane";
    private const string Owner = Package + ".JoinedLionsmane_C";

    private static DialogueRequirements Read(
        string links,
        string? fingerprint = "c81ddf4fcf8d",
        string owner = Owner
    )
    {
        var grant = new InnerObjectRecord("Shop", "/Invented/Trade.Trade_C", new JsonObject());
        var dialogue = new AssetRecord(
            "/Invented/Tale.Tale",
            "Dialogue",
            JsonNode
                .Parse(
                    """
                    {"Data":[{"id":0,"Links":[]},{"id":1,"Links":[2],"Conditions":[{"$ref":"Check"}]},{"id":2,"Links":[1],"Events":[{"$ref":"Shop"}]}]}
                    """
                )!
                .AsObject(),
            [grant, new InnerObjectRecord("Check", owner, new JsonObject())]
        );
        dialogue.Properties["Data"]![0]!["Links"] = JsonNode.Parse(links);
        var records = new CatalogRecords(
            new BuildRecord(1, 1, []),
            [],
            [],
            [],
            [],
            [dialogue],
            [],
            []
        )
        {
            Code = fingerprint is null
                ? null
                : CodeIndex.Create([
                    new CodeFunction(
                        Package,
                        Owner,
                        "IsConditionMet",
                        false,
                        fingerprint,
                        CodeParseStatus.Complete,
                        [],
                        [],
                        [],
                        []
                    ),
                ]),
        };
        return WorldSourceData.DialogueConditions(
            new CatalogContext(records, new Dictionary<string, ItemPage>(), []),
            dialogue,
            grant
        );
    }

    [Fact]
    public void ReportsOnlyMandatoryMembershipEvenAroundLoops()
    {
        var gated = Read("[1]");
        Assert.Equal("Requires Lionsmane membership", Assert.Single(gated.Shown).Label);
        Assert.Empty(gated.Unresolved);
        var optional = Read("[1,2]");
        Assert.Empty(optional.Shown);
        Assert.Empty(optional.Unresolved);
        Assert.NotEmpty(Read("[]").Unresolved);
    }

    [Fact]
    public void MissingEvidenceOrLookalikeDoesNotEstablishMembership()
    {
        Assert.NotEmpty(Read("[1]", null).Unresolved);
        Assert.NotEmpty(
            Read("[1]", owner: "/Invented/JoinedLionsmane.JoinedLionsmane_C").Unresolved
        );
        Assert.Throws<InvalidDataException>(() => Read("[1]", "changed"));
    }
}
