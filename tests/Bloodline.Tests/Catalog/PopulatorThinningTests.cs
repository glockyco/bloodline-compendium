using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class PopulatorThinningTests
{
    private const string Package = "/Game/ChallengeLocations/RepeatableDungeonPopulator";
    private const string Populator = Package + ".RepeatableDungeonPopulator_C";
    private const string Beetle = "/Game/PuzzleProps/OreBeatle_1.OreBeatle_1_C";
    private const string Fairy = "/Game/PuzzleProps/FairyChest.FairyChest_C";
    private const string Chest = "/Game/Invented/Chest.Chest_C";

    [Fact]
    public void APopulatorGivesItsLevelTheChancesAndLeavesOtherLevelsAlone()
    {
        var placements = Context().Placements;
        Assert.Equal(0.1, Presence(placements, "Woods", "Beetle"));
        Assert.Equal(1, Presence(placements, "Meadow", "Beetle"));
        // A chance of zero removes every one.
        Assert.DoesNotContain(placements, placement => placement.Actor.Name == "House");
    }

    [Fact]
    public void OnlyATaggedLootableObjectIsRolledFor()
    {
        var placements = Context().Placements;
        Assert.Equal(0.5, Presence(placements, "Woods", "Tagged"));
        Assert.Equal(1, Presence(placements, "Woods", "Plain"));
    }

    [Fact]
    public void AnUpdateThatChangesTheScriptFailsTheCatalog() =>
        Assert.Throws<InvalidDataException>(() => Context("000000000000"));

    [Fact]
    public void TextCountsTheSpotsAndNamesTheirChance()
    {
        var beetle = Context()
            .Placements.Single(placement =>
                placement.Actor.Name == "Beetle" && placement.Presence < 1
            );
        Assert.Equal(
            "An Ore Beetle can appear at 1 spot here, with a 10% chance on each visit.",
            PopulatorThinning.Text("An Ore Beetle", [beetle])
        );
        Assert.Equal(
            "An Ore Beetle can appear at 2 spots here, each with a 10% chance on each visit.",
            PopulatorThinning.Text("An Ore Beetle", [beetle, beetle])
        );
        Assert.Null(PopulatorThinning.Text("An Ore Beetle", [beetle with { Presence = 1 }]));
    }

    private static double Presence(IEnumerable<Placement> placements, string level, string name) =>
        placements
            .Single(placement =>
                placement.Level == "/Game/Invented/" + level && placement.Actor.Name == name
            )
            .Presence;

    private static CatalogContext Context(string fingerprint = "c79b0fd79378")
    {
        static JsonObject Parse(string json) => JsonNode.Parse(json)!.AsObject();
        ActorRecord beetle = new("Beetle", Beetle, []);
        var records = new CatalogRecords(
            new BuildRecord(1, 1, []),
            [
                new(Beetle, [], []),
                new(Fairy, [], []),
                new(Chest, [ContainerLootMechanism.Root], []),
                new(
                    Populator,
                    [],
                    Parse(
                        """{"Orebeetle Spawn Chances":0.25,"Fairy House Spawn Chances":0.5,"Lootable Object Spawn Chance":0.5,"Spawn Lootable Objects?":true}"""
                    )
                ),
            ],
            [],
            [],
            [
                new LevelRecord(
                    "/Game/Invented/Woods",
                    [],
                    [
                        beetle,
                        new("House", Fairy, []),
                        new("Tagged", Chest, Parse("""{"Tags":["Loot","SpawnLoot"]}""")),
                        new("Plain", Chest, Parse("""{"Tags":["Loot"]}""")),
                        new(
                            "Populator",
                            Populator,
                            Parse(
                                """{"Orebeetle Spawn Chances":0.1,"Fairy House Spawn Chances":0}"""
                            )
                        ),
                    ]
                ),
                new LevelRecord("/Game/Invented/Meadow", [], [beetle]),
            ],
            [],
            [],
            []
        )
        {
            Code = new CodeIndex(
                [
                    new CodeFunction(
                        Package,
                        Populator,
                        "ExecuteUbergraph_RepeatableDungeonPopulator",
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
