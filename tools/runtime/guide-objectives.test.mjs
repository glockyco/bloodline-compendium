import { test } from "node:test";
import assert from "node:assert/strict";
import { objectiveMatches } from "./guide-objectives.mjs";

test("the Crag entrance needs Gil's marker and the reviewed travel volume", () => {
  const data = example(
    "TeleportPlayerVolume_C",
    "TeleportPlayerVolume_2",
    "TheMissingMiner",
  );
  data.step = "approach";
  assert.equal(objectiveMatches(data), false);
  data.actors.push({
    name: "QuestGoalLocation2_4",
    class: "QuestGoalLocation_C",
    properties: { Quest: data.stage.row },
  });
  assert.equal(objectiveMatches(data), true);
  data.step = undefined;
  assert.equal(objectiveMatches(data), false);
});
function example(kind, name = "TestTarget", row = "Test") {
  const landmark = { name, class: kind };
  const guide = {
    entity: { key: "test:" + row },
    destination: { slug: "test" },
    materials: [],
  };
  const stage = { key: guide.entity.key, row };
  return {
    guide,
    stage,
    pose: { landmark },
    actors: [
      { name, class: "Test." + kind, properties: { "Required Quest": row } },
    ],
  };
}

test("a live container must agree with the extracted quest, not merely its class", () => {
  const data = example("QuestBasedInteractionObject_C");
  assert.equal(objectiveMatches(data), false);
  data.pose.requiredQuest = "Test";
  assert.equal(objectiveMatches(data), true);
  data.actors[0].properties["Required Quest"] = "Other";
  assert.equal(objectiveMatches(data), false);
});

test("harvest loot must supply a required material by key", () => {
  const data = example("HarvestableInteractionObject_C");
  data.pose.harvest = { preset: "Leaves", items: ["leaf"] };
  data.guide.materials = [{ item: { key: "stem" } }];
  assert.equal(objectiveMatches(data), false);
  data.guide.materials[0].item.key = "leaf";
  assert.equal(objectiveMatches(data), true);
  data.guide.materials[0].preparation = "Dried";
  assert.equal(objectiveMatches(data), false);
});

test("a generic interaction needs a reviewed actor and an unambiguous placement", () => {
  const data = example(
    "PotioncraftingTable_C",
    "PotioncraftingTable_2",
    "PotionBasics",
  );
  assert.equal(objectiveMatches(data), true);
  data.actors.push(data.actors[0]);
  assert.equal(objectiveMatches(data), false);
  data.actors.pop();
  data.stage.key = "other";
  assert.equal(objectiveMatches(data), false);
  assert.equal(
    objectiveMatches(example("PotioncraftingTable_C", "other", "PotionBasics")),
    false,
  );
  assert.equal(
    objectiveMatches(
      example("PotioncraftingTable_C", "PotioncraftingTable_2", "other"),
    ),
    false,
  );
});

test("two College objects with the same required quest cannot trade photos", () => {
  for (const [name, wax] of [
    ["QuestBasedInteractionObject11_2", false],
    ["QuestBasedInteractionObject12_5", true],
  ]) {
    const sample = example(
      "QuestBasedInteractionObject_C",
      name,
      "OfficialBusiness",
    );
    sample.pose.requiredQuest = sample.stage.row;
    assert.equal(objectiveMatches(sample), !wax);
    assert.equal(
      objectiveMatches({
        ...sample,
        stop: { stageKey: sample.stage.key, slug: "wax" },
      }),
      wax,
    );
    assert.equal(
      objectiveMatches({
        ...sample,
        stop: { stageKey: "unrelated", slug: "wax" },
      }),
      false,
    );
  }
});

test("the admission photo requires the chamber marker in the Main Hall", () => {
  const match = (name) =>
    objectiveMatches(
      example("QuestGoalLocation_C", name, "TheChamberOfDissolution"),
    );
  assert.equal(match("QuestGoalLocation9_4"), true);
  assert.equal(match("QuestGoalLocation12_4"), false);
});

test("a classroom quiz chair cannot stand in for the card table", () => {
  const chair = example("BuildableChair_C", "BuildableChair158", "BasicTheory");
  assert.equal(objectiveMatches(chair), true);
  assert.equal(
    objectiveMatches(
      example("BuildableChair_C", "BuildableChair158", "RunicResonance"),
    ),
    false,
  );
  assert.equal(
    objectiveMatches(
      example("BuildableChair_C", "BuildableChair190", "RunicResonance"),
    ),
    true,
  );
});

test("a photo of another patch or note cannot stand in for the selected stop", () => {
  for (const [row, suffix, slug] of [
    ["StoneworkStudy", "7", "basin"],
    ["TheMastersNotes", "_2", "alcove"],
  ]) {
    const sample = example(
      "QuestBasedInteractionObject_C",
      "QuestBasedInteractionObject" + suffix,
      row,
    );
    sample.pose.requiredQuest = row;
    sample.pose.origin = { X: 1, Y: 1, Z: 1 };
    const match = (slug) =>
      objectiveMatches({
        ...sample,
        stop: { stageKey: sample.stage.key, slug },
      });
    assert.equal(match(slug), true);
    assert.equal(match("wrong"), false);
    sample.pose.origin = { X: 0, Y: 0, Z: 0 };
    assert.equal(match(slug), false);
    assert.equal(objectiveMatches(sample), false);
  }
});
test("night captures require a matching active goal and time", () => {
  const sample = example("LostSpirit_C", "spawn", "EchoesInTheHalls");
  sample.actors = [];
  sample.pose.requiredQuest = sample.stage.row;
  assert.equal(objectiveMatches(sample), false);
  for (const [time, ok] of [
    [1999, false],
    [2000, true],
    [0, true],
    [500, true],
    [501, false],
    [undefined, false],
  ]) {
    sample.pose.spirit = { time, slot: 1, goal: "marker" };
    assert.equal(objectiveMatches(sample), ok);
  }
  sample.pose.spirit = { time: 2100, slot: 2, goal: "marker" };
  assert.equal(objectiveMatches(sample), false);
  const second = {
    ...sample,
    stop: { stageKey: sample.stage.key, slug: "barrel" },
  };
  assert.equal(objectiveMatches(second), true);
  sample.pose.requiredQuest = "unrelated";
  assert.equal(objectiveMatches(second), false);
});

