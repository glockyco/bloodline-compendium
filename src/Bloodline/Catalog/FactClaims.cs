using Bloodline.Code;
using Bloodline.Extraction;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal enum ClaimType
{
    Extracted,
    Formula,
    Observed,
    Unknown,
}

internal sealed record CodeCitation(string Function, string Fingerprint);

/// <summary>
/// What a published fact rests on, for the entity of <see cref="Kind"/> with <see cref="Key"/>: the record fields it
/// reads and the game functions that consume them, so <c>compare</c> lists the facts to review when a function changes.
/// </summary>
internal sealed record FactClaim(
    EntityKind Kind,
    string Key,
    string Fact,
    ClaimType Type,
    long Build,
    IReadOnlyList<string> Inputs,
    IReadOnlyList<CodeCitation> Citations
);

internal sealed record ClaimReport(long Build, IReadOnlyList<FactClaim> Facts);

internal static class ClaimCitations
{
    public static IReadOnlyList<CodeCitation> Resolve(
        string fact,
        IEnumerable<string> citations,
        CodeIndex index
    ) =>
        Resolve(
            fact,
            citations,
            index.Functions.ToDictionary(function => function.Citation, StringComparer.Ordinal)
        );

    public static IReadOnlyList<CodeCitation> Resolve(
        string fact,
        IEnumerable<string> citations,
        IReadOnlyDictionary<string, CodeFunction> functions
    )
    {
        return citations
            .Distinct(StringComparer.Ordinal)
            .Order(StringComparer.Ordinal)
            .Select(citation =>
            {
                if (!functions.TryGetValue(citation, out var function))
                    throw new InvalidDataException(
                        $"Fact {fact} cites missing function {citation}."
                    );
                if (function.ParseStatus != CodeParseStatus.Complete)
                    throw new InvalidDataException(
                        $"Fact {fact} cites partly parsed function {citation}: {string.Join(", ", function.Errors)}."
                    );
                return new CodeCitation(citation, function.Fingerprint);
            })
            .ToArray();
    }
}

internal sealed class FactClaims(CodeIndex? code, long build)
{
    private readonly List<FactClaim> claims = [];
    private readonly Dictionary<string, IReadOnlyList<CodeCitation>> evidence = new(
        StringComparer.Ordinal
    );
    private readonly IReadOnlyDictionary<string, CodeFunction> functions = (
        code?.Functions ?? []
    ).ToDictionary(function => function.Citation, StringComparer.Ordinal);
    public IReadOnlyList<FactClaim> Claims => claims;

    /// <summary>
    /// Records a fact that the cited functions read from <paramref name="inputs"/>, or an unknown fact without
    /// citations.
    /// </summary>
    public void Record(
        EntityKind kind,
        string key,
        string fact,
        bool known,
        IReadOnlyList<string> inputs,
        IEnumerable<string> citations
    ) =>
        claims.Add(
            new FactClaim(
                kind,
                key,
                fact,
                known ? ClaimType.Extracted : ClaimType.Unknown,
                build,
                inputs,
                code is null || !known
                    ? []
                    : ClaimCitations.Resolve(key + ":" + fact, citations, functions)
            )
        );

    public void RecordOnHit(
        string item,
        IEnumerable<string> inputs,
        IEnumerable<string> citations
    ) =>
        claims.Add(
            new FactClaim(
                EntityKind.Item,
                item,
                "On-Hit Effects",
                ClaimType.Formula,
                build,
                inputs.ToArray(),
                code is null
                    ? []
                    : ClaimCitations.Resolve(item + ":On-Hit Effects", citations, functions)
            )
        );

