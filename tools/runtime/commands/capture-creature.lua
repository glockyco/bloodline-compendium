-- lab setup: spawns the creature class, restores its declared mesh if absent, stops its AI and movement, and poses it in studio light
local world = UEHelpers.GetWorld()
local math3 = StaticFindObject("/Script/Engine.Default__KismetMathLibrary")
local function scale(v, s) return { X = v.X * s, Y = v.Y * s, Z = v.Z * s } end
local function add(a, b) return { X = a.X + b.X, Y = a.Y + b.Y, Z = a.Z + b.Z } end
local function dot(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end
local up = { X = 0, Y = 0, Z = 1 }

local function clear()
  for _, actor in ipairs(_G.creaturePortraitActors or {}) do
    if actor:IsValid() then actor:K2_DestroyActor() end
  end
  _G.creaturePortraitActors = nil
end
if args.clear then clear() return {} end

local function components(actor, class)
  local found = {}
  for _, entry in ipairs(actor:K2_GetComponentsByClass(StaticFindObject(class))) do
    found[#found + 1] = entry.get and entry:get() or entry
  end
  return found
end

local function spawn(class, at)
  local transform = { Rotation = { X = 0, Y = 0, Z = 0, W = 1 }, Translation = at, Scale3D = { X = 1, Y = 1, Z = 1 } }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  if not (actor and actor:IsValid()) then error("Could not spawn " .. class:GetFullName()) end
  _G.creaturePortraitActors[#_G.creaturePortraitActors + 1] = actor
  statics:FinishSpawningActor(actor, transform)
  return actor
end

local function studioLight(pitch, yaw, intensity, at)
  local light = spawn(StaticFindObject("/Script/Engine.DirectionalLight"), at)
  local component = light.LightComponent
  component:SetMobility(2)
  light:K2_SetActorRotation({ Pitch = pitch, Yaw = yaw, Roll = 0 }, false)
  component:SetLightingChannels(false, false, true)
  component:SetCastShadows(false)
  component:SetIntensity(intensity)
end

local function meshOf(component)
  local mesh = component.StaticMesh
  if not (mesh and mesh:IsValid()) then mesh = component.SkeletalMesh end
  return mesh and mesh:IsValid() and mesh or nil
end

local function headOf(component)
  if not component:IsA(StaticFindObject("/Script/Engine.SkeletalMeshComponent")) then return nil end
  for _, name in ipairs({ "head", "Head", "b_head", "Head_M", "Bip01 Head", "skull" }) do
    if component:DoesSocketExist(FName(name)) then return component:GetSocketLocation(FName(name)), name end
  end
  for index = 0, component:GetNumBones() - 1 do
    local bone = component:GetBoneName(index)
    local name = bone:ToString()
    local stem = name:lower():gsub("[%d_%-]+$", "")
    if stem == "head" or stem == "skull" or stem:match("[ _:%-]head$") or stem:match("[ _:%-]skull$") then
      return component:GetSocketLocation(FName(name)), name
    end
  end
end

local function critSpots(subject, project)
  local spots = { head = {}, torso = {}, arms = {}, legs = {} }
  local manager, mesh = subject.EnemyCritSpotManager, subject.Mesh
  if not (manager and manager:IsValid() and mesh and mesh:IsValid()) then return spots end
  local groups = {}
  for body, property in pairs({ head = "Head", torso = "Torso", arms = "Arm", legs = "Leg" }) do
    manager[property .. " Crit Spots"]:ForEach(function(_, entry)
      groups[entry:get():ToString():lower()] = body
    end)
  end
  manager["Available Crit Sockets"]:ForEach(function(_, entry)
    local socket = entry:get()
    local name = socket:ToString()
    local body = groups[name:lower()]
    if body and mesh:DoesSocketExist(socket) then
      spots[body][#spots[body] + 1] = project(mesh:GetSocketLocation(socket), name)
    end
  end)
  return spots
end

local function render(subject)
  local shown, meshes = {}, {}
  local actors = { subject }
  local attached = {}
  subject:GetAttachedActors(attached, true)
  for _, entry in ipairs(attached) do
    local actor = entry.get and entry:get() or entry
    if not args.frame then _G.creaturePortraitActors[#_G.creaturePortraitActors + 1] = actor end
    actors[#actors + 1] = actor
  end
  local head, headName
  for _, actor in ipairs(actors) do
    for _, component in ipairs(components(actor, "/Script/Engine.MeshComponent")) do
      local mesh = component:IsVisible() and not component.bHiddenInGame and meshOf(component)
      if mesh then
        shown[#shown + 1] = component
        meshes[#meshes + 1] = mesh:GetFullName()
        component:SetLightingChannels(false, false, true)
        if component:IsA(StaticFindObject("/Script/Engine.SkeletalMeshComponent")) then
          component.bPauseAnims = true
          if not head and actor == subject then head, headName = headOf(component) end
        end
      end
    end
  end
  if #shown == 0 then error("The creature draws no visible mesh: " .. args.creature) end
  local body = subject.Mesh
  if body and body:IsValid() and body:IsA(StaticFindObject("/Script/Engine.SkeletalMeshComponent")) then
    local animation = body:GetAnimInstance()
    if animation and animation:IsValid() and body:GetNumBones() == 0 then
      error("The spawned character has an animation instance but no skeletal mesh. Only its attachments draw.")
    end
    if body:GetAnimationMode() == 0 and not (animation and animation:IsValid())
      and body:DoesSocketExist(FName("hand_l")) and body:DoesSocketExist(FName("hand_r")) then
      error("The spawned character's animation Blueprint did not initialize. It stands in its bind pose.")
    end
  end

  -- Measure component bounds in the camera's frame. An orthographic camera holds the idle pose at the same
  -- proportions from nose to tail and lets the crop track the world position of the head bone.
  local front = subject:GetActorForwardVector()
  local flat = math3:RotateAngleAxis({ X = front.X, Y = front.Y, Z = 0 }, args.yaw or -30, up)
  local view = math3:RotateAngleAxis(flat, -10, math3:Cross_VectorVector(up, flat))
  local rotation = math3:MakeRotFromXZ(scale(view, -1), up)
  local capture = spawn(StaticFindObject("/Script/Engine.SceneCapture2D"), subject:K2_GetActorLocation())
  capture:K2_SetActorRotation(rotation, false)
  local right, cameraUp = capture:GetActorRightVector(), capture:GetActorUpVector()
  local left, rightmost, bottom, top, near = math.huge, -math.huge, math.huge, -math.huge, -math.huge
  local base = subject:K2_GetActorLocation()
  for _, component in ipairs(shown) do
    local origin, extent, sphere = {}, {}, {}
    system:GetComponentBounds(component, origin, extent, sphere)
    local offset = add(origin, scale(base, -1))
    local function spread(v) return math.abs(v.X) * extent.X + math.abs(v.Y) * extent.Y + math.abs(v.Z) * extent.Z end
    local x, y = dot(offset, right), dot(offset, cameraUp)
    left, rightmost = math.min(left, x - spread(right)), math.max(rightmost, x + spread(right))
    bottom, top = math.min(bottom, y - spread(cameraUp)), math.max(top, y + spread(cameraUp))
    near = math.max(near, dot(offset, view) + spread(view))
  end
  local center = args.frame and args.frame.center or add(base, add(scale(right, (left + rightmost) / 2), scale(cameraUp, (bottom + top) / 2)))
  local radius = args.frame and args.frame.radius or math.max(rightmost - left, top - bottom) * 0.57
  if radius <= 0 then error("The creature's visible meshes have empty bounds: " .. args.creature) end
  capture:K2_SetActorLocation(add(center, scale(view, near + radius + 100)), false, {}, false)
  local component = capture.CaptureComponent2D
  component.ProjectionType = 1
  component.OrthoWidth = radius * 2
  component.PrimitiveRenderMode = 2
  component.bCaptureEveryFrame = false
  component.bCaptureOnMovement = false
  for _, shownComponent in ipairs(shown) do component:ShowOnlyComponent(shownComponent) end

  exportModelPasses(world, component, args, args.size or 2048)
  capture:K2_DestroyActor()
  local function project(location, name)
    local offset = add(location, scale(center, -1))
    return { x = 0.5 + dot(offset, right) / (2 * radius), y = 0.5 - dot(offset, cameraUp) / (2 * radius), bone = name }
  end
  return {
    creature = args.creature,
    meshes = meshes,
    frame = { center = center, radius = radius, halfWidth = radius, right = right, up = cameraUp },
    head = head and project(head, headName) or nil,
    critSpots = critSpots(subject, project),
  }
end

if args.frame then
  local subject = _G.creaturePortraitActors and _G.creaturePortraitActors[1]
  if not (subject and subject:IsValid()) then error("The creature from the previous pass is gone.") end
  return render(subject)
end

clear()
local class = LoadAsset(args.creature)
if not (class and class:IsValid()) then error("Class " .. args.creature .. " did not load") end
local at = add(requirePlayer():K2_GetActorLocation(), { X = 0, Y = 0, Z = 1200 })
_G.creaturePortraitActors = {}
statics:SetGamePaused(world, false)
local ok, subject = pcall(function()
  local actor = spawn(class, at)
  -- Some classes spawn with an empty CharacterMesh0 even though their own class default has a mesh.
  -- Keep the constructed actor and its selected materials and gear. Restore only the missing mesh.
  local body, defaults = actor.Mesh, class:GetCDO().Mesh
  if body and body:IsValid() and body:IsA(StaticFindObject("/Script/Engine.SkeletalMeshComponent"))
    and body:IsVisible() and not body.bHiddenInGame then
    local mesh = defaults and defaults:IsValid() and defaults.SkeletalMesh
    if body:GetNumBones() == 0 and mesh and mesh:IsValid() then
      body:SetSkeletalMesh(mesh, true)
      body.VisibilityBasedAnimTickOption = 0
    end
    local animation = body:GetAnimInstance()
    if body:GetAnimationMode() == 0 and not (animation and animation:IsValid())
      and body:DoesSocketExist(FName("hand_l")) and body:DoesSocketExist(FName("hand_r")) then
      -- A defending bandit's default animation graph targets another skeleton. Use the game's standing
      -- breathing loop only on its own skeleton instead of photographing the unanimated bind pose.
      local idle = LoadAsset("/Game/Animations/anim_idle_breathing.anim_idle_breathing")
      mesh = body.SkeletalMesh
      if idle and idle:IsValid() and mesh and mesh:IsValid() and mesh.Skeleton:IsValid()
        and idle.Skeleton:IsValid() and mesh.Skeleton:GetFullName() == idle.Skeleton:GetFullName() then
        body.VisibilityBasedAnimTickOption = 0
        body:PlayAnimation(idle, true)
      end
    end
  end
  local controller = actor.Controller
  if controller and controller:IsValid() then
    controller:StopMovement()
    if controller.BrainComponent and controller.BrainComponent:IsValid() then controller.BrainComponent:StopLogic("Portrait") end
    _G.creaturePortraitActors[#_G.creaturePortraitActors + 1] = controller
  end
  if actor.CharacterMovement and actor.CharacterMovement:IsValid() then actor.CharacterMovement:DisableMovement() end
  if actor.BehaviorComponent and actor.BehaviorComponent:IsValid() then actor.BehaviorComponent:SetComponentTickEnabled(false) end
  actor:SetActorEnableCollision(false)
  actor:SetActorTickEnabled(false)
  studioLight(-30, 139, 2.4, at)
  studioLight(-15, -139, 1.6, at)
  studioLight(-50, 10, 1.0, at)
  return actor
end)
if not ok then clear() error(subject) end
local finish = defer()
ExecuteInGameThreadAfterFrames(16, function()
  local captured, result = pcall(render, subject)
  if captured then finish(result) else clear() finish(nil, result) end
end)