test("a board must match the subject and window title at the photographed placement", () => {
  const sample = example("AssignmentBoard_AchievementBased_C");
  sample.step = "board";
  sample.guide.board = { subject: "Alchemy" };
  const props = sample.actors[0].properties;
  props["Achievement Required"] = "Alchemy_Class";
  props["Assignment Window Title"] = { $text: "Alchemy Class Assignments" };
  assert.equal(objectiveMatches(sample), true);
  props["Achievement Required"] = "Geomancy_Class";
  assert.equal(objectiveMatches(sample), false);
  props["Achievement Required"] = "Alchemy_Class";
  props["Assignment Window Title"].$text = "Another board";
  assert.equal(objectiveMatches(sample), false);
});

test("each constellation shot needs its own active Electromancy ring", () => {
  const d = example("ElementalLock_C", "ElementalLock2", "CelestialCurrent");
  const props = d.actors[0].properties;
  props["Requires Quest?"] = true;
  props["Quest Required"] = d.stage.row;
  props["Element Needed"] = { display: "Electromancy" };
  d.pose.origin = { X: 1, Y: 2, Z: 3 };
  assert.equal(objectiveMatches(d), true);
  d.stop = { slug: "garden", stageKey: d.stage.key };
  assert.equal(objectiveMatches(d), false);
  d.pose.landmark.name = d.actors[0].name = "ElementalLock_2";
  assert.equal(objectiveMatches(d), true);
  d.stop.slug = "hall";
  d.pose.landmark.name = d.actors[0].name = "ElementalLock3";
  assert.equal(objectiveMatches(d), true);
  props["Element Needed"].display = "Pyromancy";
  assert.equal(objectiveMatches(d), false);
  props["Element Needed"].display = "Electromancy";
  d.pose.origin = { X: 0, Y: 0, Z: 0 };
  assert.equal(objectiveMatches(d), false);
});

test("the library shelf must teach Pyromancy and the nearby chair must support study", () => {
  const d = example(
    "BookshelfInteractionObject_C",
    "BookshelfInteractionObject65",
    "FoundationsOfFlame",
  );
  assert.equal(objectiveMatches(d), false);
  d.shelfType = "Pyromancy";
  assert.equal(objectiveMatches(d), true);
  d.actors[0].properties["Shelf Type"] = "Cryomancy";
  assert.equal(objectiveMatches(d), false);
  const c = example(
    "BuildableChair_C",
    "BuildableChair30",
    "FoundationsOfFlame",
  );
  c.step = "approach";
  assert.equal(objectiveMatches(c), false);
  c.actors[0].properties.Tags = ["MagicStudyChair"];
  assert.equal(objectiveMatches(c), true);
  delete c.step;
  assert.equal(objectiveMatches(c), false);
});

test("smithy stages distinguish the oven from the anvil", () => {
  for (const [row, cls, name] of [
    ["CrackingStone_Improved_2", "Smelting_Oven_C", "Smelting_Oven_8"],
    ["CrackingStone_Improved_4", "Anvil_Workbench_C", "Anvil_Workbench_2"],
  ]) {
    assert.equal(objectiveMatches(example(cls, name, row)), true);
    assert.equal(
      objectiveMatches(
        example(
          cls,
          name,
          row.endsWith("_2")
            ? "CrackingStone_Improved_4"
            : "CrackingStone_Improved_2",
        ),
      ),
      false,
    );
  }
});
test("both Stronghold meals use Charles's cooking fire", () => {
  for (const row of ["TheBasicsOfCooking", "TheBasicsOfCooking_2"]) {
    assert.equal(
      objectiveMatches(example("CookingFire_C", "CookingFire_5", row)),
      true,
    );
    assert.equal(
      objectiveMatches(example("Smelting_Oven_C", "Smelting_Oven_8", row)),
      false,
    );
  }
});

test("a grave must advance the right objective even when the actor name is reused", () => {
  const x = example("UnholyCorruptionSite_C", "Site", "TheForestGrave");
  x.stage.objectives = [{ id: "Purify" }];
  const props = (x.actors[0].properties = {
    "Requires Quest?": true,
    "Quest Required": "TheForestGrave",
    "Cleared Corruption Objective Progress?": true,
    "Objective to Progress": "Purify",
  });
  assert.equal(objectiveMatches(x), true);
  props["Objective to Progress"] = "Clear";
  assert.equal(objectiveMatches(x), false);
  props["Objective to Progress"] = "Purify";
  props["Quest Required"] = "CorruptedGrounds";
  assert.equal(objectiveMatches(x), false);
});

test("the church board belongs to the forest hand-in and requires its own placement", () => {
  const x = example(
    "AssignmentBoard_AchievementBased_C",
    "AssignmentBoard_AchievementBased3_4",
    "TheForestGrave",
  );
  x.guide.board = { subject: "Church of Arosa" };
  x.step = "board";
  x.actors[0].properties["Assignment Window Title"] = {
    $text: "Church of Arosa",
  };
  assert.equal(objectiveMatches(x), true);
  x.pose.landmark.name = x.actors[0].name = "AnotherBoard";
  assert.equal(objectiveMatches(x), false);
});
