using Bloodline.SiteData;

namespace Bloodline.Catalog;

// Register reviewed starting points by hub. Keep membership explicit even when
// the game reuses an actor class, a dialogue, or a displayed quest title.
internal sealed partial class GuideProducer
{
    private sealed class GuideRegistry(PeopleQuestIndex index, GuideProducer result)
    {
        private readonly Dictionary<EntityReference, string> dialogues = [];

        private EntityReference Include(
            string actor,
            string town,
            string slug,
            string role,
            int offers
        )
        {
            var speaker = index.ReviewedSpeaker(actor, town);
            var person = speaker.Person with { Kind = EntityKind.Character, Slug = slug };
            result.people.Add((person, town, role, offers));
            dialogues.Add(person, speaker.Dialogue);
            return person;
        }

        private void Route(
            string row,
            string slug,
            EntityReference giver,
            EntityReference? finish = null,
            params string[] continuation
        )
        {
            var stages = index.ReviewedSequence([row, .. continuation]);
            var stage = stages[0];
            var finisher = finish ?? giver;
            void Check(string role, EntityReference person, QuestStage part)
            {
                if (
                    !index.Events.Any(e =>
                        e.Dialogue == dialogues[person] && e.QuestKey == part.Key && e.Role == role
                    )
                )
                    throw new InvalidDataException(
                        $"Missing {role} for {part.Row} at {person.Name}"
                    );
            }
            Check("start", giver, stage);
            foreach (var part in stages)
            {
                // Only skip reviewed automatic transitions. Return objectives can
                // also auto-complete, but still need a dialogue at the right person.
                if (
                    part != stages[^1]
                    && part.AutoCompletes
                    && (part.Row, part.Objectives.Single().Id)
                        is
                            ("BasicTheory", "Get10StreakInClassroom")
                            or
                            ("FalseHope", "CheckOnBrom")
                            or
                            ("FalseHope_2", "Find_Explaination_Brom")
                            or
                            ("CrackingStone_Improved", "ClearStones")
                            or
                            ("CrackingStone_Improved_2", "Craft Copper Ingot")
                            or
                            ("CrackingStone_Improved_4", "Craft_Copper_Shortblade")
                )
                    continue;
                if (part.Row == "TheSpellweaver_Archstone")
                {
                    var alternative = index.ReviewedSequence("TheSpellweaver_Ore", stages[1].Row)[
                        0
                    ];
                    Check("start", giver, alternative);
                    Check(
                        "finish",
                        dialogues.Keys.Single(person => person.Slug == "korfil-silvergrog"),
                        stages[^1]
                    );
                    const string forge =
                        "/Game/Dialogue/Korfil_Silvergrog_AtGearbeards.Korfil_Silvergrog_AtGearbeards";
                    if (
                        alternative.ConfiguredGold != part.ConfiguredGold
                        || alternative.ConfiguredXp != part.ConfiguredXp
                        || !new[] { part, alternative }.All(branch =>
                            index.Events.Any(e =>
                                e.Dialogue == forge
                                && e.Role == "finish"
                                && e.QuestKey == branch.Key
                            )
                        )
                    )
                        throw new InvalidDataException(
                            "Review Korfil's material choices at the forge."
                        );
                    continue;
                }
                Check(
                    "finish",
                    part.Row is "TheSpellWeaver_BeginCrafting" or "FalseHope_3" ? giver : finisher,
                    part
                );
            }
            if (result.quests.Any(q => q.Stages.Intersect(stages).Any()))
                throw new InvalidDataException($"A stage in {row} already has a guide.");
            result.quests.Add(
                (
                    new(EntityKind.QuestGuide, stage.Key, stage.Title!, slug, null),
                    giver,
                    finisher,
                    stages
                )
            );
        }

        public void Brittlebean()
        {
            var alina = Include(
                "AlinaCrowe",
                "Brittlebean Hold",
                "alina-crowe",
                "Treasure hunter",
                0
            );
            var baird = Include(
                "Braid_FastFingers_2",
                "Brittlebean Hold",
                "baird-fast-fingers",
                "Company of Thieves",
                0
            );
            Route("AlinasLead", "alinas-lead", baird, alina, "AlinasLead2", "AlinasLead3");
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
            var nessa = Include(
                "NessaFlannery",
                "Brittlebean Hold",
                "nessa-flannery",
                "Quest giver and merchant",
                17
            );
            Route("LiquidAssets", "liquid-assets", nessa);
            Route("TheDwarvenCache", "the-dwarven-cache", nessa);
            var silas = Include(
                "LorcanKavanagh2",
                "Brittlebean Hold",
                "silas-quill",
                "Company forger",
                0
            );
            Route(
                "OfficialBusiness",
                "official-business",
                silas,
                null,
                "OfficialBusiness1",
                "OfficialBusiness2"
            );
        }