    public void Record(
        string item,
        ItemPage page,
        CodeFunction? projectileFunction = null,
        bool projectileDamage = false
    )
    {
        Add("Name", page.Name, ["ItemInfo.ItemName"]);
        Add("Description", page.Description, ["ItemInfo.Description"]);
        var categoryInputs =
            page.Category.Name == ItemCategories.WeaponPart.Name
                ? new[] { "WeaponComponentTable.Class" }
            : page.Category.Name == ItemCategories.Currency.Name ? ["Class"]
            : ["ItemInfo.ItemType"];
        if (!page.Facts.Any(fact => fact.Stat == Stat.Category))
            Add(
                "Category",
                page.Category.Name == "Unknown" ? null : page.Category.Name,
                categoryInputs
            );
        Add(
            "Type",
            page.Type == "Unknown" ? null : page.Type,
            page.Category.Name switch
            {
                "Weapon" =>
                [
                    "ItemInfo.WeaponType",
                    "ItemInfo.SpecificItemType",
                    "Weapon Class",
                    "Class",
                    "ItemInfo.ItemName",
                ],
                "Armor" => ["ItemInfo.ItemSlot"],
                "Weapon Part" => ["WeaponComponentTable.Part"],
                _ => categoryInputs,
            }
        );
        foreach (var fact in page.Facts)
        {
            if (fact.Stat == Stat.ShieldChargeDamage)
            {
                claims.Add(
                    new FactClaim(
                        EntityKind.Item,
                        item,
                        fact.Label,
                        ClaimType.Extracted,
                        build,
                        ["ItemInfo.Damage"],
                        code is null
                            ? []
                            : ClaimCitations.Resolve(
                                item + ":" + fact.Label,
                                [
                                    item.Split('.')[0]
                                        + ":BndEvt__HitBox_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature",
                                    "/Game/UltimateSkillSystem/SkillSystemSkill/ShieldCharge:OnStartCasting",
                                    "/Game/Animations/FirstPersonCharacterBP_Modular1:AnimNotify_Shield Charge",
                                    "/Game/Animations/FirstPersonCharacterBP_Modular1:AnimNotify_End Shield Charge",
                                ],
                                functions
                            )
                    )
                );
                continue;
            }
            if (fact.Stat is Stat.BlockStaminaCost or Stat.ExtraFullBlocks)
            {
                var citation =
                    fact.Stat == Stat.BlockStaminaCost
                        ? "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2:Block Attack"
                        : "/Game/Widgets/AbsoluteBlockWidget:Check if player has a shield equipped";
                claims.Add(
                    new FactClaim(
                        EntityKind.Item,
                        item,
                        fact.Label,
                        ClaimType.Formula,
                        build,
                        fact.Stat == Stat.BlockStaminaCost
                            ?
                            [
                                "Block Attack.Damage",
                                "ShieldEquipped",
                                "Current Absolute Block Shields",
                            ]
                            : ["HeavyItem", "Maximum Absolute Block Shields"],
                        code is null
                            ? []
                            : ClaimCitations.Resolve(item + ":" + fact.Label, [citation], functions)
                    )
                );
                continue;
            }
            if (
                fact.Stat
                is Stat.BodyHitDamage
                    or Stat.HeadHitDamage
                    or Stat.ProjectilesPerShot
                    or Stat.ChargedBodyHitDamage
            )
            {
                var citations = new List<CodeCitation>();
                if (projectileFunction is { ParseStatus: CodeParseStatus.Complete })
                    citations.Add(new(projectileFunction.Citation, projectileFunction.Fingerprint));
                citations.AddRange(
                    functions
                        .Values.Where(function =>
                            function.ParseStatus == CodeParseStatus.Complete
                            && (
                                function.Package.EndsWith(
                                    "/FirstPersonCharacter2",
                                    StringComparison.Ordinal
                                )
                                    && function.Name
                                        is "Ready and fire bow"
                                            or "Calculate Random Shotgun Projectiles"
                                            or "InpActEvt_IA_Attack_K2Node_EnhancedInputActionEvent_17"
                                            or "InpActEvt_IA_Attack_K2Node_EnhancedInputActionEvent_27"
                                || function.Package.EndsWith(
                                    "/FirstPersonCharacterBP_Modular1",
                                    StringComparison.Ordinal
                                )
                                    && function.Name == "AnimNotify_Spawn Arrow"
                                || function.Package.EndsWith(
                                    "/Goblin_Base",
                                    StringComparison.Ordinal
                                )
                                    && function.Name == "Damage From Player Arrow"
                            )
                        )
                        .Select(function => new CodeCitation(
                            function.Citation,
                            function.Fingerprint
                        ))
                );
                claims.Add(
                    new FactClaim(
                        EntityKind.Item,
                        item,
                        fact.Label,
                        fact.Number is null ? ClaimType.Unknown : ClaimType.Formula,
                        build,
                        [
                            "WeaponInfo.Damage",
                            "WeaponInfo.Range",
                            "ItemInfo.Damage",
                            "Normal attack.SpawnedProjectile.Damage",
                        ],
                        citations
                    )
                );
                continue;
            }
            if (fact.Stat == Stat.ProjectileDamage || fact.Stat == Stat.Damage && projectileDamage)
            {
                claims.Add(
                    new FactClaim(
                        EntityKind.Item,
                        item,
                        fact.Label,
                        fact.Number is null ? ClaimType.Unknown : ClaimType.Extracted,
                        build,
                        ["Normal attack.SpawnedProjectile.Damage"],
                        projectileFunction?.ParseStatus == CodeParseStatus.Complete
                            ?
                            [
                                new CodeCitation(
                                    projectileFunction.Citation,
                                    projectileFunction.Fingerprint
                                ),
                            ]
                            : []
                    )
                );
                continue;
            }
            var inputs = Inputs(fact, page.Category.Name);
            Add(fact.Label, StatVocabulary.Display(fact), inputs);
        }

        void Add(string fact, string? value, string[] inputs)
        {
            var known = value is not null;
            var key = string.Join("|", inputs);
            if (!evidence.TryGetValue(key, out var citations))
            {
                citations = code is null
                    ? []
                    : ClaimCitations.Resolve(
                        item + ":" + fact,
                        inputs.SelectMany(input =>
                            code.References.Where(reference => Matches(reference.Target, input))
                                .SelectMany(reference => reference.Readers)
                                .Where(citation => Consumer(input, citation))
                        ),
                        functions
                    );
                evidence[key] = citations;
            }
            if (
                known
                && code is not null
                && citations.Count == 0
                && inputs.Any(input =>
                    input
                        is "WeaponInfo.Damage"
                            or "ArmorDataTable.ArmorValue"
                            or "FoodEffectDataTable.FoodEffects"
                    || input.StartsWith("WeaponComponentTable.", StringComparison.Ordinal)
                )
            )
                throw new InvalidDataException(
                    $"Fact {item}:{fact} has no consuming function for {string.Join(", ", inputs)}."
                );
            claims.Add(
                new FactClaim(
                    EntityKind.Item,
                    item,
                    fact,
                    !known ? ClaimType.Unknown
                        : fact == "Weapon behavior" ? ClaimType.Observed
                        : ClaimType.Extracted,
                    build,
                    inputs,
                    citations
                )
            );
        }
    }

