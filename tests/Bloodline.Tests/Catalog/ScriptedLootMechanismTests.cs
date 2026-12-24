using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class ScriptedLootMechanismTests
{
    private const string Coffin =
        "/Game/Overworld/Villages/VillageBuildings/Destroyable_Structures/Destroyable_Coffin";
    private const string Items = "/Game/BloodlinesAlpha/Interactables/";
    private const string Crypt = "/Game/Invented/Crypt";
    private const string Drop = "/Game/Blueprints/Loot_Dropped.Loot_Dropped_C";

    [Fact]
    public void ObjectScattersItsPoolWhereItStands()
    {
        var sources = new ScriptedLootMechanism().FindSources(Context()).ToArray();
        Assert.Equal(4, sources.Length);
        Assert.All(sources, source =>
        {
            Assert.Equal(SourceKind.ContainerLoot, source.Source.Kind);
            Assert.Equal(Crypt, Assert.Single(source.Source.Places).Key);
        });
        // One pick, and a second one half of the time, of a dagger that weighs 1 of 12.
        var dagger = sources.Single(source => source.Key.Contains("BronzeDagger"));
        Assert.Equal(
            1.0 / 12 + 0.5 * (11.0 / 12) * (1.0 / 12),
            dagger.Source.Odds!.Chance!.Value,
            6
        );
    }

    [Fact]
    public void AScriptThatLeavesLootNobodyReadFailsTheCatalog()
    {
        var problem = Assert.Throws<InvalidDataException>(() =>
            new ScriptedLootMechanism().FindSources(Context("/Game/Invented/Vase")).ToArray()
        );
        Assert.Contains("/Game/Invented/Vase:Break", problem.Message);
    }

    [Fact]
    public void ScriptsThatOtherMechanismsCoverPass() =>
        Assert.NotEmpty(
            new ScriptedLootMechanism().FindSources(
                Context("/Game/AIBehaviorToolkit/Blueprints/Raider_Arakh")
            )
        );

    private static ClassRecord Item(string path) =>
        new(
            $"{Items}{path}.{path.Split('/')[^1]}_C",
            [ItemIdentity.BaseItem],
            new JsonObject
            {
                ["ItemInfo"] = new JsonObject
                {
                    ["ItemName"] = new JsonObject { ["$text"] = path.Split('/')[^1] },
                },
            }
        );

    private static CodeFunction Script(string package, string name, string fingerprint) =>
        new(
            package,
            $"{package}.{package.Split('/')[^1]}_C",
            name,
            false,
            fingerprint,
            CodeParseStatus.Complete,
            [new CodeTarget(CodeTargetKind.Object, Drop)],
            [],
            [],
            []
        );

    private static CatalogContext Context(string? other = null)
    {
        const string Class = Coffin + ".Destroyable_Coffin_C";
        var records = new CatalogRecords(
            new BuildRecord(1, 1, []),
            [
                Item("Skull"),
                Item("Crafting_Items/Human_Bones"),
                Item("Weapons/Daggers/BronzeDagger"),
                Item("BagOfGold100gp"),
                new(Class, [], []),
            ],
            [],
            [],
            [new LevelRecord(Crypt, [], [new("Coffin", Class, [])])],
            [],
            [],
            []
        )
        {
            Code = new CodeIndex(
                [
                    Script(Coffin, "Spawn Loot", "cdddfe5a63fa"),
                    .. other is null
                        ? Array.Empty<CodeFunction>()
                        : [Script(other, "Break", "000000000000")],
                ],
                [],
                []
            ),
        };
        return new CatalogContext(records, new ItemProducer(records, null, null).Initial, []);
    }
}
