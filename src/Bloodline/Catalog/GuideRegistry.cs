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
                Check("finish", finisher, part);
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
            Route("Engineering101", "engineering-101", bomith);
            Route("AnExplosiveStart", "an-explosive-start", bomith);
            Include("MarcusReed_2", "Elderglen", "marcus-reed", "Lionsmane merchant", 6);
        }

        public void Stronghold()
        {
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
