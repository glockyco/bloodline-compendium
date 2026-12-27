using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class WeaponAssemblyTests
{
    private const string Window = "/Game/BloodlinesAlpha/Crafting";

    [Fact]
    public void PartNamesWhatItAddsAndItsLowestRecipe()
    {
        var crafting = WeaponAssembly.Produce(Context(), [Part("Blade")]);
        Assert.Equal(["Blade", "Grip"], Assert.Single(crafting.Weapons).PartKinds);
        var part = Assert.Single(crafting.Parts);
        Assert.Equal(("Blade", 19, 1.025, 4), (part.Kind, part.Damage, part.Speed, part.Level));
        Assert.Equal(6, Assert.Single(part.Inputs).Quantity);
    }

    [Fact]
    public void APartKindThatNoWeaponTakesFailsTheCatalog() =>
        Assert.Throws<InvalidDataException>(() =>
            WeaponAssembly.Produce(Context(), [Part("Tassel")])
        );

    [Fact]
    public void AnUpdateThatChangesTheAssemblyFailsTheCatalog() =>
        Assert.Throws<InvalidDataException>(() =>
            WeaponAssembly.Produce(Context("000000000000"), [Part("Blade")])
        );

    private static ItemPage Part(string kind)
    {
        Source Made(int level, int quantity) =>
            new(
                SourceKind.Smithing,
                "Invented",
                [],
                null,
                new Amount(1, 1),
                [
                    new ItemAmount(
                        new EntityReference(EntityKind.Item, "ingot", "Ingot", "ingot", null),
                        quantity
                    ),
                ],
                []
            )
            {
                Recipe = new Recipe(null, null, level, null, 1, null),
            };
        return new(
            "/Game/Invented/Part.Part_C",
            "part",
            "Part",
            null,
            new CategoryLink("Weapon Part", "weapon-part"),
            null,
            [
                StatVocabulary.Number(Stat.DamageContribution, 19),
                StatVocabulary.Number(Stat.SpeedContribution, 1.025),
            ],
            [Made(8, 9), Made(4, 6)]
        )
        {
            Type = kind,
        };
    }

    private static CatalogContext Context(string? fingerprint = null)
    {
        const string Weapons = """
            {"WeaponComponents":[{"WeaponClass":{"$text":"One Handed Sword"},"WeaponParts":[
            {"$enum":"WeaponParts::NewEnumerator3","display":"Blade"},
            {"$enum":"WeaponParts::NewEnumerator1","display":"Grip"}]}]}
            """;
        CodeFunction Function(string name, string read) =>
            new(
                Window,
                Window + ".Crafting_C",
                name,
                true,
                fingerprint ?? read,
                CodeParseStatus.Complete,
                [],
                [],
                [],
                []
            );
        ClassRecord[] classes =
        [
            new(
                Window + ".Crafting_C",
                [],
                [],
                [
                    new WidgetRecord(
                        "WidgetTree.WeaponAssemblyWeaponClass_Dropdown",
                        "Dropdown",
                        JsonNode.Parse(Weapons)!.AsObject(),
                        null,
                        null
                    ),
                ]
            ),
        ];
        var records = new CatalogRecords(new BuildRecord(1, 1, []), classes, [], [], [], [], [], [])
        {
            Code = new CodeIndex(
                [
                    Function("Populate Component Dropdown Boxes", "849fc65206d6"),
                    Function("Assign Component Names and Types", "5f4bd883b7bf"),
                    Function("Get Overall Damage", "0d2518315247"),
                    Function("Get Overall Speed", "f469cc6528c9"),
                ],
                [],
                []
            ),
        };
        return new CatalogContext(records, new ItemProducer(records, null, null).Initial, []);
    }
}
