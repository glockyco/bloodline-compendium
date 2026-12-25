using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Code;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class CreatureFightTests
{
    private const string Directory = "/Game/AIBehaviorToolkit/Blueprints/";
    private const string Base = Directory + "Goblin_Base";
    private const string Manager = Directory + "EnemyLevelManager";
    private const string Behaviour = Directory + "BP_BehaviorComponent";
    private const string Bar =
        "/Game/fantasy_gui_4/widgets/templates/progressbar/red/W_ProgressBar_RedWORKING";
    private const string Crit = "/Game/UltimateSkillSystem/EnemyCritSpotManager";
    private const string Grimclaw = Directory + "GrimclawBurrower";
    private const string HumanoidMesh =
        "/Game/ModularCharacters/ModularParts/SK_Character_Base_01.SK_Character_Base_01";
    private const string HitboxTouch =
        "BndEvt__Box_K2Node_ComponentBoundEvent_0_ComponentBeginOverlapSignature__DelegateSignature";
    private const string QuestTable =
        "/Game/UltimateQuestsComp/Datatables/DT_UQC_Quests.DT_UQC_Quests";

    [Theory]
    [InlineData(75, 10, 35, 4, 80, 14.5, 7, 50.75)]
    [InlineData(200, 10, 20, 2, 200, 11.5, 6, 23)]
    [InlineData(100, 10, 20, 30, 500, 53.5, 27, 107)]
    [InlineData(125, 15, 20, 1, 125, 15, 8, 20)]
    [InlineData(50_000_000, 10, 20, 100, 50_004_444, 158.5, 79, 317)]
    public void LevelRowHasHealthExperienceGoldAndMeasuredDamage(
        double health,
        double experience,
        double damage,
        int level,
        double expectedHealth,
        double expectedExperience,
        double expectedGold,
        double expectedDamage
    )
    {
        var enemy = Enemy("Wolf");
        enemy.Properties["MaxHealth"] = health;
        enemy.Properties["EXP on kill"] = experience;
        enemy.Properties["Damage"] = damage;
        enemy.Components!["EnemyLevelManager"].Properties["Base Level"] = level - 1;
        enemy.Components["EnemyLevelManager"].Properties["Max Level"] = level == 4 ? 5 : level;
        var context = Context([enemy], moves: [Moves(enemy, "111111111111")]);
        var variant = Read(context, enemy);
        Assert.NotNull(variant.Levels);
        Assert.Equal(level - 1, variant.Levels.Base);
        Assert.Equal(level, variant.Levels.Rows[0].Level);
        var row = variant.Levels.Rows[0];
        Assert.Equal(expectedHealth, row.Health);
        Assert.Equal(expectedExperience, row.Experience, 10);
        Assert.Equal(expectedGold, row.Gold);
        Assert.NotNull(row.Damage);
        Assert.Equal(expectedDamage, row.Damage.Value, 10);
        Assert.Equal(621, variant.Levels.Weights.Sum(pair => pair[1]));
        Assert.Equal(Enumerable.Range(-9, 20), variant.Levels.Weights.Select(pair => pair[0]));
        Assert.Equal([0, 100], variant.Levels.Weights[9]);
    }

    [Fact]
    public void AHitOfACreatureWithoutDamageStillTakesOneHealth()
    {
        var enemy = Enemy("Wolf");
        enemy.Properties["Damage"] = 0;
        var context = Context([enemy], moves: [Moves(enemy, "111111111111")]);
        Assert.All(Read(context, enemy).Levels!.Rows, row => Assert.Equal(1, row.Damage));
    }

    [Fact]
    public void StaminaUserHasGuardInsteadOfArmor()
    {
        var enemy = Enemy("Undead_CryptTarge", armor: 500);
        enemy.Properties["Use Stamina Instead of Armor"] = true;
        enemy.Properties["Max Stamina"] = 150;
        var variant = Read(Context([enemy]), enemy);
        Assert.Equal(150, variant.Guard);
        Assert.Null(variant.Armor);
        Assert.True(variant.Defences.GuardBlocks);
    }

    [Fact]
    public void NoticeUsesTheFirstIdleTriggerThatTargetsFriendlyOrPlayerAndStartsCombat()
    {
        var enemy = Enemy("Scout");
        enemy.Components!["BehaviorComponent"].Properties["IdleBehaviorConfig"] = Parse(
            """
            {"WithinDistanceTriggers":[
              {"ActorTag":"Enemy","BehaviorTo":{"$enum":"Behavior::Melee","display":"AttackMelee"},"Distance":9900},
              {"ActorTag":"Player","BehaviorTo":{"$enum":"Behavior::Flee","display":"Flee"},"Distance":5000},
              {"ActorTag":"Friendly","BehaviorTo":{"$enum":"Behavior::Ranged","display":"AttackRanged"},"Distance":7500,"LineOfSight":true},
              {"ActorTag":"Player","BehaviorTo":{"$enum":"Behavior::Melee","display":"AttackMelee"},"Distance":3000,"LineOfSight":false}
            ]}
            """
        );
        var variant = Read(Context([enemy]), enemy);
        Assert.Equal(new CreatureNotice(7500, true), variant.Behaviour.Notice);
    }

    [Theory]
    [InlineData("AttackRangedBehaviorConfig", "Friendly", 1500, true)]
    [InlineData("IdleBehaviorConfig", "Player", 300, true)]
    [InlineData("IdleBehaviorConfig", "Friendly", 0, false)]
    [InlineData("IdleBehaviorConfig", "Enemy", 10000, false)]
    [InlineData("FleeBehaviorConfig", "Player", 500, false)]
    public void DistanceRuleOfAnotherBehaviourThatLeadsToFleeMakesItRunAway(
        string config,
        string tag,
        double distance,
        bool flees
    )
    {
        var enemy = Enemy("Archer");
        enemy.Components!["BehaviorComponent"].Properties[config] = Parse(
            $$"""
            {"WithinDistanceTriggers":[
              {"ActorTag":"{{tag}}","BehaviorTo":{"$enum":"Behavior::Flee","display":"Flee"},"Distance":{{distance}}}
            ]}
            """
        );
        Assert.Equal(flees, Read(Context([enemy]), enemy).Behaviour.Flees);
    }

    [Theory]
    [InlineData(true, 1, true)]
    [InlineData(true, 0, false)]
    [InlineData(false, 1, false)]
    public void CloseRangeFleeNeedsTheClassesOwnCloseRangeAttack(
        bool hasCloseRange,
        double chance,
        bool flees
    )
    {
        var archer = Enemy("Bandit_Longbowman");
        var enemy = archer with
        {
            Components = new Dictionary<string, ComponentRecord>(archer.Components!)
            {
                ["EnemySpecialAttackManager"] = new(
                    Directory
                        + "BehaviorTree/EnemySpecialAttackManager.EnemySpecialAttackManager_C",
                    Parse(
                        $$"""{"Has Close Range Attack?":{{(hasCloseRange ? "true" : "false")}},"Chance of Triggering Close Range Attack":{{chance}}}"""
                    )
                ),
            },
        };
        Assert.Equal(flees, Read(Context([enemy]), enemy).Behaviour.Flees);
    }

    [Fact]
    public void CrossbowmanWhoseFleeIsBoundOnlyOnOverlapIsNotSettled()
    {
        var enemy = Enemy("UndeadCrossbowman");
        Assert.Null(Read(Context([enemy]), enemy).Behaviour.Flees);
    }

    [Fact]
    public void BearThatASittingBearCanStartFleeingRunsAway()
    {
        var enemy = Enemy("Bear");
        Assert.True(Read(Context([enemy]), enemy).Behaviour.Flees);
    }

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, false)]
    public void KickingObjectsNeedsTheBaseTick(bool callsParent, bool kicks)
    {
        var enemy = Enemy("Kicker");
        enemy.Properties["Can Pick Up Objects?"] = true;
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            """{"Animations":[{"$ref":"/Game/Montage.Montage"}]}"""
        );
        var tick = new CodeFunction(
            Directory + "Kicker",
            Directory + "Kicker",
            "ReceiveTick",
            false,
            "222222222222",
            CodeParseStatus.Complete,
            [],
            [],
            callsParent ? [Base + ":ReceiveTick"] : [],
            []
        );
        Assert.Equal(
            kicks,
            Read(Context([enemy], functions: [tick]), enemy).Behaviour.KicksObjects
        );
    }

    [Theory]
    [InlineData("BT_GenericAI", 300, true)]
    [InlineData("BT_GenericAI", 0, false)]
    [InlineData("BT_ShooterAI", 300, false)]
    public void ClimbingFollowsTheTreesParkourServiceAndHeightLimitNotCanParkour(
        string tree,
        double heightLimit,
        bool climbs
    )
    {
        var enemy = Enemy("Climber");
        var behaviour = enemy.Components!["BehaviorComponent"].Properties;
        behaviour["BehaviorTree"] = Parse($$"""{"$ref":"/Game/Trees/{{tree}}.{{tree}}"}""");
        behaviour["HeightLimit"] = heightLimit;
        behaviour["CanParkour"] = !climbs;
        Assert.Equal(climbs, Read(Context([enemy]), enemy).Behaviour.Climbs);
    }

    [Fact]
    public void ChangedContentFunctionLeavesOutTheWholeEntryAndReportsIt()
    {
        var enemy = Enemy("Wolf");
        var coverage = new Coverage();
        var current = Moves(enemy, "111111111111");
        var stale = current with
        {
            Code = [.. current.Code, [enemy.Path.Split('.')[0] + ":Attack", "222222222222"]],
        };
        var variant = Read(Context([enemy], moves: [stale]), enemy, coverage);
        Assert.Empty(variant.Attacks);
        Assert.Empty(variant.Defences.Own);
        Assert.Null(variant.Behaviour.Attacks);
        Assert.Equal(CreatureOrdinaryHit.Unknown, variant.OrdinaryHit);
        Assert.NotNull(variant.Levels);
        Assert.All(variant.Levels.Rows, row => Assert.Null(row.Damage));
        var quest = Assert.Single(variant.Quests);
        Assert.Equal("KillWolves", quest.Objective);
        Assert.Equal(
            new EntityReference(EntityKind.Quest, QuestTable + ":Field", "Field quest", null, null),
            quest.Quest
        );
        var entry = Assert.Single(coverage.Report([]).Gaps.SelectMany(gap => gap.Entries), entry =>
            entry.Label == "Stale creature moves"
        );
        Assert.Contains(enemy.Path, entry.Detail);
        Assert.Contains(":Attack changed.", entry.Detail);
    }

    [Fact]
    public void ValidContentContributesMovesOwnDefencesAndQuestReferences()
    {
        var enemy = Enemy("Wolf");
        var variant = Read(Context([enemy], moves: [Moves(enemy, "111111111111")]), enemy);
        Assert.Equal(
            new CreatureOwnDefence("Weak point", "Has a weak point.", "A foot", null),
            Assert.Single(variant.Defences.Own)
        );
        Assert.Equal("Pounce", Assert.Single(variant.Attacks).Name);
        Assert.True(variant.Behaviour.Attacks);
        Assert.Equal(
            [
                new CreatureQuest(
                    new EntityReference(
                        EntityKind.Quest,
                        QuestTable + ":Field",
                        "Field quest",
                        null,
                        null
                    ),
                    "KillWolves"
                ),
                new CreatureQuest(
                    new EntityReference(
                        EntityKind.Quest,
                        QuestTable + ":Special",
                        "Special quest",
                        null,
                        null
                    ),
                    "PounceQuest"
                ),
            ],
            variant.Quests
        );
    }

    [Fact]
    public void AQuestThatNobodyStartsIsReportedInsteadOfShown()
    {
        var enemy = Enemy("Wolf");
        var coverage = new Coverage();
        var variant = Read(
            Context([enemy], moves: [Moves(enemy, "111111111111")]),
            enemy,
            coverage,
            "Special"
        );
        Assert.Equal("PounceQuest", Assert.Single(variant.Quests).Objective);
        var entry = Assert.Single(coverage.Report([]).Gaps.SelectMany(gap => gap.Entries), entry =>
            entry.Label == "Creature quest without a start"
        );
        Assert.Equal("Field quest", entry.Entity!.Name);
    }

    [Fact]
    public void EmptyAttackAnimationListsWithNoOtherAttackMeansPassive()
    {
        var enemy = Enemy("Chicken");
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            """{"MovementSpeed":500}"""
        );
        var variant = Read(Context([enemy]), enemy);
        Assert.False(variant.Behaviour.Attacks);
        Assert.Equal(CreatureOrdinaryHit.None, variant.OrdinaryHit);
        Assert.NotNull(variant.Levels);
        Assert.All(variant.Levels.Rows, row => Assert.Null(row.Damage));
    }

    [Fact]
    public void ACreatureThatNeverAttacksIsNotSaidToKick()
    {
        var enemy = Enemy("Chicken");
        enemy.Properties["Can Pick Up Objects?"] = true;
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            """{"MovementSpeed":500}"""
        );
        var variant = Read(Context([enemy]), enemy);
        Assert.False(variant.Behaviour.Attacks);
        Assert.Null(variant.Behaviour.KicksObjects);
    }

    [Theory]
    [InlineData("AttackMeleeBehaviorConfig")]
    [InlineData("AttackRangedBehaviorConfig")]
    public void EitherAttackAnimationListIsEnoughToIdentifyAnAttacker(string field)
    {
        var enemy = Enemy("Wolf");
        enemy.Components!["BehaviorComponent"].Properties[field] = Parse(
            """{"Animations":[{"$ref":"/Game/Montage.Montage"}]}"""
        );
        var variant = Read(Context([enemy]), enemy);
        Assert.True(variant.Behaviour.Attacks);
        Assert.Equal(CreatureOrdinaryHit.Unknown, variant.OrdinaryHit);
    }

    [Theory]
    [InlineData("Hitbox Enabled", null, false, "", true)]
    [InlineData(null, "Box", false, "", true)]
    [InlineData(null, "MeleeCollision", false, "", false)]
    [InlineData("Hitbox Enabled", null, true, "", false)]
    [InlineData("Hitbox Enabled", null, false, "Wolf", true)]
    [InlineData("Hitbox Enabled", null, false, "Bear", false)]
    [InlineData("Hitbox Enabled", null, false, "", false, false)]
    [InlineData("Hitbox Enabled", null, false, "", true, true, "Wolf", "Wolf")]
    [InlineData("Hitbox Enabled", null, false, "Wolf", false, true, "Wolf", "Goblin")]
    public void AnAnimationThatSwitchesTheSharedHitboxOnMakesTheOrdinaryHitTakeDamage(
        string? writes,
        string? reads,
        bool ownTouch,
        string player,
        bool damages,
        bool reportsTouches = true,
        string? body = null,
        string? animation = null
    )
    {
        const string Blueprint = "/Game/Anims/Wolf_AnimBP";
        const string Montage = "/Game/Anims/Bite.Bite";
        CodeTarget[] Targets(string? field) =>
            field is null ? [] : [new(CodeTargetKind.Property, Base + ".Goblin_Base_C:" + field)];
        var enemy = Enemy("Wolf");
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            player == "" ? $$"""{"Animations":[{"$ref":"{{Montage}}"}]}""" : """{"Animations":[]}"""
        );
        ((Dictionary<string, ComponentRecord>)enemy.Components)["CharacterMesh0"] = new(
            "/Script/Engine.SkeletalMeshComponent",
            Parse(
                $$$"""{"AnimClass":{"$ref":"{{{Blueprint}}}.Wolf_AnimBP_C"},"SkeletalMesh":{"$ref":"/Game/Wolf.Wolf"}}"""
            )
        );
        ((Dictionary<string, ComponentRecord>)enemy.Components)["Box"] = new(
            "/Script/Engine.BoxComponent",
            Parse($$"""{"bGenerateOverlapEvents":{{(reportsTouches ? "true" : "false")}}}""")
        );
        CodeFunction[] functions =
        [
            Function(Base, HitboxTouch, "87c13d6f9b06"),
            Function(Blueprint, "AnimNotify_Enable Collision", "333333333333") with
            {
                Writes = Targets(writes),
                Reads = Targets(reads),
                Calls = ["/Script/Engine.PrimitiveComponent:SetCollisionEnabled"],
            },
            .. ownTouch
                ? [Function(Directory + "Wolf", HitboxTouch, "444444444444")]
                : Array.Empty<CodeFunction>(),
        ];
        var variant = Read(
            Context(
                [enemy],
                functions: functions,
                animations:
                [
                    new(
                        Montage,
                        ["Parryable", "Enable Collision"],
                        player == "" ? [] : [$"{Directory}{player}.{player}_C"],
                        animation
                    ),
                ],
                skeletons: body is null
                    ? []
                    : [new("/Game/Wolf.Wolf", body), new(Blueprint + ".Wolf_AnimBP_C", body)]
            ),
            enemy
        );
        Assert.Equal(
            damages ? CreatureOrdinaryHit.Damage
                : player == "" ? CreatureOrdinaryHit.Unknown
                : CreatureOrdinaryHit.None,
            variant.OrdinaryHit
        );
        Assert.Equal(damages, variant.Levels!.Rows.All(row => row.Damage is not null));
    }

    [Theory]
    [InlineData("Wolf", "Wolf", "Wolf", null)]
    [InlineData("Wolf", "Goblin", "Goblin", false)]
    [InlineData("Wolf", "Wolf", "Goblin", false)]
    [InlineData(null, "Wolf", "Wolf", false)]
    public void ACreatureTheGameCannotAnimateNeverAttacks(
        string? body,
        string blueprint,
        string animation,
        bool? attacks
    )
    {
        var enemy = Attacker("/Game/Wolf.Wolf");
        var variant = Read(
            Context(
                [enemy],
                functions: [Function(Base, HitboxTouch, "87c13d6f9b06")],
                animations: [new("/Game/Montage.Montage", [], [], animation)],
                skeletons:
                [
                    new("/Game/Wolf.Wolf", body),
                    new("/Game/Wolf_AnimBP.Wolf_AnimBP_C", blueprint),
                ]
            ),
            enemy
        );
        Assert.Equal(attacks ?? true, variant.Behaviour.Attacks);
        Assert.Equal(
            attacks is null ? CreatureOrdinaryHit.Unknown : CreatureOrdinaryHit.None,
            variant.OrdinaryHit
        );
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public void AHitboxTheTickNeverShutsHurtsByTouch(bool callsBaseTick, bool touches)
    {
        var enemy = Attacker("/Game/Wolf.Wolf");
        var variant = Read(
            Context(
                [enemy],
                functions:
                [
                    Function(Base, HitboxTouch, "87c13d6f9b06"),
                    Function(Directory + "Wolf", "ReceiveTick", "555555555555") with
                    {
                        Calls = callsBaseTick ? [Base + ":ReceiveTick"] : [],
                    },
                ]
            ),
            enemy
        );
        Assert.Equal(
            touches ? CreatureOrdinaryHit.Touch : CreatureOrdinaryHit.Unknown,
            variant.OrdinaryHit
        );
        Assert.Equal(touches, variant.Levels!.Rows.All(row => row.Damage is not null));
    }

    [Fact]
    public void AnAttackThatTakesTheCreaturesDamageShowsTheDamageOfEachLevel()
    {
        var enemy = Enemy("Wolf");
        var entry = Moves(enemy, "111111111111") with
        {
            OrdinaryHit = CreatureOrdinaryHit.None,
            Attacks =
            [
                new(
                    "Arrow",
                    null,
                    "At range",
                    [],
                    ["Run one"],
                    TakesDamage: true,
                    IgnoresArmor: true
                ),
            ],
        };
        var variant = Read(Context([enemy], moves: [entry]), enemy);
        Assert.Equal(CreatureOrdinaryHit.None, variant.OrdinaryHit);
        Assert.True(variant.Attacks[0].TakesDamage);
        Assert.True(variant.Attacks[0].IgnoresArmor);
        Assert.All(variant.Levels!.Rows, row => Assert.NotNull(row.Damage));
    }

    [Theory]
    [InlineData("SK_BR_Character_Troll_01", true)]
    [InlineData("SK_BR_Character_Troll_02", false)]
    public void TheArmoredTrollKeepsItsMeasuredCritSpotsWhileItKeepsItsMesh(string mesh, bool human)
    {
        var enemy = Enemy("ArmoredHillTroll");
        ((Dictionary<string, ComponentRecord>)enemy.Components!)["CharacterMesh0"] = new(
            "/Script/Engine.SkeletalMeshComponent",
            Parse(
                $$$"""{"SkeletalMesh":{"$ref":"/Game/PolygonFantasyRivals/Meshes/Characters/{{{mesh}}}.{{{mesh}}}"}}"""
            )
        );
        Assert.Equal(
            human ? CreatureCritSockets.Human : CreatureCritSockets.Unknown,
            Read(Context([enemy]), enemy).Defences.CritSockets
        );
    }

    [Theory]
    [InlineData("Mounted_Raider", true)]
    [InlineData("MountedGoblin_Boar_Ranged", false)]
    public void RidersTheMountedAttackTestsForTakeTheirDamage(string rider, bool damages)
    {
        var enemy = Enemy(rider);
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            """{"Animations":[{"$ref":"/Game/Montage.Montage"}]}"""
        );
        var attack = Function(
            Directory + "BehaviorTree/Tasks/PerformMountedAttack",
            "ExecuteUbergraph_PerformMountedAttack",
            "14e3accb3df3"
        );
        Assert.Equal(
            damages ? CreatureOrdinaryHit.Damage : CreatureOrdinaryHit.Unknown,
            Read(Context([enemy], functions: [attack]), enemy).OrdinaryHit
        );
    }

    [Fact]
    public void GrimclawAttacksEvenWithoutAnAttackAnimationOrWrittenMove()
    {
        var enemy = Enemy("GrimclawBurrower");
        var variant = Read(Context([enemy]), enemy);
        Assert.True(variant.Behaviour.Attacks);
        Assert.Equal(CreatureOrdinaryHit.Unknown, variant.OrdinaryHit);
    }

    [Theory]
    [InlineData("BT_GenericAI", HumanoidMesh, "Human")]
    [InlineData("BT_PackAnimalAI", HumanoidMesh, "Unknown")]
    [InlineData("BT_FlyingAI", HumanoidMesh, "Unknown")]
    [InlineData("BT_GenericAI", "/Game/PolyArtWolf/Meshes/SK_Wolf.SK_Wolf", "Unknown")]
    [InlineData("BT_GenericAI", null, "Unknown")]
    public void DefaultCritSocketListNeedsEvidenceOfAHumanoidBody(
        string tree,
        string? mesh,
        string expected
    )
    {
        var enemy = Enemy("Wolf");
        enemy.Components!["BehaviorComponent"].Properties["BehaviorTree"] = new JsonObject
        {
            ["$ref"] = $"/Game/Trees/{tree}.{tree}",
        };
        if (mesh is not null)
            enemy.Properties["SkeletalMesh"] = new JsonObject { ["$ref"] = mesh };
        var crit = Read(Context([enemy]), enemy).Defences.CritSockets;
        Assert.Equal(Enum.Parse<CreatureCritSockets>(expected), crit);
    }

    [Theory]
    [InlineData("""["head"]""", "Own")]
    [InlineData("""[]""", "None")]
    public void AHumanoidCanHaveItsOwnSocketsOrNoSockets(string sockets, string expected)
    {
        var enemy = Enemy("Wolf");
        enemy.Properties["SkeletalMesh"] = new JsonObject { ["$ref"] = HumanoidMesh };
        enemy.Components!["EnemyCritSpotManager"].Properties["Available Crit Sockets"] =
            JsonNode.Parse(sockets);
        var crit = Read(Context([enemy]), enemy).Defences.CritSockets;
        Assert.Equal(Enum.Parse<CreatureCritSockets>(expected), crit);
    }

    [Fact]
    public void MeshSetByCreatureCodeCanIdentifyAHumanoidBody()
    {
        var enemy = Enemy("Wolf");
        var context = Context([enemy]);
        var records = context.Records;
        var setter = Function(
            enemy.Path.Split('.')[0],
            "UserConstructionScript",
            "111111111111"
        ) with
        {
            Owner = enemy.Path,
            Calls = ["virtual:SetSkeletalMesh"],
            Reads = [new CodeTarget(CodeTargetKind.Object, HumanoidMesh)],
        };
        var index = records.Code!;
        var withSetter = new CatalogContext(
            records with
            {
                Code = index with { Functions = [.. index.Functions, setter] },
            },
            context.Items,
            []
        );
        Assert.Equal(CreatureCritSockets.Human, Read(withSetter, enemy).Defences.CritSockets);
    }

    [Fact]
    public void ChangedLevelDrawOmitsLevelsWithoutOmittingIndependentFacts()
    {
        var enemy = Enemy("Wolf", armor: 25);
        var coverage = new Coverage();
        var variant = Read(Context([enemy], drawFingerprint: "222222222222"), enemy, coverage);
        Assert.Null(variant.Levels);
        Assert.Equal(25, variant.Armor);
        var gap = Assert.Single(coverage.Report([]).Gaps.SelectMany(gap => gap.Entries), entry =>
            entry.Detail?.Contains("ExecuteUbergraph_EnemyLevelManager", StringComparison.Ordinal)
            == true
        );
        Assert.Equal("Stale creature fight rule", gap.Label);
    }

    [Theory]
    [InlineData(35, true, "kick-skill,devastating-smash,booters", "")]
    [InlineData(35.5, true, "kick-skill,devastating-smash", "booters")]
    [InlineData(75, true, "kick-skill,devastating-smash", "booters")]
    [InlineData(75.5, true, "kick-skill", "devastating-smash,booters")]
    [InlineData(125, true, "", "kick-skill,devastating-smash,booters")]
    [InlineData(35, false, "", "")]
    public void KnockdownListsPublishedMovesAtTheirExactForceLimits(
        double force,
        bool ragdoll,
        string by,
        string notBy
    )
    {
        var enemy = Enemy("Wolf");
        enemy.Properties["Force Required for Knockdown"] = force;
        enemy.Properties["Can Be Ragdolled"] = ragdoll;
        var knockdown = Read(Context([enemy]), enemy).Defences.Knockdown;
        Assert.NotNull(knockdown);
        Assert.Equal(
            by.Split(',', StringSplitOptions.RemoveEmptyEntries),
            knockdown.By.Select(move => move.Slug)
        );
        Assert.Equal(
            notBy.Split(',', StringSplitOptions.RemoveEmptyEntries),
            knockdown.NotBy.Select(move => move.Slug)
        );
    }

    [Fact]
    public void ChangedKnockdownMoveIsNotClassifiedOnEitherSide()
    {
        var enemy = Enemy("Wolf");
        enemy.Properties["Force Required for Knockdown"] = 75;
        enemy.Properties["Can Be Ragdolled"] = true;
        var coverage = new Coverage();
        var knockdown = Read(
            Context([enemy], booterFingerprint: "222222222222"),
            enemy,
            coverage
        ).Defences.Knockdown;
        Assert.NotNull(knockdown);
        Assert.Equal(["kick-skill", "devastating-smash"], knockdown.By.Select(move => move.Slug));
        Assert.Empty(knockdown.NotBy);
        Assert.Contains(coverage.Report([]).Gaps.SelectMany(gap => gap.Entries), entry =>
            entry.Label == "Stale creature fight rule"
            && entry.Detail!.Contains(
                "ExecuteUbergraph_Foot_Armor_Booters changed.",
                StringComparison.Ordinal
            )
        );
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void CurrentFightTextAddsEveryLinkTargetToTheCatalog(bool published)
    {
        var result = CatalogWithFightText("item:fang", published: published);
        Assert.Equal("hide", result.Links["item:hide"].Slug);
        Assert.Equal("wolf", result.Links["creature:wolf"].Slug);
        Assert.Equal("fang", result.Links["item:fang"].Slug);
    }

    [Fact]
    public void ALinkToAnUnknownTargetInFightTextFailsTheCatalog()
    {
        var error = Assert.Throws<InvalidDataException>(() => CatalogWithFightText("item:missing"));
        Assert.Contains("Creature Wolf links to item:missing", error.Message);
    }

    [Fact]
    public void LinksInStaleFightTextAreNotResolved()
    {
        var result = CatalogWithFightText("item:missing", stale: true);
        Assert.DoesNotContain("item:hide", result.Links.Keys);
    }

    private static CatalogResult CatalogWithFightText(
        string detailTarget,
        bool published = true,
        bool stale = false
    )
    {
        var enemy = Enemy("Wolf");
        var source = published ? enemy : Enemy("Offstage");
        var hide = DropItem("Hide");
        var fang = DropItem("Fang");
        enemy.Properties["Loot Table"] = Parse($$"""{"$map":[[{"$ref":"{{hide.Path}}"},1]]}""");
        var moves = Moves(source, stale ? "222222222222" : "111111111111") with
        {
            Attacks = [new("Pounce", null, "Melee", ["Drops [Hide](item:hide)"], ["Run one"])],
            Defences =
            [
                new(
                    "Weak point",
                    "Has a weak point.",
                    "Look at [Wolf](creature:wolf)",
                    $"Use [Fang]({detailTarget})",
                    ["Run one"]
                ),
            ],
        };
        ClassRecord[] classes = published ? [hide, fang, enemy] : [hide, fang, enemy, source];
        return CatalogBuilder.Build(
            Context(classes, moves: [moves]).Records,
            [],
            [new EnemyDropMechanism()]
        );
    }

    [Fact]
    public void SameNameWithDifferentFactsKeepsVariantsAndTheirPlacesInBothOutputs()
    {
        var item = DropItem("Hide");
        var records = new[]
        {
            Enemy("A", armor: 10),
            Enemy("B", armor: 20),
            Enemy("C", armor: 10),
            Enemy("Unplaced", armor: 30),
        };
        foreach (var enemy in records)
            enemy.Properties["Loot Table"] = Parse($$"""{"$map":[[{"$ref":"{{item.Path}}"},1]]}""");
        var levels = records
            .Take(3)
            .Select(enemy => new LevelRecord(
                "/Game/Place" + ItemIdentity.ClassName(enemy.Path),
                [],
                [new ActorRecord("Placed", enemy.Path, new JsonObject())]
            ))
            .ToArray();
        static CreaturePortrait Image(string hash) =>
            new(hash, 800, 1024, new(380, 114, "head"), new(40, 40, 720, 944), new([], [], [], []));
        var rolling = new CreaturePortraitSet(true, [Image("one"), Image("two")]);
        var fixedLook = new CreaturePortraitSet(false, [Image("three")]);
        var result = CatalogBuilder.Build(
            Context([item, .. records], levels: levels).Records,
            [],
            [new EnemyDropMechanism()],
            creaturePortraits: new Dictionary<string, Dictionary<string, CreaturePortraitSet>>
            {
                ["wolf"] = new()
                {
                    [records[0].Path] = rolling,
                    [records[1].Path] = fixedLook,
                    [records[2].Path] = rolling,
                },
            }
        );
        Assert.NotNull(result.Creatures);
        var page = Assert.Single(result.Creatures.Pages);
        Assert.Equal(
            records.Select(enemy => enemy.Path).Order(StringComparer.Ordinal),
            result.Creatures.PortraitClasses[page.Slug]
        );
        Assert.Equal([rolling, fixedLook], page.Portraits);
        Assert.NotNull(page.Fight);
        Assert.Equal(2, page.Fight.Variants.Count);
        var armored = Assert.Single(page.Fight.Variants, variant => variant.Armor == 10);
        Assert.Equal(2, armored.Classes);
        Assert.Equal(["Place:Place A", "Place:Place C"], armored.Places.Select(place => place.Key));
        Assert.Equal(["one", "two"], armored.PortraitHashes);
        var other = Assert.Single(page.Fight.Variants, variant => variant.Armor == 20);
        Assert.Equal(1, other.Classes);
        Assert.Equal("Place:Place B", Assert.Single(other.Places).Key);
        Assert.Equal(["three"], other.PortraitHashes);
        var summary = Assert.Single(result.Creatures.Index.Creatures);
        Assert.Equal(page.Fight, summary.Fight);
        Assert.Equal(page.Portraits, summary.Portraits);
    }

    private static CreatureVariant Read(
        CatalogContext context,
        ClassRecord enemy,
        Coverage? coverage = null,
        params string[] startableQuests
    )
    {
        var fight = new CreatureFightReader(
            context,
            coverage ?? new(),
            KnockdownReference,
            (startableQuests is [] ? ["Field", "Special"] : startableQuests).ToHashSet()
        ).Read("Wolf", [enemy.Path]);
        Assert.NotNull(fight);
        return Assert.Single(fight.Variants);
    }

    private static JsonObject Parse(string json) => JsonNode.Parse(json)!.AsObject();

    private static ClassRecord DropItem(string name) =>
        new(
            $"/Game/Items/{name}.{name}_C",
            [ItemIdentity.BaseItem],
            Parse(
                $$$$"""{"ItemInfo":{"ItemName":{"$text":"{{{{name}}}}"},"ItemType":{"$enum":"Category::Material","display":"Material"}}}"""
            )
        );

    private static EntityReference? KnockdownReference(string path) =>
        ItemIdentity.ClassName(path) switch
        {
            "Kick_Skill" => new(EntityKind.Skill, path, "Kick Skill", "kick-skill", null),
            "Skill_DevistatingSmash" => new(
                EntityKind.Skill,
                path,
                "Devastating Smash",
                "devastating-smash",
                null
            ),
            "Foot_Armor_Booters" => new(EntityKind.Item, path, "Booters", "booters", null),
            _ => null,
        };

    private static ClassRecord Enemy(string id, double armor = 0) =>
        new(
            $"{Directory}{id}.{id}_C",
            [Base + ".Goblin_Base_C"],
            Parse(
                $$"""{"Enemy Name":{"$text":"Wolf"},"Use Stamina Instead of Armor":false,"MaxHealth":75,"EXP on kill":10,"Damage":35,"Armor":{{armor}},"Objectives To Progress Upon Killing Enemy":["KillWolves"]}"""
            )
        )
        {
            Components = new Dictionary<string, ComponentRecord>
            {
                ["EnemyLevelManager"] = new(Manager + ".EnemyLevelManager_C", new()),
                ["BehaviorComponent"] = new(Behaviour + ".BP_BehaviorComponent_C", new()),
                ["EnemyCritSpotManager"] = DefaultCritSockets(),
            },
        };

    /// <summary>A creature with a body, an animation Blueprint and one melee animation.</summary>
    private static ClassRecord Attacker(string body)
    {
        var enemy = Enemy("Wolf");
        enemy.Components!["BehaviorComponent"].Properties["AttackMeleeBehaviorConfig"] = Parse(
            """{"Animations":[{"$ref":"/Game/Montage.Montage"}]}"""
        );
        ((Dictionary<string, ComponentRecord>)enemy.Components)["CharacterMesh0"] = new(
            "/Script/Engine.SkeletalMeshComponent",
            Parse(
                $$$"""{"AnimClass":{"$ref":"/Game/Wolf_AnimBP.Wolf_AnimBP_C"},"SkeletalMesh":{"$ref":"{{{body}}}"}}"""
            )
        );
        return enemy;
    }

    private static ComponentRecord DefaultCritSockets() =>
        new(
            Crit + ".EnemyCritSpotManager_C",
            Parse("""{"Available Crit Sockets":["head","spine_01"]}""")
        );

    private static CreatureMoveEntry Moves(ClassRecord enemy, string fingerprint) =>
        new(
            enemy.Path,
            CreatureOrdinaryHit.Damage,
            [new("Pounce", null, "Melee", [], ["Run one"])],
            [new("Weak point", "Has a weak point.", "A foot", null, ["Run one"])],
            ["PounceQuest"],
            [
                [enemy.Path.Split('.')[0] + ":Attack", fingerprint],
            ]
        );

    private static CatalogContext Context(
        IReadOnlyList<ClassRecord> classes,
        IReadOnlyList<CreatureMoveEntry>? moves = null,
        IReadOnlyList<LevelRecord>? levels = null,
        string drawFingerprint = "f2aac1db9656",
        string booterFingerprint = "17426feb6f1b",
        IReadOnlyList<CodeFunction>? functions = null,
        IReadOnlyList<AnimationRecord>? animations = null,
        IReadOnlyList<SkeletonRecord>? skeletons = null
    )
    {
        var tables = new TableRecord(
            QuestTable,
            null,
            [
                new(
                    "Field",
                    Parse(
                        """{"DisplayName":{"$text":"Field quest"},"Objectives":{"$map":[["KillWolves",{}]]}}"""
                    )
                ),
                new(
                    "Special",
                    Parse(
                        """{"DisplayName":{"$text":"Special quest"},"Objectives":{"$map":[["PounceQuest",{}]]}}"""
                    )
                ),
            ]
        );
        var records = new CatalogRecords(
            new BuildRecord(1, 1, []),
            [
                .. classes,
                new(
                    Manager + ".EnemyLevelManager_C",
                    [],
                    Parse("""{"Base Level":1,"Max Level":5}""")
                ),
                new(
                    Behaviour + ".BP_BehaviorComponent_C",
                    [],
                    Parse(
                        """
                        {
                          "BehaviorTree":{"$ref":"/Game/Trees/BT_GenericAI.BT_GenericAI"},
                          "AttackMeleeBehaviorConfig":{"Animations":[]},
                          "AttackRangedBehaviorConfig":{"Animations":[]}
                        }
                        """
                    )
                ),
                new ClassRecord(Base + ".Goblin_Base_C", [], new())
                {
                    Components = new Dictionary<string, ComponentRecord>
                    {
                        ["EnemyCritSpotManager"] = DefaultCritSockets(),
                    },
                },
            ],
            [tables],
            [],
            levels ?? [],
            [],
            [],
            []
        )
        {
            CreatureMoves = moves ?? [],
            Animations = animations ?? [],
            Skeletons = skeletons ?? [],
            Code = new CodeIndex(
                [
                    Function(Manager, "Initialize", "b789dddb62b3"),
                    Function(Manager, "Finalize Level", "9d11132b2524"),
                    Function(Manager, "ExecuteUbergraph_EnemyLevelManager", drawFingerprint),
                    Function(Manager, "Set Stat Multiplier", "c2e996dea715"),
                    Function(Base, "Add EXP", "17bc1e8a6f06"),
                    Function(Base, "Die", "45b81233a9fd"),
                    Function(Base, "Recieve Damage", "efcd07c850d5"),
                    Function(Base, "ExecuteUbergraph_Goblin_Base", "32b59417cb15"),
                    Function(Base, "Block Player Attack", "2ff5f3fffbb0"),
                    Function(Base, "Damage From Player Melee", "e564f3a0bf8c"),
                    Function(Bar, "Get Armor Numbers", "bc5665ce7d29"),
                    Function(Bar, "ExecuteUbergraph_W_ProgressBar_RedWORKING", "99d12296922a"),
                    Function(Behaviour, "CheckForDistanceTriggers", "220e6c3e04ec"),
                    Function(Behaviour, "SetDefaults", "0a26f4f0989a"),
                    Function(Behaviour, "PlayAnimation", "07eecddfb061"),
                    Function(Behaviour, "DoRangedAttack", "d2f420505ff6"),
                    Function(Behaviour, "OnDelayTrigger", "8b973cf721dd"),
                    Function(Behaviour, "ChangeBehavior", "435071dbb340"),
                    Function(Base, "Damage From Player Arrow", "27ed23f553dc"),
                    Function(Base, "ReceiveTick", "82a621aae347"),
                    Function(
                        "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2",
                        "TakeDamage",
                        "7f4476165959"
                    ),
                    Function(Base, "Check area around self for physics objects", "cae79665fdea"),
                    Function(
                        "/Game/BloodlinesAlpha/Weapons/Arrow",
                        "ExecuteUbergraph_Arrow",
                        "0684cf3f2cd9"
                    ),
                    Function(
                        Directory + "BehaviorTree/Services/BTS_CheckDistance",
                        "ExecuteUbergraph_BTS_CheckDistance",
                        "f7ddd59db8b5"
                    ),
                    Function(
                        Directory + "BehaviorTree/Services/BTS_Parkour",
                        "ExecuteUbergraph_BTS_Parkour",
                        "dcb404ff7d9c"
                    ),
                    Function(
                        Directory + "BehaviorTree/EnemySpecialAttackManager",
                        "ExecuteUbergraph_EnemySpecialAttackManager",
                        "8d47ae7e146a"
                    ),
                    Function(
                        Directory + "Bandit_Longbowman",
                        "ExecuteUbergraph_Bandit_Longbowman",
                        "8a41fd95e269"
                    ),
                    Function(
                        Directory + "UndeadCrossbowman",
                        "ExecuteUbergraph_UndeadCrossbowman",
                        "c8e22c4501f8"
                    ),
                    Function(
                        Directory + "Bear_Sitting",
                        "ExecuteUbergraph_Bear_Sitting",
                        "04fc24317602"
                    ),
                    Function(
                        Directory + "BehaviorTree/Tasks/BTT_AttackTarget",
                        "ExecuteUbergraph_BTT_AttackTarget",
                        "47b42f0e71d0"
                    ),
                    Function(
                        Directory + "BehaviorTree/Services/BTS_AttackTargetRanged",
                        "ExecuteUbergraph_BTS_AttackTargetRanged",
                        "e2803b338a68"
                    ),
                    Function(Grimclaw, "ExecuteUbergraph_GrimclawBurrower", "73249625a40c"),
                    Function(Crit, "Check Crit Spawn Chance", "4cabbfb8c535"),
                    Function(Crit, "ExecuteUbergraph_EnemyCritSpotManager", "19242bb3cc5f"),
                    Function(
                        Directory + "Undead_CryptTarge",
                        "ExecuteUbergraph_Undead_CryptTarge",
                        "08dd0ac85dc1"
                    ),
                    Function(
                        "/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2",
                        "ExecuteUbergraph_FirstPersonCharacter2",
                        "a70e1516bfd7"
                    ),
                    Function(
                        "/Game/UltimateSkillSystem/SkillSystemSkill/Kick_Skill",
                        "ExecuteUbergraph_Kick_Skill",
                        "2086ef8aaacc"
                    ),
                    Function(
                        "/Game/UltimateSkillSystem/SkillSystemSkill/Skill_DevistatingSmash",
                        "ExecuteUbergraph_Skill_DevistatingSmash",
                        "2cbac2094859"
                    ),
                    Function(
                        "/Game/BloodlinesAlpha/Interactables/Armor/Feet/Foot_Armor_Booters",
                        "ExecuteUbergraph_Foot_Armor_Booters",
                        booterFingerprint
                    ),
                    .. classes.Select(enemy =>
                        Function(
                            enemy.Path.Split('.')[0],
                            "Attack",
                            enemy.Path.StartsWith(Grimclaw + ".", StringComparison.Ordinal)
                                ? "b2f4aee7b3d4"
                                : "111111111111"
                        )
                    ),
                    .. functions ?? [],
                ],
                [],
                []
            ),
        };
        return new CatalogContext(records, new Dictionary<string, ItemPage>(), []);
    }

    private static CodeFunction Function(string package, string name, string fingerprint) =>
        new(package, package, name, false, fingerprint, CodeParseStatus.Complete, [], [], [], []);
}
