using Bloodline.SiteData;

namespace Bloodline.Catalog;

internal static class EntityKinds
{
    public static readonly IReadOnlyList<EntityKindDefinition> All =
    [
        new(EntityKind.Item, true, "items", "Items", "Thing"),
        new(EntityKind.Merchant, false, null, "Merchants", "Person"),
        new(EntityKind.Person, false, null, "People", "Person"),
        new(EntityKind.Creature, true, "creatures", "Creatures", "Thing"),
        new(EntityKind.Place, true, "places", "Places", "Place"),
        new(EntityKind.Container, false, null, "Containers", "Thing"),
        new(EntityKind.Recipe, false, null, "Recipes", "Recipe"),
        new(EntityKind.Building, false, null, "Buildings", "Place"),
        new(EntityKind.CalendarEvent, false, null, "Calendar events", "Event"),
        new(EntityKind.Quest, false, null, "Quests", "Thing"),
        new(EntityKind.Resource, true, "resources", "Resources", "Thing"),
        new(EntityKind.Pickup, false, null, "Pickups", "Thing"),
        new(EntityKind.Activity, false, null, "Activities", "Thing"),
        new(EntityKind.Challenge, false, null, "Challenges", "Thing"),
        new(EntityKind.ContractBoard, false, null, "Contract boards", "Thing")
        {
            Host = EntityKind.Place,
        },
        new(EntityKind.Discipline, true, "disciplines", "Disciplines", "Thing"),
        new(EntityKind.Skill, true, "skills", "Skills", "Thing"),
        new(EntityKind.Passive, false, null, "Passives", "Thing") { Host = EntityKind.Discipline },
        new(EntityKind.Spellsong, false, null, "Spellsongs", "Thing")
        {
            Host = EntityKind.Discipline,
        },
        new(EntityKind.Profession, true, "professions", "Professions", "Thing"),
        new(EntityKind.Mechanic, true, "mechanics", "Mechanics", "Thing"),
        new(EntityKind.Character, true, "people", "People", "Person"),
        new(EntityKind.QuestGuide, true, "quests", "Quests", "Thing"),
    ];
}
