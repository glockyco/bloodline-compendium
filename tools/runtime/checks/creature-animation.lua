-- lab setup: spawns each class of args.creatures beside the player and reports whether the game created an animation
-- instance for its body, and the animation Blueprint the body asks for. A body whose Blueprint was made for another
-- skeleton gets no instance, stays in its T-shaped rest pose and plays no attack.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
statics:SetGamePaused(world, false)
local out, index, current, due = {}, 1, nil, 0
local finish = defer()
local handle
handle = LoopInGameThreadAfterFrames(2, function()
  statics:SetGamePaused(world, false)
  local now = statics:GetTimeSeconds(world)
  if now < due then return end
  if current then
    local ok, entry = pcall(function()
      local mesh = current.Mesh
      local instance = mesh:GetAnimInstance()
      return {
        animated = instance ~= nil and instance:IsValid(),
        blueprint = mesh.AnimClass:IsValid() and classPath(mesh.AnimClass) or nil,
        body = mesh.SkeletalMesh:IsValid() and mesh.SkeletalMesh:GetFullName():match('^%S+%s+(.+)$') or nil,
      }
    end)
    if not ok then entry = { error = tostring(entry) } end
    entry.creature = args.creatures[index]
    out[#out + 1] = entry
    pcall(function() current:K2_DestroyActor() end)
    current, index = nil, index + 1
    return
  end
  local path = args.creatures[index]
  if not path then
    CancelDelayedAction(handle)
    return finish(out)
  end
  local class = LoadAsset(path)
  local at = p:K2_GetActorLocation()
  local transform = {
    Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
    Translation = { X = at.X + 500, Y = at.Y, Z = at.Z + 100 },
    Scale3D = { X = 1, Y = 1, Z = 1 },
  }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  statics:FinishSpawningActor(actor, transform)
  current, due = actor, now + 0.5
end)
