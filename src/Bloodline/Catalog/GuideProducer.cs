using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>Reviewed routes only. Keep the original dialogue and commerce identities in the
/// graph. A destination may represent several of those roles but never a shared display name.</summary>
internal sealed class GuideProducer
{
    private readonly List<(EntityReference Entity, string Town, string Role, int Offers)> people =
    [];
    private readonly List<(
        EntityReference Entity,
        EntityReference Giver,
        QuestStage Stage
    )> quests = [];
    public IEnumerable<EntityReference> References =>
        people.Select(p => p.Entity).Concat(quests.Select(q => q.Entity));

    public static GuideProducer Review(PeopleQuestIndex index)
    {
        var result = new GuideProducer();
        if (index.BuildId != 24464547)
            return result;
        void Include(
            string actor,
            string town,
            string slug,
            string role,
            int offers,
            string? row = null,
            string? questSlug = null
        )
        {
            var speaker = index.Speakers.Single(s =>
                s.Placement.EndsWith(":PersistentLevel." + actor, StringComparison.Ordinal)
                && s.Place?.Name == town
            );
            var person = speaker.Person with { Kind = EntityKind.Character, Slug = slug };
            result.people.Add((person, town, role, offers));
            if (row is null)
                return;
            var stage = index.Stages.Single(s => s.Row == row);
            foreach (var action in new[] { "start", "finish" })
                if (
                    !index.Events.Any(e =>
                        e.Dialogue == speaker.Dialogue
                        && e.QuestKey == stage.Key
                        && e.Role == action
                    )
                )
                    throw new InvalidDataException($"Missing {action} for {row} at {actor}");
            result.quests.Add(
                (
                    new(EntityKind.QuestGuide, stage.Key, stage.Title!, questSlug, null),
                    person,
                    stage
                )
            );
        }
        Include("MarcusReed_2", "Elderglen", "marcus-reed", "Lionsmane merchant", 6);
        Include(
            "NessaFlannery",
            "Brittlebean Hold",
            "nessa-flannery",
            "Quest giver and merchant",
            17,
            "TheDwarvenCache",
            "the-dwarven-cache"
        );
        Include(
            "ThomasDornscheidt_2",
            "Harbinger Stronghold",
            "thomas-dornscheidt",
            "Artificer",
            0,
            "DornscheidsBot",
            "dornscheidts-bot"
        );
        return result;
    }

    public GuideIndex Publish(EntityGraph graph)
    {
        EntityReference Find(EntityKind kind, string name) =>
            graph.Entities.Single(d => d.Entity.Kind == kind && d.Entity.Name == name).Entity;
        var profiles = people
            .Select(p =>
            {
                var offers = graph
                    .Relations.Where(r =>
                        r.Source.Kind == EntityKind.Merchant
                        && r.Source.Key == p.Entity.Key
                        && r.Kind is "Shop" or "CurrencyShop"
                    )
                    .OrderBy(r => r.Target.Name, StringComparer.Ordinal)
                    .Select(r =>
                    {
                        var price = r.Attributes!.Price!;
                        return new GuideOffer(
                            r.Target,
                            price.Amount,
                            price.Currency,
                            price.RelationId
                        );
                    })
                    .ToArray();
                if (offers.Length != p.Offers)
                    throw new InvalidDataException($"Review stock for {p.Entity.Name}");
                return new CharacterGuide(p.Entity, Find(EntityKind.Place, p.Town), p.Role, offers);
            })
            .ToArray();
        var routes = quests
            .Select(q =>
            {
                var stage = q.Stage;
                GuideMaterial Material(string id, string name) =>
                    new(
                        Find(EntityKind.Item, name),
                        stage.Objectives.Single(o => o.Id == id).Required!.Value
                    );
                long gold = stage.ConfiguredGold!.Value,
                    xp = stage.ConfiguredXp!.Value;
                return stage.Row switch
                {
                    "DornscheidsBot" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        profiles.Single(p => p.Entity == q.Giver).Place,
                        "Help Thomas build a bot that retrieves items for you.",
                        "Ask about his research and offer to help him build the bot.",
                        "Bring both materials together.",
                        "Tell him you have everything. You keep the lens and ore after the hand-in.",
                        [
                            Material("Deliver_MagLens_Thomas", "Magnifying Lens"),
                            Material("Deliver_CopperOre_Thomas", "Copper Ore"),
                        ],
                        gold,
                        xp,
                        0,
                        Find(EntityKind.Item, "Item Retrieval Drone"),
                        "I’d gladly take it!",
                        false
                    ),
                    "TheDwarvenCache" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "The Mines of Monlodir"),
                        "Nessa wants the dwarven spirits hidden beneath Monlodir Fortress.",
                        "Turn in Liquid Assets and agree to her next job in the same conversation.",
                        "Retrieve the dwarven spirits from the quest chest in",
                        "Hand over the spirits. Continue the conversation to collect the extra gold, then speak to her again to browse her shop.",
                        [],
                        gold,
                        xp,
                        1500,
                        null,
                        null,
                        true
                    ),
                    _ => throw new InvalidDataException(stage.Row),
                };
            })
            .OrderBy(q => q.Entity.Name, StringComparer.Ordinal)
            .ToArray();
        return new(profiles, routes);
    }
}