        public void Elderglen()
        {
            var bomith = Include(
                "Dwarven_Shopkeeper_Working_2",
                "Elderglen",
                "bomith-gearbeard",
                "Engineer and merchant",
                13
            );
            var korfil = Include(
                "KorfilSilvergrog",
                "Elderglen",
                "korfil-silvergrog",
                "Brewmaster",
                0
            );
            var linn = Include("Father_Linn", "Elderglen", "father-linn", "Priest of Arosa", 0);
            var grove = Include(
                "BishopGrove_2",
                "Elderglen",
                "bishop-grove",
                "Bishop of the Chapter",
                0
            );
            Route(
                "FalseHope",
                "false-hope",
                linn,
                grove,
                "FalseHope_2",
                "FalseHope_3",
                "FalseHope_4"
            );
            Route("BlessingsForTheDead", "blessings-for-the-dead", grove);
            Route("CorruptedGrounds", "corrupted-grounds", grove);
            Route("TheForestGrave", "the-forest-grave", grove);
            var morrim = Include(
                "Dwarven_Shopkeeper_Working2",
                "Elderglen",
                "morrim-gearbeard",
                "Inventor",
                0
            );
            var gina = Include("GinaCarver_4", "Elderglen", "gina-carver", "Gil's sister", 0);
            Route("SlimeForGearbeard", "slime-for-gearbeard", morrim);
            Route("TheMissingMiner", "the-missing-miner", gina);
            Route("AshesOfSilvergrog", "ashes-of-silvergrog", korfil);
            Route("TheSpellweaver_Step1", "the-spellweaver", korfil, bomith);
            Route(
                "TheSpellweaver_Archstone",
                "crafting-the-spellweaver",
                bomith,
                linn,
                "TheSpellWeaver_BeginCrafting",
                "TheSpellWeaver_CompleteCrafting"
            );
            Route("Engineering101", "engineering-101", bomith);
            Route("AnExplosiveStart", "an-explosive-start", bomith);
            Include("MarcusReed_2", "Elderglen", "marcus-reed", "Lionsmane merchant", 6);
        }

