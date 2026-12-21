// The quest key is resolved through the reviewed stage. Generic actors have
// no quest field, so only accept placements checked in the game for that step.
const reviewed = new Map([
  ["FalseHope", ["GeneralInteractionObject_C", "Door_16"]],
  [
    "FalseHope_2",
    ["ReadableInteractable_Book_C", "ReadableInteractable_Book_2"],
  ],
  ["CrackingStone_Improved_2", ["Smelting_Oven_C", "Smelting_Oven_8"]],
  ["CrackingStone_Improved_4", ["Anvil_Workbench_C", "Anvil_Workbench_2"]],
  ["TheBasicsOfCooking", ["CookingFire_C", "CookingFire_5"]],
  ["TheBasicsOfCooking_2", ["CookingFire_C", "CookingFire_5"]],
  ["ExcavationPracticum", ["ChiselingStation_C", "ChiselingStation_2"]],
  ["FocusFundamentals", ["FocusAssemblyTable_C", "FocusAssemblyTable_2"]],
  ["AnAlchemistsLesson", ["CauldronMinigame_C", "CauldronMinigame_2"]],
  ["BasicTheory", ["BuildableChair_C", "BuildableChair158"]],
  ["RunicResonance", ["BuildableChair_C", "BuildableChair190"]],
  ["TheChamberOfDissolution", ["QuestGoalLocation_C", "QuestGoalLocation9_4"]],
  ["AnHonestMistake", ["GregHammond_C", "NaiveMerchant"]],
  ["PotionBasics", ["PotioncraftingTable_C", "PotioncraftingTable_2"]],
  [
    "FiveFingers",
    [
      "Civilian_Working_C",
      "IdleCivilian126",
      "IdleCivilian128",
      "IdleCivilian46",
      "IdleCivilian70",
      "IdleCivilian82",
    ],
  ],
]);

// Several fixtures share one quest and class. Bind each photographed stop
// to the instance whose interaction advanced the live counter.
const placements = new Map([
  [
    "OfficialBusiness",
    new Map([
      ["first", "11_2"],
      ["wax", "12_5"],
    ]),
  ],
  [
    "StoneworkStudy",
    new Map([
      ["first", "6_2"],
      ["basin", "7"],
      ["wall", "8"],
      ["stairs", "9"],
      ["scrolls", "10"],
    ]),
  ],
  [
    "TheMastersNotes",
    new Map([
      ["first", "5"],
      ["bench", "2"],
      ["alcove", "_2"],
      ["door", "3"],
      ["candle", "4"],
    ]),
  ],
]);
const spiritSlots = new Map([
  ["first", 1],
  ["barrel", 2],
  ["gallery", 3],
  ["windows", 4],
  ["counter", 5],
]);

