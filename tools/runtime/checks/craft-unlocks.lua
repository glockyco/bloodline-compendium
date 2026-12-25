-- lab setup: gives the ingredients of args.item, selects it in a crafting window and calls the step the craft button
-- runs. Records the changes in inventory counts and the achievements added, where the game keeps unlocked mounts and
-- companions, so a run shows whether a craft gives the item or unlocks something.
-- Arguments: {"item": "<class path>", "inputs": {"<class path>": quantity}}. Run it where an anvil stands.
local p = requirePlayer()
local instance = assert(live('BP_PersistantGameInstance_C'))
local item = LoadAsset(args.item)
assert(item and item:IsValid(), 'Cannot load ' .. args.item)
for path, quantity in pairs(args.inputs) do commands.give({ items = { path }, count = quantity }) end

-- The crafting window pauses the game's clock, so waits count frames.
local function after(frames, act)
  local handle
  handle = LoopInGameThreadAfterFrames(frames, function()
    CancelDelayedAction(handle)
    act()
  end)
end
local function counts()
  local out = {}
  for _, entry in ipairs(items(p.Inventory)) do out[entry.item] = (out[entry.item] or 0) + entry.quantity end
  return out
end
local function unlocked()
  local out = {}
  instance['Completed Achievements']:ForEach(function(_, entry) out[entry:get():ToString()] = true end)
  return out
end

local window
local anvil = assert(live('Anvil_Workbench_C'), 'no anvil in this level')
anvil['Open Weaponcrafting Menu'](anvil)
local finish = defer()
after(120, function()
  for _, candidate in ipairs(liveAll('Crafting_C')) do
    if candidate:IsInViewport() then window = candidate end
  end
  local out = { item = args.item, changes = {}, unlocked = {} }
  local ok, problem = pcall(function()
    assert(window, 'no crafting window in viewport')
    window['Update Selected Weapon'](window, item)
    local selected = window['Item To CraftT']
    out.selected = selected:IsValid() and selected:GetFullName() or nil
    out.amount = window['Amount to Craft']
  end)
  if not ok then
    out.error = tostring(problem)
    return finish(out)
  end
  local before, known = counts(), unlocked()
  window['Craft'](window)
  after(180, function()
    local now = counts()
    for path, quantity in pairs(now) do
      local change = quantity - (before[path] or 0)
      if change ~= 0 then out.changes[path] = change end
    end
    for path, quantity in pairs(before) do
      if not now[path] then out.changes[path] = -quantity end
    end
    for name in pairs(unlocked()) do
      if not known[name] then out.unlocked[#out.unlocked + 1] = name end
    end
    pcall(function() press(window, 'CloseButton') end)
    finish(out)
  end)
end)
