-- lab setup: calls the event of a level script or of an object in the level that hands out an item, and records what
-- reaches the pack, the wallet, the ground and the chests. It skips the puzzle, fight or walk that leads to the event.
-- Travel to the level first. Arguments:
--   call     the function that hands out the item, without it the check only waits
--   owner    the class whose first object in the level has the function, without it the level's own script
--   name     part of the object's name, when the level holds several of the class
--   spawn    the class path of an owner to put into the level next to the player instead of looking for one
--   as       the field of the level's script that holds the owner, for an event the level runs about it
--   stand    part of the name of the actor the player stands at, or "owner"
--   each     true to call the function on every object of the owner's class in the level, once each
--   player   true to pass the player to the function
--   form     the class path of a form to put beside the owner, such as the player's wolf form
--   prompt   the owner's field that holds its interaction prompt, which hands the item to the player standing near it
--   touch    "actor" or "component" to pass the player as the thing that touched the object
--   require  what the reward needs: tags the save must hold, fields of the object that name such tags (tagFields),
--            levels of the player's disciplines, fields of every object of a class and then fields of the object, and the
--            object's field that holds the player. The check calls the event without them first.
--   times    how often to call the event, for a reward that depends on chance, once without it
--   wait     seconds to wait for the reward, 3 without it
local p = requirePlayer()
local world = UEHelpers.GetWorld()
commands['close-tutorials']({})
statics:SetGamePaused(world, false)
local levelClass = world:GetFullName():match('([^%./]+)$') .. '_C'
local level = live(levelClass)
local function put(path, at)
  local class = LoadAsset(path)
  assert(class and class:IsValid(), 'Cannot load ' .. path)
  local transform = {
    Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
    Translation = { X = at.X + 300, Y = at.Y, Z = at.Z + 50 },
    Scale3D = { X = 1, Y = 1, Z = 1 },
  }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  statics:FinishSpawningActor(actor, transform)
  return actor
end
local owner = level
if args.spawn then
  owner = put(args.spawn, p:K2_GetActorLocation())
elseif args.owner then
  owner = nil
  for _, object in ipairs(liveAll(args.owner)) do
    local prompt = args.prompt and object[args.prompt]
    if (not args.name or object:GetFullName():find(args.name, 1, true)) and (not args.prompt or prompt:IsValid()) then
      owner = object
      break
    end
  end
end
assert(owner, 'No live ' .. (args.owner or levelClass))
if args.stand then
  local at = args.stand == 'owner' and owner or live('Actor', args.stand)
  assert(at, 'No actor named ' .. args.stand)
  p:K2_SetActorLocation(at:K2_GetActorLocation(), false, {}, true)
end
if args.form then put(args.form, owner:K2_GetActorLocation()) end
if args.as then level[args.as] = owner end

local function pack()
  local total = {}
  for _, entry in ipairs(items(p.Inventory)) do total[entry.item] = (total[entry.item] or 0) + entry.quantity end
  return total
end
local function actors(class)
  local found = {}
  for _, actor in ipairs(liveAll(class)) do found[actor:GetFullName()] = actor end
  return found
end
local function state()
  local drops = actors('Loot_Dropped_C')
  for name, drop in pairs(actors('Random_Item_Loot_C')) do drops[name] = drop end
  return { gold = p.Money, items = pack(), drops = drops, chests = actors('Lootable_Chest2_C') }
end
local function change(before)
  local after = state()
  local out = { gold = after.gold - before.gold, pack = {}, ground = {}, chests = {} }
  for item, quantity in pairs(after.items) do
    -- An item given with the amount 0 still lies in the pack and can be worn, so a new entry counts at any amount.
    local gained = quantity - (before.items[item] or 0)
    if gained ~= 0 or not before.items[item] then out.pack[#out.pack + 1] = { item = item, quantity = gained } end
  end
  for name, drop in pairs(after.drops) do
    if not before.drops[name] then
      local metres = owner ~= level and owner:IsValid() and owner:GetDistanceTo(drop) / 100 or nil
      out.ground[#out.ground + 1] = { item = classPath(drop.Item) or 'nothing', metres = metres }
    end
  end
  for name, chest in pairs(after.chests) do
    if not before.chests[name] then
      chest.Loot:ForEach(function(_, element) out.chests[#out.chests + 1] = classPath(element:get()) or 'nothing' end)
    end
  end
  return out
end

local persistent = p['Persistant Ref']
local function prepare(needs)
  local tags = {}
  for _, tag in ipairs(needs.tags or {}) do tags[#tags + 1] = tag end
  for _, name in ipairs(needs.tagFields or {}) do tags[#tags + 1] = owner[name]:ToString() end
  for _, tag in ipairs(tags) do
    local saved = persistent['Completed Achievements']
    saved[#saved + 1] = FName(tag)
  end
  for discipline, value in pairs(needs.levels or {}) do persistent[discipline .. ' Level'] = value end
  for class, fields in pairs(needs.every or {}) do
    for _, actor in ipairs(liveAll(class)) do
      for name, value in pairs(fields) do actor[name] = value end
    end
  end
  for name, value in pairs(needs.fields or {}) do owner[name] = value end
  if needs.player then owner[needs.player] = p end
end
local function trigger()
  if args.prompt then owner[args.prompt]['Player Ref'] = p end
  if not args.call then return end
  if args.each then
    for _, object in ipairs(liveAll(args.owner)) do object[args.call](object) end
    return
  end
  local event = (args.as and level or owner)[args.call]
  if args.touch == 'actor' then event(owner, owner, p)
  elseif args.touch == 'component' then
    local body = p:K2_GetRootComponent()
    event(owner, body, p, body, 0, false, {})
  elseif args.player then event(owner, p)
  else event(owner) end
end

local out = { level = levelClass, owner = owner:GetFullName(), call = args.call, runs = {} }
if args.each then out.objects = #liveAll(args.owner) end
local steps = {}
if args.require then steps[1] = { name = 'without the requirement' } end
steps[#steps + 1] = { name = args.require and 'with the requirement' or 'called', needs = args.require }
local finish = defer()
local index, before, due = 1, nil, nil
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  statics:SetGamePaused(world, false)
  local now = statics:GetTimeSeconds(world)
  local step = steps[index]
  if not step then
    CancelDelayedAction(handle)
    return finish(out)
  end
  if not before then
    before, due = state(), now + (args.wait or 3)
    local ok, problem = pcall(function()
      if step.needs then prepare(step.needs) end
      for _ = 1, args.times or 1 do trigger() end
    end)
    if not ok then step.error = tostring(problem) end
  elseif now >= due then
    local ok, result = pcall(change, before)
    out.runs[#out.runs + 1] = { run = step.name, error = step.error, result = ok and result or tostring(result) }
    index, before = index + 1, nil
  end
end)
