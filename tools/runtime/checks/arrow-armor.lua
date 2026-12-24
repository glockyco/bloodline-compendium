-- lab setup: lets one enemy projectile of each class in args.classes hit the player and then deals the same damage
-- through the player's own TakeDamage. Records the health each took, so a run shows which attacks armor lowers.
-- Arguments: {"classes": ["<class path>"], "damage": 40}. Wear armor first.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
statics:SetGamePaused(world, false)
local out = { armor = p.PlayerPassiveLevelStatComponent['Total Armor'], hits = {} }
local finish = defer()
local index, phase, due, before, shot = 1, 'shoot', 0, nil, nil
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  local now = statics:GetTimeSeconds(world)
  if now < due then return end
  local ok, problem = pcall(function()
    local path = args.classes[index]
    if not path then
      before = p.Health
      p:TakeDamage(args.damage)
      out.takeDamage = before - p.Health
      CancelDelayedAction(handle)
      return finish(out)
    end
    if phase == 'shoot' then
      p.Health = p['Max Health']
      before = p.Health
      local at = p:K2_GetActorLocation()
      local transform = {
        Rotation = { X = 0, Y = 0, Z = 1, W = 0 },
        Translation = { X = at.X + 200, Y = at.Y, Z = at.Z + 20 },
        Scale3D = { X = 1, Y = 1, Z = 1 },
      }
      shot = statics:BeginDeferredActorSpawnFromClass(world, LoadAsset(path), transform, 1, nil)
      pcall(function() shot.Damage = args.damage end)
      pcall(function() shot['Player Ref'] = p end)
      statics:FinishSpawningActor(shot, transform)
      shot:K2_SetActorLocation(at, true, {}, false)
      phase, due = 'read', now + 0.4
    else
      out.hits[#out.hits + 1] = { class = path, taken = before - p.Health }
      if shot:IsValid() then shot:K2_DestroyActor() end
      index, phase, due = index + 1, 'shoot', now + 0.5
    end
  end)
  if not ok then
    CancelDelayedAction(handle)
    out.error = tostring(problem)
    finish(out)
  end
end)