    private static bool Matches(CodeTarget target, string input)
    {
        var parts = input.Split('.', 2);
        if (parts.Length != 2)
            return false;
        var owner = target.Path.Split(':')[0].Split('/')[^1].Split('.')[0];
        if (target.Kind == CodeTargetKind.DataTable)
            return owner == parts[0];
        if (
            target.Kind is not (CodeTargetKind.StructField or CodeTargetKind.Property)
            || !target.Path.Contains(':')
        )
            return false;
        var field = FieldNames.StripSuffix(target.Path.Split(':')[^1].Split('.')[0]);
        var type = parts[0] switch
        {
            "ItemInfo" => "F_ItemInfoo",
            "WeaponInfo" => "F_WeaponINfo",
            _ => parts[0],
        };
        return owner == type && field == parts[1];
    }

    private static bool Consumer(string input, string citation)
    {
        var package = citation.Split(':')[0];
        var player =
            package == "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2";
        var tooltip =
            package
            is "/Game/BloodlinesAlpha/UI/Inventory/UI_InventoryItem_2"
                or "/Game/BloodlinesAlpha/UI/CharacterSheet/UI_EquipmentSlot"
                or "/Game/fantasy_gui_4/widgets/sample_windows/Trader_Inventory_Item";
        var stats =
            package == "/Game/BloodlinesAlpha/UI/CharacterSheet/PlayerPassiveLevelStatComponent";
        // Cite the shared player and item consumers, not every skill that copies their fields.
        return input.Split('.')[0] switch
        {
            "ItemInfo" => tooltip || player || input == "ItemInfo.Damage" && stats,
            "WeaponInfo" => player
                || package == "/Game/BloodlinesAlpha/Interactables/Weapons/BP_BaseWeapon"
                || input == "WeaponInfo.DamageType"
                    && package == "/Game/Animations/FirstPersonCharacterBP_Modular1",
            "ArmorDataTable" => stats,
            "FoodEffectDataTable" => package
                == "/Game/BloodlinesAlpha/UI/CharacterSheet/FoodManager",
            "PotionInfo" => tooltip
                || player
                || package == "/Game/BloodlinesAlpha/UI/CharacterSheet/FoodManager",
            "PotionEffectTranslatorTable" => package
                == "/Game/BloodlinesAlpha/UI/Inventory/Potioncrafting_Ingredient_Slot",
            "AllIngredientEffects" => package
                == "/Game/BloodlinesAlpha/UI/Inventory/Potioncrafting_Ingredient_Slot",
            "WeaponComponentTable" => package == "/Game/BloodlinesAlpha/Crafting",
            _ => false,
        };
    }

