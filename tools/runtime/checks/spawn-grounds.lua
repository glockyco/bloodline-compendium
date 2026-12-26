-- lab setup: freezes the player, so a pawn that arrived above empty space cannot fall and fade the screen to black.
-- Lists the ground below each creature spawner of the loaded level, and below the player as a last resort, so a camera
-- can stand where creatures appear. With args.outdoors it lists the ground near everyone who lives there instead, where
-- the sky is open, with the directions that no wall blocks. Run it right after the level opens.
local world = UEHelpers.GetWorld()
local p = requirePlayer()
p.CharacterMovement:DisableMovement()
local none = { R = 0, G = 0, B = 0, A = 0 }

local function ground(at)
  local hit = {}
  local from, to = { X = at.X, Y = at.Y, Z = at.Z + 200 }, { X = at.X, Y = at.Y, Z = at.Z - 20000 }
  if not system:LineTraceSingle(world, from, to, 0, false, {}, 0, hit, true, none, none, 0) then return nil end
  local point = hit.ImpactPoint
  return { X = point.X, Y = point.Y, Z = point.Z }
end

-- How far a straight line runs before it hits something, up to a limit.
local function reach(from, direction, limit)
  local hit = {}
  local to = { X = from.X + limit * direction.X, Y = from.Y + limit * direction.Y, Z = from.Z + limit * direction.Z }
  if not system:LineTraceSingle(world, from, to, 0, false, {}, 0, hit, true, none, none, 0) then return limit end
  return hit.Distance
end

local out = {}
if args.outdoors then
  local EYE, APART = 165, 1500
  local function consider(name, at, clear, drop)
    local spot = ground(at)
    if not spot or math.abs(spot.Z - at.Z) > drop then return end
    for _, taken in ipairs(out) do
      if (taken.ground.X - spot.X) ^ 2 + (taken.ground.Y - spot.Y) ^ 2 < APART ^ 2 then return end
    end
    local eye = { X = spot.X, Y = spot.Y, Z = spot.Z + EYE }
    if reach(eye, { X = 0, Y = 0, Z = 1 }, 6000) < 6000 then return end
    local yaws = {}
    for yaw = 0, 315, 45 do
      -- The picture is 70 degrees wide, so its sides need room as well as its middle.
      local open = true
      for _, side in ipairs({ -28, 0, 28 }) do
        local a = math.rad(yaw + side)
        if reach(eye, { X = math.cos(a), Y = math.sin(a), Z = 0 }, clear) < clear then open = false end
      end
      if open then yaws[#yaws + 1] = yaw end
    end
    if #yaws > 0 then out[#out + 1] = { name = name, ground = spot, yaws = yaws } end
  end
  for _, class in ipairs({ 'Character', 'PlayerStart', 'CustomEnemySpawner_C' }) do
    for _, actor in ipairs(liveAll(class)) do
      local at = actor:K2_GetActorLocation()
      -- Beside the person instead of inside them.
      consider(actor:GetFName():ToString(), { X = at.X + 150, Y = at.Y + 150, Z = at.Z }, 1300, 400)
    end
  end
  -- A place without people or creatures, or one that is steep or narrow: look in rings around the arrival.
  if #out == 0 then
    local centre = p:K2_GetActorLocation()
    for _, radius in ipairs({ 0, 1500, 3500, 6000, 9000 }) do
      for turn = 0, 330, 30 do
        local a = math.rad(turn)
        local at = { X = centre.X + radius * math.cos(a), Y = centre.Y + radius * math.sin(a), Z = centre.Z + 3000 }
        consider('ring' .. radius .. '_' .. turn, at, 800, 12000)
      end
    end
  end
  assert(#out > 0, 'No open ground in ' .. world:GetFullName())
  return { world = world:GetFullName(), pawn = p:GetClass():GetFName():ToString(), grounds = out }
end
local function add(name, actor)
  local at = ground(actor:K2_GetActorLocation())
  if at then out[#out + 1] = { name = name, ground = at } end
end
for _, spawner in ipairs(liveAll('CustomEnemySpawner_C')) do add(spawner:GetFName():ToString(), spawner) end
add('player', p)
-- A player who arrived above empty space has no ground below. Something the level places stands on it.
if #out == 0 then
  for _, class in ipairs({ 'PlayerStart', 'VitalNPC_Base_C', 'HarvestableInteractionObject_C', 'TagBasedInteractionObject_C' }) do
    for _, actor in ipairs(liveAll(class)) do add(actor:GetFName():ToString(), actor) end
    if #out > 0 then break end
  end
end
assert(#out > 0, 'No ground to stand on in ' .. world:GetFullName())
return { world = world:GetFullName(), pawn = p:GetClass():GetFName():ToString(), grounds = out }
