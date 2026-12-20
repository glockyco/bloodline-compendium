using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>Reviewed routes only. Keep the original dialogue and commerce identities in the
/// graph. A destination may represent several of those roles but never a shared display name.</summary>
internal sealed partial class GuideProducer(PeopleQuestIndex evidence)
{
    private readonly Dictionary<EntityReference, GuideLesson> lessons = [];
    private readonly List<(EntityReference Entity, string Town, string Role, int Offers)> people =
    [];
    private readonly List<(
        EntityReference Entity,
        EntityReference Giver,
        EntityReference Finisher,
        QuestStage[] Stages
    )> quests = [];
    public IEnumerable<EntityReference> References =>
        people.Select(p => p.Entity).Concat(quests.Select(q => q.Entity));

    public static GuideProducer Review(PeopleQuestIndex index)
    {
        var result = new GuideProducer(index);
        if (index.BuildId != 24464547)
            return result;
        var registry = new GuideRegistry(index, result);
        registry.Brittlebean();
        registry.Elderglen();
        registry.College();
        registry.Stronghold();
        return result;
    }

    public GuideIndex Publish(EntityGraph graph)
    {
        EntityReference Find(EntityKind kind, string name) =>
            graph.Entities.Single(d => d.Entity.Kind == kind && d.Entity.Name == name).Entity;
        var profiles = people
            .OrderBy(p => p.Entity.Name, StringComparer.Ordinal)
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
                var uniform = rows.All(r => r.Conditions.SequenceEqual(access));
                var offers = rows.Select(r => new GuideOffer(r.Target, r.Attributes!.Price!)
                    {
                        Conditions = uniform || r.Conditions.Count == 0 ? null : r.Conditions,
                    })
                    .ToArray();
                if (offers.Length != p.Offers)
                    throw new InvalidDataException($"Review stock for {p.Entity.Name}");
                return new CharacterGuide(
                    p.Entity,
                    Find(EntityKind.Place, p.Town),
                    p.Role,
                    uniform ? access : [],
                    offers
                )
                {
                    Lesson = lessons.GetValueOrDefault(p.Entity),
                    ShortName =
                        lessons.ContainsKey(p.Entity) ? p.Entity.Name.Split(' ')[^1]
                        : p.Entity.Slug == "father-cillian" ? p.Entity.Name
                        : null,
                    Story = p.Entity.Slug switch
                    {
                        "esophi" =>
                            "Esophi keeps the College ledger. After admission, she points you to the dorms across the courtyard and says your scholar robes are on your bed.",
                        "bomith-gearbeard" =>
                            "Ask Bomith about his shop, then ask to use his workbench. He supplies enough Blaststone for both lessons, so save what you have left after the first batch.",
                        "alina-crowe" =>
                            "Alina has spent years trying to open a chest the Company carried home from a heist. Baird has his doubts about her expeditions. Find her at a desk beside a gap in the wall overlooking the wheat.",
                        "silas-quill" =>
                            "Bundles of scrolls cover the table beside Silas. He calls himself a counterfeiter, a document specialist and a fraudster. He is particular about which papers you touch.",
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
                var stage = q.Stages[0];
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
                long gold = q.Stages.Sum(s => s.ConfiguredGold!.Value),
                    xp = q.Stages.Sum(s => s.ConfiguredXp!.Value);
                EntityReference Previous(string row) =>
                    quests.Single(other => other.Stages[0].Row == row).Entity;
                var guide = stage.Row switch
                {
                    "TheChamberOfDissolution" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Pass Esophi's mana test to study with the College teachers.",
                        "Tell Esophi you want to join. Find the chamber on the left of the lower floor in the Main Hall.",
                        "Stay inside for 30 seconds",
                        "Enter with at least 351 current mana. The chamber drains 350 over 30 seconds. A full bar of 350 or less still fails. Stay by the crystal without using spells, wards or potions. If you run dry, step out and recover before trying again.",
                        "Wait for the crystal to turn green, then return to Esophi and ask if you are accepted. You can now choose a teacher.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "Engineering101" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Learn to make Blastpowder at Bomith's workbench.",
                        "Ask what kind of shop he runs, then ask to use the workbench. Accept his lesson to get five Blaststone.",
                        "Make one batch",
                        "Select Blastpowder at the engineering workbench. One craft uses one Blaststone and makes all five units. Keep the other four stones for the next job.",
                        "Tell him you crafted the powder. Keep talking to get five Stone for his grenade lesson.",
                        [Ingredient("Blaststone", "Use one")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Product = Material("Craft_Blastpowder", "Blastpowder"),
                    },
                    "AnExplosiveStart" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Make five Explosive Grenades for Bomith and keep them after the lesson.",
                        "Continue the conversation and accept the next lesson. Bomith supplies five Stone.",
                        "Make two more batches of powder",
                        "Each grenade costs one Stone and three Blastpowder. Add ten powder to the five from the first lesson, then craft the grenade five times. You should have two Blaststone left.",
                        "Wait for the counter to reach five, then tell Bomith you made all five grenades.",
                        [Ingredient("Stone", "One per grenade")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("Engineering101"),
                        Product = Material("Craft_ExplosiveGrenade", "Explosive Grenade"),
                    },
                    "AlinasLead" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Help Alina open a chest that has kept the Company guessing for years.",
                        "Baird sends you to Alina when you join the Company. Check the journal for a request to speak with her.",
                        "Speak with Alina",
                        "Look for the open wall facing the wheat. Ask why Baird doubts her expeditions and agree to help. The first 15 gold arrives when she sends you to the cave.",
                        "Tell her you found the vault. Stay for the bag of 5,000 gold and the final 100 gold when she announces your promotion.",
                        [],
                        gold,
                        xp,
                        5000,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("VouchedFor"),
                        Stops =
                        [
                            new(
                                "key",
                                q.Stages[1].Key,
                                Find(EntityKind.Place, "Khenmoore Flatlands"),
                                "Find the strange key",
                                "Watch for traps in the cave. Look at the feet of the armored statue. Take the upright key from the small stand. Return to Alina for 50 gold and the next lead.",
                                Find(EntityKind.Item, "Key Daggers")
                            ),
                            new(
                                "vault",
                                q.Stages[2].Key,
                                Find(EntityKind.Place, "The Mines of Monlodir"),
                                "Search the vault",
                                "Stand on the stone plate to the right as you face the bars. Stepping off it lowers the gate. Beyond the bars, look for three tables lit by wall lamps. Take the little chest with the brass clasp on the middle table.",
                                null
                            ),
                        ],
                    },
                    "OfficialBusiness" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "The Mage's College: Main Hall"),
                        "Help Silas forge a letter and move the Star Sapphire out of the kingdom.",
                        "Ask about his work as the Company forger. Agree to find two supplies for the letter.",
                        "Steal the seal",
                        "Look for a long wooden counter by a stone pillar. Take the small upright stamp beside the open book",
                        "Tell Silas the delivery is done. Stay for his reaction and the extra 4,000 gold.",
                        [],
                        gold,
                        xp,
                        4000,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("VouchedFor"),
                        Stops =
                        [
                            new(
                                "wax",
                                stage.Key,
                                Find(EntityKind.Place, "The Mage's College: Main Hall"),
                                "Steal the enchanted wax",
                                "Find the writing desk between stacks of books. Take the thick purple sticks to the right of the candle, past the spoon. Bring both pieces to Silas for 100 gold and the forged letter.",
                                null
                            ),
                            new(
                                "sapphire",
                                q.Stages[1].Key,
                                Find(EntityKind.Place, "Elderglen"),
                                "Take the Star Sapphire",
                                "In the Arcanum Spire, tell Aldwyn Marr you have an important letter. Take the blue star floating above the stone pedestal by the windows. Show it to Silas for 200 gold and the delivery instructions.",
                                null
                            )
                            {
                                Contact = evidence
                                    .ReviewedSpeaker("VitalNPC_Base_Child4", "Elderglen")
                                    .Person,
                            },
                            new(
                                "delivery",
                                q.Stages[2].Key,
                                Find(EntityKind.Place, "Al'Thumralah"),
                                "Deliver the sapphire",
                                "Find Yasir Al-Karim in the inn by the pots and floor cushions. Confirm he is the contact and give him the sapphire. The final 200 gold comes when you report back.",
                                null
                            )
                            {
                                Contact = evidence
                                    .ReviewedSpeaker("Parisa3", "Al'Thumralah")
                                    .Person,
                            },
                        ],
                    },
                    "TheFirstHeist" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Millshade"),
                        "Steal a jeweled family heirloom for Lorcan.",
                        "Ask Lorcan about the job and agree to bring back the shield.",
                        "Take the shield from the wall",
                        "Crouch and take the stairs to the right of the dining table. Skip the locked balcony door on the landing. If you opened it, close it to clear the next flight. Climb to the loft. Follow the red rug to the white shield between two windows. Interact with the shield to take it, gem and all. Go back down both flights and out through the porch.",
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
                            "Look for the tall, narrow timber house with a square tower. Follow the dirt path up the stone steps. Turn left under the porch and interact twice with the door to start lockpicking. Use A or D to adjust the angle and hold the left mouse button to test it. Release on a flash. Red means far away and yellow means closer. Hold when the lock turns."
                        ),
                    },
                    "TheDukesLetter" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Elderglen"),
                        "Steal the sealed letter that the steward moved from the archives to the Duke's quarters.",
                        "Speak to Lorcan again for a second heist. He warns that guards patrol the castle.",
                        "Take the sealed letter",
                        "Inside, turn left and go down the steps beneath the chandelier. Find the desk between the stacks of books. Aim at the red seal on the envelope beside the open book. Return up the same steps and turn right to reach the corridor.",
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
                            "From the double doors, follow the red carpet toward the throne. Turn left before the steps. At the wall, climb the stairs on your right and turn left on the landing. At the top, turn left along the rug and right under the arch. Climb straight ahead to the flower-lined corridor. Head toward the red and gold banner. The door on the left at the end can be lockpicked. Interact twice to begin."
                        ),
                    },
                    "AMatterOfFaith" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Karraq"),
                        "Recover a relic of Arosa for the church in Brittlebean.",
                        "Ask how you can help. Hear the story of the Sultan's collection and agree to retrieve the reliquary.",
                        "Take the reliquary",
                        "Look for the small brown box on the round table in the middle of the vault. Take the box and slip back through the same door to the gallery.",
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
                        "Choose \"I'll join.\" to become a Footpad. Choosing \"I'll think about it.\" leaves the quest open. Return to Baird to accept later. Once you join, check your journal. Baird has already asked you to speak with Alina.",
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
