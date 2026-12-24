using System.Text.Json.Nodes;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal sealed class CreatureFightReader
{
    private const string Blueprints = "/Game/AIBehaviorToolkit/Blueprints/";
    private const string Manager = Blueprints + "EnemyLevelManager";
    private const string Creature = Blueprints + "Goblin_Base";
    private const string BaseClass = Creature + ".Goblin_Base_C";
    private const string Behaviour = Blueprints + "BP_BehaviorComponent";
    private const string CritManager = "/Game/UltimateSkillSystem/EnemyCritSpotManager";
    private const string ArmorBar =
        "/Game/fantasy_gui_4/widgets/templates/progressbar/red/W_ProgressBar_RedWORKING";
    private const string SkillDirectory = "/Game/UltimateSkillSystem/SkillSystemSkill/";
    private const string Grimclaw = Blueprints + "GrimclawBurrower";
    private const string ArmoredTroll = Blueprints + "ArmoredHillTroll.ArmoredHillTroll_C";
    private const string TrollMesh =
        "/Game/PolygonFantasyRivals/Meshes/Characters/SK_BR_Character_Troll_01.SK_BR_Character_Troll_01";

    private static readonly string[] HumanoidMeshFolders =
    [
        "/Game/ModularCharacters/ModularParts/",
        "/Game/PolygonDungeons/Meshes/Characters/",
        "/Game/PolygonDungeonRealms/Meshes/Characters/",
        "/Game/DarkFantasy/PolygonDarkFantasy/Models/Characters/",
        "/Game/PolygonPirates/Meshes/Characters/People/",
        "/Game/Polygon_Fantasy_Kingdom/PolygonFantasyKingdom/Meshes/Chr/",
    ];

    private static readonly (
        string Package,
        string Name,
        string Fingerprint,
        double Limit,
        bool Inclusive
    )[] KnockdownMoves =
    [
        (SkillDirectory + "Kick_Skill", "Kick_Skill", "2086ef8aaacc", 125, false),
        (
            SkillDirectory + "Skill_DevistatingSmash",
            "Skill_DevistatingSmash",
            "2cbac2094859",
            75,
            true
        ),
        (
            "/Game/BloodlinesAlpha/Interactables/Armor/Feet/Foot_Armor_Booters",
            "Foot_Armor_Booters",
            "17426feb6f1b",
            35,
            true
        ),
    ];

    private static readonly (string, string) CreatureGraph = (
        Creature + ":ExecuteUbergraph_Goblin_Base",
        "32b59417cb15"
    );

    // The mounted attack task tests for these classes and takes the rider's Damage from a player within reach. The
    // mounted archer is not among them.
    private static readonly HashSet<string> Riders = new(StringComparer.OrdinalIgnoreCase)
    {
        Blueprints + "MountedGoblin_Boar.MountedGoblin_Boar_C",
        Blueprints + "MountedGoblin_Boar_Heavy.MountedGoblin_Boar_Heavy_C",
        Blueprints + "Mounted_Horseman_Bandit.Mounted_Horseman_Bandit_C",
        Blueprints + "Mounted_Raider.Mounted_Raider_C",
    };
    private const string HitboxTouch =
        "BndEvt__Box_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature";
    private static readonly (string, string) Death = (Creature + ":Die", "45b81233a9fd");
    private static readonly (string, string) Melee = (
        Creature + ":Damage From Player Melee",
        "e564f3a0bf8c"
    );

    // The two compiled draw maps at 1231 and 2846 agree. The duplicate -9 key is a single map entry.
    private static readonly IReadOnlyList<IReadOnlyList<int>> Weights =
    [
        new[] { -9, 10 },
        new[] { -8, 15 },
        new[] { -7, 20 },
        new[] { -6, 25 },
        new[] { -5, 30 },
        new[] { -4, 35 },
        new[] { -3, 40 },
        new[] { -2, 80 },
        new[] { -1, 90 },
        new[] { 0, 100 },
        new[] { 1, 50 },
        new[] { 2, 40 },
        new[] { 3, 30 },
        new[] { 4, 20 },
        new[] { 5, 15 },
        new[] { 6, 10 },
        new[] { 7, 5 },
        new[] { 8, 3 },
        new[] { 9, 2 },
        new[] { 10, 1 },
    ];

    // These stamina users switch on the physical block branch. The Arbalist does not catch arrows with it.
    private static readonly Dictionary<string, (string Class, string Fingerprint)> GuardClasses =
        new(StringComparer.OrdinalIgnoreCase)
        {
            [Blueprints + "Dwarven_Spearman.Dwarven_Spearman_C"] = (
                "Dwarven_Spearman",
                "372982b0b78c"
            ),
            [Blueprints + "Dwarven_Stonesplitter.Dwarven_Stonesplitter_C"] = (
                "Dwarven_Stonesplitter",
                "f1dc62ab7c09"
            ),
            [Blueprints + "Ironhide_Arbalist.Ironhide_Arbalist_C"] = (
                "Ironhide_Arbalist",
                "f8d6e2b6cff9"
            ),
            [Blueprints + "Ironhide_Berserker.Ironhide_Berserker_C"] = (
                "Ironhide_Berserker",
                "0c8893367365"
            ),
            [Blueprints + "Undead_CryptTarge.Undead_CryptTarge_C"] = (
                "Undead_CryptTarge",
                "08dd0ac85dc1"
            ),
            [Blueprints + "Undead_Lancer.Undead_Lancer_C"] = ("Undead_Lancer", "eda0c06acb88"),
        };

    // Classes that bind a flee event to the special attack manager's close range dispatcher at BeginPlay. The
    // crossbowman's and the arbalist's Flee event and the bowmen's and the pyromancer's Close Range Moves, which calls
    // Begin Flee, each play a timeline whose update calls ChangeBehavior with Flee. The Stitch Snitch's Close Range
    // Attack evades backwards and then asks its manager to flee to nearby friendlies, which seeks an ally within
    // 15000 units or flees when there is none. The manager broadcasts only when the class's own manager has a close
    // range attack with a chance above 0.
    private static readonly Dictionary<string, (string Class, string Fingerprint)> FleeClasses =
        new(StringComparer.OrdinalIgnoreCase)
        {
            [Blueprints + "BanditCrossbowman.BanditCrossbowman_C"] = (
                "BanditCrossbowman",
                "96b190241d54"
            ),
            [Blueprints + "Ironhide_Arbalist.Ironhide_Arbalist_C"] = (
                "Ironhide_Arbalist",
                "f8d6e2b6cff9"
            ),
            [Blueprints + "Bandit_Longbowman.Bandit_Longbowman_C"] = (
                "Bandit_Longbowman",
                "8a41fd95e269"
            ),
            [Blueprints + "Bandit_Shortbowman.Bandit_Shortbowman_C"] = (
                "Bandit_Shortbowman",
                "e8bcec23d4a9"
            ),
            [Blueprints + "Goblin_Bowman.Goblin_Bowman_C"] = ("Goblin_Bowman", "252a33a346f5"),
            [Blueprints + "Bandit_Pyromancer.Bandit_Pyromancer_C"] = (
                "Bandit_Pyromancer",
                "0de01ba0c002"
            ),
            [Blueprints + "Goblin_StitchSnitch.Goblin_StitchSnitch_C"] = (
                "Goblin_StitchSnitch",
                "52c54b8f73e5"
            ),
        };

    // The undead crossbowman binds its Flee event only in ReceiveActorBeginOverlap, so whether it ever runs away
    // depends on what overlaps it in play, which the code does not settle.
    private static readonly Dictionary<
        string,
        (string Class, string Fingerprint)
    > UnsettledFleeClasses = new(StringComparer.OrdinalIgnoreCase)
    {
        [Blueprints + "UndeadCrossbowman.UndeadCrossbowman_C"] = (
            "UndeadCrossbowman",
            "c8e22c4501f8"
        ),
    };

    // Spawned classes whose spawner can start them in Flee. A sitting bear that a ranged hit or general damage wakes
    // sets its ranged trigger and switches the Bear it spawns to Flee instead of melee attack.
    private static readonly Dictionary<
        string,
        (string Spawner, string Fingerprint)
    > SpawnerFleeClasses = new(StringComparer.OrdinalIgnoreCase)
    {
        [Blueprints + "Bear.Bear_C"] = ("Bear_Sitting", "04fc24317602"),
    };

    // The behaviour trees whose root runs the parkour service. The records hold no behaviour trees, so this list
    // comes from reading the tree assets.
    private static readonly HashSet<string> ParkourTrees = new(StringComparer.Ordinal)
    {
        "BT_GenericAI",
        "BT_MountedAI",
        "BT_PackAnimalAI",
    };

    private sealed class Rules(CreatureCode code)
    {
        public readonly bool Levels = code.Holds(
            (Manager + ":Initialize", "b789dddb62b3"),
            (Manager + ":Finalize Level", "9d11132b2524"),
            (Manager + ":ExecuteUbergraph_EnemyLevelManager", "f2aac1db9656"),
            (Manager + ":Set Stat Multiplier", "c2e996dea715"),
            (Creature + ":Add EXP", "17bc1e8a6f06"),
            Death
        );
        public readonly bool ArmorBar = code.Holds(
            (CreatureFightReader.ArmorBar + ":Get Armor Numbers", "bc5665ce7d29"),
            (
                CreatureFightReader.ArmorBar + ":ExecuteUbergraph_W_ProgressBar_RedWORKING",
                "99d12296922a"
            )
        );
        public readonly bool Armor = code.Holds(
            (Creature + ":Recieve Damage", "efcd07c850d5"),
            CreatureGraph
        );
        public readonly bool Block = code.Holds(Melee, CreatureGraph);

        // Every creature inherits one hitbox, Box. While it is on, touching a player who does not block takes the
        // creature's Damage. An animation switches it on directly or through Hitbox Enabled, which the tick applies.
        // The player's TakeDamage lets Total Armor remove that many percent and takes at least 1.
        public readonly bool Hitbox = code.Holds(
            (
                "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2:TakeDamage",
                "7f4476165959"
            ),
            (Creature + ":" + HitboxTouch, "87c13d6f9b06"),
            (Creature + ":ReceiveTick", "82a621aae347"),
            CreatureGraph
        );
        public readonly bool MountedHit = code.Holds(
            (
                Blueprints
                    + "BehaviorTree/Tasks/PerformMountedAttack:ExecuteUbergraph_PerformMountedAttack",
                "14e3accb3df3"
            )
        );
        public readonly bool GuardBlocks = code.Holds(
            Melee,
            (Creature + ":Block Player Attack", "2ff5f3fffbb0"),
            CreatureGraph
        );
        public readonly bool Stagger = code.Holds(
            (Creature + ":Stagger", "fb79543e3178"),
            CreatureGraph
        );
        public readonly bool Knockdown = code.Holds(
            CreatureGraph,
            (
                "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2:ExecuteUbergraph_FirstPersonCharacter2",
                "a70e1516bfd7"
            )
        );
        public readonly bool Dismember = code.Holds(
            (Creature + ":Decapitate", "95004baf7cdf"),
            CreatureGraph
        );
        public readonly bool Execute = code.Holds(
            (Creature + ":Execute", "27d0c4070e94"),
            CreatureGraph,
            (
                "/Game/BloodlinesAlpha/Interactables/Weapons/BP_BaseWeapon:ExecuteUbergraph_BP_BaseWeapon",
                "1e80b1166468"
            )
        );
        public readonly bool Disarm = code.Holds(
            (Creature + ":Parried", "bd522987ab3b"),
            CreatureGraph
        );
        public readonly bool Crit = code.Holds(
            (CritManager + ":Check Crit Spawn Chance", "4cabbfb8c535"),
            (CritManager + ":ExecuteUbergraph_EnemyCritSpotManager", "19242bb3cc5f")
        );
        public readonly bool Resist = code.Holds(
            (Creature + ":Calculate Damage After Resistances and Weaknesses", "0fbda04297df")
        );
        public readonly bool Notice = code.Holds(
            (Behaviour + ":CheckForDistanceTriggers", "220e6c3e04ec")
        );

        // A creature runs away whenever it enters the Flee behaviour: on a property route, on a distance or delay
        // rule of the behaviour it is in, which the distance service on the root of every behaviour tree checks and
        // ChangeBehavior arms, or from its own code.
        public readonly bool Flees = code.Holds(
            CreatureGraph,
            (Creature + ":Damage From Player Arrow", "27ed23f553dc"),
            ("/Game/BloodlinesAlpha/Weapons/Arrow:ExecuteUbergraph_Arrow", "0684cf3f2cd9"),
            (Behaviour + ":CheckForDistanceTriggers", "220e6c3e04ec"),
            (Behaviour + ":OnDelayTrigger", "8b973cf721dd"),
            (Behaviour + ":ChangeBehavior", "435071dbb340"),
            (Behaviour + ":SetDefaults", "0a26f4f0989a"),
            (
                Blueprints
                    + "BehaviorTree/Services/BTS_CheckDistance:ExecuteUbergraph_BTS_CheckDistance",
                "f7ddd59db8b5"
            )
        );

        // The parkour service climbs toward the target whenever its path is partial. It reads its blackboard key,
        // which every tree sets to BehaviorType, and continues on both branches, so the component's CanParkour,
        // which SetDefaults copies to an unread key, permits nothing. HeightLimit bounds the obstacle it climbs.
        public readonly bool Climbs = code.Holds(
            (
                Blueprints + "BehaviorTree/Services/BTS_Parkour:ExecuteUbergraph_BTS_Parkour",
                "dcb404ff7d9c"
            ),
            (Behaviour + ":SetDefaults", "0a26f4f0989a")
        );

        // Only the base tick scans for physics objects, so a class whose tick does not call its parent's never kicks.
        public readonly bool KicksObjects = code.Holds(
            CreatureGraph,
            (Creature + ":ReceiveTick", "82a621aae347"),
            (Creature + ":Check area around self for physics objects", "cae79665fdea")
        );
        public readonly bool Moves = code.Holds((Behaviour + ":SetDefaults", "0a26f4f0989a"));
        public readonly bool Attacks = code.Holds(
            (Behaviour + ":SetDefaults", "0a26f4f0989a"),
            (Behaviour + ":PlayAnimation", "07eecddfb061"),
            (Behaviour + ":DoRangedAttack", "d2f420505ff6"),
            (
                Blueprints
                    + "BehaviorTree/Tasks/BTT_AttackTarget:ExecuteUbergraph_BTT_AttackTarget",
                "47b42f0e71d0"
            ),
            (
                Blueprints
                    + "BehaviorTree/Services/BTS_AttackTargetRanged:ExecuteUbergraph_BTS_AttackTargetRanged",
                "e2803b338a68"
            )
        );
        public readonly bool Quests = code.Holds(Death);
    }

    private readonly CatalogContext context;
    private readonly Coverage coverage;
    private readonly CreatureCode code;
    private readonly IReadOnlyDictionary<string, CreatureMoveEntry> content;
    private readonly HashSet<string> staleAttacks;
    private readonly Dictionary<string, AnimationRecord> animations;
    private readonly Dictionary<string, string?> skeletons;
    private readonly ILookup<string, string> ownAnimations;
    private readonly ILookup<string, Placement> placements;
    private readonly ILookup<string, CreatureQuest> quests;
    private readonly IReadOnlySet<string> startableQuests;
    private readonly HashSet<string> unstartable = new(StringComparer.OrdinalIgnoreCase);
    private readonly string[] humanSockets;
    private readonly (EntityReference Reference, double Limit, bool Inclusive)[] knockdownMoves;
    private readonly Dictionary<(double Force, bool Ragdoll), CreatureKnockdown> knockdowns = [];
    private Dictionary<string, bool>? humanoidMeshSetters;
    private Rules? rules;

    public CreatureFightReader(
        CatalogContext context,
        Coverage coverage,
        Func<string, EntityReference?> publishedReference,
        IReadOnlySet<string> startableQuests
    )
    {
        this.context = context;
        this.startableQuests = startableQuests;
        this.coverage = coverage;
        code = new CreatureCode(context, coverage);
        knockdownMoves = ReadKnockdownMoves(publishedReference);
        content = CreatureMovesContent.Current(context, code, coverage);
        staleAttacks = context
            .Records.CreatureMoves.Where(entry =>
                (entry.Attacks.Count > 0 || entry.OrdinaryHit == CreatureOrdinaryHit.Damage)
                && !content.ContainsKey(entry.Class)
            )
            .Select(entry => entry.Class)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        animations = context.Records.Animations.ToDictionary(
            animation => animation.Path,
            StringComparer.OrdinalIgnoreCase
        );
        skeletons = context.Records.Skeletons.ToDictionary(
            record => record.Path,
            record => record.Skeleton,
            StringComparer.OrdinalIgnoreCase
        );
        ownAnimations = context
            .Records.Animations.SelectMany(animation =>
                animation.Players.Select(player => (Player: player, animation.Path))
            )
            .ToLookup(pair => pair.Player, pair => pair.Path, StringComparer.OrdinalIgnoreCase);
        placements = context
            .Placements.Where(placement => placement.Properties.ContainsKey("Enemy Name"))
            .ToLookup(placement => placement.Actor.Class, StringComparer.OrdinalIgnoreCase);
        quests = context
            .Records.Tables.Where(table => WorldSourceData.IsTable(table, "DT_UQC_Quests"))
            .SelectMany(table =>
                table.Rows.SelectMany(row =>
                {
                    var name = RecordValues.Text(row.Values["DisplayName"])
                        ?? RecordValues.String(row.Values["DisplayName"]);
                    if (string.IsNullOrWhiteSpace(name))
                        return [];
                    var quest = WorldSourceData.Reference(
                        EntityKind.Quest,
                        table.Path + ":" + row.Name,
                        name
                    );
                    return RecordValues
                        .MapEntries(row.Values["Objectives"])
                        .Select(pair => RecordValues.String(pair.Key))
                        .Where(id => !string.IsNullOrWhiteSpace(id))
                        .Select(id => new CreatureQuest(quest, id!));
                })
            )
            .Distinct()
            .ToLookup(quest => quest.Objective, StringComparer.OrdinalIgnoreCase);
        humanSockets = context.Classes.TryGetValue(BaseClass, out var type) ? Sockets(type) : [];
    }

    public IEnumerable<(string Owner, string Text)> LinkedTexts()
    {
        foreach (var entry in content.Values)
        {
            var owner =
                "Creature "
                + LootRecords.Name(
                    context.Classes[entry.Class].Properties,
                    "Enemy Name",
                    entry.Class
                );
            foreach (var attack in entry.Attacks)
            foreach (var note in attack.Notes)
                yield return (owner, note);
            foreach (var defence in entry.Defences)
            {
                yield return (owner, defence.Value);
                if (defence.Detail is { } detail)
                    yield return (owner, detail);
            }
        }
    }

    public CreatureFight? Read(
        string name,
        IEnumerable<string> paths,
        IReadOnlyDictionary<string, CreaturePortraitSet>? portraits = null
    )
    {
        var classes = paths
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Order(StringComparer.OrdinalIgnoreCase)
            .Select(path => new ClassSites(
                path,
                [
                    .. placements[path]
                        .Where(placement =>
                            LootRecords.Name(placement.Properties, "Enemy Name", path) == name
                        )
                        .Select(placement => context.Places.Get(placement.Level))
                        .Concat(
                            context
                                .SpawnSites.Places(path)
                                .Where(place =>
                                    place.Key is null || !context.ExcludedLevels.Contains(place.Key)
                                )
                        )
                        .Select(place => WorldSourceData.Place(place.Name))
                        .DistinctBy(place => place.Key ?? place.Name),
                ],
                context.SpawnSites.Events(path)
            ))
            .ToArray();
        var preferPlaced = classes.Any(sites => sites.Places.Count > 0 || sites.Events.Count > 0);
        var groups = new List<(CreatureVariant Facts, List<ClassSites> Sites)>();
        foreach (var sites in classes)
        {
            if (preferPlaced && sites.Places.Count == 0 && sites.Events.Count == 0)
                continue;
            if (
                !context.Classes.TryGetValue(sites.Path, out var type)
                || ReadClass(type) is not { } facts
            )
                continue;
            var match = groups.FindIndex(group => SameFacts(group.Facts, facts));
            if (match < 0)
                groups.Add((facts, [sites]));
            else
                groups[match].Sites.Add(sites);
        }
        return groups.Count == 0
            ? null
            : new CreatureFight([
                .. groups.Select(group =>
                    group.Facts with
                    {
                        Classes = group.Sites.Count,
                        PortraitHashes = PortraitHashes(group.Sites, portraits),
                        Places =
                        [
                            .. group
                                .Sites.SelectMany(sites => sites.Places)
                                .DistinctBy(place => place.Key ?? place.Name)
                                .OrderBy(place => place.Name, StringComparer.OrdinalIgnoreCase),
                        ],
                        Events =
                        [
                            .. group
                                .Sites.SelectMany(sites => sites.Events)
                                .DistinctBy(happening => (happening.Kind, happening.Name))
                                .OrderBy(
                                    happening => happening.Name,
                                    StringComparer.OrdinalIgnoreCase
                                ),
                        ],
                    }
                ),
            ]);
    }

    private static IReadOnlyList<string>? PortraitHashes(
        List<ClassSites> sites,
        IReadOnlyDictionary<string, CreaturePortraitSet>? portraits
    )
    {
        if (portraits is null || portraits.Count == 0)
            return null;
        var hashes = sites
            .SelectMany(site => portraits.GetValueOrDefault(site.Path)?.Images ?? [])
            .Select(image => image.Hash)
            .Distinct(StringComparer.Ordinal)
            .ToArray();
        return hashes.Length == 0 ? null : hashes;
    }

    private sealed record ClassSites(
        string Path,
        IReadOnlyList<EntityReference> Places,
        IReadOnlyList<SourceEvent> Events
    );

    private CreatureVariant? ReadClass(ClassRecord type)
    {
        var moves = content.GetValueOrDefault(type.Path);
        var generic =
            type.Path.Equals(BaseClass, StringComparison.OrdinalIgnoreCase)
            || type.Ancestors.Contains(BaseClass, StringComparer.OrdinalIgnoreCase);
        if (!generic && moves is null)
            return null;
        var verified = generic ? rules ??= new Rules(code) : null;
        var p = type.Properties;
        var stamina =
            verified?.ArmorBar == true
                ? RecordValues.Boolean(p["Use Stamina Instead of Armor"])
                : null;
        var canAttack = verified?.Hitbox != true || CanAttack(type, moves);
        var opensHitbox =
            verified?.Hitbox == true && canAttack && SwitchesHitboxOn(type, fitting: true);
        var attacks =
            !canAttack ? false
            : opensHitbox ? true
            : ReadAttacks(type, moves, verified?.Attacks == true);
        if (opensHitbox && moves is { OrdinaryHit: CreatureOrdinaryHit.None })
            coverage.Add(
                GapKind.UnknownFact,
                "Contradicted creature moves",
                null,
                $"{type.Path} opens its hitbox, although creature-moves.json says that it has no ordinary hit."
            );
        var ordinary =
            opensHitbox ? CreatureOrdinaryHit.Damage
            : verified?.Hitbox == true && KeepsHitboxOpen(type) ? CreatureOrdinaryHit.Touch
            : attacks == false ? CreatureOrdinaryHit.None
            : moves is { OrdinaryHit: not CreatureOrdinaryHit.Unknown } ? moves.OrdinaryHit
            : verified?.MountedHit == true && Riders.Contains(type.Path)
                ? CreatureOrdinaryHit.Damage
            // Every animation that would open its hitbox is made for another body.
            : verified?.Hitbox == true && SwitchesHitboxOn(type, fitting: false)
                ? CreatureOrdinaryHit.None
            : CreatureOrdinaryHit.Unknown;
        var movement = verified?.Moves == true ? ReadMovement(type) : null;
        return new CreatureVariant(
            1,
            [],
            [],
            verified?.Levels == true
                ? ReadLevels(
                    type,
                    ordinary is CreatureOrdinaryHit.Damage or CreatureOrdinaryHit.Touch
                        || moves?.Attacks.Any(attack => attack.TakesDamage) == true
                )
                : null,
            stamina == false && verified!.Armor ? RecordValues.Number(p["Armor"]) : null,
            stamina == true ? RecordValues.Number(p["Max Stamina"]) : null,
            new CreatureDefences(
                verified?.Block == true ? RecordValues.Number(p["Base Block Attack Chance"]) : null,
                verified?.GuardBlocks == true && stamina is { } usesStamina
                    ? ReadGuardBlocks(type, usesStamina)
                    : null,
                verified?.Stagger == true ? ReadStaggerChance(p) : null,
                verified?.Knockdown == true
                && RecordValues.Number(p["Force Required for Knockdown"]) is { } force
                && RecordValues.Boolean(p["Can Be Ragdolled"]) is { } ragdoll
                    ? ReadKnockdown(force, ragdoll)
                    : null,
                verified?.Dismember == true ? RecordValues.Boolean(p["Can Be Dismembered?"]) : null,
                verified?.Execute == true ? RecordValues.Boolean(p["Can be Executed"]) : null,
                verified?.Disarm == true
                && RecordValues.Boolean(p["Weapon can be parried out of hand"]) == true
                    ? RecordValues.Number(p["Disarm Chance"])
                    : null,
                verified?.Crit == true ? ReadCrit(type, movement) : null,
                verified?.Resist == true ? Magic(p["Elemental Resistances"]) : null,
                verified?.Resist == true ? Magic(p["Elemental Weaknesses"]) : null,
                moves is null
                    ? []
                    :
                    [
                        .. moves.Defences.Select(defence => new CreatureOwnDefence(
                            defence.Label,
                            defence.Line,
                            defence.Value,
                            defence.Detail
                        )),
                    ]
            ),
            new CreatureBehaviour(
                verified?.Notice == true ? ReadNotice(type) : null,
                verified?.Flees == true ? ReadFlees(type) : null,
                verified?.Climbs == true ? ReadClimbs(type) : null,
                verified?.KicksObjects == true ? ReadKicksObjects(type, attacks) : null,
                movement,
                attacks
            ),
            moves is null
                ? []
                :
                [
                    .. moves.Attacks.Select(attack => new CreatureAttack(
                        attack.Name,
                        attack.Damage,
                        attack.Reach,
                        attack.Notes,
                        attack.TakesDamage,
                        attack.IgnoresArmor
                    )),
                ],
            ReadQuests(type, verified?.Quests == true, moves),
            ordinary
        );
    }

    private bool? ReadAttacks(ClassRecord type, CreatureMoveEntry? moves, bool verified)
    {
        if (moves is { Attacks.Count: > 0 } or { OrdinaryHit: CreatureOrdinaryHit.Damage })
            return true;
        if (type.Path.Equals(Grimclaw + ".GrimclawBurrower_C", StringComparison.OrdinalIgnoreCase))
            return code.Holds(
                (Grimclaw + ":Attack", "b2f4aee7b3d4"),
                (Grimclaw + ":ExecuteUbergraph_GrimclawBurrower", "73249625a40c")
            )
                ? true
                : null;
        if (
            !verified || type.Components?.GetValueOrDefault("BehaviorComponent") is not { } template
        )
            return null;

        var defaults = context.Classes.GetValueOrDefault(template.Class)?.Properties;
        int? Count(string config) =>
            (
                (
                    template.Properties[config] is JsonObject fields
                    && fields.TryGetPropertyValue("Animations", out var animations)
                        ? animations
                        : (defaults?[config] as JsonObject)?["Animations"]
                ) as JsonArray
            )?.Count;
        var melee = Count("AttackMeleeBehaviorConfig");
        var ranged = Count("AttackRangedBehaviorConfig");
        if (melee > 0 || ranged > 0)
            return true;
        // A stale entry cannot prove an attack, but removing it does not prove the creature is passive.
        return melee == 0 && ranged == 0 && !staleAttacks.Contains(type.Path) ? false : null;
    }

    /// <summary>
    /// Whether one of the class's melee animations, or one that its own code plays, raises an event that switches the
    /// shared hitbox on in the class's animation Blueprint. With <paramref name="fitting"/>, only animations its body
    /// can play count.
    /// </summary>
    private bool SwitchesHitboxOn(ClassRecord type, bool fitting)
    {
        if (!ReportsTouches(type) || AnimationBlueprint(type) is not { } blueprint)
            return false;
        string[] chain =
        [
            blueprint,
            .. context.Classes.GetValueOrDefault(blueprint)?.Ancestors ?? [],
        ];
        return MeleeAnimations(type)
            .Concat(OwnAnimations(type))
            .Select(path => animations.GetValueOrDefault(path))
            .OfType<AnimationRecord>()
            .Where(animation => !fitting || Fits(animation.Skeleton, type))
            .SelectMany(animation => animation.Events)
            .Where(name =>
                name.StartsWith("Enable", StringComparison.OrdinalIgnoreCase)
                || name.StartsWith("Activate", StringComparison.OrdinalIgnoreCase)
            )
            .Distinct(StringComparer.Ordinal)
            .Select(name => code.Inherited(chain, "AnimNotify_" + name))
            .Any(handler =>
                handler is not null
                && (
                    handler.Writes.Any(target => target.Path == BaseClass + ":Hitbox Enabled")
                    || handler.Reads.Any(target => target.Path == BaseClass + ":Box")
                        && handler.Calls.Any(call =>
                            call.EndsWith(":SetCollisionEnabled", StringComparison.Ordinal)
                        )
                )
            );
    }

    /// <summary>
    /// Whether the class's hitbox never shuts. It spawns open, and the base class shuts it in its tick, so a class that
    /// replaces the tick without calling the base one hurts whoever touches it, attacking or not.
    /// </summary>
    private bool KeepsHitboxOpen(ClassRecord type) =>
        ReportsTouches(type)
        && code.Inherited([type.Path, .. type.Ancestors], "ReceiveTick") is { } tick
        && tick.Package != Creature
        && !tick.Calls.Contains(Creature + ":ReceiveTick", StringComparer.Ordinal);

    /// <summary>
    /// Whether a touch of the hitbox reaches the base class's handler. A class with a handler of its own decides itself
    /// what a touch does, and a hitbox that generates no overlap events, as on some archers, never reports one.
    /// </summary>
    private bool ReportsTouches(ClassRecord type) =>
        code.Inherited([type.Path, .. type.Ancestors], HitboxTouch)?.Package == Creature
        && RecordValues.Boolean(Component(type, "Box", "bGenerateOverlapEvents")) != false;

    /// <summary>
    /// Whether the game can animate the class's body and any of its attacks. The game plays an animation only on a body
    /// with the same skeleton, so a creature with another animation Blueprint, or only with attack animations made for
    /// another body, never attacks. A body the class only gets from its code counts as fitting.
    /// </summary>
    private bool CanAttack(ClassRecord type, CreatureMoveEntry? moves)
    {
        if (AnimationBlueprint(type) is not { } blueprint || !Fits(SkeletonOf(blueprint), type))
            return false;
        var melee = MeleeAnimations(type).ToArray();
        return melee.Length == 0
            || moves is { Attacks.Count: > 0 }
            || melee
                .Concat(OwnAnimations(type))
                .Any(path =>
                    animations.GetValueOrDefault(path) is not { } animation
                    || Fits(animation.Skeleton, type)
                );
    }

    private bool Fits(string? skeleton, ClassRecord type) =>
        RecordValues.AnyReference(Component(type, "CharacterMesh0", "SkeletalMesh")) is not { } body
        || !skeletons.TryGetValue(body, out var own)
        || skeleton is not null && string.Equals(own, skeleton, StringComparison.OrdinalIgnoreCase);

    private string? SkeletonOf(string path) => skeletons.GetValueOrDefault(path);

    private string? AnimationBlueprint(ClassRecord type) =>
        RecordValues.AnyReference(Component(type, "CharacterMesh0", "AnimClass"));

    private IEnumerable<string> MeleeAnimations(ClassRecord type) =>
        RecordValues
            .Elements(
                Component(type, "BehaviorComponent", "AttackMeleeBehaviorConfig")?["Animations"]
            )
            .Select(RecordValues.AnyReference)
            .OfType<string>();

    /// <summary>
    /// The animations the class's own code loads. The base class loads animations that not every creature plays, so
    /// its own do not count.
    /// </summary>
    private IEnumerable<string> OwnAnimations(ClassRecord type) =>
        type
            .Ancestors.Append(type.Path)
            .Where(path => !path.Equals(BaseClass, StringComparison.OrdinalIgnoreCase))
            .SelectMany(path => ownAnimations[path]);

    private JsonNode? Component(ClassRecord type, string component, string field)
    {
        if (type.Components?.GetValueOrDefault(component) is not { } template)
            return null;
        return template.Properties.TryGetPropertyValue(field, out var value)
            ? value
            : context.Classes.GetValueOrDefault(template.Class)?.Properties[field];
    }

    private CreatureLevels? ReadLevels(ClassRecord type, bool takesDamage)
    {
        if (
            WorldSourceData.Integer(Component(type, "EnemyLevelManager", "Base Level"))
                is not { } minimum
            || WorldSourceData.Integer(Component(type, "EnemyLevelManager", "Max Level"))
                is not { } maximum
            || RecordValues.Number(type.Properties["MaxHealth"]) is not { } health
            || RecordValues.Number(type.Properties["EXP on kill"]) is not { } experience
        )
            return null;
        var damage = takesDamage ? RecordValues.Number(type.Properties["Damage"]) : null;
        var first = Math.Min(minimum + 1, maximum);
        var rows = new CreatureLevel[maximum - first + 1];
        for (var i = 0; i < rows.Length; i++)
        {
            var level = first + i;
            var scale = level <= 1 ? 1 : 1 + 0.15 * (level - 1);
            var xp = experience * scale;
            var healthScale = level / 1.5;
            var extraHealth = level <= 1 ? 0 : 5 * Round(Round(healthScale * healthScale) / 5);
            rows[i] = new CreatureLevel(
                level,
                // The level manager stores MaxHealth as a Blueprint float.
                (float)(health + extraHealth),
                xp,
                Round(xp / 2),
                // The player loses at least 1 health to a hit, even from a creature without Damage.
                damage is { } hit
                    ? Math.Max(1, hit * scale)
                    : null
            );
        }
        return new CreatureLevels(minimum, Weights, rows);
    }

    private static double Round(double value) => Math.Round(value, MidpointRounding.AwayFromZero);

    private (EntityReference Reference, double Limit, bool Inclusive)[] ReadKnockdownMoves(
        Func<string, EntityReference?> publishedReference
    )
    {
        var moves = new List<(EntityReference, double, bool)>(KnockdownMoves.Length);
        foreach (var move in KnockdownMoves)
        {
            if (
                publishedReference($"{move.Package}.{move.Name}_C") is not { } reference
                || !code.Holds(($"{move.Package}:ExecuteUbergraph_{move.Name}", move.Fingerprint))
            )
                continue;
            moves.Add((reference, move.Limit, move.Inclusive));
        }
        return [.. moves];
    }

    private CreatureKnockdown ReadKnockdown(double force, bool ragdoll)
    {
        var key = (force, ragdoll);
        if (knockdowns.TryGetValue(key, out var known))
            return known;
        if (!ragdoll)
            return knockdowns[key] = new CreatureKnockdown(force, false, [], []);
        var by = new List<EntityReference>();
        var notBy = new List<EntityReference>();
        foreach (var move in knockdownMoves)
            (force < move.Limit || (move.Inclusive && force == move.Limit) ? by : notBy).Add(
                move.Reference
            );
        return knockdowns[key] = new CreatureKnockdown(force, true, by, notBy);
    }

    private bool? ReadGuardBlocks(ClassRecord type, bool stamina)
    {
        if (!stamina)
            return false;
        foreach (var path in type.Ancestors.Prepend(type.Path))
            if (GuardClasses.TryGetValue(path, out var guard))
                return code.Holds(
                    (
                        Blueprints + guard.Class + ":ExecuteUbergraph_" + guard.Class,
                        guard.Fingerprint
                    )
                )
                    ? true
                    : null;
        return false;
    }

    private static double? ReadStaggerChance(JsonObject properties) =>
        RecordValues.Boolean(properties["Can't Be Staggered"]) == true
            ? 0
            : RecordValues.Number(properties["Stagger Chance"]);

    private string[] Sockets(ClassRecord type) =>
        [
            .. RecordValues
                .Elements(Component(type, "EnemyCritSpotManager", "Available Crit Sockets"))
                .Select(RecordValues.String)
                .OfType<string>(),
        ];

    private CreatureCritSockets? ReadCrit(ClassRecord type, CreatureMovesOn? movement)
    {
        if (type.Components?.ContainsKey("EnemyCritSpotManager") != true)
            return null;
        if (Component(type, "EnemyCritSpotManager", "Available Crit Sockets") is not JsonArray list)
            return CreatureCritSockets.Unknown;
        if (list.Count == 0)
            return CreatureCritSockets.None;
        // The lab found all 12 default sockets on this class with this mesh (lab-behaviour.md).
        var confirmedTroll =
            type.Path.Equals(ArmoredTroll, StringComparison.OrdinalIgnoreCase)
            && RecordValues.AnyReference(Component(type, "CharacterMesh0", "SkeletalMesh"))
                == TrollMesh;
        // Records do not include mesh or skeleton bones. Only infer a humanoid rig from a known body mesh
        // folder, never from the manager's default list or an animal or flying tree.
        if (
            !confirmedTroll
            && (
                movement is null or CreatureMovesOn.Animal or CreatureMovesOn.Flies
                || !HasHumanoidMesh(type)
            )
        )
            return CreatureCritSockets.Unknown;
        return Sockets(type).AsSpan().SequenceEqual(humanSockets)
            ? CreatureCritSockets.Human
            : CreatureCritSockets.Own;
    }

    private bool HasHumanoidMesh(ClassRecord type)
    {
        var body = RecordValues.AnyReference(Component(type, "Mesh", "SkeletalMesh"))
            ?? RecordValues.AnyReference(Component(type, "CharacterMesh0", "SkeletalMesh"))
            ?? RecordValues.AnyReference(type.Properties["SkeletalMesh"]);
        if (body is not null)
            return IsHumanoidMesh(body);
        if (type.Properties["Meshes"] is JsonArray { Count: > 0 } meshes)
            return meshes.All(value =>
                RecordValues.AnyReference(value) is { } mesh && IsHumanoidMesh(mesh)
            );

        return (humanoidMeshSetters ??= ReadMeshSetters()).GetValueOrDefault(type.Path);
    }

    private static bool IsHumanoidMesh(string path) =>
        HumanoidMeshFolders.Any(folder =>
            path.StartsWith(folder, StringComparison.OrdinalIgnoreCase)
        );

    private Dictionary<string, bool> ReadMeshSetters()
    {
        var bodies = new Dictionary<string, bool>(StringComparer.OrdinalIgnoreCase);
        foreach (var function in context.Records.Code?.Functions ?? [])
        {
            if (!function.Calls.Contains("virtual:SetSkeletalMesh"))
                continue;
            foreach (var read in function.Reads)
            {
                if (
                    read.Kind == CodeTargetKind.Object
                    && ItemIdentity
                        .ClassName(read.Path)
                        .StartsWith("SK_", StringComparison.OrdinalIgnoreCase)
                )
                    bodies[function.Owner] =
                        bodies.GetValueOrDefault(function.Owner, true) && IsHumanoidMesh(read.Path);
            }
        }
        return bodies;
    }

    private static string[] Magic(JsonNode? values) =>
        [
            .. RecordValues
                .Elements(values)
                .Select(RecordValues.EnumDisplay)
                .OfType<string>()
                .Distinct()
                .Order(StringComparer.Ordinal),
        ];

    private CreatureNotice? ReadNotice(ClassRecord type)
    {
        var config = Component(type, "BehaviorComponent", "IdleBehaviorConfig");
        foreach (
            var trigger in RecordValues.Elements(RecordValues.At(config, "WithinDistanceTriggers"))
        )
        {
            if (
                RecordValues.String(RecordValues.At(trigger, "ActorTag"))
                    is not ("Player" or "Friendly")
                || RecordValues.EnumDisplay(RecordValues.At(trigger, "BehaviorTo"))
                    is not ("AttackMelee" or "AttackRanged" or "Seek")
            )
                continue;
            return RecordValues.Number(RecordValues.At(trigger, "Distance")) is { } distance
                ? new CreatureNotice(
                    distance,
                    RecordValues.Boolean(RecordValues.At(trigger, "LineOfSight")) == true
                )
                : null;
        }
        return null;
    }

    private bool? ReadFlees(ClassRecord type)
    {
        var p = type.Properties;
        if (
            RecordValues.EnumDisplay(p["Idle on Spawn SPOTTED behavior swap"]) == "Flee"
            || (
                RecordValues.Boolean(p["Change Behavior when hit by projectile?"]) == true
                && RecordValues.EnumDisplay(p["Behavior to change to when hit"]) == "Flee"
            )
            || RecordValues.EnumDisplay(p["Projectile Near Miss Behavior Transition"]) == "Flee"
        )
            return true;
        // A rule of another behaviour that leads to Flee, such as the Loot Goblin's idle rule for the player within
        // 300 units. The player carries both tags. A rule fires within a distance that is at most the one given, so
        // a distance of 0 never fires.
        foreach (var config in OtherBehaviours)
        {
            var settings = Component(type, "BehaviorComponent", config);
            foreach (
                var rule in RecordValues.Elements(
                    RecordValues.At(settings, "WithinDistanceTriggers")
                )
            )
                if (
                    RecordValues.String(RecordValues.At(rule, "ActorTag")) is "Player" or "Friendly"
                    && RecordValues.Number(RecordValues.At(rule, "Distance")) > 0
                    && RecordValues.EnumDisplay(RecordValues.At(rule, "BehaviorTo")) == "Flee"
                )
                    return true;
            var delay = RecordValues.At(settings, "DelayTrigger");
            if (
                RecordValues.Number(RecordValues.At(delay, "Delay")) > 0
                && RecordValues.EnumDisplay(RecordValues.At(delay, "BehaviorTo")) == "Flee"
            )
                return true;
        }
        if (FleeClasses.TryGetValue(type.Path, out var flee))
            return RecordValues.Boolean(
                    Component(type, "EnemySpecialAttackManager", "Has Close Range Attack?")
                ) == true
                && RecordValues.Number(
                    Component(
                        type,
                        "EnemySpecialAttackManager",
                        "Chance of Triggering Close Range Attack"
                    )
                ) > 0
                && code.Holds(
                    (Blueprints + flee.Class + ":ExecuteUbergraph_" + flee.Class, flee.Fingerprint),
                    (SpecialAttacks, "8d47ae7e146a")
                );
        if (
            SpawnerFleeClasses.TryGetValue(type.Path, out var spawner)
            && code.Holds(
                (
                    Blueprints + spawner.Spawner + ":ExecuteUbergraph_" + spawner.Spawner,
                    spawner.Fingerprint
                )
            )
        )
            return true;
        if (UnsettledFleeClasses.TryGetValue(type.Path, out var unsettled))
        {
            // Checked so that a game update to the binding raises a stale rule, even though the answer stays unknown.
            code.Holds(
                (
                    Blueprints + unsettled.Class + ":ExecuteUbergraph_" + unsettled.Class,
                    unsettled.Fingerprint
                ),
                (SpecialAttacks, "8d47ae7e146a")
            );
            return null;
        }
        return false;
    }

    private const string SpecialAttacks =
        Blueprints
        + "BehaviorTree/EnemySpecialAttackManager:ExecuteUbergraph_EnemySpecialAttackManager";

    // Every behaviour but Flee itself, whose own rules only keep it fleeing.
    private static readonly string[] OtherBehaviours =
    [
        "IdleBehaviorConfig",
        "FollowBehaviorConfig",
        "PatrolBehaviorConfig",
        "SeekBehaviorConfig",
        "AttackMeleeBehaviorConfig",
        "AttackRangedBehaviorConfig",
        "DefendBehaviorConfig",
        "HitBehaviorConfig",
        "InvestigateBehaviorConfig",
    ];

    private bool? ReadClimbs(ClassRecord type) =>
        RecordValues.AnyReference(Component(type, "BehaviorComponent", "BehaviorTree")) is { } tree
        && RecordValues.Number(Component(type, "BehaviorComponent", "HeightLimit")) is { } limit
            ? ParkourTrees.Contains(ItemIdentity.ClassName(tree)) && limit > 0
            : null;

    // The base scan kicks only in melee attack or Defend. A creature that never attacks has the component's default
    // transitions into those states, but nothing shows that it ever takes them, so its kicking stays unknown.
    private bool? ReadKicksObjects(ClassRecord type, bool? attacks) =>
        RecordValues.Boolean(type.Properties["Can Pick Up Objects?"]) is not { } kicks ? null
        : !kicks || !TickReachesBase(type) ? false
        : attacks == false ? null
        : true;

    // Whether the class's tick runs the base tick: each override on the way must call an ancestor's.
    private bool TickReachesBase(ClassRecord type)
    {
        string[] chain = [type.Path, .. type.Ancestors];
        for (var i = 0; i < chain.Length; i++)
        {
            if (chain[i].Equals(BaseClass, StringComparison.OrdinalIgnoreCase))
                return true;
            if (code.Calls(Package(chain[i]), "ReceiveTick") is not { } calls)
                continue;
            if (
                !chain[(i + 1)..]
                    .Any(ancestor =>
                        calls.Contains(
                            Package(ancestor) + ":ReceiveTick",
                            StringComparer.OrdinalIgnoreCase
                        )
                    )
            )
                return false;
        }
        return false;
    }

    private static string Package(string classPath) => classPath.Split('.')[0];

    private CreatureMovesOn? ReadMovement(ClassRecord type) =>
        RecordValues.AnyReference(Component(type, "BehaviorComponent", "BehaviorTree")) is { } tree
            ? ItemIdentity.ClassName(tree) switch
            {
                "BT_FlyingAI" or "BT_BirdAI" => CreatureMovesOn.Flies,
                "BT_MountedAI" => CreatureMovesOn.Rides,
                "BT_AnimalAI" or "BT_PackAnimalAI" => CreatureMovesOn.Animal,
                "BT_GenericAI" or "BT_ShooterAI" => CreatureMovesOn.Foot,
                _ => null,
            }
            : null;

    private IReadOnlyList<CreatureQuest> ReadQuests(
        ClassRecord type,
        bool generic,
        CreatureMoveEntry? moves
    )
    {
        var ids = generic
            ? RecordValues
                .Elements(type.Properties["Objectives To Progress Upon Killing Enemy"])
                .Select(RecordValues.String)
                .OfType<string>()
            : [];
        return
        [
            .. ids.Concat(moves?.Quests ?? [])
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .SelectMany(id =>
                {
                    if (!quests.Contains(id))
                        coverage.Add(
                            GapKind.UnresolvedReference,
                            "Creature quest objective",
                            null,
                            $"{type.Path}: {id} is not an objective in DT_UQC_Quests."
                        );
                    return quests[id]
                        .Where(quest =>
                        {
                            var row = quest.Quest.Key!.Split(':')[^1];
                            if (startableQuests.Contains(row))
                                return true;
                            if (unstartable.Add(row))
                                coverage.Add(
                                    GapKind.UnresolvedReference,
                                    "Creature quest without a start",
                                    quest.Quest,
                                    $"Killing {type.Path} counts for {row}, which no conversation, note or quest starts."
                                );
                            return false;
                        });
                })
                .OrderBy(quest => quest.Quest.Name, StringComparer.OrdinalIgnoreCase)
                .ThenBy(quest => quest.Objective, StringComparer.OrdinalIgnoreCase)
                .ThenBy(quest => quest.Quest.Key, StringComparer.Ordinal),
        ];
    }

    private static bool SameFacts(CreatureVariant a, CreatureVariant b) =>
        a.OrdinaryHit == b.OrdinaryHit
        && a.Armor == b.Armor
        && a.Guard == b.Guard
        && a.Behaviour == b.Behaviour
        && SameLevels(a.Levels, b.Levels)
        && SameDefences(a.Defences, b.Defences)
        && a.Attacks.Count == b.Attacks.Count
        && a.Attacks.Zip(b.Attacks)
            .All(pair =>
                (pair.First.Name, pair.First.Damage, pair.First.Reach)
                    == (pair.Second.Name, pair.Second.Damage, pair.Second.Reach)
                && pair.First.Notes.SequenceEqual(pair.Second.Notes)
            )
        && a.Quests.SequenceEqual(b.Quests);

    private static bool SameLevels(CreatureLevels? a, CreatureLevels? b) =>
        a is null ? b is null : b is not null && a.Base == b.Base && a.Rows.SequenceEqual(b.Rows);

    private static bool SameDefences(CreatureDefences a, CreatureDefences b) =>
        (
            a.BlockChance,
            a.GuardBlocks,
            a.StaggerChance,
            a.Knockdown,
            a.Dismember,
            a.Execute,
            a.DisarmChance,
            a.CritSockets
        )
            == (
                b.BlockChance,
                b.GuardBlocks,
                b.StaggerChance,
                b.Knockdown,
                b.Dismember,
                b.Execute,
                b.DisarmChance,
                b.CritSockets
            )
        && SameList(a.Resists, b.Resists)
        && SameList(a.Weaknesses, b.Weaknesses)
        && a.Own.SequenceEqual(b.Own);

    private static bool SameList(IReadOnlyList<string>? a, IReadOnlyList<string>? b) =>
        a is null ? b is null : b is not null && a.SequenceEqual(b);
}