export function objectiveMatches({
  guide,
  stage,
  stop,
  step,
  pose,
  actors,
  shelfType,
}) {
  if (
    !stage ||
    stage.key !== (stop?.stageKey ?? guide.entity.key) ||
    !guide.destination
  )
    return false;
  const { landmark, requiredQuest, harvest } = pose;
  if (step === "board") {
    const subject = guide.board?.subject;
    if (
      !subject ||
      stop ||
      landmark.class !== "AssignmentBoard_AchievementBased_C"
    )
      return false;
    const matches = actors.filter(
      (a) =>
        a.name === landmark.name &&
        a.class.split(".").at(-1) === landmark.class,
    );
    const props = matches[0]?.properties;
    if (subject === "Church of Arosa") {
      return (
        stage.row === "TheForestGrave" &&
        matches.length === 1 &&
        landmark.name === "AssignmentBoard_AchievementBased3_4" &&
        props?.["Assignment Window Title"]?.$text === subject
      );
    }
    return (
      matches.length === 1 &&
      props?.["Achievement Required"] === subject + "_Class" &&
      props?.["Assignment Window Title"]?.$text ===
        subject + " Class Assignments"
    );
  }
  // The five spirits spawn at night, without placements in the level export.
  // Match the active goal at the same position, using the level's numbered
  // references. Runtime object names change after every reload.
  const key = stop?.slug ?? "first";
  if (stage.row === "EchoesInTheHalls") {
    const { spirit } = pose;
    return (
      landmark.class === "LostSpirit_C" &&
      requiredQuest === stage.row &&
      !!spirit &&
      Number.isInteger(spirit.slot) &&
      spirit.slot === spiritSlots.get(key) &&
      !!spirit.goal &&
      Number.isFinite(spirit.time) &&
      ((spirit.time >= 2000 && spirit.time <= 2400) ||
        (spirit.time >= 0 && spirit.time <= 500))
    );
  }
  // A completed College object can survive a reload at the world origin,
  // with its quest name intact but the mesh gone.
  if (
    ["TheMastersNotes", "StoneworkStudy", "CelestialCurrent"].includes(
      stage.row,
    ) &&
    (!pose.origin ||
      ![pose.origin.X, pose.origin.Y, pose.origin.Z].every(Number.isFinite) ||
      Math.hypot(pose.origin.X, pose.origin.Y, pose.origin.Z) === 0)
  )
    return false;
  const route = placements.get(stage.row);
  if (
    route &&
    (landmark.class !== "QuestBasedInteractionObject_C" ||
      !route.has(key) ||
      landmark.name !== "QuestBasedInteractionObject" + route.get(key))
  )
    return false;
  const placed = actors.filter(
    (a) =>
      a.name === landmark.name && a.class.split(".").at(-1) === landmark.class,
  );
  if (placed.length !== 1) return false;
  if (stage.row === "TheMissingMiner" && step === "approach")
    return (
      !stop &&
      landmark.class === "TeleportPlayerVolume_C" &&
      landmark.name === "TeleportPlayerVolume_2" &&
      actors.some(
        (a) =>
          a.name === "QuestGoalLocation2_4" &&
          a.class.split(".").at(-1) === "QuestGoalLocation_C" &&
          a.properties?.Quest === stage.row,
      )
    );

  if (
    ["BlessingsForTheDead", "CorruptedGrounds", "TheForestGrave"].includes(
      stage.row,
    )
  ) {
    const props = placed[0].properties;
    const blessing = stage.row === "BlessingsForTheDead";
    return (
      landmark.class ===
        (blessing ? "Prayer_Detector_C" : "UnholyCorruptionSite_C") &&
      props?.["Requires Quest?"] === true &&
      props["Quest Required"] === stage.row &&
      stage.objectives?.length === 1 &&
      !!stage.objectives[0].id &&
      props["Objective to Progress"] === stage.objectives[0].id &&
      props[
        blessing
          ? "Progress Objective?"
          : "Cleared Corruption Objective Progress?"
      ] === true
    );
  }
  if (stage.row === "FoundationsOfFlame") {
    if (stop) return false;
    return step === "approach"
      ? landmark.class === "BuildableChair_C" &&
          landmark.name === "BuildableChair30" &&
          placed[0].properties?.Tags?.includes("MagicStudyChair") === true
      : !step &&
          landmark.class === "BookshelfInteractionObject_C" &&
          landmark.name === "BookshelfInteractionObject65" &&
          (placed[0].properties?.["Shelf Type"] ?? shelfType) === "Pyromancy";
  }
  if (stage.row === "CelestialCurrent") {
    const rings = new Map([
      ["first", "ElementalLock2"],
      ["garden", "ElementalLock_2"],
      ["hall", "ElementalLock3"],
    ]);
    const props = placed[0].properties;
    return (
      landmark.class === "ElementalLock_C" &&
      rings.get(key) === landmark.name &&
      props?.["Quest Required"] === stage.row &&
      props?.["Requires Quest?"] === true &&
      props?.["Element Needed"]?.display === "Electromancy"
    );
  }
  if (landmark.class === "QuestBasedInteractionObject_C")
    return (
      requiredQuest === stage.row &&
      placed[0].properties?.["Required Quest"] === stage.row
    );
  if (landmark.class === "HarvestableInteractionObject_C")
    return (
      !!harvest?.preset &&
      Array.isArray(harvest.items) &&
      guide.materials.some(
        (m) =>
          !m.preparation && m.item.key && harvest.items.includes(m.item.key),
      )
    );
  const [kind, ...names] = reviewed.get(stage.row) ?? [];
  return kind === landmark.class && names.includes(landmark.name);
}
