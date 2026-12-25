-- lab setup: lets each gate of the level that can roll a broken lever place its handle args.times times, without the
-- roll, and records how far from the gate each handle lies. The game puts a handle at the level's origin when its
-- trace down from the chosen point misses the floor. Travel to /Game/Overworld/OpenWorldAreas/TombOfTheBetrayer first
-- and wait about 10 seconds, because the gates stand in a part of the level that loads after it.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local handleClass = '/Game/BloodlinesAlpha/Interactables/Crafting_Items/MechanicalItems/LeverHandle.LeverHandle_C'
local function handles()
  local found = {}
  for _, item in ipairs(liveAll('Random_Item_Loot_C')) do
    if classPath(item.Item) == handleClass then found[item:GetFullName()] = item end
  end
  return found
end
local gates = {}
for _, gate in ipairs(liveAll('Generic_Gate_C')) do
  if gate['Random Lock Type?'] then gates[#gates + 1] = gate end
end
assert(#gates > 0, 'No gate here rolls its lock')
local out = { gates = {} }
local finish = defer()
local index, count, before, due = 1, 0, nil, 0
local handle
handle = LoopInGameThreadAfterFrames(2, function()
  statics:SetGamePaused(world, false)
  local now = statics:GetTimeSeconds(world)
  if now < due then return end
  local gate = gates[index]
  if not gate then
    CancelDelayedAction(handle)
    return finish(out)
  end
  local entry = out.gates[index]
  if not entry then
    entry = { gate = gate:GetFName():ToString(), rolled = gate['Selected Challenge'], atOrigin = 0, metres = {} }
    out.gates[index] = entry
  end
  if before then
    for name, item in pairs(handles()) do
      if not before[name] then
        local at = item:K2_GetActorLocation()
        if at.X == 0 and at.Y == 0 then entry.atOrigin = entry.atOrigin + 1
        else entry.metres[#entry.metres + 1] = math.floor(gate:GetDistanceTo(item) / 100) end
      end
    end
    before = nil
    if count >= (args.times or 20) then index, count = index + 1, 0 end
    return
  end
  before, count, due = handles(), count + 1, now + 0.4
  gate['Spawn Lever Piece'](gate)
end)
