-- lab setup: puts args.item into a container's loot window and takes it once with Take All and once with a click on the
-- item, then drops it on the ground and lets the player touch it. Records the change in gold and in the inventory count
-- for each, so a run shows which ways pay a Bag of Gold or Gold Coin out and which put the item in the pack.
-- Arguments: {"item": "<class path>"}. Run it on a new save. gold-payout.lua covers the other ways to collect one.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local item = LoadAsset(args.item)
assert(item and item:IsValid(), 'Cannot load ' .. args.item)
commands['close-tutorials']({})
statics:SetGamePaused(world, false)
local library = StaticFindObject('/Script/UMG.Default__WidgetBlueprintLibrary')

local function count()
  local total = 0
  for _, entry in ipairs(items(p.Inventory)) do
    if entry.item == args.item then total = total + entry.quantity end
  end
  return total
end
local function spawn(path, offset, prepare)
  local class = LoadAsset(path)
  assert(class and class:IsValid(), 'Cannot load ' .. path)
  local at = p:K2_GetActorLocation()
  local transform = {
    Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
    Translation = { X = at.X + offset, Y = at.Y, Z = at.Z },
    Scale3D = { X = 1, Y = 1, Z = 1 },
  }
  local actor = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
  if prepare then prepare(actor) end
  statics:FinishSpawningActor(actor, transform)
  return actor
end

local container, window
local function open()
  container = spawn('/Game/BloodlinesAlpha/Interactables/LootableObject.LootableObject_C', 500)
  container.Loot:Empty()
  container.Loot[1] = item
  local class = LoadAsset('/Game/BloodlinesAlpha/Interactables/LootWindow.LootWindow_C')
  window = library:Create(p, class, nil)
  window['Player Ref'] = p
  window['Parent Loot Object'] = container
  window.Loot[1] = item
  window:AddToViewport(0)
end
local function close()
  if window and window:IsValid() then window:RemoveFromParent() end
  if container and container:IsValid() then container:K2_DestroyActor() end
end
local dropped
local routes = {
  {
    name = 'Take All',
    setup = open,
    act = function() window:BndEvt__TakeAll_K2Node_ComponentBoundEvent_1_OnButtonClickedEvent__DelegateSignature() end,
    finish = close,
  },
  {
    name = 'click on the item',
    setup = open,
    act = function()
      local slot = window.LootGrid:GetChildAt(0)
      assert(slot and slot:IsValid(), 'The loot window shows no item')
      slot:BndEvt__ItemButton_K2Node_ComponentBoundEvent_0_OnButtonClickedEvent__DelegateSignature()
    end,
    finish = close,
  },
  {
    name = 'dropped on the ground',
    -- The drop rolls its item when it appears and can be touched shortly after. Replace the item, then bring it over.
    setup = function() dropped = spawn('/Game/Blueprints/Loot_Dropped.Loot_Dropped_C', 600) end,
    act = function()
      dropped.Item = item
      dropped:SetActorEnableCollision(true)
      dropped:K2_SetActorLocation(p:K2_GetActorLocation(), false, {}, false)
    end,
    finish = function() if dropped and dropped:IsValid() then dropped:K2_DestroyActor() end end,
  },
}

local out = { item = args.item, routes = {} }
local finish = defer()
local index, phase, due, before = 1, 'setup', 0, nil
local handle
handle = LoopInGameThreadAfterFrames(1, function()
  local now = statics:GetTimeSeconds(world)
  -- The loot window can pause the game, which stops its clock.
  statics:SetGamePaused(world, false)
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
      before = { gold = p.Money, items = count() }
      phase, due = 'read', now + 5
      route.act()
    else
      out.routes[#out.routes + 1] = { route = route.name, gold = p.Money - before.gold, items = count() - before.items }
      route.finish()
      index, phase, due = index + 1, 'setup', now + 1
    end
  end)
  if not ok then
    out.routes[#out.routes + 1] = { route = route.name, error = tostring(problem) }
    pcall(route.finish)
    index, phase, due = index + 1, 'setup', now + 1
  end
end)
