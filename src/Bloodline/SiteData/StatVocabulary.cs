using System.Globalization;

namespace Bloodline.SiteData;

/// <summary>
/// The one place that names item stats for readers. Tooltip labels follow the game's own item tooltip.
/// </summary>
internal static class StatVocabulary
{
    private sealed record Term(string Label, string? TooltipLabel = null, string? Unit = null);

    private static readonly Dictionary<Stat, Term> Terms = new()
    {
        [Stat.Value] = new("Value", Unit: "gold"),
        [Stat.Payout] = new("Pays out"),
        [Stat.Category] = new("Category"),
        [Stat.DamageContribution] = new("Damage contribution"),
        [Stat.SpeedContribution] = new("Speed contribution"),
        [Stat.Damage] = new("Damage", "Damage"),
        [Stat.ProjectileDamage] = new("Projectile damage"),
        [Stat.BodyHitDamage] = new("Damage", "Damage"),
        [Stat.HeadHitDamage] = new("Headshot"),
        [Stat.ProjectilesPerShot] = new("Projectiles per Shot"),
        [Stat.ChargedBodyHitDamage] = new("Fully charged by aiming", Unit: "on the body"),
        [Stat.BlockStaminaCost] = new("Other Blocks", Unit: "% of incoming damage in stamina"),
        [Stat.ExtraFullBlocks] = new("Blocks Without Stamina"),
        [Stat.ShieldChargeDamage] = new("Shield Charge Damage", Unit: "per contact"),
        [Stat.Speed] = new("Speed", "Speed"),
        [Stat.DamageType] = new("Damage type"),
        [Stat.MagazineSize] = new("Magazine size"),
        [Stat.WeaponBehavior] = new("Weapon behavior"),
        [Stat.ArmorType] = new("Armor type", "Type"),
        [Stat.ArmorRating] = new("Armor rating", "Armor"),
        [Stat.Effects] = new("Effects"),
        [Stat.Effect] = new("Effect"),
        [Stat.RestorationAmount] = new("Restoration amount", "Heals"),
        [Stat.ChoppedEffect] = new("Chopped effect"),
        [Stat.CooledEffect] = new("Cooled effect"),
        [Stat.GroundEffect] = new("Ground effect"),
        [Stat.HeatedEffect] = new("Heated effect"),
        // Skill labels follow the game's skill tooltip, such as "Cooldown: 2 seconds" and "Mana Cost: 15".
        [Stat.BaseDamage] = new("Base Damage", "Base Damage"),
        [Stat.Cooldown] = new("Cooldown", "Cooldown", "seconds"),
        [Stat.ManaCost] = new("Mana Cost", "Mana Cost"),
        [Stat.StaminaCost] = new("Stamina Cost", "Stamina Cost"),
    };

    /// <summary>Why a value is unknown when the game files lack it.</summary>
    public const string NotInFiles = "The game files do not include this.";

    /// <summary>Why a value is unknown when the game computes it in code the catalog does not evaluate.</summary>
    public const string ComputedInPlay = "The game calculates this while you play.";

    /// <summary>A fact whose value the game files do not determine, for the reason given.</summary>
    public static Fact Unknown(Stat stat, string reason, string? label = null) =>
        Make(stat, null, null, null, label, reason);

    /// <summary>A number, or an unknown value for the reason given, or <see cref="NotInFiles"/> without one.</summary>
    public static Fact Number(
        Stat stat,
        double? value,
        string? unknown = null,
        string? label = null
    ) => Make(stat, value, null, null, label, unknown);

    public static Fact Text(Stat stat, string? value) => Make(stat, null, value, null);

    public static Fact Effect(Stat stat, Effect? value, string? label = null) =>
        Make(stat, null, null, value, label);

    private static Fact Make(
        Stat stat,
        double? number,
        string? text,
        Effect? effect,
        string? label = null,
        string? unknown = null
    )
    {
        var term = Terms[stat];
        return new Fact(stat, label ?? term.Label, number, text, effect)
        {
            TooltipLabel = term.TooltipLabel,
            Unit = term.Unit,
            Unknown =
                number is null && text is null && effect is null ? unknown ?? NotInFiles : null,
        };
    }

    /// <summary>
    /// The value in invariant form for version labels and coverage details, or null when it is unknown.
    /// </summary>
    public static string? Display(Fact fact) =>
        fact.Number?.ToString("G", CultureInfo.InvariantCulture)
        ?? fact.Text
        ?? (
            fact.Effect is { } effect
                ? effect.Name
                    + (
                        effect.Power is { } power
                            ? " " + power.ToString("G", CultureInfo.InvariantCulture)
                            : ""
                    )
                    + (
                        effect.Seconds == 0
                            ? ""
                            : " for "
                                + effect.Seconds.ToString("G", CultureInfo.InvariantCulture)
                                + " s"
                    )
                : null
        );
}
