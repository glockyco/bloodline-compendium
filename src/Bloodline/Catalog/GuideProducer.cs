using Bloodline.SiteData;

namespace Bloodline.Catalog;

/// <summary>Reviewed routes only. Keep the original dialogue and commerce identities in the
/// graph. A destination may represent several of those roles but never a shared display name.</summary>
internal sealed partial class GuideProducer(PeopleQuestIndex evidence)
{
    // An automatic payout can still require a conversation to reach the objective.
    internal static bool EndsWithoutVisit(QuestStage final) =>
        final
            is {
                Row: "ALessonInColdPrecision",
                AutoCompletes: true,
                Objectives: [{ Id: "KillEnemiesCryomancy" }]
            };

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

    /// <summary>
    /// The guides whose quests are as they were when someone followed them in the game. <paramref name="reviews"/>
    /// holds the evidence each guide was checked against, by its slug, and is null for data without guides. An update
    /// that changes a quest or its dialogue fails the catalog until the guide has been followed again.
    /// </summary>
    public static GuideProducer Review(
        PeopleQuestIndex index,
        IReadOnlyDictionary<string, string>? reviews
    )
    {
        var result = new GuideProducer(index);
        if (reviews is null)
            return result;
        var registry = new GuideRegistry(index, result);
        registry.Brittlebean();
        registry.Elderglen();
        registry.College();
        registry.Stronghold();
        CheckReviews(
            result.quests.ToDictionary(q => q.Entity.Slug!, q => index.Evidence(q.Stages)),
            reviews
        );
        return result;
    }

    internal static void CheckReviews(
        IReadOnlyDictionary<string, string> evidence,
        IReadOnlyDictionary<string, string> reviews
    )
    {
        var changed = evidence
            .Where(entry => reviews.GetValueOrDefault(entry.Key) != entry.Value)
            .Select(entry => $"\"{entry.Key}\": \"{entry.Value}\"")
            .Concat(reviews.Keys.Except(evidence.Keys).Select(slug => $"\"{slug}\" has no guide"))
            .Order(StringComparer.Ordinal)
            .ToArray();
        if (changed.Length > 0)
            throw new InvalidDataException(
                "Quests or dialogues behind these guides differ from what was checked. Follow each guide in the "
                    + "game again, correct it, then record its evidence in guide-reviews.json: "
                    + string.Join(", ", changed)
            );
    }

