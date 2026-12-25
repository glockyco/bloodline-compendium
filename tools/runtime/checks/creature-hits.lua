-- lab setup: spawns one creature beside the player with its own AI, heals the player between hits and removes the
-- creature afterwards. It walks the player into reach and keeps the creature's skeleton moving off screen.
-- Records what the creature's hits take from an unarmored player who does not block, with the creature's Damage and
-- DamageMelee at that moment, and the montage it plays, which tells an ordinary attack from a special one. A loss that
-- comes with a landing is marked, because the player also takes damage from falls after a throw or a teleport.
-- Each loss names the player's damage functions that ran since the last one, and what the engine names as the cause of
-- its general damage event, such as an object that struck the player.
-- The creature spawns out of its hitbox's reach, because the hitbox is open until the creature's first tick.
-- It ends after args.hits hits of which one took the creature's Damage, or after args.seconds.
-- Arguments: {"creature": "<class path>", "hits": 3, "seconds": 40, "distance": 600}. Run it in an open level on a new save.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local food = assert(live('FoodManager_C'), 'No live FoodManager')
local function valid(o) return o and o:IsValid() end
local function name(o) return valid(o) and o:GetFName():ToString() or nil end
assert(p.PlayerPassiveLevelStatComponent['Total Armor'] == 0, 'The player wears armor')
commands['close-tutorials']({})
statics:SetGamePaused(world, false)
local function heal()
  if p.Health < p['Max Health'] then food['Heal Player'](food, p['Max Health'] - p.Health) end
end
heal()
local class = LoadAsset(args.creature)
assert(valid(class), 'Cannot load ' .. args.creature)
local home, forward = p:K2_GetActorLocation(), p:GetActorForwardVector()
local transform = {
  Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
  Translation = { X = home.X + forward.X * (args.distance or 600), Y = home.Y + forward.Y * (args.distance or 600), Z = home.Z + 25 },
  Scale3D = { X = 1, Y = 1, Z = 1 },
}
local enemy = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
assert(valid(enemy), 'Cannot spawn ' .. args.creature)
statics:FinishSpawningActor(enemy, transform)
-- Off screen the skeleton stops moving, and with it the hitbox that follows a swing.
if valid(enemy.Mesh) then enemy.Mesh.VisibilityBasedAnimTickOption = 0 end
local controller = UEHelpers.GetPlayerController()
local start = statics:GetTimeSeconds(world)
local out = { creature = args.creature, hits = {}, montages = {} }
local seen, moved = {}, 0
local function montage()
  local mesh = enemy.Mesh
  local anim = valid(mesh) and mesh:GetAnimInstance()
  return valid(anim) and name(anim:GetCurrentActiveMontage()) or 'none'
end
local player = '/Game/BloodlinesAlpha/Blueprints/FirstPerson2/FirstPersonCharacter2.FirstPersonCharacter2_C:'
local causes, hooks = {}, {}
local function watch(fn, describe)
  local path = player .. fn
  hooks[path] = { RegisterHook(path, function(_, ...)
    local ok, text = pcall(describe, ...)
    causes[#causes + 1] = fn .. ' ' .. (ok and text or tostring(text))
  end) }
end
watch('TakeDamage', function(damage) return tostring(damage:get()) end)
watch('Fall Damage', function() return '' end)
watch('ReceiveAnyDamage', function(damage, _, _, causer)
  local by = causer:get()
  return damage:get() .. ' by ' .. (valid(by) and name(by:GetClass()) or 'nothing')
end)
local function unwatch()
  for path, ids in pairs(hooks) do UnregisterHook(path, ids[1], ids[2]) end
end
local previous = p.Health
-- 3 is MOVE_Falling.
local function falling() return p.CharacterMovement.MovementMode == 3 end
local fell = false
-- Health is what a hit takes, whichever of the player's damage functions the creature calls.
local function measure(t)
  if p.Health < previous then
    out.hits[#out.hits + 1] = {
      t = t,
      amount = previous - p.Health,
      damage = enemy.Damage,
      melee = enemy.DamageMelee,
      level = valid(enemy.EnemyLevelManager) and enemy.EnemyLevelManager['Enemy Level'] or nil,
      montage = montage(),
      blocking = p.IsBlocking,
      landing = fell and not falling(),
      causes = causes,
    }
  end
  if p.Health < previous then causes = {} end
  heal()
  previous, fell = p.Health, falling()
end
local finish = defer()
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  local ok, problem = pcall(function()
    local t = statics:GetTimeSeconds(world) - start
    if valid(enemy) then
      measure(t)
      local current = montage()
      if not seen[current] then
        seen[current] = true
        out.montages[#out.montages + 1] = current
      end
      -- Walk into reach as a player would, facing the creature. A teleport only bridges a long chase.
      local at, own = enemy:K2_GetActorLocation(), p:K2_GetActorLocation()
      local dx, dy = at.X - own.X, at.Y - own.Y
      local apart = math.sqrt(dx * dx + dy * dy)
      controller:SetControlRotation({ Yaw = math.deg(math.atan(dy, dx)), Pitch = 0, Roll = 0 })
      if apart > 90 then p:AddMovementInput({ X = dx / apart, Y = dy / apart, Z = 0 }, 1, false) end
      if t - moved > 8 and apart > 800 then
        moved = t
        p:K2_TeleportTo({ X = at.X - 200, Y = at.Y, Z = at.Z + 20 }, p:K2_GetActorRotation())
      end
    end
    -- An ordinary hit takes the creature's Damage, and special attacks can land first.
    local ordinary = false
    for _, hit in ipairs(out.hits) do ordinary = ordinary or not hit.landing and math.abs(hit.amount - hit.damage) < 0.01 end
    local enough = #out.hits >= (args.hits or 3) and ordinary
    if not enough and t < (args.seconds or 40) and valid(enemy) then return end
    CancelDelayedAction(handle)
    unwatch()
    out.seconds, out.alive = t, valid(enemy)
    if valid(enemy) then enemy:K2_DestroyActor() end
    p:K2_TeleportTo(home, p:K2_GetActorRotation())
    heal()
    finish(out)
  end)
  if not ok then
    CancelDelayedAction(handle)
    unwatch()
    if valid(enemy) then enemy:K2_DestroyActor() end
    out.error = tostring(problem)
    finish(out)
  end
end)
