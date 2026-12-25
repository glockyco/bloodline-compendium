-- lab setup: freezes the player, so a pawn that arrived above empty space cannot fall and fade the screen to black.
-- Lists the ground below each creature spawner of the loaded level, and below the player as a last resort, so a camera
-- can stand where creatures appear. Run it right after the level opens.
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

local out = {}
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
