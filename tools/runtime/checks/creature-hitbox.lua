-- lab setup: spawns one creature, raises the animation event that opens its hitbox, and moves the player into the box.
-- Records what the touch takes from an unarmored player who does not block, with the creature's Damage at that moment.
-- It tests the hitbox itself, not whether an attack animation raises the event or reaches the player.
-- Some events strike whatever stands in front of the creature instead of opening the hitbox. With "ahead", the player
-- stands that far in front of the creature when the event is raised and stays there.
-- Without an event, it tells whether the creature hurts by touch alone.
-- Arguments: {"creature": "<class path>", "event": "Enable Collision", "ahead": 200}. Run it in an open level on a new
-- save.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local food = assert(live('FoodManager_C'), 'No live FoodManager')
local function valid(o) return o and o:IsValid() end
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
  Translation = { X = home.X + forward.X * 600, Y = home.Y + forward.Y * 600, Z = home.Z + 25 },
  Scale3D = { X = 1, Y = 1, Z = 1 },
}
local enemy = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
assert(valid(enemy), 'Cannot spawn ' .. args.creature)
statics:FinishSpawningActor(enemy, transform)
if valid(enemy.Mesh) then enemy.Mesh.VisibilityBasedAnimTickOption = 0 end
local out = { creature = args.creature, event = args.event, hits = {} }
local start, opened = statics:GetTimeSeconds(world), nil
local previous = p.Health
local finish = defer()
local handle
local function stop()
  CancelDelayedAction(handle)
  if valid(enemy) then enemy:K2_DestroyActor() end
  p:K2_TeleportTo(home, p:K2_GetActorRotation())
  heal()
  finish(out)
end
handle = LoopInGameThreadAfterFrames(1, function()
  local ok, problem = pcall(function()
    local t = statics:GetTimeSeconds(world) - start
    if not valid(enemy) then return stop() end
    -- The creature sets its level and Damage in the first moments after it spawns.
    if t < 1.5 then
      previous = p.Health
      return
    end
    if args.ahead and not opened then
      local at, front = enemy:K2_GetActorLocation(), enemy:GetActorForwardVector()
      local spot = { X = at.X + front.X * args.ahead, Y = at.Y + front.Y * args.ahead, Z = at.Z }
      p:K2_SetActorLocation(spot, false, {}, true)
      heal()
      previous = p.Health
      if t < 1.8 then return end
    end
    if not opened then
      opened = t
      local anim = enemy.Mesh:GetAnimInstance()
      assert(valid(anim), 'No animation instance')
      out.before = enemy['Hitbox Enabled']
      if args.event then anim['AnimNotify_' .. args.event](anim) end
      out.enabled = enemy['Hitbox Enabled']
      out.collision = enemy.Box:GetCollisionEnabled()
    end
    if p.Health < previous then
      out.hits[#out.hits + 1] = { t = t - opened, amount = previous - p.Health, damage = enemy.Damage, blocking = p.IsBlocking }
      heal()
    end
    previous = p.Health
    if #out.hits > 0 or t - opened > 2 then
      out.damage = enemy.Damage
      return stop()
    end
    if args.ahead then return end
    -- A touch counts when it begins, so the player steps out of the box and back in.
    local at = enemy.Box:K2_GetComponentLocation()
    local inside = math.floor((t - opened) * 5) % 2 == 0
    p:K2_SetActorLocation({ X = at.X, Y = at.Y, Z = at.Z + (inside and 0 or 600) }, false, {}, true)
  end)
  if not ok then
    out.error = tostring(problem)
    stop()
  end
end)
