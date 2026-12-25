-- lab setup: accept the quest through the manager and call the level's bound chest event without travel or input.
-- On a disposable save open /Game/ChallengeLocations/MinesOfMonlodir/EntranceToMonlodir via placed-pickups.lua.
-- Wait for level initialization to disable the inactive chest before running the check.
-- This verifies the active quest, placement and level handler, not the route to the chest or the input prompt.
local manager = assert(live("AC_UQC_QuestsManager_C"))
local level = assert(live("EntranceToMonlodir_C"))
local chest = assert(live("QuestBasedInteractionObject_C", "PersistentLevel.QuestBasedInteractionObject_2"))
local quest = chest["Required Quest"]
assert(quest:ToString() == "TheDwarvenCache")
local objective = FName("RetrieveDwarvenBooze")
local event = "BndEvt__EntranceToMonlodir_QuestBasedInteractionObject_2_K2Node_ActorBoundEvent_5_Interaction Dispatcher__DelegateSignature"
local function state()
  local current, required, completed = {}, {}, {}
  manager:GetQuestObjectiveProgress(quest, objective, current, required)
  manager:AreQuestObjectivesCompleted(quest, completed)
  return {
    progress = current.CurrentProgress, required = required.RequiredProgress,
    complete = completed.ObjectivesCompleted, collision = chest:GetActorEnableCollision()
  }
end
local before = state()
assert(not before.collision, "Start with a fresh level and no active quest")
manager:AcceptQuest(quest, false)
local active = state()
assert(active.collision and active.progress == 0 and active.required == 1 and not active.complete)
level[event](level)
local after = state()
assert(after.progress == 1 and after.complete)
return {
  level = level:GetFullName(), chest = chest:GetFullName(), event = event,
  quest = quest:ToString(), objective = objective:ToString(),
  before = before, active = active, after = after
}