    private static string[] Inputs(Fact fact, string category) =>
        fact.Stat switch
        {
            Stat.Effects or Stat.Effect or Stat.RestorationAmount when category == "Food" =>
            [
                "FoodEffectDataTable.FoodEffects",
            ],
            Stat.Value => ["ItemInfo.ItemValue"],
            Stat.Payout => ["Class"],
            Stat.Category => ["ItemInfo.ItemType"],
            Stat.DamageContribution => ["WeaponComponentTable.Damage"],
            Stat.SpeedContribution => ["WeaponComponentTable.Speed"],
            Stat.Damage => ["WeaponInfo.Damage"],
            Stat.Speed => ["ItemInfo.Speed"],
            Stat.DamageType => ["WeaponInfo.DamageType"],
            Stat.MagazineSize => ["WeaponInfo.MagazineSize"],
            Stat.WeaponBehavior => ["artifacts/design/game/task-10-8.md"],
            Stat.ArmorType => ["ArmorDataTable.ArmorClass"],
            Stat.ArmorRating => ["ArmorDataTable.ArmorValue", "ItemInfo.Damage"],
            Stat.Effects => ["PotionInfo.Effect1Power"],
            Stat.Effect =>
            [
                "PotionInfo.Effect" + fact.Label.Split(' ')[^1] + "Power",
                "PotionInfo.DurationofEffect" + fact.Label.Split(' ')[^1],
                "PotionEffectTranslatorTable.EffectInt",
            ],
            Stat.ChoppedEffect => ["AllIngredientEffects.ChoppedEffect"],
            Stat.CooledEffect => ["AllIngredientEffects.CooledEffect"],
            Stat.GroundEffect => ["AllIngredientEffects.GroundEffect"],
            Stat.HeatedEffect => ["AllIngredientEffects.HeatedEffect"],
            _ => throw new InvalidOperationException("No claim inputs for " + fact.Stat),
        };
}
