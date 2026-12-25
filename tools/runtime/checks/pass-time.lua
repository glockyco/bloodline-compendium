-- lab setup: lets args.seconds of game time pass at 20 times the normal speed, then returns to the normal speed, so a
-- check need not wait for a cooldown. The game's own timers run out as usual.
local world = UEHelpers.GetWorld()
statics:SetGamePaused(world, false)
local due = statics:GetTimeSeconds(world) + (args.seconds or 1)
local finish = defer()
statics:SetGlobalTimeDilation(world, 20)
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  if statics:GetTimeSeconds(world) < due then return end
  CancelDelayedAction(handle)
  statics:SetGlobalTimeDilation(world, 1)
  finish({ time = statics:GetTimeSeconds(world), speed = statics:GetGlobalTimeDilation(world) })
end)
