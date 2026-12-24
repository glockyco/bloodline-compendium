using System.Text.Json.Nodes;
using Bloodline.Catalog;
using Bloodline.Records;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class PeopleQuestIndexTests
{
    [Fact]
    public void DataWithoutReviewsKeepsCandidatesPrivate() =>
        Assert.Empty(GuideProducer.Review(Read(), null).References);

    [Fact]
    public void EvidenceFollowsTheQuestItsPredecessorsAndItsDialogues()
    {
        var index = Read();
        var two = new[] { index.Stages.Single(s => s.Row == "Two") };
        var before = index.Evidence(two);
        string After(string source) =>
            (
                index with
                {
                    Fingerprints = new Dictionary<string, string>(index.Fingerprints)
                    {
                        [source] = "changed",
                    },
                }
            ).Evidence(two);
        Assert.NotEqual(before, After("/Game/DT_UQC_Quests.DT_UQC_Quests:Two"));
        Assert.NotEqual(before, After("/Game/DT_UQC_Quests.DT_UQC_Quests:One"));
        Assert.NotEqual(before, After("/Game/Talk.Talk"));
        Assert.Equal(before, After("/Game/Unrelated.Unrelated"));
    }

    [Fact]
    public void ChangedAndRemovedGuidesStopTheCatalog()
    {
        var reviews = new Dictionary<string, string> { ["kept"] = "a", ["changed"] = "b" };
        GuideProducer.CheckReviews(reviews, reviews);
        var error = Assert.Throws<InvalidDataException>(() =>
            GuideProducer.CheckReviews(
                new Dictionary<string, string> { ["kept"] = "a", ["changed"] = "c" },
                new Dictionary<string, string>(reviews) { ["gone"] = "d" }
            )
        );
        Assert.Contains("\"changed\": \"c\"", error.Message);
        Assert.Contains("\"gone\" has no guide", error.Message);
        Assert.DoesNotContain("kept", error.Message);
    }

    [Theory]
    [InlineData("BasicTheory1", "ReturnToCrikhael", false)]
    [InlineData("CrackingStone_Improved_5", "Return to Theo", false)]
    [InlineData("ALessonInColdPrecision", "KillEnemiesCryomancy", true)]
    public void DistinguishesReturnVisitsFromAutomaticPayouts(
        string row,
        string objective,
        bool expected
    )
    {
        var stage = Read().Stages.First() with
        {
            Row = row,
            Objectives = [new(objective, null, 1)],
            AutoCompletes = true,
        };
        Assert.Equal(expected, GuideProducer.EndsWithoutVisit(stage));
        Assert.False(GuideProducer.EndsWithoutVisit(stage with { AutoCompletes = false }));
    }

    [Fact]
    public void FollowsExplicitAutomaticStartsOnly()
    {
        var index = Read();
        Assert.Equal(["One", "Two"], index.ReviewedSequence("One", "Two").Select(s => s.Row));
        Assert.Throws<InvalidDataException>(() => index.ReviewedSequence("Two", "One"));
        Assert.Throws<InvalidDataException>(() => index.ReviewedSequence("One", "Two", "One"));
    }

    [Fact]
    public void AQuestCanStartOnlyThroughAPlacedSpeakerOrAnotherQuest()
    {
        var index = Read();
        Assert.Equal(["ONE", "TWO"], index.Startable().Order());
        Assert.Empty((index with { Speakers = [] }).Startable());
        Assert.Equal(
            ["Two"],
            (
                index with
                {
                    Speakers = [],
                    Stages = [index.Stages[0], index.Stages[1] with { HasBountyNote = true }],
                }
            ).Startable()
        );
    }

    [Fact]
    public void SpeakerReviewRequiresUniquePlacementInTheNamedTown()
    {
        var index = Read();
        var speaker = index.Speakers[0] with
        {
            Placement = "/Game/First:PersistentLevel.Merchant",
            Place = new(EntityKind.Place, "place", "Town", "town", null),
        };
        index = index with { Speakers = [speaker] };
        Assert.Equal(speaker, index.ReviewedSpeaker("Merchant", "Town"));
        Assert.Throws<InvalidDataException>(() => index.ReviewedSpeaker("Merchant", "Other"));
        Assert.Throws<InvalidDataException>(() => index.ReviewedSpeaker("chant", "Town"));
        var duplicate = index with
        {
            Speakers =
            [
                speaker,
                speaker with
                {
                    Placement = "/Game/Second:PersistentLevel.Merchant",
                },
            ],
        };
        Assert.Throws<InvalidDataException>(() => duplicate.ReviewedSpeaker("Merchant", "Town"));
    }

    private static JsonObject Data(string json) => JsonNode.Parse(json)!.AsObject();

    private static PeopleQuestIndex Read()
    {
        const string actor = "/Game/Actor.Actor_C";
        const string talk = "/Game/Talk.Talk";
        const string start = "/Game/AddQuestDialogue.AddQuestDialogue_C";
        var records = new CatalogRecords(
            new BuildRecord(1, 2, []),
            [
                new ClassRecord(
                    actor,
                    [],
                    Data(
                        """{"Full Name":{"$text":"Ren"},"Dialogue":{"$ref":"/Game/Other.Other"}}"""
                    )
                ),
                new ClassRecord(start, [], Data("""{"Quest":"ONE"}""")),
            ],
            [
                new TableRecord(
                    "/Game/DT_UQC_Quests.DT_UQC_Quests",
                    null,
                    [
                        new TableRow(
                            "One",
                            Data(
                                """{"DisplayName":{"$text":"Repair"},"Objectives":{"$map":[["Nails",{"DisplayName":{"$text":"Bring nails"},"RequiredProgress":6}]]},"AcceptNewQuestsOnFinished":["TWO"],"Reward":{"Gold":10}}"""
                            )
                        ),
                        new TableRow(
                            "Two",
                            Data("""{"DisplayName":{"$text":"Repair"},"Reward":{"XP":30}}""")
                        ),
                    ]
                ),
            ],
            [],
            [
                new LevelRecord(
                    "/Game/Valley.Valley",
                    [],
                    [
                        new ActorRecord("First", actor, new JsonObject()),
                        new ActorRecord(
                            "Second",
                            actor,
                            Data(
                                """{"Full Name":{"$text":"Sol"},"Dialogue":{"$ref":"/Game/Talk.Talk"}}"""
                            )
                        ),
                    ]
                ),
            ],
            [
                new AssetRecord(
                    talk,
                    "Dialogue",
                    Data(
                        """{"Data":[{"id":0,"Links":[5,8,90]},{"id":5,"Links":[0,8],"Events":[{"$ref":"Start"}]},{"id":8,"Events":[{"$ref":"End"},{"$ref":"Unresolved"}]},{"id":4,"Events":[{"$ref":"Orphan"}]}]}"""
                    ),
                    [
                        new InnerObjectRecord("Start", start, new JsonObject()),
                        new InnerObjectRecord(
                            "End",
                            "/Game/CompleteQuest.CompleteQuest_C",
                            Data("""{"Quest":"Two"}""")
                        ),
                        new InnerObjectRecord("Orphan", start, new JsonObject()),
                        new InnerObjectRecord("Unresolved", start, Data("""{"Quest":"Missing"}""")),
                    ]
                ),
            ],
            [],
            []
        );
        return PeopleQuestIndex.Build(
            new CatalogContext(records, new Dictionary<string, ItemPage>(), [])
        );
    }

    [Fact]
    public void UsesThePlacedSpeakerAndConversation()
    {
        var index = Read();
        var first = index.Speakers.Single(s => s.Person.Name == "Ren");
        var second = index.Speakers.Single(s => s.Person.Name == "Sol");
        Assert.NotEqual(first.Person.Key, second.Person.Key);
        Assert.NotEqual(first.Placement, second.Placement);
        Assert.Null(second.Place);
        Assert.Equal("/Game/Other.Other", first.Dialogue);
        Assert.All(index.Events, e => Assert.Equal(second.Dialogue, e.Dialogue));
    }

    [Fact]
    public void KeepsRowIdentityAndAmountsAcrossSharedTitles()
    {
        var index = Read();
        var one = index.Stages.Single(s => s.Row == "One");
        var two = index.Stages.Single(s => s.Row == "Two");
        Assert.Equal(one.Title, two.Title);
        Assert.NotEqual(one.Key, two.Key);
        Assert.Equal(new QuestTarget("Nails", "Bring nails", 6), Assert.Single(one.Objectives));
        Assert.Equal(10, one.ConfiguredGold);
        Assert.Null(two.ConfiguredGold);
        Assert.Equal(30, two.ConfiguredXp);
        Assert.Equal(one.Key, index.Events.Single(e => e.Event == "Start").QuestKey);
        Assert.Equal(two.Key, index.Events.Single(e => e.Role == "finish").QuestKey);
    }

    [Fact]
    public void FollowsEachReachableNodeOnceAndRetainsUnresolvedRows()
    {
        var events = Read().Events;
        Assert.Equal(3, events.Count);
        Assert.DoesNotContain(events, e => e.Event == "Orphan");
        var unresolved = events.Single(e => e.Row == "Missing");
        Assert.Null(unresolved.QuestKey);
        Assert.Equal(8, unresolved.Node);
    }
}
