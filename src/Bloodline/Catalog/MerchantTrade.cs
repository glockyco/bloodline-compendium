namespace Bloodline.Catalog;

/// <summary>What the trading window and the ways to collect money do with particular item classes.</summary>
internal static class MerchantTrade
{
    private const string Items = "/Game/BloodlinesAlpha/Interactables/";

    // The window leaves out these classes themselves when it lists what the player can sell. Classes made from them
    // are listed.
    private static readonly HashSet<string> Refused = new(StringComparer.OrdinalIgnoreCase)
    {
        "CustomArm_Armor_Base_C",
        "Base_Custom_Leg_Armor_C",
        "CustomShoulderArmor_C",
        "Custom_Foot_Armor_Base_C",
        "CustomArmor_Torso_Base_C",
        "CustomArmor_Base_Head_C",
        "PotionBase_C",
    };

    public static bool Buys(string item) => !Refused.Contains(item.Split('.')[^1]);

    /// <summary>What collecting a money item gives, observed for each way with gold-payout and loot-window-payout.</summary>
    public static string? Payout(string item) =>
        item switch
        {
            Items + "BagOfGold100gp.BagOfGold100gp_C" =>
                "100 gold from containers, harvests and loose loot. A bag you pickpocket or find in a fixed spot goes into your pack, and you can only sell it.",
            Items + "GoldCoin.GoldCoin_C" =>
                "1 gold from containers and loose loot. A coin that drops to the ground or lies in a fixed spot goes into your pack, and you can only sell it.",
            _ => null,
        };

    /// <summary>Fails the catalog when an update changes the functions these rules were read from.</summary>
    public static void CheckReadings(CatalogContext context)
    {
        foreach (
            var (citation, fingerprint) in new[]
            {
                (
                    "/Game/fantasy_gui_4/widgets/sample_windows/Window_Trading_Shop:ExecuteUbergraph_Window_Trading_Shop",
                    "f7ca185e4b20"
                ),
                (Items + "LootWindow:ExecuteUbergraph_LootWindow", "dbb0a026fc1b"),
                (
                    Items + "TagBasedInteractionObject:ExecuteUbergraph_TagBasedInteractionObject",
                    "2c3d024723fa"
                ),
            }
        )
            ReadFunction.Find(context, citation, fingerprint, nameof(MerchantTrade));
    }
}
