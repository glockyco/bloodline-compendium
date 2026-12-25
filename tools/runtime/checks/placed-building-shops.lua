-- Lists the finished settlement buildings that stand in the current level and the shopkeepers near each, with their
-- stock, to see whether a building outside the settlement trades. Travel to the level first. Argument:
--   building  the building's class name, such as Herbalist_C
local world = UEHelpers.GetWorld()
statics:SetGamePaused(world, false)
local function gap(a, b)
  local p, q = a:K2_GetActorLocation(), b:K2_GetActorLocation()
  return math.sqrt((p.X - q.X) ^ 2 + (p.Y - q.Y) ^ 2 + (p.Z - q.Z) ^ 2) / 100
end
local result = {}
for _, building in ipairs(liveAll(args.building)) do
  local near = {}
  for _, keeper in ipairs(liveAll('ShopKeeper_Base_C')) do
    local meters = gap(building, keeper)
    if meters < 30 then
      local stock = {}
      keeper['Shop Contents']:ForEach(function(_, entry)
        local item = entry:get()
        for _, field in ipairs({ 'ItemClass', 'Class' }) do
          local ok, class = pcall(function() return item[field]:GetFName():ToString() end)
          if ok then stock[#stock + 1] = class break end
        end
      end)
      near[#near + 1] = { keeper = keeper:GetFullName():match('[^%.]+$'), meters = meters, hidden = keeper.bHidden,
        entries = #keeper['Shop Contents'], stock = stock }
    end
  end
  result[#result + 1] = { building = building:GetFullName():match('[^%.]+$'), hidden = building.bHidden, shopkeepers = near }
end
return result
