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
        EntityReference Finisher,
        QuestStage Stage
    )> quests = [];
    public IEnumerable<EntityReference> References =>
        people.Select(p => p.Entity).Concat(quests.Select(q => q.Entity));

    public static GuideProducer Review(PeopleQuestIndex index)
    {
        var result = new GuideProducer();
        if (index.BuildId != 24464547)
            return result;
        var dialogues = new Dictionary<EntityReference, string>();
        EntityReference Include(string actor, string town, string slug, string role, int offers)
        {
            var speaker = index.Speakers.Single(s =>
                s.Placement.EndsWith(":PersistentLevel." + actor, StringComparison.Ordinal)
                && s.Place?.Name == town
            );
            var person = speaker.Person with { Kind = EntityKind.Character, Slug = slug };
            result.people.Add((person, town, role, offers));
            dialogues.Add(person, speaker.Dialogue);
            return person;
        }
        void Route(string row, string slug, EntityReference giver, EntityReference? finish = null)
        {
            var stage = index.Stages.Single(s => s.Row == row);
            var finisher = finish ?? giver;
            foreach (var (role, person) in new[] { ("start", giver), ("finish", finisher) })
                if (
                    !index.Events.Any(e =>
                        e.Dialogue == dialogues[person] && e.QuestKey == stage.Key && e.Role == role
                    )
                )
                    throw new InvalidDataException($"Missing {role} for {row} at {person.Name}");
            result.quests.Add(
                (
                    new(EntityKind.QuestGuide, stage.Key, stage.Title!, slug, null),
                    giver,
                    finisher,
                    stage
                )
            );
        }
        var baird = Include(
            "Braid_FastFingers_2",
            "Brittlebean Hold",
            "baird-fast-fingers",
            "Company of Thieves",
            0
        );
        var eamon = Include(
            "EamonFlannery",
            "Brittlebean Hold",
            "eamon-flannery",
            "Quest giver and merchant",
            5
        );
        Route("AnHonestMistake", "an-honest-mistake", eamon);
        Route("FiveFingers", "five-fingers", eamon);
        Route("VouchedFor", "vouched-for", eamon, baird);
        var cillian = Include(
            "NaiveMerchant2",
            "Brittlebean Hold",
            "father-cillian",
            "Priest of Arosa",
            0
        );
        Route("AMatterOfFaith", "a-matter-of-faith", cillian);
        var lorcan = Include(
            "LorcanKavanagh",
            "Brittlebean Hold",
            "lorcan-kavanagh",
            "Heist specialist",
            0
        );
        Route("TheFirstHeist", "the-first-heist", lorcan);
        Route("TheDukesLetter", "the-dukes-letter", lorcan);
        Include("MarcusReed_2", "Elderglen", "marcus-reed", "Lionsmane merchant", 6);
        var marek = Include(
            "HarbingerStrongholdGroundskeeper_2",
            "Harbinger Stronghold",
            "marek-osterhout",
            "Groundskeeper",
            0
        );
        Route("MoldOntheWalls", "mold-on-the-walls", marek);
        var nessa = Include(
            "NessaFlannery",
            "Brittlebean Hold",
            "nessa-flannery",
            "Quest giver and merchant",
            17
        );
        Route("LiquidAssets", "liquid-assets", nessa);
        Route("TheDwarvenCache", "the-dwarven-cache", nessa);
        var pembroke = Include(
            "PembrokeWells_2",
            "Harbinger Stronghold",
            "pembroke-wells",
            "Quartermaster",
            0
        );
        Route("PotionBasics", "potion-basics", pembroke);
        var thomas = Include(
            "ThomasDornscheidt_2",
            "Harbinger Stronghold",
            "thomas-dornscheidt",
            "Artificer",
            0
        );
        Route("DornscheidsBot", "dornscheidts-bot", thomas);
        return result;
    }

    public GuideIndex Publish(EntityGraph graph)
    {
        EntityReference Find(EntityKind kind, string name) =>
            graph.Entities.Single(d => d.Entity.Kind == kind && d.Entity.Name == name).Entity;
        var profiles = people
            .Select(p =>
            {
                var rows = graph
                    .Relations.Where(r =>
                        r.Source.Kind == EntityKind.Merchant
                        && r.Source.Key == p.Entity.Key
                        && r.Kind is "Shop" or "CurrencyShop"
                    )
                    .OrderBy(r => r.Target.Name, StringComparer.Ordinal)
                    .ToArray();
                var access = rows.FirstOrDefault()?.Conditions ?? [];
                if (rows.Any(r => !r.Conditions.SequenceEqual(access)))
                    throw new InvalidDataException($"Review offer conditions for {p.Entity.Name}");
                var offers = rows.Select(r => new GuideOffer(r.Target, r.Attributes!.Price!))
                    .ToArray();
                if (offers.Length != p.Offers)
                    throw new InvalidDataException($"Review stock for {p.Entity.Name}");
                return new CharacterGuide(
                    p.Entity,
                    Find(EntityKind.Place, p.Town),
                    p.Role,
                    access,
                    offers
                )
                {
                    ShortName = p.Entity.Slug == "father-cillian" ? p.Entity.Name : null,
                    Story = p.Entity.Slug switch
                    {
                        "baird-fast-fingers" =>
                            "Baird welcomes recruits as Footpads. He has two rules for the Company of Thieves. No killing, and no stealing in Brittlebean.",
                        "eamon-flannery" =>
                            "Eamon works on the fence beside the wheat fields. Ask him why the locals do their stealing elsewhere.",
                        "father-cillian" =>
                            "Father Cillian once served in the Sultan's palace. In Brittlebean he hears confessions in a church with a broken floor. Ask him why a priest of Arosa would help thieves.",
                        "lorcan-kavanagh" =>
                            "Lorcan plans heists at a desk covered in papers beside the stairs. He starts new recruits on a small robbery before trusting them with work for Baird.",
                        "nessa-flannery" =>
                            "Nessa tends the village bar. She sends you in search of expensive spirits to restock it.",
                        _ => null,
                    },
                };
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
                GuideMaterial Ingredient(string name, string preparation)
                {
                    var item = Find(EntityKind.Item, name);
                    var amount = graph
                        .Relations.Single(r =>
                            r.Kind == "Dialogue"
                            && r.Source.Kind == EntityKind.Person
                            && r.Source.Key == q.Giver.Key
                            && r.Target.Key == item.Key
                        )
                        .Attributes?.Amount;
                    if (amount is null || amount.Min != amount.Max || amount.Min < 1)
                        throw new InvalidDataException(
                            $"Review starting ingredients for {stage.Row}"
                        );
                    return new(item, amount.Min) { Preparation = preparation };
                }
                var home = profiles.Single(p => p.Entity == q.Giver).Place;
                long gold = stage.ConfiguredGold!.Value,
                    xp = stage.ConfiguredXp!.Value;
                EntityReference Previous(string row) =>
                    quests.Single(other => other.Stage.Row == row).Entity;
                var guide = stage.Row switch
                {
                    "TheFirstHeist" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Millshade"),
                        "Steal a jeweled family heirloom for Lorcan.",
                        "Ask Lorcan about the job and agree to bring back the shield.",
                        "Take the shield from the wall",
                        "Climb the stairs to the top floor. Follow the red rug to the white shield between two windows. Interact with the shield to take it, gem and all.",
                        "Hand over the whole shield. Lorcan removes the gem himself. Stay for your share and a promotion.",
                        [],
                        gold,
                        xp,
                        1000,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("VouchedFor"),
                        Approach = new(
                            "Find Lord Thomlin's Estate",
                            "Look for the tall, narrow timber house with a square tower. Follow the dirt path to the stone steps by the front door."
                        ),
                    },
                    "TheDukesLetter" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Elderglen"),
                        "Steal the sealed letter that the steward moved from the archives to the Duke's quarters.",
                        "Speak to Lorcan again for a second heist. He warns that guards patrol the castle.",
                        "Take the sealed letter",
                        "In the Duke's quarters, go down the steps beneath the chandelier. Find the desk between the stacks of books. Aim at the red seal on the envelope beside the open book.",
                        "Tell Lorcan you have the letter. Continue until he hands over the coin bag and announces your promotion.",
                        [],
                        gold,
                        xp,
                        2000,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("TheFirstHeist"),
                        Approach = new(
                            "Find the door beside the banner",
                            "In the castle, follow the corridor lined with flower stands toward the red and gold banner. The door on the left at the end can be lockpicked. Interact twice to begin."
                        ),
                    },
                    "AMatterOfFaith" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Karraq"),
                        "Recover a relic of Arosa for the church in Brittlebean.",
                        "Ask how you can help. Hear the story of the Sultan's collection and agree to retrieve the reliquary.",
                        "Take the reliquary",
                        "Look for the small brown box on the round table in the middle of the vault. Interact with the box.",
                        "Tell him you have the reliquary. Ask why it matters to hear the story of Bishop Mael, then stay for your promotion.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("VouchedFor"),
                        Approach = new(
                            "Find the Sultan's vault",
                            "On the upper gallery in the palace, follow the blue circles on the floor through the narrow arch. Turn left at the dead end to find a dark door. Interact twice to start lockpicking."
                        ),
                    },
                    "FiveFingers" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Elderglen"),
                        "Earn Eamon's recommendation for the Company of Thieves.",
                        "Ask about the satchel, the village rule and the fence. Agree to the job.",
                        $"Pickpocket {stage.Objectives.Single(o => o.Id == "Pick_Pockets").Required!.Value} civilians unseen",
                        "Sneak up behind a civilian. Wait for Hidden and the pickpocket prompt, then interact. Move to a different person after each success. Try the stone walkway or the graveyard",
                        "When the counter is full, tell him the job is done. Stay for his recommendation.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("AnHonestMistake"),
                    },
                    "VouchedFor" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Take Eamon's recommendation to Baird to join the Company of Thieves.",
                        "Stay in the conversation until Eamon sends you to Baird.",
                        "Find the tall building near the village entrance",
                        "Look for Baird on the wooden balcony overlooking the wheat fields. Tell him Eamon sent you.",
                        "Choose \"I'll join.\" to become a Footpad. Choosing \"I'll think about it.\" leaves the quest open. Return to Baird to accept later.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        true
                    )
                    {
                        Previous = Previous("FiveFingers"),
                    },
                    "AnHonestMistake" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Return the missing satchel without giving away who took it.",
                        "Ask the man repairing the fence what he needs. Agree to return the satchel.",
                        "Talk to the Naive Merchant",
                        "Look for the man in blue beside the well with the blue roof. Tell him you found the satchel nearby. Finish the conversation to get credit.",
                        "Speak to Eamon again. Ask about the satchel and the fence to hear about his next job.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "MoldOntheWalls" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Help the groundskeeper clear the fungus outside the castle walls.",
                        "Ask the groundskeeper if he needs help and offer to remove the mold.",
                        "Gather mushrooms",
                        "Go through the gate and search the grass outside the castle walls for clusters of green caps on pale stems. Count the mushrooms in your inventory and bring all ten together.",
                        "Choose the hand-in reply when you have ten. The mushrooms stay in your inventory.",
                        [Material("Deliver_Groundskeeper_GobMold", "Goblin Mold Mushroom")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "PotionBasics" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Brew a healing potion with the two ingredients Pembroke gives you.",
                        "Ask about potioncrafting, say you have never tried it and accept his lesson.",
                        "Brew the potion",
                        "Look for the table with brass scales, colored bottles and an open book near Pembroke. Prepare the ingredients as shown below, then brew the potion.",
                        "Ask about the potion and tell Pembroke you made it.",
                        [Ingredient("Gildleaf", "Chopped"), Ingredient("Bone Dust", "Heated")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "LiquidAssets" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Thronhild"),
                        "Help Nessa restock the tavern with a case of expensive spirits.",
                        "Talk to Nessa about the satchel, then agree to help restock the tavern.",
                        "Find the red-lined case",
                        "If the barrel is empty, check that the quest is active. Interact with the open red-lined case on the barrel beside the cask rack in the tavern cellar",
                        "Tell Nessa you brought the booze. Continue the conversation for another payment and her next job.",
                        [],
                        gold,
                        xp,
                        750,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("VouchedFor"),
                    },
                    "DornscheidsBot" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Help Thomas build a bot that retrieves items for you.",
                        "Ask about his research and offer to help him build the bot.",
                        "Gather materials",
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
                        "Agree to her next job in the same conversation.",
                        "Find the cache",
                        "Look for a blue and white banner between two stone pillars. Interact with the brown chest beside the blue weapons on the table",
                        "Hand over the spirits. Continue the conversation to collect the extra gold, then speak to her again to browse her shop.",
                        [],
                        gold,
                        xp,
                        1500,
                        null,
                        null,
                        true
                    )
                    {
                        Previous = Previous("LiquidAssets"),
                    },
                    _ => throw new InvalidDataException(stage.Row),
                };
                return guide with { Finisher = q.Giver == q.Finisher ? null : q.Finisher };
            })
            .OrderBy(q => q.Entity.Name, StringComparer.Ordinal)
            .ToArray();
        return new(profiles, routes);
    }
}
