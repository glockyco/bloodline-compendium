-- lab setup: spawns Fieldscourges, calls the disguise its behaviour calls and calls the handler
-- that using the scarecrow runs. Records what each use adds to the inventory and whether the disguise and the creature are still there.
-- Arguments: {"count": 12}.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
statics:SetGamePaused(world, false)
local class = LoadAsset('/Game/AIBehaviorToolkit/Blueprints/Fieldscourge.Fieldscourge_C')
local at = p:K2_GetActorLocation()

local function counts()
  local out = {}
  for _, entry in ipairs(items(p.Inventory)) do out[entry.item] = (out[entry.item] or 0) + entry.quantity end
  return out
end
local out = { uses = {} }
local finish = defer()
local creature, disguise, before
local step, due, waited = 'spawn', 0, 0
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  local now = statics:GetTimeSeconds(world)
  if now < due then return end
  local ok, problem = pcall(function()
    if step == 'spawn' then
      if #out.uses >= (args.count or 12) then
        CancelDelayedAction(handle)
        return finish(out)
      end
      local transform = {
        Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
        Translation = { X = at.X + 600, Y = at.Y, Z = at.Z + 50 },
        Scale3D = { X = 1, Y = 1, Z = 1 },
      }
      creature = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
      statics:FinishSpawningActor(creature, transform)
      step, due = 'disguise', now + 1
    elseif step == 'disguise' then
      creature['Turn into Scarecrow'](creature)
      step, due, waited = 'use', now + 3, now
    elseif step == 'use' then
      disguise = live('ScarecrowIntObj_C')
      if not (disguise and disguise:IsValid()) then
        if now - waited > 15 then error('No disguise appeared') end
        return
      end
      before = counts()
      disguise['Player Ref'] = p
      disguise['Scarecrow Interaction'](disguise)
      step, due = 'read', now + 1.5
    else
      local use = { creature = creature:IsValid(), added = {} }
      for path, quantity in pairs(counts()) do
        if quantity ~= (before[path] or 0) then use.added[path] = quantity - (before[path] or 0) end
      end
      local rest = live('ScarecrowIntObj_C')
      use.disguise = rest ~= nil and rest:IsValid()
      out.uses[#out.uses + 1] = use
      if creature:IsValid() then creature:K2_DestroyActor() end
      if use.disguise then rest:K2_DestroyActor() end
      step, due = 'spawn', now + 0.5
    end
  end)
  if not ok then
    CancelDelayedAction(handle)
    out.error = tostring(problem)
    finish(out)
  end
end)
