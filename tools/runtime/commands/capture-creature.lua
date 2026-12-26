-- lab setup: spawns a creature or moves a placed speaker in a disposable level, settles its movement and samples the game's idle animation for its rig on a studio floor or in flight
local world = UEHelpers.GetWorld()
local math3 = StaticFindObject("/Script/Engine.Default__KismetMathLibrary")
local skeletalComponent = StaticFindObject("/Script/Engine.SkeletalMeshComponent")
local animSequence = StaticFindObject("/Script/Engine.AnimSequence")
local function scale(v, s) return { X = v.X * s, Y = v.Y * s, Z = v.Z * s } end
local function add(a, b) return { X = a.X + b.X, Y = a.Y + b.Y, Z = a.Z + b.Z } end
local function dot(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end
local up = { X = 0, Y = 0, Z = 1 }
local walking, swimming, flying = 1, 4, 5
local movementNames = { [0] = "none", "walking", "nav walking", "falling", "swimming", "flying", "custom" }

-- At zero speed some graphs keep the creature crouched or aiming. Wolf's spawn howl can also outlast the
-- settling period. Use neutral game clips since anim_idle_breathing holds one hand out even on unarmed Goblins.
local modular = "SK_Character_Base_01_Skeleton"
local riderGraphs = { MountedEnemyAnimBP_C = true, MountedEnemyAnimBP_Ranged_C = true }
local mountRigs = { Boar_Skeleton = true, Horse_Skeleton = true, ["Camel-00-Basemodel_Skeleton"] = true }
local idleClips = {
  SK_Character_SciFiCity_Skeleton = "/Game/GenericNPCAnimPack/Anim_Idle_1",
  [modular] = "/Game/MovementAnimsetPro/Idle",
  SK_BR_Chr_Dwarf_King_01_Skeleton = "/Game/Animations/Dwarf/Idle",
  SK_BR_Character_Skeleton = "/Game/Animations/Ogre/idle1",
  SK_Character_Skeleton = "/Game/Animations/Orc_Idle_mixamo_com1",
  Polygonal_Alien_Horror_Skeleton = "/Game/Creatures/AlienHorror/Polygonal_Alien_Horror_Idle",
  Polygonal_King_Cobra_Skeleton = "/Game/Creatures/Cobra/Polygonal_King_Cobra_Idle",
  Polygonal_Giant_Bee_Skeleton = "/Game/Creatures/GiantBee/Polygonal_Giant_Bee_Idle",
  Polygonal_Alien_Magantee_Skeleton = "/Game/Creatures/Magantis/Magantee/Polygonal_Alien_Magantee_Idle",
  Polygonal_Alien_Magantis_Skeleton = "/Game/Creatures/Magantis/Polygonal_Alien_Magantis_Idle",
  Polygonal_Magma_Skeleton = "/Game/Creatures/Magma/Polygonal_Magma_Idle",
  Polygonal_Spiderling_Venom_Skeleton = "/Game/Creatures/VenomSpider/Polygonal_Spiderling_Venom_Idle",
  Crocodile_Skeleton = "/Game/Crocodile/Animations/Idles/Anim_Croco_IP_Idle01",
  Forest_Golem_Skeleton = "/Game/ForestGolems/Animations/Common/G_C_Idle",
  SK_LPBomberBug_Skeleton = "/Game/InfinityPBR/LPBomberBug/Animations/Anim_LPBomberBug_FlyIdle",
  SK_LPSlime_Skeleton = "/Game/InfinityPBR/LPSlime/Animations/Anim_LPSlime_Idle",
  FishmanLP_Skeleton = "/Game/Infinity_PBR/Fishman_Idle",
  Mushroom_LP_Skeleton = "/Game/Infinity_PBR/Mushroom/Mushroom_Idle",
  Swarm06_SK_Skeleton = "/Game/MonsterSwarmSurvivor01Polyart/Animations/Swarm06/Swarm06_Idle_Anim",
  ["Camel-00-Basemodel_Skeleton"] = "/Game/Mounts/Camel/Camel-01-Idle",
  griffin_Mesh_Idle_eyeballsplease_Skeleton = "/Game/Mounts/Griffin/griffin_Mesh_Fly_Armature_Griff_Fly",
  RAM_Basemodel__2__Skeleton = "/Game/Mounts/LonlandRam/RAM_Idle_Base",
  OwlWalkBake_Skeleton = "/Game/Mounts/Owl/Anims/OwlIdleBake__1__Armature_ArmatureAction",
  ["Spider-00-Basemodel-00_Skeleton"] = "/Game/Mounts/Runeweaver/Spider-01-Idle-00",
  SK_Cow_Skeleton = "/Game/OveronFarm/Animations/Cow/Anim_Cow_Idle",
  SK_Hen_Skeleton = "/Game/OveronFarm/Animations/Hen/Anim_Hen_Idle",
  SK_Pig_Skeleton = "/Game/OveronFarm/Animations/Pig/Anim_Pig_Idle",
  Bear_Skeleton = "/Game/PolyArtBear/Animations/Common/Bear_C_Idle",
  Boar_Skeleton = "/Game/PolyArtBoar/Animations/Common/Boar_C_Idle",
  Deer_Skeleton = "/Game/PolyArtDeer/Animations/Common/Deer_C_Idle_01",
  Wolf_Skeleton = "/Game/PolyArtWolf/Animations/Common/Wolf_C_Idle01",
  WormMonster_Skeleton = "/Game/RPGMonsterWave2PA/Animation/WormMonster/WormMonster_IdleNormalAnim",
  Rabbit_Skeleton = "/Game/Rabbit/Animations/Common/Rabbit_C_Idle",
  Raven_Skeleton = "/Game/Ravens_Crows/Animations/Common/Rav_C_Idle",
  Horse_Skeleton = "/Game/HorseAnimsetPro/Animations/Horse/Common/Horse_C_Idle_01",
}

local singleNode, idleTime = 1, 0.25

local function clear()
  for _, actor in ipairs(_G.creaturePortraitActors or {}) do
    if actor:IsValid() then actor:K2_DestroyActor() end
  end
  _G.placedPortrait = nil
  _G.creaturePortraitActors = nil
  _G.creaturePortraitMotion = nil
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

local function studioFloor(actor)
  local cylinder = actor.CapsuleComponent
  if not (cylinder and cylinder:IsValid()) then error("The walking creature has no capsule for the studio floor.") end
  local mesh = LoadAsset("/Game/MaterialMix/ExampleContent/StarterContent/Shapes/SM_Shape_Cube.SM_Shape_Cube")
  if not (mesh and mesh:IsValid()) then error("The studio floor mesh did not load.") end
  local at = cylinder:K2_GetComponentLocation()
  local floor = spawn(StaticFindObject("/Script/Engine.StaticMeshActor"), at)
  local slab = floor.StaticMeshComponent
  slab:SetMobility(2)
  slab:SetStaticMesh(mesh)
  slab:SetCollisionProfileName(FName("BlockAll"), true)
  slab:SetWorldScale3D({ X = 20, Y = 20, Z = 1 })
  local origin, extent, radius = {}, {}, {}
  system:GetComponentBounds(slab, origin, extent, radius)
  floor:K2_SetActorLocation(add(at, { X = 0, Y = 0, Z = at.Z - origin.Z - extent.Z - cylinder:GetScaledCapsuleHalfHeight() - 2 }), false, {}, false)
end

local function settle(actor)
  local movement, behavior = actor.CharacterMovement, actor.BehaviorComponent
  if behavior and behavior:IsValid() then behavior:SetComponentTickEnabled(false) end
  if not (movement and movement:IsValid()) then
    _G.creaturePortraitMotion = { kind = "stationary" }
    return
  end
  local originalMode = movement.MovementMode
  local tree = behavior and behavior:IsValid() and behavior.BehaviorTree
  local flightTree = tree and tree:IsValid() and tree:GetFullName():find("/ExampleFlying/", 1, true)
  local kind, mode = "ground", walking
  if originalMode == flying or movement.DefaultLandMovementMode == flying or flightTree then
    kind, mode = "flying", flying
  elseif originalMode == swimming then
    kind, mode = "swimming", swimming
  end
  _G.creaturePortraitMotion = { kind = kind, initialMode = movementNames[originalMode] }
  movement:StopMovementImmediately()
  -- A placed speaker can sit, crouch or stand where the studio has no floor. The idle clip sets the pose, so holding
  -- the body still is enough.
  if _G.placedPortrait then
    _G.creaturePortraitMotion.held = true
    movement:DisableMovement()
    movement:SetComponentTickEnabled(false)
    return
  end
  if mode == walking then
    -- Leave collision and walking physics enabled. Disabling either over empty space prevents a grounded idle.
    studioFloor(actor)
    actor:SetActorEnableCollision(true)
    movement.bRunPhysicsWithNoController = true
    actor:UnCrouch(false)
  else
    -- These actors need their native animation state, not gravity or locomotion away from the studio.
    movement:SetComponentTickEnabled(false)
  end
  movement:SetMovementMode(mode, 0)
end

local function valid(object) return object and object:IsValid() end

local function idleFor(body, kind, graph)
  local skeleton = body.SkeletalMesh.Skeleton
  if not valid(skeleton) then error("The visible skeletal mesh has no skeleton.") end
  local rig = skeleton:GetFName():ToString()
  local path = idleClips[rig]
  if riderGraphs[graph] then
    path = "/Game/Animations/Rider_Idle02"
  elseif graph == "Human_UltraswordAnimBP_Large_C" then
    -- A generic standing pose turns the large weapon in front of the face. Use the two-handed carry.
    path = "/Game/Animations/Ultrasword/GreatSword_Idle"
  elseif rig == "OwlWalkBake_Skeleton" and kind == "flying" then
    path = "/Game/Mounts/Owl/Anims/OwlFlyBake_Armature_Action"
  elseif rig == "Raven_Skeleton" and kind == "flying" then
    path = "/Game/Ravens_Crows/Animations/Common/Rav_C_Fly_Stand"
  elseif rig == modular and kind == "flying" then
    path = "/Game/GrimReaperSet/Animation/Flying_idle1"
  elseif rig == modular and kind == "swimming" then
    path = "/Game/ThirdPerson_SwimIdle"
  end
  if not path then error("No portrait idle is selected for " .. skeleton:GetFullName()) end
  local clip = LoadAsset(path .. "." .. path:match("[^/]+$"))
  if not (valid(clip) and clip:IsA(animSequence) and valid(clip.Skeleton)
    and clip.Skeleton:GetFullName() == skeleton:GetFullName()) then
    error("Portrait idle " .. path .. " does not load on " .. skeleton:GetFullName())
  end
  return clip
end

local function poseTransforms(body)
  local seen = {}
  for index = 1, body:GetNumBones() - 1 do
    seen[index] = body:GetSocketTransform(body:GetBoneName(index), 2)
  end
  return seen
end

local function matchesReference(body, reference)
  for index, rest in ipairs(reference) do
    local posed = body:GetSocketTransform(body:GetBoneName(index), 2)
    local delta = add(posed.Translation, scale(rest.Translation, -1))
    local a, b = posed.Rotation, rest.Rotation
    if dot(delta, delta) > 0.0025 or math.abs(dot(a, b) + a.W * b.W) < 0.99995 then return false end
  end
  return true
end

local function hasExtendedArms(subject, body)
  local side = subject:GetActorRightVector()
  local function arm(suffix)
    local shoulder, hand = FName("upperarm_" .. suffix), FName("hand_" .. suffix)
    if body:GetBoneIndex(shoulder) < 0 or body:GetBoneIndex(hand) < 0 then return 0 end
    local direction = add(body:GetSocketLocation(hand), scale(body:GetSocketLocation(shoulder), -1))
    local length = math.sqrt(dot(direction, direction))
    if length == 0 then return 0 end
    return dot(direction, side) / length
  end
  -- Both arms in a horizontal line signal a bind pose even if the animation Blueprint exists.
  return arm("l") * arm("r") < -0.95
end

local function animationOf(body)
  local animation = body:GetAnimInstance()
  if valid(animation) then return animation end
end
local function activeMontage(animation)
  local montage = animation and animation:GetCurrentActiveMontage()
  if montage and montage:IsValid() then return montage end
end

local function sampledPose(sample, extendedArms)
  local body = sample.body
  local mesh = valid(body) and body.SkeletalMesh
  if not valid(mesh) or mesh:GetFullName() ~= sample.mesh then
    error("The creature changed its skeletal mesh after the studio sampled the reference pose.")
  end
  local animation = animationOf(body)
  local current = body:GetAnimationMode() == singleNode and animation and animation.CurrentAsset
  local idle = current and classPath(current)
  local position, playRate = body:GetPosition(), body:GetPlayRate()
  local expected = classPath(sample.clip)
  local bindPose = extendedArms or matchesReference(body, sample.reference)
  local physics = body:IsSimulatingPhysics(FName("None"))
  if bindPose then error("The creature is in its bind pose after sampling " .. expected) end
  if idle ~= expected or position ~= idleTime or playRate ~= 0 then
    error("The creature did not hold the selected idle: " .. expected)
  end
  if physics then error("The creature's mesh still simulates physics during its idle.") end
  return {
    skeleton = mesh.Skeleton:GetFullName(),
    idle = idle,
    idleTime = position,
    playRate = playRate,
    bindPose = bindPose,
    physics = physics,
    originalAnimation = sample.originalAnimation,
    originalMontage = sample.originalMontage,
    originalPhysics = sample.originalPhysics,
  }
end

local function poseOf(subject)
  local setup, movement = _G.creaturePortraitMotion, subject.CharacterMovement
  local samples = setup.samples
  local result = samples and sampledPose(samples[1], setup.kind == "ground" and hasExtendedArms(subject, samples[1].body)) or {}
  result.kind, result.initialMode, result.skeletal = setup.kind, setup.initialMode, samples ~= nil
  if samples and #samples > 1 then
    result.mounts = {}
    for i = 2, #samples do result.mounts[#result.mounts + 1] = sampledPose(samples[i], false) end
  end
  if movement and movement:IsValid() then
    result.mode = movementNames[movement.MovementMode]
    result.falling = movement:IsFalling()
    result.grounded = movement:IsMovingOnGround()
    result.crouched = subject.bIsCrouched == true
  end
  if not setup.held and (result.falling or (result.kind == "ground" and (not result.grounded or result.crouched))
    or ((result.kind == "flying" or result.kind == "swimming") and result.mode ~= result.kind)) then
    error("The creature did not settle in its " .. result.kind .. " pose (movement: " .. tostring(result.mode) .. ").")
  end
  return result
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
  local pose = poseOf(subject)
  local shown, meshes = {}, {}
  local actors = { subject }
  local attached = {}
  subject:GetAttachedActors(attached, true)
  for _, entry in ipairs(attached) do
    local actor = entry.get and entry:get() or entry
    if not args.frame and not args.placement then _G.creaturePortraitActors[#_G.creaturePortraitActors + 1] = actor end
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
        if component:IsA(skeletalComponent) then
          component.bPauseAnims = true
          if not head and actor == subject then head, headName = headOf(component) end
        end
      end
    end
  end
  if #shown == 0 then
    local states = {}
    for _, actor in ipairs(actors) do
      for _, component in ipairs(components(actor, "/Script/Engine.MeshComponent")) do
        local mesh = meshOf(component)
        states[#states + 1] = component:GetFName():ToString() .. " (" .. (mesh and mesh:GetFName():ToString() or "no mesh")
          .. (component:IsVisible() and "" or ", not visible") .. (component.bHiddenInGame and ", hidden in game" or "") .. ")"
      end
    end
    error("The creature draws no visible mesh: " .. args.creature .. ". It has " .. table.concat(states, ", "))
  end
  local body = subject.Mesh
  if valid(body) and body:IsA(skeletalComponent) and animationOf(body) and body:GetNumBones() == 0 then
    error("The spawned character has an animation instance but no skeletal mesh. Only its attachments draw.")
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
    placement = args.placement,
    pose = pose,
    meshes = meshes,
    frame = { center = center, radius = radius, halfWidth = radius, right = right, up = cameraUp },
    head = head and project(head, headName) or nil,
    critSpots = critSpots(subject, project),
  }
end

if args.frame then
  local subject = _G.placedPortrait or (_G.creaturePortraitActors and _G.creaturePortraitActors[1])
  if not (subject and subject:IsValid()) then error("The creature from the previous pass is gone.") end
  return render(subject)
end

clear()
local class = LoadAsset(args.creature)
if not (class and class:IsValid()) then error("Class " .. args.creature .. " did not load") end
-- Distance keeps attack, alert and proximity timers from choosing the player below the studio.
local at = add(requirePlayer():K2_GetActorLocation(), { X = 12000, Y = 0, Z = 1200 })
_G.creaturePortraitActors = {}
statics:SetGamePaused(world, false)
local ok, subject = pcall(function()
  -- A level can override an NPC's entire outfit, name and conversation. Capture that exact
  -- instance on a disposable save. Reload the level afterwards, since the studio freezes its pose.
  local actor
  if args.placement then
    for _, candidate in ipairs(liveAll(class:GetFName():ToString())) do
      -- Names in the engine ignore case, and the running game can write one differently from its files.
      if candidate:GetFullName():match("^%S+%s+(.+)$"):lower() == args.placement:lower() then
        actor = candidate
        break
      end
    end
    if not (actor and actor:GetClass():GetFullName() == class:GetFullName()) then
      local there = {}
      for _, candidate in ipairs(liveAll(class:GetFName():ToString())) do
        there[#there + 1] = candidate:GetFName():ToString()
      end
      error("No matching placement. Of this class the level has: " .. table.concat(there, ", "))
    end
    _G.placedPortrait = actor
    actor:SetActorHiddenInGame(false)
    actor:K2_SetActorLocation(at, false, {}, true)
    actor:K2_SetActorRotation({ Pitch = 0, Yaw = 0, Roll = 0 }, false)
  else
    actor = spawn(class, at)
  end
  -- Some classes spawn with an empty CharacterMesh0 even though their own class default has a mesh.
  -- Keep the constructed actor and its selected materials and gear. Restore only the missing mesh.
  local body, defaults = actor.Mesh, class:GetCDO().Mesh
  if valid(body) and body:IsA(skeletalComponent) then
    body.VisibilityBasedAnimTickOption = 0
    local mesh = valid(defaults) and defaults.SkeletalMesh
    if body:GetNumBones() == 0 and valid(mesh) then body:SetSkeletalMesh(mesh, true) end
  end
  local controller = actor.Controller
  if controller and controller:IsValid() then
    controller:StopMovement()
    if controller.BrainComponent and controller.BrainComponent:IsValid() then controller.BrainComponent:StopLogic("Portrait") end
    if not args.placement then _G.creaturePortraitActors[#_G.creaturePortraitActors + 1] = controller end
  end
  settle(actor)
  actor:SetActorTickEnabled(false)
  studioLight(-30, 139, 2.4, at)
  studioLight(-15, -139, 1.6, at)
  studioLight(-50, 10, 1.0, at)
  return actor
end)
if not ok then clear() error(subject) end
local finish = defer()
local function step(frames, run)
  ExecuteInGameThreadAfterFrames(frames, function()
    local ok, result = pcall(run)
    if not ok then clear() finish(nil, result)
    elseif result then finish(result) end
  end)
end
local function prepareIdle(body, kind, graph)
  local animation = animationOf(body)
  local montage = activeMontage(animation)
  local sample = {
    body = body,
    mesh = body.SkeletalMesh:GetFullName(),
    clip = idleFor(body, kind, graph),
    originalAnimation = animation and animation:GetClass():GetFullName(),
    originalMontage = montage and montage:GetFullName(),
    originalPhysics = body:IsSimulatingPhysics(FName("None")),
  }
  if montage then animation:Montage_Stop(0, montage) end
  if sample.originalPhysics then body:SetSimulatePhysics(false) end
  -- An empty single-node instance evaluates the reference pose even for rigs without a T pose.
  body.VisibilityBasedAnimTickOption = 0
  body.bEnableUpdateRateOptimizations = false
  body:SetAnimationMode(singleNode)
  body:SetAnimation(nil)
  return sample
end
step(36, function()
  local body = subject.Mesh
  if not (valid(body) and body:IsA(skeletalComponent) and body:GetNumBones() > 0) then return render(subject) end
  local setup = _G.creaturePortraitMotion
  local graph = body.AnimClass
  local name = valid(graph) and graph:GetFName():ToString()
  local samples = { prepareIdle(body, setup.kind, name) }
  setup.samples = samples
  if riderGraphs[name] then
    -- The mount and its saddle evaluate independently. Armor worn by the rider already follows its body.
    for _, component in ipairs(components(subject, "/Script/Engine.SkeletalMeshComponent")) do
      local mesh = component.SkeletalMesh
      if component:IsVisible() and not component.bHiddenInGame and valid(mesh)
        and valid(mesh.Skeleton) and mountRigs[mesh.Skeleton:GetFName():ToString()] then
        samples[#samples + 1] = prepareIdle(component, setup.kind)
      end
    end
    if #samples == 1 then error("The mounted creature has no visible mount to pose.") end
  end
  step(4, function()
    for _, sample in ipairs(samples) do
      sample.reference = poseTransforms(sample.body)
      sample.body:PlayAnimation(sample.clip, true)
      sample.body:SetPosition(idleTime, false)
      sample.body:SetPlayRate(0)
    end
    step(4, function() return render(subject) end)
  end)
end)