    public GuideIndex Publish(EntityGraph graph)
    {
        EntityReference Find(EntityKind kind, string name) =>
            graph.Entities.Single(d => d.Entity.Kind == kind && d.Entity.Name == name).Entity;
        var changedStock = new List<string>();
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
                    changedStock.Add($"{p.Entity.Name} from {p.Offers} to {offers.Length}");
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
                        : p.Entity.Slug is "father-cillian" or "father-linn" or "bishop-grove"
                            ? p.Entity.Name
                        : null,
                    Story = p.Entity.Slug switch
                    {
                        "korfil-silvergrog" =>
                            "Korfil's father helped build Parford Monastery. His son inherited a gauntlet that still answers only to its old owner. Help Korfil lay his father to rest, then meet him at Bomith's forge to make a new Spellweaver.",
                        "bishop-grove" =>
                            "Look for Bishop Grove on the upper balcony of the Chapter's Court. He chose Brom to help Father Linn. Bring him news of Brom to volunteer for the vacant post and learn the prayers of the Church of Arosa.",
                        "morrim-gearbeard" =>
                            "Morrim handed the forge to his son Bomith when his hammer arm weakened. He still has experiments in mind. Look for him sitting beside the ladder under the gear sign.",
                        "gina-carver" =>
                            "Gina is waiting by the red banner outside the tavern. Her brother Gil went looking for rare ore to sell. His last lead was a new cave in the Molten Crag.",
                        "father-linn" =>
                            "Father Linn is waiting for a new priest at the Church of Arosa. Ask what is troubling him to start looking for Brom. He can also bless Korfil's gauntlet.",
                        "theo-macgowan" =>
                            "Theo supplies the ore for your first three ingots. Save the coal you mine beside his counter. When he asks for a shortsword, a Copper Shortblade is enough.",
                        "charles-hullett" =>
                            "Charles teaches both lessons at the kitchen fire. He supplies all the ingredients. Save the wheat he gives you after the stew for the bread lesson.",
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
        if (changedStock.Count > 0)
            throw new InvalidDataException(
                "The wares of these people changed. Check their pages, then correct the counts: "
                    + string.Join(", ", changedStock)
            );
        QuestStage OreBranch() => evidence.Stages.Single(s => s.Row == "TheSpellweaver_Ore");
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
                    "SlimeForGearbeard" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Elderglen Woods"),
                        "Bring Morrim ten pieces of slime for his experiment. You can still use them at the forge afterwards.",
                        "At the forge, look to the right of Bomith's anvil for the dwarf seated beside the ladder. Ask Morrim for work and agree to fetch the slime.",
                        "Count the raw slime",
                        "Keep ten pieces of raw slime until Morrim pays you. Afterwards, at Smelting level 3, five pieces make one Green Slime Ingot. You can also use raw slime in a Poison Grenade.",
                        "Return to Morrim. With nine pieces you can only tell him you are still looking. With ten he pays you and leaves all ten in your inventory.",
                        [Material("Deliver_Greenslimes_Morrim", "Green Slime")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Approach = new(
                            "Hunt in Elderglen Woods",
                            "Both the Green Slime and the Small Green Slime can drop what Morrim needs. Check your inventory after each fight."
                        ),
                    },
                    "TheMissingMiner" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "The Molten Crag"),
                        "Follow Gil's trail into a lava cave. Gina needs news of her brother. You can leave the mining tools at home.",
                        "Look for Gina beside the red banner outside the tavern. Ask what is wrong, then ask about her brother and offer to search.",
                        "Read Gil's journal",
                        "Follow the passage ahead to the lava. Look along the left wall for a skeleton on the dark ledge. Interact with the bones to open the journal and update the quest.",
                        "Return to Gina. A kind or neutral reply lets you take the purse or leave it with her. Refusing still pays 75 gold. Taking it pays 275 in all. The rude reply also pays 275 without another choice.",
                        [],
                        gold,
                        xp,
                        200,
                        null,
                        null,
                        false
                    )
                    {
                        ExtraGoldChoice = "Gina's purse",
                        Approach = new(
                            "Find the cave entrance",
                            "In the Molten Crag, follow the marker to the dark opening in the rocks above the black boulder. Walk through to enter the cave. The marker then moves to Gil. The deposits along the route can change between visits. If you see a Coal Deposit, you can mine a Chunk of Coal to smelt a Copper Ingot later."
                        ),
                    },
                    "FalseHope" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Find out why Brom missed his first days at the church. Reporting back opens a path into the priesthood.",
                        "At the Church of Arosa, ask Father Linn why he is stressed. Agree to check on Brom.",
                        "Enter Brom's house",
                        "Between the stables and the graveyard, look for a timbered house with a round red chimney on the left. Use the door under the little peaked roof. The journal updates as you enter, before you inspect the remains.",
                        "Tell Bishop Grove you come bearing terrible news. To begin the priest trials, offer to take the position when he talks about needing an assistant.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Stops =
                        [
                            new(
                                "journal",
                                q.Stages[1].Key,
                                home,
                                "Read the open journal",
                                "Look left as you enter. On the table under the window, open the book beside the candle. Reading it changes the objective to returning to Father Linn.",
                                null
                            ),
                            new(
                                "report",
                                q.Stages[2].Key,
                                home,
                                "Report to Father Linn",
                                "Return to the church. Explain what you saw and what Brom wrote in his journal. Agree to deliver the news.",
                                null
                            ),
                            new(
                                "court",
                                q.Stages[3].Key,
                                home,
                                "Go upstairs at the Chapter's Court",
                                "Leave the church and find the Chapter's Court. Look along the upper balcony for the white-haired man in a black vest.",
                                null
                            ),
                        ],
                    },
                    "BlessingsForTheDead" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Learn Final Rites and bless the new grave in Elderglen's cemetery.",
                        "Choose \"Perhaps I could take the position?\" and confirm your interest. If you have yet to learn Final Rites, Bishop Grove teaches you during the conversation.",
                        "Bless the newly dug grave",
                        "Equip Final Rites. In the cemetery, find the headstone with a shovel and loose boards on the dirt beside it. Stand by the stone and cast Final Rites. Look for 1/1 in the journal.",
                        "Tell Bishop Grove the blessing went well. Stay to learn how to clear corruption.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("FalseHope"),
                    },
                    "CorruptedGrounds" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Clear four patches of purple corruption outside Father Linn's church.",
                        "Keep talking to Bishop Grove. He teaches Arcane Bolt if you need it. Equip it alongside Final Rites.",
                        "Pray first, then hit the purple swirl",
                        "Search the fenced ground outside the church, including the corners by the iron railings. Stand near a purple swirl and cast Final Rites. Aim Arcane Bolt into the swirl while it is exposed. The prayer alone leaves the counter unchanged. Look for the purple light to disappear and repeat at three more sites.",
                        "Report back to Bishop Grove at 4/4. He sends you outside the city for the last test.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("BlessingsForTheDead"),
                    },
                    "TheForestGrave" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Elderglen Woods"),
                        "Purify one grave beyond the city to earn an invitation to join the Church of Arosa.",
                        "Keep Final Rites and Arcane Bolt equipped. Bring healing supplies and be ready to fight as soon as you pray.",
                        "Purify the grave and survive the attack",
                        "Cast Final Rites beside the headstone and hit the purple swirl with Arcane Bolt. The grave can count while enemies are still attacking. Check for 1/1 and get clear before you leave.",
                        "Tell Bishop Grove the grave has been purified. Choose \"I'm ready\" to accept the title of Priest.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("CorruptedGrounds"),
                        Board = new(
                            "Church of Arosa",
                            "Once you accept the title, use the wooden board beside the church steps in Elderglen. Check each notice for the destination and required amount. Choose Accept to take a job. Upgrade Job requires 500 gold. The balance stayed at 500 when the job changed."
                        ),
                        Approach = new(
                            "Look for the stone marker",
                            "Find the grassy rise among the firs. Look for a small stack of stones beside a round headstone and a patch of flowers."
                        ),
                    },
                    "AshesOfSilvergrog" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        Find(EntityKind.Place, "Parford Lake"),
                        "Carry the ashes of Korfil's father to the monastery he helped build.",
                        "Look beside the iron fence near the church. Choose \"Depends on the work.\" Accept the delivery and stay for Korfil's warning about the undead. He gives you ten Blessed Blaststones.",
                        "Place the ashes in the crypt",
                        "Look beside the steps for a green urn on a square pedestal. Interact with it in the crypt of Parford Monastery",
                        "Tell Korfil his father has been put to rest. Stay for the scroll with instructions for making Blessed Blaststones.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "TheSpellweaver_Step1" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Help Korfil find a gauntlet he can use. His father's Spellweaver is still bound to its old owner.",
                        "Speak to Korfil again. Encourage him to follow his heart and agree to help with a Spellweaver Gauntlet.",
                        "Meet at Gearbeards",
                        "Follow Korfil to the outdoor forge. Look for Bomith at the anvil beside the brick furnace. You can ask about the gauntlet without taking his engineering lessons.",
                        "Choose the greeting that mentions Korfil. Keep talking to choose which material to bring.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("AshesOfSilvergrog"),
                    },
                    "TheSpellweaver_Archstone" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Bring one material to Korfil, have Bomith make the gauntlet and arrange a blessing. Korfil keeps the Spellweaver.",
                        "Choose the material you want to supply in Bomith's dialogue. Korfil takes the other job.",
                        "Choose one material to bring to Korfil",
                        "Wait until Korfil reaches the forge. If he still talks about getting to the shop, let him finish walking. Carry one Ethereal Archstone or all ten Hetrum Ore, then tell Korfil you have them. You keep the materials after he pays you.",
                        "Otherwise agree to go to the church. Ask Father Linn to bless the gauntlet. If Korfil lingers at the forge, you can speak to Father Linn ahead of him.",
                        [
                            Material("Deliver_Ethereal_Archstone_Gearbeard", "Ethereal Archstone"),
                            new(
                                Find(EntityKind.Item, "Hetrum Ore"),
                                OreBranch()
                                    .Objectives.Single(o => o.Id == "Deliver_HetrumOre_Gearbeard")
                                    .Required!.Value
                            ),
                        ],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("TheSpellweaver_Step1"),
                        AlternativeStageKey = OreBranch().Key,
                        AlternativeFinish = new(
                            profiles.Single(p => p.Entity.Slug == "korfil-silvergrog").Entity,
                            "Priests"
                        ),
                        Stops =
                        [
                            new(
                                "forge",
                                q.Stages[1].Key,
                                home,
                                "Let Bomith do the forging",
                                "Tell Bomith you have collected the resources. He makes the gauntlet during the conversation. Watch for the Archstone to light up as it binds to Korfil.",
                                null
                            ),
                            new(
                                "blessing",
                                q.Stages[2].Key,
                                home,
                                "Arrange the blessing",
                                "Talk to Korfil after the fitting. If you joined the Church of Arosa after The Forest Grave, choose \"It would be my honor, Korfil.\" You bless the gauntlet in dialogue and collect the last payment here.",
                                null
                            ),
                        ],
                    },
                    "CrackingStone_Improved" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Clear the smithy and test the oven and anvil for Theo. You only need to make the blade.",
                        "Ask Theo about the big pile of rubble beside his counter.",
                        "Mine all nine deposits",
                        "Work around the pile and interact with each sparkling stone or coal deposit. Click when the marker reaches the green area for a chance at extra loot. A miss still counts. Keep at least three chunks of coal for the oven.",
                        "Choose \"About that copper shortsword...\" and thank Theo. You keep the Copper Shortblade.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Stops =
                        [
                            new(
                                "ore",
                                q.Stages[1].Key,
                                home,
                                "Collect the ore from Theo",
                                "Tell Theo the rubble is clear. He gives you ten Copper Ore. You need nine for the next step.",
                                null
                            ),
                            new(
                                "ingots",
                                q.Stages[2].Key,
                                home,
                                "Smelt three ingots",
                                "If the oven menu looks empty, expand Smelting Level 1. Select Copper Ingot and press Craft three times. Each ingot costs three Copper Ore and one Chunk of Coal. If Craft does nothing, check the counts. At 2/3 ore the button still looks ready.",
                                null
                            ),
                            new(
                                "logs",
                                q.Stages[3].Key,
                                home,
                                "Show Theo the ingots",
                                "Ask about the copper ingots. Theo gives you ten Pine Logs and asks for a shortsword. The journal asks for the blade alone.",
                                null
                            ),
                            new(
                                "blade",
                                q.Stages[4].Key,
                                home,
                                "Craft the Copper Shortblade",
                                "At the anvil, stay in Weapon Components. Choose One Handed Sword, then Blade, then Copper Shortblade. Press Craft to use all three ingots.",
                                null
                            ),
                            new(
                                "journal",
                                q.Stages[5].Key,
                                home,
                                "Check the journal before assembly",
                                "Once the objective changes to Return to Theo, exit the anvil. You can skip Weapon Assembly and keep all ten logs.",
                                null
                            ),
                        ],
                    },
                    "TheBasicsOfCooking" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Cook Basic Stew with the vegetables Charles gives you.",
                        "Ask Charles to teach you how to cook. Choose the cooking tutorial and stay until he gives you all three vegetables.",
                        "Cook at the fire behind Charles",
                        "Select one Carrot, one Cabbage and one Potato at the cooking fire. You can add them in any order. Press Cook once all three are in the pot and wait for the stew to reach your inventory.",
                        "Tell Charles you made the stew. You keep it. Continue the conversation to receive eight Wheat for his bread lesson.",
                        [
                            Ingredient("Carrot", "Add one"),
                            Ingredient("Cabbage", "Add one"),
                            Ingredient("Potato", "Add one"),
                        ],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Product = Material("BasicStew_Cooked", "Basic Stew"),
                    },
                    "TheBasicsOfCooking_2" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Turn eight Wheat into four Flour, then bake one loaf at the same fire.",
                        "Stay for the next lesson. Charles gives you eight Wheat and asks for a loaf of bread.",
                        "Bake the loaf",
                        "At the same fire, select Flour four times and press Cook to bake the Bread.",
                        "Tell Charles you figured it out. You keep the loaf.",
                        [Ingredient("Wheat", "Two per batch")],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("TheBasicsOfCooking"),
                        Approach = new(
                            "Make four batches of flour",
                            "At the cooking fire, select Wheat twice and press Cook. Wait for one Flour to reach your inventory. Repeat three more times, using two Wheat each time."
                        ),
                        Product = Material("Bread_Cooked", "Bread"),
                    },
                    "ExcavationPracticum" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Clear 50 clumps of dirt at a chiseling station to join Cairnbrook on his next dig.",
                        "After enrollment, ask about Chiselstones. Choose \"On it\" to start. If you asked for advice and got a Chiselstone, speak to him again. Check your journal before using it.",
                        "Clear 50 pieces of debris",
                        "Use a Chiselstone at the stone bench between the glass display case and the green rug. Aim for the dirt. A clump can take several hits, but only clearing it advances the count. At 50 you can leave the station even if the find is still buried.",
                        "Tell him you are done. He gives you five more Chiselstones for the fossil hunt.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    ),
                    "BonesintheStone" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Extract a human fossil to open Cairnbrook's shop.",
                        "Take the five Chiselstones to a chiseling station. You may uncover treasure or a creature fossil before you find human remains.",
                        "Free a human fossil",
                        "Chip away the dirt around the bones. Watch Artifact Health. If it drops to zero, the fossil breaks and you need another Chiselstone. Keep clearing dirt until the journal shows the fossil objective is complete.",
                        "Tell him you found a human fossil. You keep the fossils. Speak to him again to trade. Each piece of pale clothing costs 3 Pristine Human Fossils. Fragmented and weathered ones give no credit in this shop. Bring Pristine Creature Fossils for Ossuary wand parts (5 each) or field gear (6 each). His treasure shop takes Pristine Treasure Artifacts.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        true
                    )
                    {
                        Previous = Previous("ExcavationPracticum"),
                    },
                    "FocusFundamentals" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Build a fire wand in the Focus Foundry. Bring five Pine Logs if you want a pine grip.",
                        "Ask for your first assignment. Return to Falcrest after each part so the next task appears in your journal.",
                        "Craft the focus",
                        "At a Focus Assembly Table choose Wand, then Wand Focus. Craft a Pine Wand Focus with one Pine Log. It sets the heavy attack. Show it to Falcrest and keep it for assembly.",
                        "Show her the finished wand. You keep it.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Stops =
                        [
                            new(
                                "shaft",
                                q.Stages[1].Key,
                                home,
                                "Craft the shaft",
                                "Select Wand Shaft and spend one Pine Log on a Pine Wand Shaft. It sets the standard attack. Show it to Falcrest to get the materials for the core.",
                                null
                            ),
                            new(
                                "core",
                                q.Stages[2].Key,
                                home,
                                "Make the fire core",
                                "Choose Wand Core and select Wand Kindle Core. Use the three Iron Ingots and three Emberglass from Falcrest. Show her the core before assembling the wand.",
                                null
                            ),
                            new(
                                "assembly",
                                q.Stages[3].Key,
                                home,
                                "Name and assemble the wand",
                                "Falcrest accepts any grip. For a Pine Wand Grip, select Grip and use three Pine Logs. Open Weapon Assembly and choose Wand. Fill the slots in order with the grip, shaft, focus and core. Enter a name before pressing Craft. A blank name stops assembly.",
                                null
                            ),
                        ],
                    },
                    "AnAlchemistsLesson" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Gather three Alchemist's Insight with the ladle in the Elixarium.",
                        "Ask Solenne about Insight. Look for the bubbling green cauldron beside the potioncrafting table at the back of the classroom.",
                        "Catch the glowing gems",
                        "Move the ladle over the glowing gems and avoid the obstacles. Five points earn one Insight. A penalty takes away one point, so you may need more than five catches. Watch the quest counter for three Insight.",
                        "Tell her you are done. Stay for her next assignment to find five missing pages.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        StartPhotoAlt =
                            "Green cauldron between the barrels and the potioncrafting table",
                    },
                    "BasicTheory" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Answer ten questions in a row in Crikhael's classroom.",
                        "Take his first lesson, then sit in the open chair in the back row.",
                        "Build a streak of ten",
                        "Choose one answer to each question. Watch the streak counter. A wrong answer resets the streak. Ten correct answers in a row finish the quiz.",
                        "Speak to him once for another 50 gold. He asks you to defeat ten enemies with Cryomancy for his next lesson.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        StartPhotoAlt = "Open chair behind the desk with the white quill",
                        Stops =
                        [
                            new(
                                "streak",
                                q.Stages[1].Key,
                                home,
                                "Check the journal",
                                "You receive 50 gold when the streak reaches ten. Once the journal asks you to return, you can leave the chair. You only need one successful streak.",
                                null
                            ),
                        ],
                    },
                    "RunicResonance" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Match nine pairs of runes on each of three boards.",
                        "Look for the stone table at the back of Orick's classroom. Sit in the chair facing the open book.",
                        "Clear three boards",
                        "Study the three rows of six cards before pressing Begin. Remember where the matching symbols are, then turn over two cards at a time. All nine pairs count as one board. Press Begin again for the next board.",
                        "Tell him you are done when the counter reaches three. His next lesson involves the constellation rings.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        StartPhotoAlt = "Chair facing the open rune book on the stone table",
                    },
                    "FoundationsOfFlame" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Translate five complete words at a library desk for Dorn.",
                        "Enter the library from the upper courtyard. Go up one floor and look for the bookcase beside the short flight of steps and the stone railing. Stand close to the books and interact.",
                        "Translate five words",
                        "Use the key on the right to match each letter to a symbol. Choose the symbols in order from left to right. A full word counts once. Keep the same tome nearby for all five words.",
                        "Tell Dorn you translated the runes. He asks you to ignite enemies next.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        StartPhotoAlt =
                            "Pyromancy shelf between the short steps and the library railing",
                        Approach = new(
                            "Carry the red tome to a chair",
                            "Look down at the foot of the shelf. Pick up the red book and carry it to the candlelit table on the same floor. Drop it beside a free chair. Aim at the seat, sit down and choose Pyromancy under Nearby books. If the list is empty, move the book closer."
                        ),
                    },
                    "ALessonInColdPrecision" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Defeat ten enemies with Cryomancy. The last kill completes the lesson.",
                        "Stay for Crikhael's next lesson. If you ask about learning Cryomancy, he leaves that part to you. Put Ice Shard on your hotbar before you go hunting.",
                        "Land ten finishing blows",
                        "Use Ice Shard to finish a wounded enemy. A hit that leaves the target alive gives no credit. Check the journal after the kill and repeat until you reach ten.",
                        "The tenth kill pays the reward immediately. You can use the Cryomancy board without reporting back to Crikhael.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("BasicTheory"),
                        Board = new(
                            "Cryomancy",
                            "Upstairs in the classroom wing, follow the dark runner to the board under the pointed stone arch beside Crikhael's classroom."
                        ),
                    },
                    "TrialByEmber" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Ignite enemies ten times for Dorn. A single enemy can count more than once.",
                        "Stay for Dorn's practical lesson and equip Emberspark from the Pyromancy tree.",
                        "Watch for the ignition",
                        "Hit a sturdy enemy with Emberspark. The spell can deal damage without starting a fire. Watch the quest counter and keep casting. You can get another ignition on the same enemy while it is still alive.",
                        "At 10/10, tell Dorn you are done to collect the reward and unlock his assignment board.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("FoundationsOfFlame"),
                        Board = new(
                            "Pyromancy",
                            "Upstairs in the classroom wing, look beside the arch into Dorn's classroom. The wooden board stands between the arch and a stone pillar."
                        ),
                    },
                    "CelestialCurrent" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Power two constellation rings in the courtyard and one in the Main Hall.",
                        "Stay for the next assignment. Equip Spark from the Electromancy tree and aim at the glowing orb in the center of each ring.",
                        "Light the ring near Orick",
                        "Leave Orick's classroom for the courtyard. Look in the grass outside the arches. Cast Spark at the white orb. Once the counter advances, move on to a different ring.",
                        "Once the journal shows all three rings, tell Orick they are active. He opens his Electromancy board to you.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("RunicResonance"),
                        Board = new(
                            "Electromancy",
                            "Look in the lower corridor outside Orick's classroom. A barrel and a stack of sacks flank the assignment board."
                        ),
                        Stops =
                        [
                            new(
                                "garden",
                                stage.Key,
                                home,
                                "Cross the garden",
                                "Follow the garden path toward the far end of the courtyard. Look for another ring among the benches and trees. Aim for the center again.",
                                null
                            ),
                            new(
                                "hall",
                                stage.Key,
                                home,
                                "Enter the Main Hall",
                                "Go through the doors into the Main Hall. Go upstairs and look beneath the chandelier for a ring next to a tall stone pillar. Cast Spark at the center.",
                                null
                            ),
                        ],
                    },
                    "ShapingStone" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Cast Conjure Rock ten times. Each rock counts as it appears.",
                        "Daskir calls the spell Summon Rock. Look for Conjure Rock in the Geomancy skill tree and put it on your hotbar.",
                        "Conjure ten rocks",
                        "You can stay in the classroom. Face an open patch of floor and cast Conjure Rock. Each cast costs 20 mana. Wait for the spell to recharge and let your mana recover between casts. You can leave the rocks where they land. The counter advances without striking them.",
                        "At 10/10, speak to Daskir again. He invites you to take Geomancy assignments from the board in the hall.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("StoneworkStudy"),
                        Board = new(
                            "Geomancy",
                            "Look outside Daskir's classroom on the lower floor. The wooden board stands between the doorway and a pair of red chairs. Check for the title Geomancy Class Assignments."
                        ),
                    },
                    "StudiesInSpiritEssence" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Bring Mooren 20 Spirit Essence. You keep all 20 after the conversation.",
                        "Count the Spirit Essence in your inventory. Any you collected with Absorb during the spirit hunt counts toward the 20.",
                        "Gather 20 Spirit Essence",
                        "Each lost spirit you absorbed gave you one. If you absorbed all five, you still need 15. Mooren suggests killing enemies with Necromancy. You can also check coffins at Thraesir's Vale. The material page lists the chances for each place.",
                        "With 19 you can only say you are still looking. At 20, choose \"Here you go.\" Mooren pays you and invites you to take Necromancy assignments in the hall.",
                        [new GuideMaterial(Find(EntityKind.Item, "Spirit Essence"), 20)],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("EchoesInTheHalls"),
                        Board = new(
                            "Necromancy",
                            "Look for a dark board set into a pointed stone arch beside the purple banners. Check that the title reads Necromancy Class Assignments."
                        ),
                    },
                    "StoneworkStudy" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Repair five raised sections of floor. One is in the classroom wing, two are in the courtyard and two are in the Main Hall.",
                        "Find Daskir next door to Professor Cairnbrook. Stand close and look down until the Interact prompt appears. Check the counter after each repair. You can do these in any order.",
                        "Check the bookcase by the desk",
                        "In the lower classroom wing, look for a writing desk with a purple chair. Repair the large corner of stone jutting out from the pillar between the desk and the bookcase.",
                        "Report all five repairs. Stay for his next lesson on creating rocks.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Stops =
                        [
                            new(
                                "basin",
                                stage.Key,
                                home,
                                "Check beside the stone basin",
                                "Leave through the lower classroom door to the courtyard and follow the blue runner. Look between the basin and the tall flower urn. The broken stones run along the edge of the carpet.",
                                null
                            ),
                            new(
                                "wall",
                                stage.Key,
                                home,
                                "Follow the opposite corridor",
                                "Across the courtyard, look along the bare brick wall beside the blue runner. The damaged slabs are against the wall, across from the arches.",
                                null
                            ),
                            new(
                                "stairs",
                                stage.Key,
                                home,
                                "Check the Main Hall stairs",
                                "Take the double doors from the courtyard into the Main Hall. On the lower floor, check the foot of the stairs where the red carpet meets the stone railing.",
                                null
                            ),
                            new(
                                "scrolls",
                                stage.Key,
                                home,
                                "Go upstairs to the scroll racks",
                                "Look for tall racks with diamond-shaped compartments. Repair the pale tiles sticking up beside the pillar in front of the scrolls.",
                                null
                            ),
                        ],
                    },
                    "EchoesInTheHalls" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Find five lost spirits at night. Blessing and absorbing both count, and you can mix them.",
                        "Look between 8 pm and 5 am. Stand close and aim at the glowing skeleton. Use Final Rites to receive Divine Favor or Absorb to get Spirit Essence. Mooren asks for 20 Spirit Essence next, so keep any you collect.",
                        "Search the courtyard lawn",
                        "Walk among the trees inside the courtyard. Look for a glowing green skeleton on the grass beside the path.",
                        "Return after all five spirits are gone. If you leave partway through, come back at night for the ones you missed.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Stops =
                        [
                            new(
                                "barrel",
                                stage.Key,
                                home,
                                "Follow the covered walkway",
                                "Near the passage to the Main Hall, look for the end of a blue runner beside a barrel and a low stone railing.",
                                null
                            ),
                            new(
                                "gallery",
                                stage.Key,
                                home,
                                "Check the upper gallery",
                                "Take the broad stairs from the courtyard to the gallery above the lawn. Follow the blue runner between bookshelves beneath the timber beams. Look near the wall candles.",
                                null
                            ),
                            new(
                                "windows",
                                stage.Key,
                                home,
                                "Find the red reading chairs",
                                "From the gallery, follow the upper corridor past Cryomancy. Interact with the wooden door at the end of the blue runner, even though it looks boarded up. In the dormitory, pass the fountain and turn left toward the tall windows. Check the red carpet behind the chairs.",
                                null
                            ),
                            new(
                                "counter",
                                stage.Key,
                                home,
                                "Visit the upstairs counter",
                                "Leave through the same dormitory door. Retrace the blue runner, descend the courtyard stairs and enter the Main Hall. Go upstairs and look between the open counter and the tall rack of scrolls.",
                                null
                            ),
                        ],
                    },
                    "TheMastersNotes" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Find five pages of Solenne's Alchemical Harmonies. Two are on candlelit tables in separate alcoves.",
                        "Stay for her next assignment. Check the classroom hall before you head outside. You can pick up the pages in any order.",
                        "Look outside the Elixarium",
                        "Check the floor at the classroom doorway, between the wooden noticeboard and the blue runner. The page lies against the stone doorpost.",
                        "Tell her you found all five pages. She directs you to the class assignment board in the hall.",
                        [],
                        gold,
                        xp,
                        0,
                        null,
                        null,
                        false
                    )
                    {
                        Previous = Previous("AnAlchemistsLesson"),
                        Board = new(
                            "Alchemy",
                            "Use the wooden board beside the Elixarium doorway where you found the first page. Compare the four offers before accepting one. Upgrade Job requires 500 gold and doubles the target and both XP rewards. The board leaves your balance unchanged. The last point of progress pays both rewards automatically. For Craft Potions, each brew counts once, even if you repeat the same recipe at the same table."
                        ),
                        Stops =
                        [
                            new(
                                "bench",
                                stage.Key,
                                home,
                                "Search the garden bench",
                                "Leave through the upper classroom door and head down to the courtyard lawn. Look on the seat of the wooden bench beside the path through the trees.",
                                null
                            ),
                            new(
                                "door",
                                stage.Key,
                                home,
                                "Climb the stairs to the library door",
                                "From the lawn, climb the courtyard stairs on the library side. At the top, check the flagstones beside the blue runner before the door with the red mat.",
                                null
                            ),
                            new(
                                "candle",
                                stage.Key,
                                home,
                                "Search the library side upstairs",
                                "Stay on the library side of the courtyard. Look for a small table between chairs under the tall windows. Take the page next to the candle.",
                                null
                            ),
                            new(
                                "alcove",
                                stage.Key,
                                home,
                                "Cross to the classroom side",
                                "Cross the upper gallery toward the classrooms. Follow the blue runner past the pillars and look in the window alcove between two chairs. Take the page beside the candle and go back through the upper classroom door.",
                                null
                            ),
                        ],
                    },
                    "TheChamberOfDissolution" => new QuestGuide(
                        q.Entity,
                        q.Giver,
                        home,
                        "Pass Esophi's mana test to study with the College teachers.",
                        "Tell Esophi you want to join. Find the chamber on the left of the lower floor in the Main Hall.",
                        "Stay inside for 30 seconds",
                        "Enter with at least 351 current mana. The chamber drains 350 over 30 seconds. A full bar of 350 still fails. Starting from 100 mana, ten points in Intelligence and one in Willpower give you 355. Wait for the bar to fill before entering. Stay by the crystal without using spells, wards or potions. If you run dry, step out and recover before trying again.",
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
                if (
                    guide.Stops is { Count: > 0 } stops
                    && stops.All(s => s.StageKey == stage.Key)
                    && (
                        stage.Objectives.Single().Required != stops.Count + 1
                        || stops.Select(s => s.Slug).Distinct().Count() != stops.Count
                    )
                )
                    throw new InvalidDataException(
                        $"Review the objective locations for {stage.Row}"
                    );
                return guide with
                {
                    AutoCompletes = EndsWithoutVisit(q.Stages[^1]),
                    Finisher = q.Giver == q.Finisher ? null : q.Finisher,
                };
            })
            .OrderBy(q => q.Entity.Name, StringComparer.Ordinal)
            .ToArray();
        return new(profiles, routes);
    }
}
