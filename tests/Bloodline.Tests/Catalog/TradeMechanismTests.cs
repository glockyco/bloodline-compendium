using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class TradeMechanismTests
{
    private static JsonObject Properties(string json) => JsonNode.Parse(json)!.AsObject();

    private static ClassRecord Item(string name, bool defaultsNameClass = true) =>
        new(
            $"/Game/Invented/{name}.{name}_C",
            [ItemIdentity.BaseItem],
            Properties(
                $$$"""{"ItemInfo":{"ItemName":{"$text":"{{{name}}}"},"ItemValue":17,"ItemClass":{{{(
                    defaultsNameClass ? $$"""{"$ref":"/Game/Invented/{{name}}.{{name}}_C"}""" : "null"
                )}}}}}"""
            )
        );

    private static CatalogContext Context(
        ClassRecord[] classes,
        TableRecord[]? tables = null,
        LevelRecord[]? levels = null,
        AssetRecord[]? dialogues = null
    )
    {
        var records = new CatalogRecords(
            new BuildRecord(1159290, 1, []),
            classes,
            tables ?? [],
            [],
            levels ?? [],
            dialogues ?? [],
            [],
            []
        );
        var pages = CatalogBuilder.Build(records, [], []).Items.ToDictionary(item => item.Key);
        return new CatalogContext(records, pages, []);
    }

    private static TableRecord Table(string name, params TableRow[] rows) =>
        new($"/Game/Invented/{name}.{name}", null, rows);

    [Fact]
    public void RecipesJoinOnlySharedRowsAndKeepConsumedInputsSeparate()
    {
        var output = Item("OddOutput");
        var input = Item("Ingredient");
        var recipes = Table(
            "ItemRecipes",
            new TableRow(
                "SharedKey",
                Properties(
                    $$"""{"Item1":{"$ref":"{{input.Path}}"},"QtyReqItem1":3,"Item2":{"$ref":"{{input.Path}}"},"QtyReqItem2":2,"CraftAmount":4,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator0","display":"Weaponsmithing"},"EXPrewardforcrafting":12}"""
                )
            ),
            new TableRow("OddOutput", Properties("""{"CraftAmount":1}""")),
            new TableRow("Zero", Properties("""{"CraftAmount":0}"""))
        );
        var components = Table(
            "WeaponComponentTable",
            new TableRow(
                "SharedKey",
                Properties(
                    $$$"""{"Class":{"$ref":"{{{output.Path}}}"},"WeaponsmithingLevelRequired":9,"Part":{"$enum":"WeaponParts::NewEnumerator3"}}"""
                )
            ),
            new TableRow("Zero", Properties($$$"""{"Class":{"$ref":"{{{input.Path}}}"}}"""))
        );
        var found = new CraftingMechanism()
            .FindSources(Context([input, output], [recipes, components]))
            .ToArray();
        var source = Assert.Single(found);
        Assert.Equal(output.Path, source.Key);
        Assert.Equal(SourceKind.Smithing, source.Source.Kind);
        Assert.Equal("OddOutput", source.Source.Name);
        Assert.Equal(new Amount(4, 4), source.Source.Amount);
        Assert.Equal(5, Assert.Single(source.Source.Inputs).Quantity);
        Assert.Contains(source.Source.Conditions, condition =>
            condition.Kind == ConditionKind.ProficiencyLevel
            && condition.Value == 9
            && condition.Label == "Requires Weaponsmithing level 9"
        );
        var recipe = source.Source.Recipe!;
        Assert.Equal(
            ("Anvil", "Weaponsmithing", 9, 12d, 4),
            (
                recipe.Station!.Name,
                recipe.Profession?.Name,
                recipe.Level,
                recipe.Experience,
                recipe.Output
            )
        );
        Assert.Empty(source.Source.Places);
        Assert.Equal(EntityKind.Recipe, source.Source.Entity.Kind);
        Assert.Equal(recipes.Path + ":SharedKey", source.Source.Entity.Key);
        Assert.Equal(input.Path, Assert.Single(source.Source.Inputs).Item.Key);
    }

    [Fact]
    public void ARecipeNamedAfterAnotherItemThanItsClassMakesIsNoSourceOfThatItem()
    {
        var blade = Item("Mystcopper Blade");
        var ingot = Item("Ingot");
        string Recipe() =>
            $$"""{"Item1":{"$ref":"{{ingot.Path}}"},"QtyReqItem1":4,"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator0","display":"Weaponsmithing"},"EXPrewardforcrafting":35}""";
        string Component(string name) =>
            $$$"""{"Class":{"$ref":"{{{blade.Path}}}"},"ItemName":{"$text":"{{{name}}}"},"WeaponsmithingLevelRequired":9,"Part":{"$enum":"WeaponParts::NewEnumerator3"}}""";
        var context = Context(
            [blade, ingot],
            [
                Table(
                    "ItemRecipes",
                    new TableRow("MystcopperBlade", Properties(Recipe())),
                    new TableRow("SteelBlade", Properties(Recipe()))
                ),
                Table(
                    "WeaponComponentTable",
                    new TableRow("MystcopperBlade", Properties(Component("Mystcopper Blade"))),
                    new TableRow("SteelBlade", Properties(Component("Steel Blade")))
                ),
            ]
        );
        var source = Assert.Single(new CraftingMechanism().FindSources(context));
        Assert.Equal("Mystcopper Blade", source.Source.Name);
        Assert.Equal(
            ("SteelBlade", "Steel Blade", blade.Path),
            Assert.Single(CraftingMechanism.RenamedProducts(context))
        );
    }

    [Fact]
    public void AMisspelledRowStillMakesItsItemAndIdenticalRowsAreOneRecipe()
    {
        var blade = Item("Mystcopper Blade");
        var ingot = Item("Ingot");
        string Recipe() =>
            $$"""{"Item1":{"$ref":"{{ingot.Path}}"},"QtyReqItem1":4,"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator0","display":"Weaponsmithing"},"EXPrewardforcrafting":35}""";
        string Component(string name) =>
            $$$"""{"Class":{"$ref":"{{{blade.Path}}}"},"ItemName":{"$text":"{{{name}}}"},"WeaponsmithingLevelRequired":9,"Part":{"$enum":"WeaponParts::NewEnumerator3"}}""";
        var context = Context(
            [blade, ingot],
            [
                Table(
                    "ItemRecipes",
                    new TableRow("MystcopperBlade", Properties(Recipe())),
                    new TableRow("MystcopperSword", Properties(Recipe())),
                    new TableRow("SteelBlade", Properties(Recipe()))
                ),
                Table(
                    "WeaponComponentTable",
                    new TableRow("MystcopperBlade", Properties(Component("Mystcopper Blaed"))),
                    new TableRow("MystcopperSword", Properties(Component("Mystcopper Blaed"))),
                    new TableRow("SteelBlade", Properties(Component("Steel Blade")))
                ),
            ]
        );
        var source = Assert.Single(new CraftingMechanism().FindSources(context));
        Assert.Equal("Mystcopper Blaed", source.Source.Name);
        Assert.Equal(
            "SteelBlade",
            Assert.Single(CraftingMechanism.RenamedProducts(context)).Recipe
        );
    }

    [Fact]
    public void TheCraftingWindowsHandMappedRowsMakeTheirItems()
    {
        var ingot = Item("Iron Ingot");
        var ore = Item("Iron Ore");
        var orphan = Item("Atacamite Ingot");
        var records = new CatalogRecords(
            new BuildRecord(1159290, 1, []),
            [ingot, ore, orphan],
            [
                Table(
                    "ItemRecipes",
                    new TableRow(
                        "IronIngot",
                        Properties(
                            $$"""{"Item1":{"$ref":"{{ore.Path}}"},"QtyReqItem1":3,"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator4","display":"Smelting"},"EXPrewardforcrafting":10}"""
                        )
                    )
                ),
            ],
            [],
            [],
            [],
            [],
            []
        )
        {
            Code = CodeIndex.Create([
                new CodeFunction(
                    "/Game/BloodlinesAlpha/Crafting",
                    "/Game/BloodlinesAlpha/Crafting.Crafting_C",
                    "Get Correct Item",
                    true,
                    "fingerprint",
                    CodeParseStatus.Complete,
                    [],
                    [],
                    [],
                    []
                )
                {
                    ClassNames =
                    [
                        new ClassName(ingot.Path, "IronIngot"),
                        new ClassName(orphan.Path, "AtacmiteIngot"),
                    ],
                },
            ]),
        };
        var pages = CatalogBuilder.Build(records, [], []).Items.ToDictionary(item => item.Key);
        var context = new CatalogContext(records, pages, []);
        var source = Assert.Single(new CraftingMechanism().FindSources(context));
        Assert.Equal(ingot.Path, source.Key);
        Assert.Equal(
            ("Smelting", 3),
            (source.Source.Recipe!.Profession?.Name, Assert.Single(source.Source.Inputs).Quantity)
        );
        Assert.Equal(
            new ClassName(orphan.Path, "AtacmiteIngot"),
            Assert.Single(CraftingMechanism.MissingRows(context))
        );
    }

    [Fact]
    public void TheCraftingWindowsTiersSetTheLevelAndWhereAWholeItemIsMade()
    {
        var ore = Item("Iron Ore");
        var ingot = Item("Iron Ingot");
        var gear = Item("Rune Gear");
        var cannon = Item("Cannon");
        var window = new ClassRecord(
            "/Game/BloodlinesAlpha/Crafting.Crafting_C",
            [],
            Properties(
                $$"""{"Smelting Level 2":[{"$ref":"{{ingot.Path}}"}],"Smelting Level 3":[{"$ref":"{{ingot.Path}}"}],"Engineer Level 7":[{"$ref":"{{gear.Path}}"}]}"""
            )
        );
        TableRow Row(string name, string type, string display) =>
            new(
                name,
                Properties(
                    $$"""{"Item1":{"$ref":"{{ore.Path}}"},"QtyReqItem1":1,"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::{{type}}","display":"{{display}}"},"EXPrewardforcrafting":10}"""
                )
            );
        var records = new CatalogRecords(
            new BuildRecord(1159290, 1, []),
            [ore, ingot, gear, cannon, window],
            [
                Table(
                    "ItemRecipes",
                    Row("IronIngot", "NewEnumerator4", "Smelting"),
                    Row("RuneGear", "NewEnumerator0", "Weaponsmithing"),
                    Row("Cannon", "NewEnumerator5", "Engineering")
                ),
            ],
            [],
            [],
            [],
            [],
            []
        )
        {
            Code = CodeIndex.Create([
                new CodeFunction(
                    "/Game/BloodlinesAlpha/Crafting",
                    "/Game/BloodlinesAlpha/Crafting.Crafting_C",
                    "Get Correct Item",
                    true,
                    "fingerprint",
                    CodeParseStatus.Complete,
                    [],
                    [],
                    [],
                    []
                )
                {
                    ClassNames =
                    [
                        new ClassName(ingot.Path, "IronIngot"),
                        new ClassName(gear.Path, "RuneGear"),
                        new ClassName(cannon.Path, "Cannon"),
                    ],
                },
            ]),
        };
        var pages = CatalogBuilder.Build(records, [], []).Items.ToDictionary(item => item.Key);
        var sources = new CraftingMechanism()
            .FindSources(new CatalogContext(records, pages, []))
            .ToDictionary(source => source.Key, source => source.Source);
        // An item in two tiers needs the lower one.
        Assert.Equal(("Smelting", 2), Made(sources[ingot.Path]));
        // The window's list decides where a whole item is made, over the type its row names.
        Assert.Equal(("Engineering", 7), Made(sources[gear.Path]));
        Assert.Equal(SourceKind.Crafting, sources[gear.Path].Kind);
        // A whole item that no tier lists cannot be made in the window.
        Assert.True(sources[cannon.Path].Unconfirmed);
        Assert.Null(sources[cannon.Path].Recipe!.Level);

        static (string?, int?) Made(Source source) =>
            (source.Recipe!.Profession?.Name, source.Recipe.Level);
    }

    [Fact]
    public void UnknownCraftingTypeFailsInsteadOfShowingUnlinkedText()
    {
        var item = Item("CarvedObject");
        var context = Context(
            [item],
            [
                Table(
                    "ItemRecipes",
                    new TableRow(
                        "Exact",
                        Properties(
                            """{"CraftAmount":2,"CraftingType":{"$enum":"Craft::Carving","display":"Carving"}}"""
                        )
                    )
                ),
                Table(
                    "WeaponComponentTable",
                    new TableRow("Exact", Properties($$$"""{"Class":{"$ref":"{{{item.Path}}}"}}"""))
                ),
            ]
        );
        // A craft that is not a known profession would show as unlinked text, so the catalog stops.
        var error = Assert.Throws<InvalidOperationException>(() =>
            new CraftingMechanism().FindSources(context).ToArray()
        );
        Assert.Contains("Carving", error.Message);
    }

    [Fact]
    public void CookingTakesIngredientsFromTheCookingRowAndTheMealFromTheMealRow()
    {
        var food = Item("Stew");
        var lost = Item("Lost");
        var meat = Item("Meat");
        var root = Item("Root");
        var context = Context(
            [food, lost, meat, root],
            [
                // The meal row lists one root, the cooking row fills two slots with it and sets no quantities, as
                // Foragers Feast does. The cooking fire accepts only the cooking row's ingredients.
                Table(
                    "AllFoodRecipes",
                    new TableRow(
                        "Recipe",
                        Properties(
                            $$"""{"CompletedMeal":{"$ref":"{{food.Path}}"},"RequiredItems":[{"$ref":"{{meat.Path}}"},{"$ref":"{{root.Path}}"}],"RecipeName":"Root stew","EXPReward":3}"""
                        )
                    ),
                    new TableRow(
                        "Orphan",
                        Properties(
                            $$"""{"CompletedMeal":{"$ref":"{{lost.Path}}"},"RequiredItems":[{"$ref":"{{root.Path}}"},null,{"$ref":"{{root.Path}}"}],"RecipeName":"Lost stew","EXPReward":1}"""
                        )
                    )
                ),
                Table(
                    "ItemRecipes",
                    new TableRow(
                        "Recipe",
                        Properties(
                            $$$"""{"Item1":{"$ref":"{{{meat.Path}}}"},"Item2":{"$ref":"{{{root.Path}}}"},"Item3":{"$ref":"{{{root.Path}}}"},"Item4":null,"QtyReqItem1":0,"QtyReqItem2":0,"QtyReqItem3":0,"QtyReqItem4":0,"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator6","display":"Cooking"}}"""
                        )
                    )
                ),
            ]
        );
        var found = new CookingMechanism().FindSources(context).ToDictionary(found => found.Key);
        var stew = found[food.Path].Source;
        Assert.False(stew.Unconfirmed);
        Assert.Equal(
            [("Meat", 1), ("Root", 2)],
            stew.Inputs.Select(input => (input.Item.Name, input.Quantity))
                .OrderBy(pair => pair.Name)
        );
        Assert.Equal(new Amount(1, 1), stew.Amount);
        Assert.Equal("Root stew", stew.Name);
        Assert.Equal("/Game/Invented/AllFoodRecipes.AllFoodRecipes:Recipe", stew.Entity.Key);
        Assert.Equal(
            ("Cooking Fire", "Cooking", 3d),
            (stew.Recipe!.Station!.Name, stew.Recipe.Profession?.Name, stew.Recipe.Experience)
        );
        // A meal row with no cooking row matches no ingredients the player can put in.
        var orphan = found[lost.Path].Source;
        Assert.True(orphan.Unconfirmed);
        Assert.Equal(2, Assert.Single(orphan.Inputs).Quantity);
        // The crafting window never opens for cooking, so the crafting producer leaves the cooking row alone.
        Assert.Empty(new CraftingMechanism().FindSources(context));
    }

    [Fact]
    public void ShopsUsePlacedVendorNamesAndTableSelectionInsteadOfPreviewStock()
    {
        var stock = Item("Stock");
        var preview = Item("Preview");
        var vendor = new ClassRecord(
            "/Game/Invented/Vendor.Vendor_C",
            [],
            Properties(
                """{"Full Name":{"$text":"Default name"},"Dialogue":{"$ref":"/Game/Invented/Talk.Talk"}}"""
            )
        );
        var evt = new InnerObjectRecord(
            "/Game/Invented/Talk.Talk:Open",
            "/Game/Invented/OPENdialogueSHOP_New.OPENdialogueSHOP_New_C",
            Properties($$"""{"Shop Name":"Selected","Shop Items":[{"$ref":"{{preview.Path}}"}]}""")
        );
        var dialogue = new AssetRecord(
            "/Game/Invented/Talk.Talk",
            "Dialogue",
            Properties("""{"Data":[{"Events":[{"$ref":"/Game/Invented/Talk.Talk:Open"}]}]}"""),
            [evt]
        );
        var context = Context(
            [stock, preview, vendor],
            [
                Table(
                    "DT_AllShops",
                    new TableRow(
                        "Selected",
                        Properties($$"""{"ShopContents":[{"$ref":"{{stock.Path}}"}]}""")
                    )
                ),
            ],
            [
                new LevelRecord(
                    "/Game/Invented/Town",
                    [],
                    [
                        new ActorRecord(
                            "Vendor1",
                            vendor.Path,
                            Properties("""{"Full Name":{"$text":"Placed name"}}""")
                        ),
                    ]
                ),
            ],
            [dialogue]
        );
        var found = Assert.Single(new ShopMechanism().FindSources(context));
        Assert.Equal(stock.Path, found.Key);
        Assert.Equal("Placed name", found.Source.Name);
        Assert.Equal(17, found.Source.Price!.Amount);
        Assert.Equal("/Game/Invented/Town", Assert.Single(found.Source.Places).Key);
    }

    [Fact]
    public void SharedMerchantClassesUseDialogueIdentityNotTheirDisplayName()
    {
        var stock = Item("Stock");
        var vendor = new ClassRecord(
            "/Game/Invented/ShopKeeper_Base.ShopKeeper_Base_C",
            [],
            Properties(
                $$"""{"Full Name":{"$text":"Not a seasonal name"},"Dialogue":{"$ref":"/Game/Invented/ShopTalk.ShopTalk"},"Shop Contents":[{"$ref":"{{stock.Path}}"}]}"""
            )
        );
        var level = new LevelRecord(
            "/Game/Invented/Town",
            [],
            [new ActorRecord("Vendor1", vendor.Path, new JsonObject())]
        );
        var source = Assert
            .Single(
                new ShopMechanism().FindSources(
                    Context([stock, vendor], levels: [level], dialogues: [ShopTalk()])
                )
            )
            .Source;
        Assert.Equal(EntityKind.Merchant, source.Entity.Kind);
        Assert.Equal("/Game/Invented/ShopTalk.ShopTalk", source.Entity.Key);
        Assert.Null(source.Entity.Slug);
        Assert.Empty(source.Conditions);
        vendor.Properties["Full Name"] = Properties("""{"$text":"Hallowed Eve Merchant"}""");
        var renamed = Assert
            .Single(
                new ShopMechanism().FindSources(
                    Context([stock, vendor], levels: [level], dialogues: [ShopTalk()])
                )
            )
            .Source;
        Assert.Equal(source.Entity.Key, renamed.Entity.Key);
        Assert.Empty(renamed.Conditions);
        vendor.Properties["Tags"] = new JsonArray("Halloween Decor");
        var tagged = Assert
            .Single(
                new ShopMechanism().FindSources(
                    Context([stock, vendor], levels: [level], dialogues: [ShopTalk()])
                )
            )
            .Source;
        Assert.Contains(tagged.Conditions, condition =>
            condition.Kind == ConditionKind.Unknown
            && condition.Label.Contains("Halloween Decor", StringComparison.Ordinal)
        );
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void WoodhurstTaggedMerchantCarriesTheActualCalendarWindows(bool customCurrency)
    {
        var stock = Item("SeasonalStock");
        var vendor = new ClassRecord(
            "/Game/Invented/ShopKeeper_Base.ShopKeeper_Base_C",
            [],
            Properties(
                """
                {"Full Name":{"$text":"A different display name"},"Dialogue":{"$ref":"/Game/Invented/SeasonalTalk.SeasonalTalk"}}
                """
            )
        );
        if (!customCurrency)
            vendor.Properties["Shop Contents"] = new JsonArray(
                new JsonObject { ["$ref"] = stock.Path }
            );
        var shop = new InnerObjectRecord(
            "/Game/Invented/SeasonalTalk.SeasonalTalk:Open",
            customCurrency
                ? "/Game/Invented/OpenCustomCurrencyShop.OpenCustomCurrencyShop_C"
                : "/Game/OPENdialogueSHOP.OPENdialogueSHOP_C",
            Properties(
                $$$"""{"Shop Contents (Items)":{"$map":[[{"$ref":"{{{stock.Path}}}"},10]]}}"""
            )
        );
        var dialogue = new AssetRecord(
            "/Game/Invented/SeasonalTalk.SeasonalTalk",
            "Dialogue",
            Properties($$"""{"Data":[{"Events":[{"$ref":"{{shop.Path}}"}]}]}"""),
            [shop]
        );
        var level = new LevelRecord(
            "/Game/Cities/Woodhurst/Woodhurst",
            [],
            [
                new ActorRecord(
                    "SeasonalVendor",
                    vendor.Path,
                    Properties("""{"Tags":["Halloween Decor"]}""")
                ),
            ]
        );
        var context = Context([stock, vendor], levels: [level], dialogues: [dialogue]);
        var source = Assert
            .Single(
                customCurrency
                    ? new CurrencyShopMechanism().FindSources(context)
                    : new ShopMechanism().FindSources(context)
            )
            .Source;
        var condition = Assert.Single(source.Conditions);
        Assert.Equal(ConditionKind.CalendarEvent, condition.Kind);
        Assert.Equal("Hallowed Eve", condition.Entity!.Name);
        Assert.Equal(EntityKind.CalendarEvent, condition.Entity.Kind);
        Assert.Null(condition.Entity.Key);
        Assert.Null(condition.Entity.Slug);
        Assert.Contains("Truill", condition.Label);
        Assert.Contains("October", condition.Label);
    }

    [Theory]
    [InlineData("InternalCurrencyCounter", true)]
    [InlineData("MissingCounter", false)]
    [InlineData(null, false)]
    public void CurrencyPricesAreNotQuantitiesAndEventDefaultsAreMerged(
        string? achievement,
        bool named
    )
    {
        var stock = Item("Traded");
        var currency = Item("Token");
        var vendor = new ClassRecord(
            "/Game/Invented/Trader.Trader_C",
            [],
            Properties(
                """{"Full Name":{"$text":"Trader"},"Dialogue":{"$ref":"/Game/Invented/Exchange.Exchange"}}"""
            )
        );
        var eventClass = new ClassRecord(
            "/Game/Invented/OpenCustomCurrencyShop.OpenCustomCurrencyShop_C",
            [],
            Properties(
                $$$"""{"Currency Item Type":{"$ref":"{{{currency.Path}}}"},"Currency Tracked Via Achievements?":true,"Currency Achievement Name":"InternalCurrencyCounter","Shop Contents (Items)":{"$map":[[{"$ref":"{{{stock.Path}}}"},8],[null,4]]}}"""
            )
        );
        eventClass.Properties["Currency Achievement Name"] = achievement;
        var evt = new InnerObjectRecord(
            "/Game/Invented/Exchange.Exchange:Open",
            eventClass.Path,
            new JsonObject()
        );
        var dialogue = new AssetRecord(
            "/Game/Invented/Exchange.Exchange",
            "Dialogue",
            Properties(
                """{"Data":[{"Events":[{"$ref":"/Game/Invented/Exchange.Exchange:Open"}]}]}"""
            ),
            [evt]
        );
        var context = Context(
            [stock, currency, vendor, eventClass],
            tables:
            [
                Table(
                    "AllAchievements_DataTable",
                    new TableRow(
                        "UnrelatedAchievement",
                        Properties("""{"LocalizableDisplayName":{"$text":"Unrelated title"}}""")
                    ),
                    new TableRow(
                        "CurrencyAchievement",
                        Properties(
                            """{"ID":"InternalCurrencyCounter","LocalizableDisplayName":{"$text":"Earned tokens"}}"""
                        )
                    )
                ),
            ],
            levels:
            [
                new LevelRecord(
                    "/Game/Invented/Market",
                    [],
                    [new ActorRecord("Trader1", vendor.Path, new JsonObject())]
                ),
            ],
            dialogues: [dialogue]
        );
        var found = Assert.Single(new CurrencyShopMechanism().FindSources(context));
        Assert.Equal(stock.Path, found.Key);
        Assert.Equal(8, found.Source.Price!.Amount);
        Assert.Equal("Token", found.Source.Price.Currency!.Name);
        Assert.Equal(new Amount(1, 1), found.Source.Amount);
        Assert.Empty(found.Source.Inputs);
        Assert.Equal(named, found.Source.Notes.Any(note => note.Contains("Earned tokens")));
        Assert.Equal(!named, found.Source.Notes.Any(note => note.Contains("unknown")));
        Assert.DoesNotContain(found.Source.Notes, note =>
            note.Contains("InternalCurrencyCounter")
            || note.Contains("MissingCounter")
            || note.Contains("Unrelated title")
        );
        evt.Properties["Default Lionsmane Content?"] = true;
        Assert.Empty(new CurrencyShopMechanism().FindSources(context));
    }

    private static AssetRecord ShopTalk(string reply = "OPENdialogueSHOP") =>
        new(
            "/Game/Invented/ShopTalk.ShopTalk",
            "Dialogue",
            Properties("""{"Data":[{"id":0,"Events":[{"$ref":"Open"}]}]}"""),
            [new InnerObjectRecord("Open", $"/Game/{reply}.{reply}_C", new JsonObject())]
        );

    [Theory]
    [InlineData("OPENdialogueSHOP", 1)]
    [InlineData("OPENdialogueSHOP_New", 0)]
    [InlineData("EndConversationEvent", 0)]
    public void OnlyTheOlderShopReplySellsTheListOnTheFigure(string reply, int sold)
    {
        var item = Item("Goods");
        var vendor = new ClassRecord(
            "/Game/Invented/Keeper.Keeper_C",
            [],
            Properties(
                $$"""{"Dialogue":{"$ref":"/Game/Invented/ShopTalk.ShopTalk"},"Shop Contents":[{"$ref":"{{item.Path}}"}]}"""
            )
        );
        var level = new LevelRecord(
            "/Game/Invented/Village",
            [],
            [new ActorRecord("Keeper", vendor.Path, new JsonObject())]
        );
        Assert.Equal(
            sold,
            new ShopMechanism()
                .FindSources(Context([item, vendor], levels: [level], dialogues: [ShopTalk(reply)]))
                .Count()
        );
    }

    [Fact]
    public void DirectStockMergesPlacedOverridesAndKeepsPlainArraysUnweighted()
    {
        var item = Item("Goods");
        var vendor = new ClassRecord(
            "/Game/Invented/Keeper.Keeper_C",
            [],
            Properties(
                $$$"""{"Full Name":{"$text":"Keeper"},"Dialogue":{"$ref":"/Game/Invented/ShopTalk.ShopTalk"},"Shop Contents":[{"ItemClass":{"$ref":"{{{item.Path}}}"}}]}"""
            )
        );
        var context = Context(
            [item, vendor],
            levels:
            [
                new LevelRecord(
                    "/Game/Invented/Village",
                    [],
                    [
                        new ActorRecord("Inherited", vendor.Path, new JsonObject()),
                        new ActorRecord(
                            "Empty",
                            vendor.Path,
                            Properties("""{"Shop Contents":[]}""")
                        ),
                    ]
                ),
            ],
            dialogues: [ShopTalk()]
        );
        var found = Assert.Single(new ShopMechanism().FindSources(context));
        Assert.Equal(item.Path, found.Key);
        Assert.Equal("Keeper", found.Source.Name);
    }

    [Theory]
    [InlineData("/Game/AdvancedLocomotionV3/Elderglen_Improved", true)]
    [InlineData("/Game/Cities/Woodhurst/WoodhurstUnderground", false)]
    [InlineData("/Game/Overworld/OpenWorldAreas/Cortona", false)]
    public void MerchantPricesTradeByTheRespectOfTheirCity(string level, bool respect)
    {
        var item = Item("Goods");
        var vendor = new ClassRecord(
            "/Game/Invented/Keeper.Keeper_C",
            [],
            Properties(
                $$$"""{"Full Name":{"$text":"Keeper"},"Dialogue":{"$ref":"/Game/Invented/ShopTalk.ShopTalk"},"Shop Contents":[{"ItemClass":{"$ref":"{{{item.Path}}}"}}]}"""
            )
        );
        var context = Context(
            [item, vendor],
            levels:
            [
                new LevelRecord(
                    level,
                    [],
                    [new ActorRecord("Keeper", vendor.Path, new JsonObject())]
                ),
            ],
            dialogues: [ShopTalk()]
        );

        var price = Assert.Single(new ShopMechanism().FindSources(context)).Source.Price!;

        Assert.Equal((17, PriceRule.Trading), (price.Amount, price.Rule));
        Assert.Equal(respect ? level : null, price.City?.Key);
    }

    [Theory]
    [InlineData("WizardTower_Finished", "Wizard Tower")]
    [InlineData("Fletcher_Finished", "Fletcher")]
    [InlineData("Residence_02", "Residence")]
    public void ConstructedSettlementStockLiesInThePlayersSettlementAndDropsUnnamedItems(
        string buildingClass,
        string name
    )
    {
        var item = Item("Wand");
        var unnamed = Item("Bracers", defaultsNameClass: false);
        var building = new ClassRecord(
            $"/Game/Invented/Construction_Buildings/Buildings_Finished/{buildingClass}.{buildingClass}_C",
            [],
            Properties(
                $$"""{"Vendor Contents":[{"$ref":"{{item.Path}}"},{"$ref":"{{unnamed.Path}}"}]}"""
            )
        );
        // The shopkeeper never offers an item whose default item info names no class.
        var found = Assert.Single(
            new ShopMechanism().FindSources(Context([item, unnamed, building]))
        );
        Assert.Equal(item.Path, found.Key);
        Assert.Equal(name, found.Source.Name);
        Assert.Equal(new Amount(1, 1), found.Source.Amount);
        Assert.Equal(
            (17, PriceRule.Trading, null),
            (found.Source.Price!.Amount, found.Source.Price.Rule, found.Source.Price.City)
        );
        // The building stands in the player's settlement, which no level holds.
        Assert.Empty(found.Source.Places);
        Assert.True(found.Source.Settlement);
        var condition = Assert.Single(found.Source.Conditions);
        Assert.Equal(ConditionKind.Building, condition.Kind);
        Assert.Equal(building.Path, condition.Entity!.Key);
    }

    [Theory]
    [InlineData("WeaponParts::NewEnumerator17")]
    [InlineData("WeaponParts::NewEnumerator18")]
    [InlineData("WeaponParts::NewEnumerator19")]
    public void MagicalComponentsUseFocusCraftingSkill(string part)
    {
        var item = Item("ArcanePart");
        var context = Context(
            [item],
            [
                Table(
                    "ItemRecipes",
                    new TableRow(
                        "Shared",
                        Properties(
                            """{"CraftAmount":1,"CraftingType":{"$enum":"CraftingTypes::NewEnumerator0"}}"""
                        )
                    )
                ),
                Table(
                    "WeaponComponentTable",
                    new TableRow(
                        "Shared",
                        Properties(
                            $$$"""{"Class":{"$ref":"{{{item.Path}}}"},"WeaponsmithingLevelRequired":15,"Part":{"$enum":"{{{part}}}"}}"""
                        )
                    )
                ),
            ]
        );
        var source = Assert.Single(new CraftingMechanism().FindSources(context)).Source;
        Assert.Contains(source.Conditions, condition =>
            condition.Kind == ConditionKind.ProficiencyLevel
            && condition.Value == 15
            && condition.Label == "Requires Focus Crafting level 15"
        );
        Assert.DoesNotContain(source.Notes, note => note.Contains("NewEnumerator"));
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(true, false)]
    [InlineData(false, false)]
    public void DialogueGrantsKeepAmountsAndOnlyQuoteRecordedText(bool linked, bool player)
    {
        var item = Item("Gift");
        var vendor = new ClassRecord(
            "/Game/Invented/Speaker.Speaker_C",
            [],
            Properties(
                """{"Full Name":{"$text":"Speaker"},"Dialogue":{"$ref":"/Game/Invented/Talk.Talk"}}"""
            )
        );
        var grant = new InnerObjectRecord(
            "/Game/Invented/Talk.Talk:Gift",
            "/Game/Invented/AddItemDialogue.AddItemDialogue_C",
            Properties($$"""{"Item To Add":{"$ref":"{{item.Path}}"},"Amount to Give":3}""")
        );
        var secondGrant = grant with { Path = "/Game/Invented/Talk.Talk:SecondGift" };
        var money = new InnerObjectRecord(
            "/Game/Invented/Talk.Talk:Money",
            "/Game/Invented/PlayerHasEnoughMoney.PlayerHasEnoughMoney_C",
            Properties("""{"Required Money":5}""")
        );
        var node = Properties(
            """{"Text":{"$text":"Take this gift."},"Conditions":[{"$ref":"/Game/Invented/Talk.Talk:Money"}]}"""
        );
        node["isPlayer"] = player;
        node["Events"] = linked
            ? JsonNode.Parse(
                """[{"$ref":"/Game/Invented/Talk.Talk:Gift"},{"$ref":"/Game/Invented/Talk.Talk:Gift"},{"$ref":"/Game/Invented/Talk.Talk:SecondGift"}]"""
            )
            : new JsonArray();
        var dialogue = new AssetRecord(
            "/Game/Invented/Talk.Talk",
            "Dialogue",
            new JsonObject { ["Data"] = new JsonArray(node) },
            [grant, secondGrant, money]
        );
        var context = Context(
            [item, vendor],
            levels:
            [
                new LevelRecord(
                    "/Game/Invented/Village",
                    [],
                    [new ActorRecord("Speaker", vendor.Path, new JsonObject())]
                ),
            ],
            dialogues: [dialogue]
        );
        var sources = new DialogueGrantMechanism().FindSources(context).ToArray();
        Assert.Equal(2, sources.Length);
        Assert.Single(CatalogContext.MergeSources(sources, context.ExcludedLevels));
        Assert.All(sources, source =>
            Assert.DoesNotContain(source.Source.Notes, note =>
                note.Contains("times") || note.Contains("lines")
            )
        );
        var found = sources[0];
        Assert.Equal(item.Path, found.Key);
        Assert.Equal(SourceKind.Dialogue, found.Source.Kind);
        Assert.Equal(linked ? new Amount(9, 9) : new Amount(3, 3), found.Source.Amount);
        Assert.Equal("Speaker", found.Source.Name);
        Assert.Equal("/Game/Invented/Village", Assert.Single(found.Source.Places).Key);
        Assert.Null(found.Source.Price);
        Assert.Empty(found.Source.Inputs);
        Assert.DoesNotContain(found.Source.Notes, note =>
            note.Contains("/Game/") || note.Contains(":Gift")
        );
        Assert.Equal(linked ? [new Quote("Take this gift.", player)] : [], found.Source.Quotes);
        Assert.Equal(
            linked,
            found.Source.Conditions.Any(condition =>
                condition.Kind == ConditionKind.GameState
                && condition.Value == 5
                && condition.Label.Contains("gold")
            )
        );
    }
}
