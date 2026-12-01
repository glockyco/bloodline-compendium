-- Reads the behaviour, health and active status effects of every live creature of args.class, such as
-- "HillTroll_C". Behaviour is the Enum_BehaviorType value: 0 Idle, 2 Flee, 5 AttackMelee, 7 Defend. Effects are
-- DebuffTypes values: 3 Slow, 4 Terror.
-- Run it with a character in the world: lab.mjs eval tools/runtime/checks/creature-state.lua '{"class":"HillTroll_C"}'
local out = {}
for _, creature in ipairs(liveAll(args.class)) do
  local behaviour = creature.BehaviorComponent
  local manager = creature.EnemyStatusEffectManager
  local effects = {}
  if manager and manager:IsValid() then
    manager["Active Status Effects"]:ForEach(function(_, value) effects[#effects + 1] = value:get() end)
  end
  out[#out + 1] = {
    actor = creature:GetFName():ToString(),
    health = creature.Health,
    behaviour = behaviour and behaviour:IsValid() and behaviour.CurrentBehaviorType or nil,
    effects = effects,
  }
end
return out
