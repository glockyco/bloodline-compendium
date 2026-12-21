// The quest key is resolved through the reviewed stage. Generic actors have
// no quest field, so only accept placements checked in the game for that step.
const reviewed = new Map([
  ["FoundationsOfFlame", ["BuildableChair_C", "BuildableChair10"]],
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

export function objectiveMatches({ guide, stage, stop, pose, actors }) {
  if (
    !stage ||
    stage.key !== (stop?.stageKey ?? guide.entity.key) ||
    !guide.destination
  )
    return false;
  const { landmark, requiredQuest, harvest } = pose;
  // Both College objects have the same class and required quest. The live
  // counters identify which placement advances each objective.
  if (
    stage.row === "OfficialBusiness" &&
    landmark.name !==
      (stop?.slug === "wax"
        ? "QuestBasedInteractionObject12_5"
        : "QuestBasedInteractionObject11_2")
  )
    return false;
  const placed = actors.filter(
    (a) =>
      a.name === landmark.name && a.class.split(".").at(-1) === landmark.class,
  );
  if (placed.length !== 1) return false;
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
