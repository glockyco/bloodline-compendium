-- lab setup: places a detached camera, protects the viewpoint from a falling pawn and sets capture lighting.
local world = UEHelpers.GetWorld()
local pawn = requirePlayer()
local controller = UEHelpers.GetPlayerController()
assert(world:GetFullName() == args.world, 'Expected ' .. args.world .. ', found ' .. world:GetFullName())
if args.pawn then assert(pawn:GetClass():GetFName():ToString() == args.pawn, 'Unexpected pawn') end

-- Direct travel can leave the saved pawn above empty space. A fall can reset the controller's view target.
if pawn:GetClass():GetFName():ToString() == 'FirstPersonCharacter2_C' then
  pawn.CharacterMovement:DisableMovement()
  pawn:SetActorHiddenInGame(true)
end

local function xyz(v) return { X = v.X, Y = v.Y, Z = v.Z } end
local function inWorld(actor)
  return actor:GetFullName():find(args.world:sub(7) .. ':', 1, true) ~= nil
end
local function findLandmark(choices)
  for _, choice in ipairs(choices) do
    for _, actor in ipairs(liveAll(choice.class)) do
      if actor:GetFName():ToString() == choice.name and inWorld(actor) then
        return actor, choice
      end
    end
  end
end

-- A previous view may have placed a fill light. Remove only the lab's own light.
local previous = _G.SceneCameraFill
if previous and previous:IsValid() then previous:K2_DestroyActor() end
_G.SceneCameraFill = nil
local light = {}
if args.light then
  if live('Ultra_Dynamic_Weather_C') then light.weather = commands['set-weather']({ type = 0 }).weatherType end
  local sky = live('Ultra_Dynamic_Sky_C')
  if sky then
    light.time = commands['set-time']({ hours = 12 }).timeOfDay
    if args.fogDensity then
      sky.Fog_Density = args.fogDensity
      light.fogDensity = sky.Fog_Density
    end
  end
end
local actor, landmark = findLandmark(args.landmarks or {})
local event
if args.event then
  pawn['Spawned Events']:ForEach(function(_, entry)
    local candidate = entry:get()
    if not event and candidate:IsValid() and candidate['Selected Event']:ToString() == args.event then
      actor = candidate
      event = { name = args.event, terrain = candidate['Nearest Location Type']:ToString(), actor = candidate:GetFullName() }
      local child = candidate['Spawned Actor']
      if args.event == 'Airship' then
        child = assert(live('Overworld_Airship_Actor_C'), 'No live airship for the matched event')
      end
      if child and child:IsValid() then
        event.subject = child:GetFullName()
        event.subjectLocation = xyz(child:K2_GetActorLocation())
        if args.focusChild then actor = child end
      end
    end
  end)
  assert(event, 'No live world map event: ' .. args.event)
end
if args.calendar then
  assert(actor, 'No live subject for ' .. args.calendar)
end
if args.landmarkRequired then assert(actor, 'No live landmark in the requested level') end
-- A matching name is insufficient when several quest objects share a level.
local requiredQuest
if landmark and landmark.class == 'QuestBasedInteractionObject_C' then
  requiredQuest = actor['Required Quest']:ToString()
  assert(not actor.bHidden, 'Quest object is hidden. Check the active quest first.')
end
local spirit
if landmark and landmark.class == 'LostSpirit_C' then
  local hall = assert(live('TheMagesCollege_MainHall_C'))
  local target = actor:K2_GetActorLocation()
  for i = 1, 5 do
    local goal = hall['Lost Spirit '..i..' Quest Goal']
    if goal:IsValid() and not goal.bHidden then
      local g = goal:K2_GetActorLocation()
      if (target.X-g.X)^2 + (target.Y-g.Y)^2 + (target.Z-g.Z)^2 < 1 then
        assert(not spirit, 'Ambiguous spirit marker')
        requiredQuest = goal.Quest:ToString()
        spirit = { slot = i, goal = goal:GetFName():ToString(), time = live('Ultra_Dynamic_Sky_C')['Time of Day'] }
      end
    end
  end
  assert(spirit and requiredQuest == 'EchoesInTheHalls' and not actor.bHidden, 'Missing active spirit marker')