        public void College()
        {
            const string hall = "The Mage's College: Main Hall";
            var esophi = Include("Esophi_2", hall, "esophi", "High Examiner", 0);
            Route("TheChamberOfDissolution", "the-chamber-of-dissolution", esophi);
            var admission = result.quests.Single(q => q.Giver == esophi).Entity;

            // An opening assignment is searchable on its teacher's page. It
            // does not imply a verified walkthrough, finish or reward.
            EntityReference Lesson(
                string actor,
                string slug,
                string role,
                int offers,
                string row,
                string objective,
                long count,
                string task
            )
            {
                var person = Include(actor, hall, slug, role, offers);
                var stage = index.ReviewedSequence(row).Single();
                if (
                    string.IsNullOrWhiteSpace(stage.Title)
                    || stage.Objectives.Single().Id != objective
                    || stage.Objectives.Single().Required != count
                    || !index.Events.Any(e =>
                        e.Dialogue == dialogues[person]
                        && e.QuestKey == stage.Key
                        && e.Role == "start"
                    )
                )
                    throw new InvalidDataException($"Review {row} with {person.Name}");
                result.lessons.Add(
                    person,
                    new GuideLesson(stage.Title, task, admission, stage.Key)
                );
                return person;
            }
            var cairnbrook = Lesson(
                "ProfessorCairnbrook_2",
                "professor-cairnbrook",
                "Fossils and relics",
                19,
                "ExcavationPracticum",
                "ClearChiselstoneDebris",
                50,
                "Tell Cairnbrook you are interested in the past and ask him to explain Chiselstones. He gives you one to take to a chiseling station. Clear 50 pieces of debris."
            );
            Route("ExcavationPracticum", "excavation-practicum", cairnbrook);
            Route("BonesintheStone", "bones-in-the-stone", cairnbrook);
            var solenne = Lesson(
                "AlchemyTeacher",
                "master-solenne",
                "Alchemy teacher",
                0,
                "AnAlchemistsLesson",
                "CollectAlchemistsInsight",
                3,
                "Collect three Alchemist's Insight at the cauldron beside the potioncrafting table at the back of the Elixarium. Solenne says to catch five glowing gems with the ladle for each Insight."
            );
            Route("AnAlchemistsLesson", "an-alchemists-lesson", solenne);
            Route("TheMastersNotes", "the-masters-notes", solenne);
            void FinalLesson(
                string row,
                string slug,
                EntityReference teacher,
                string objective,
                long count,
                bool automatic
            )
            {
                var stage = index.ReviewedSequence(row).Single();
                var target = stage.Objectives.Single();
                if (
                    target.Id != objective
                    || target.Required != count
                    || stage.AutoCompletes != automatic
                )
                    throw new InvalidDataException(
                        $"Review final lesson {row} with {teacher.Name}"
                    );
                Route(row, slug, teacher);
            }

            var crikhael = Lesson(
                "CryomancyTeacher",
                "master-crikhael",
                "Cryomancy teacher",
                0,
                "BasicTheory",
                "Get10StreakInClassroom",
                1,
                "Take the open chair in the back row and answer ten questions correctly in a row. The quest counts one complete streak."
            );
            Route("BasicTheory", "basic-theory", crikhael, null, "BasicTheory1");
            FinalLesson(
                "ALessonInColdPrecision",
                "a-lesson-in-cold-precision",
                crikhael,
                "KillEnemiesCryomancy",
                10,
                true
            );
            var orick = Lesson(
                "ElectromancyTeacher",
                "master-orick",
                "Electromancy teacher",
                0,
                "RunicResonance",
                "MemorizeRunes",
                3,
                "Sit at the stone table at the back of the classroom. Memorize the pattern in the rune book three times."
            );
            Route("RunicResonance", "runic-resonance", orick);
            FinalLesson(
                "CelestialCurrent",
                "celestial-current",
                orick,
                "Activate_ConstellationRings",
                3,
                false
            );
            var daskir = Lesson(
                "GeomancyTeacher",
                "master-daskir",
                "Geomancy teacher",
                0,
                "StoneworkStudy",
                "FixStoneFloors",
                5,
                "Repair five damaged stone floors around the College. Daskir teaches next door to Professor Cairnbrook."
            );
            Route("StoneworkStudy", "stonework-study", daskir);
            Route("ShapingStone", "shaping-stone", daskir);
            var mooren = Lesson(
                "NecromancyTeacher",
                "master-mooren",
                "Necromancy teacher",
                0,
                "EchoesInTheHalls",
                "MagesCollegeSpirits",
                5,
                "Look for five lost spirits on campus at night. Mooren accepts either Final Rites to bless them or Absorb to consume them."
            );
            Route("EchoesInTheHalls", "echoes-in-the-halls", mooren);
            Route("StudiesInSpiritEssence", "studies-in-spirit-essence", mooren);
            var dorn = Lesson(
                "PyromancyTeacher_2",
                "master-dorn",
                "Pyromancy teacher",
                0,
                "FoundationsOfFlame",
                "TranslatePyromancyRunes",
                5,
                "Find Pyromancy books in the library and translate five runes. Dorn starts with reading before he asks you to light anything."
            );
            Route("FoundationsOfFlame", "foundations-of-flame", dorn);
            FinalLesson("TrialByEmber", "trial-by-ember", dorn, "IgniteEnemies", 10, false);
            var falcrest = Lesson(
                "Shalah_2",
                "professor-falcrest",
                "Wand and staff crafting",
                0,
                "FocusFundamentals",
                "CraftPineWandFocus",
                1,
                "Use a Focus Assembly Table in the Focus Foundry to make a Pine Wand Focus. Falcrest explains that the focus determines the wand's heavy attack."
            );
            Route(
                "FocusFundamentals",
                "focus-fundamentals",
                falcrest,
                null,
                "FocusFundamentals2",
                "FocusFundamentals3",
                "FocusFundamentals4"
            );
        }

        public void Stronghold()
        {
            var theo = Include(
                "ShopKeeper_Base_4",
                "Harbinger Stronghold",
                "theo-macgowan",
                "Smith and merchant",
                22
            );
            Route(
                "CrackingStone_Improved",
                "restoring-the-smithy",
                theo,
                null,
                "CrackingStone_Improved_1",
                "CrackingStone_Improved_2",
                "CrackingStone_Improved_3",
                "CrackingStone_Improved_4",
                "CrackingStone_Improved_5"
            );
            var charles = Include(
                "ChefCharlesHullett_2",
                "Harbinger Stronghold",
                "charles-hullett",
                "Chef",
                0
            );
            Route("TheBasicsOfCooking", "the-basics-of-cooking", charles);
            Route("TheBasicsOfCooking_2", "the-basics-of-cooking-2", charles);
            var marek = Include(
                "HarbingerStrongholdGroundskeeper_2",
                "Harbinger Stronghold",
                "marek-osterhout",
                "Groundskeeper",
                0
            );
            Route("MoldOntheWalls", "mold-on-the-walls", marek);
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
        }
    }
}
