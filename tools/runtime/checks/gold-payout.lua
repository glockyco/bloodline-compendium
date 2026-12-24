-- lab setup: spawns the objects a player collects money items from, gives them args.item, and calls the handler a
-- collection runs. It also makes a civilian's pocket hold only args.item, pickpockets one civilian and kills another.
-- Records the change in gold and in the inventory count of args.item for each route, so a run shows which routes pay a
-- Bag of Gold or Gold Coin into the wallet and which put the item in the pack. For the killed civilian it also counts
-- the drops that appear. Pickpocketing pays 5 to 25 gold of its own besides the item.
-- Arguments: {"item": "<class path>", "seconds": 60}. Run it in the Stronghold on a new save.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local item = LoadAsset(args.item)
assert(item and item:IsValid(), 'Cannot load ' .. args.item)
commands['close-tutorials']({})
statics:SetGamePaused(world, false)

local function count()
  local total = 0
  for _, entry in ipairs(items(p.Inventory)) do
    if entry.item == args.item then total = total + entry.quantity end
  end
  return total
end
local function spawn(path, prepare)
  local class = LoadAsset(path)
  assert(class and class:IsValid(), 'Cannot load ' .. path)
  local at = p:K2_GetActorLocation()
  local transform = {
    Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
    Translation = { X = at.X + 500, Y = at.Y, Z = at.Z + 20 },
    Scale3D = { X = 1, Y = 1, Z = 1 },
  }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  if prepare then prepare(actor) end
  statics:FinishSpawningActor(actor, transform)
  return actor
end
local function drops() return #liveAll('Loot_Dropped_C') end

local civilian = '/Game/FriendlyUnits/Civilians_Shopkeepers_Criers/Civilian.Civilian_C'
local actor
local routes = {
  {
    name = 'placed object',
    setup = function()
      actor = spawn('/Game/BloodlinesAlpha/Interactables/TagBasedInteractionObject.TagBasedInteractionObject_C',
        function(a) a.Item = item end)
    end,
    act = function() actor['Take Item'](actor) end,
  },
  {
    name = 'loose loot',
    setup = function() actor = spawn('/Game/BloodlinesAlpha/Interactables/Random_Item_Loot.Random_Item_Loot_C') end,
    act = function()
      actor.Item = item
      actor['Pick Up Item'](actor)
    end,
  },
  {
    name = 'pickpocketing',
    setup = function() actor = spawn(civilian) end,
    act = function()
      actor['Loot Table']:Empty()
      actor['Loot Table']:Add(item, 1.0)
      actor:Pickpocket()
    end,
  },
  {
    name = 'killed civilian',
    setup = function() actor = spawn(civilian) end,
    act = function()
      actor['Loot Table']:Empty()
      actor['Loot Table']:Add(item, 1.0)
      actor:Die()
    end,
  },
}

local out = { item = args.item, routes = {} }
local finish = defer()
local index, phase, due, before = 1, 'setup', 0, nil
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  local now = statics:GetTimeSeconds(world)
  if now < due then return end
  local route = routes[index]
  if not route then
    CancelDelayedAction(handle)
    return finish(out)
  end
  local ok, problem = pcall(function()
    if phase == 'setup' then
      route.setup()
      phase, due = 'act', now + 2
    elseif phase == 'act' then
      before = { gold = p.Money, items = count(), drops = drops() }
      phase, due = 'read', now + 6
      route.act()
    else
      out.routes[#out.routes + 1] = {
        route = route.name,
        gold = p.Money - before.gold,
        items = count() - before.items,
        drops = drops() - before.drops,
      }
      if actor:IsValid() then actor:K2_DestroyActor() end
      index, phase, due = index + 1, 'setup', now + 1
    end
  end)
  if not ok then
    out.routes[#out.routes + 1] = { route = route.name, error = tostring(problem) }
    index, phase, due = index + 1, 'setup', now + 1
  end
end)
