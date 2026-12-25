using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class GuildContractTests
{
    private const string Town = "/Game/AdvancedLocomotionV3/Elderglen_Improved";
    private const string Board =
        "/Game/BloodlinesAlpha/Interactables/AssignmentBoard_AchievementBased.AssignmentBoard_AchievementBased_C";

    private static EntitySource? Read(
        string title,
        double weight = 1,
        string level = Town,
        string actor = Board,
        string? reward = "TestCoin"
    )
    {
        var records = new CatalogRecords(new BuildRecord(1, 1, []), [], [], [], [], [], [], []);
        var properties = new JsonObject
        {
            ["Assignment Window Title"] = new JsonObject { ["$text"] = title },
            ["Assignment Types"] = new JsonObject
            {
                ["$map"] = new JsonArray(new JsonArray("Test job", weight)),
            },
        };
        var manager = new ClassRecord(
            "Manager",
            [],
            new JsonObject
            {
                ["Lionsmane Iuba"] = new JsonObject { ["$ref"] = reward },
                ["Tithe Reference"] = new JsonObject { ["$ref"] = "OtherCoin" },
            }
        );
        return GuildContractMechanism.Reward(
            new Placement(level, new ActorRecord("Board", actor, properties), properties),
            manager,
            new Places(records, new HashSet<string>())
        );
    }

    [Theory]
    [InlineData("Lionsmane Contract Board", "TestCoin", "Lionsmane")]
    [InlineData("Church of Arosa", "OtherCoin", "Church of Arosa")]
    public void BoardsLinkToTheirPlaceAndPayTheManagersCurrency(
        string title,
        string currency,
        string guild
    )
    {
        var result = Assert.IsType<EntitySource>(Read(title));
        Assert.Equal(currency, result.Key);
        var source = result.Source;
        Assert.Equal(SourceKind.Contract, source.Kind);
        Assert.Equal(EntityKind.ContractBoard, source.Entity.Kind);
        Assert.Equal(Assert.Single(source.Places).Name, source.Entity.Host?.Name);
        Assert.Equal("board-" + ItemIdentity.Slug(title), source.Entity.Fragment);
        Assert.Equal($"Requires {guild} membership", Assert.Single(source.Conditions).Label);
        Assert.Null(source.Amount);
    }

    [Fact]
    public void UsesRewardReferenceAndFlagsMissingEvidence()
    {
        Assert.Equal("Changed", Read("Lionsmane Contract Board", reward: "Changed")?.Key);
        Assert.Throws<InvalidDataException>(() => Read("Lionsmane Contract Board", reward: null));
    }

    [Fact]
    public void SkipsOtherBoardsAndUnavailableJobs()
    {
        Assert.Null(Read("Lionsmane"));
        Assert.Null(Read("Elderglen Job Board"));
        Assert.Null(Read("Church of Arosa", 0));
        Assert.Null(Read("Church of Arosa", level: "Other"));
        Assert.Null(Read("Church of Arosa", actor: "AssignmentBoard_C"));
    }
}