end
local harvest
if landmark and landmark.class == 'HarvestableInteractionObject_C' then
  harvest = { preset = actor['Custom Preset Name']:ToString(), items = {} }
  actor['Selected Loot Table']:ForEach(function(key)
    harvest.items[#harvest.items + 1] = (key:get():GetFullName():gsub('^%S+ ', ''))
  end)
end
local origin = xyz((actor or pawn):K2_GetActorLocation())
local fov = args.fov or 75
local location, yaw, pitch
if args.location then
  location, yaw, pitch = args.location, assert(args.yaw, 'Missing yaw'), assert(args.pitch, 'Missing pitch')
elseif actor or args.focus then
  local target = args.focus or origin
  local offset = assert(args.offset, 'Missing landmark offset')
  -- A wandering speaker may have turned since scouting. X is forward, Y is right.
  if args.actorRelative then
    assert(actor and not args.focus, 'Use an actor landmark for a relative view')
    local angle = math.rad(actor:K2_GetActorRotation().Yaw)
    local c, s = math.cos(angle), math.sin(angle)
    offset = { X = offset.X*c - offset.Y*s, Y = offset.X*s + offset.Y*c, Z = offset.Z }
  end
  location = { X = target.X + offset.X, Y = target.Y + offset.Y, Z = target.Z + offset.Z }
  yaw = args.yaw or math.deg(math.atan(-offset.Y, -offset.X))
  pitch = args.pitch or math.deg(math.atan((args.aimHeight or 0)-offset.Z, math.sqrt(offset.X^2+offset.Y^2)))
else
  local facing = pawn:K2_GetActorRotation().Yaw
  local rad = math.rad(facing)
  location = {
    X = origin.X + (args.forward or 0)*math.cos(rad),
    Y = origin.Y + (args.forward or 0)*math.sin(rad),
    Z = origin.Z + assert(args.height, 'Missing height for pawn-relative viewpoint'),
  }
  yaw, pitch = facing + (args.turn or 0), args.pitch or 0
end
if args.movePawn and actor then
  pawn:K2_SetActorLocation(actor:K2_GetActorLocation(), false, {}, true)
end
local function spawn(class, position)
  local transform = { Rotation = { X = 0, Y = 0, Z = 0, W = 1 }, Translation = position, Scale3D = { X = 1, Y = 1, Z = 1 } }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  assert(actor:IsValid(), 'Could not spawn ' .. class:GetFName():ToString())
  statics:FinishSpawningActor(actor, transform)
  return actor
end
if args.torch or args.fill then
  local rad = math.rad(yaw)
  local fillAt = { X = location.X + 220*math.cos(rad), Y = location.Y + 220*math.sin(rad), Z = location.Z + 65 }
  local strength = 12000
  if args.fill then
    local offset = args.fill.offset
    fillAt = { X = origin.X + offset.X, Y = origin.Y + offset.Y, Z = origin.Z + offset.Z }
    strength = assert(args.fill.intensity, 'Set the fill intensity')
  end
  local fill = spawn(StaticFindObject('/Script/Engine.PointLight'), fillAt)
  _G.SceneCameraFill = fill
  local component = fill.LightComponent
  component:SetMobility(2)
  component:SetIntensity(strength)
  component:SetAttenuationRadius(1550)
  component:SetLightColor({ R = 1, G = 0.74, B = 0.44, A = 1 }, true)
  light.torch = fill:GetFullName()
  light.position, light.intensity = fillAt, strength
end

-- Every view needs its own camera, because the view target only blends to a new one. Remove the last.
if _G.SceneCamera and _G.SceneCamera:IsValid() then _G.SceneCamera:K2_DestroyActor() end
local camera = spawn(StaticFindObject('/Script/Engine.CameraActor'), location)
_G.SceneCamera = camera
camera:K2_SetActorRotation({ Pitch = pitch, Yaw = yaw, Roll = 0 }, true)
camera.CameraComponent:SetFieldOfView(fov)
controller:SetViewTargetWithBlend(camera, 0, 0, 0, false)
if actor and (args.focusChild or args.calendar) then
  -- Follow a moving subject through the engine screenshot request rather than the sampled position.
  camera:K2_AttachToActor(actor, FName('None'), 1, 1, 1, false)
end
return { world = args.world, origin = origin, landmark = landmark, requiredQuest = requiredQuest, spirit = spirit, harvest = harvest, light = light,
  location = location, yaw = yaw, pitch = pitch, fov = fov, event = event, calendar = args.calendar }
