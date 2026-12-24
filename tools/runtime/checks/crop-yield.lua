-- lab setup: spawns a Stronghold farming plot beside the player, plants args.seed in it, sets the Farming level, calls
-- the plot's own Harvest and removes the plot and what it dropped. Growing is skipped. The level is restored.
-- Counts the drops of each harvest at each Farming level, so a run shows whether the level changes how many items a crop
-- gives. A pick with no item drops nothing, so compare crops whose every pick gives an item, such as Wheat Seeds.
-- Arguments: {"seed": "<class path>", "levels": [1, 100], "harvests": 3}. Run it in the Stronghold on a new save.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local seed = LoadAsset(args.seed)
assert(seed and seed:IsValid(), 'Cannot load ' .. args.seed)
local class = LoadAsset('/Game/Cities/HarbingerStronghold/Decorations/FarmingPlot_Base.FarmingPlot_Base_C')
local at = p:K2_GetActorLocation()
local transform = {
  Rotation = { X = 0, Y = 0, Z = 0, W = 1 },
  Translation = { X = at.X + 600, Y = at.Y, Z = at.Z },
  Scale3D = { X = 1, Y = 1, Z = 1 },
}
local persistent = p['Persistant Ref']
local before = persistent['Farming Level']

local function drops()
  local found = {}
  for _, drop in ipairs(liveAll('Loot_Dropped_C')) do found[drop:GetFullName()] = drop end
  return found
end

local out = { seed = args.seed, harvests = {} }
local ok, problem = pcall(function()
  for _, level in ipairs(args.levels or { 1, 100 }) do
    persistent['Farming Level'] = level
    for _ = 1, args.harvests or 3 do
      local plot = statics:BeginDeferredActorSpawnFromClass(world, class, transform, 1, nil)
      statics:FinishSpawningActor(plot, transform)
      plot['Plot Info']['Item_16_4CCE9F5B48F4C7A03ACBE8BAD917D898'] = seed
      local bonus = {}
      plot['Get Farming Yield Mult'](plot, bonus)
      local known = drops()
      plot:Harvest()
      local count, given = 0, {}
      for name, drop in pairs(drops()) do
        if not known[name] then
          count = count + 1
          drop['Loot Table']:ForEach(function(key)
            local item = key:get():GetFName():ToString()
            given[item] = (given[item] or 0) + 1
          end)
          drop:K2_DestroyActor()
        end
      end
      out.harvests[#out.harvests + 1] = { level = level, bonus = bonus.Bonus, drops = count, items = given }
      plot:K2_DestroyActor()
    end
  end
end)
persistent['Farming Level'] = before
if not ok then out.error = tostring(problem) end
return out
