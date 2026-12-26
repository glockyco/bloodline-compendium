-- lab setup: opens the anvil directly. Lists what the assembly window offers for a weapon class, chooses the parts
-- named in args.parts by table row, in any order, and reads the sums the window shows for them.
local pawn = requirePlayer()
if args.action == 'open' then
  local anvil = assert(live('Anvil_Workbench_C'), 'no anvil in this level')
  anvil['Open Weaponcrafting Menu'](anvil)
  return { anvil = anvil:GetFullName() }
end
local window
for _, candidate in ipairs(liveAll('Crafting_C')) do
  if candidate:IsInViewport() then window = candidate end
end
assert(window, 'no crafting window in viewport')
if args.action == 'close' then return press(window, 'CloseButton') end
assert(args.action == 'read', 'unknown action: ' .. tostring(args.action))
window['GoToWeaponAssembly'](window)
window.WeaponAssemblyWeaponClass_Dropdown:SetSelectedIndex(args.class)
local wanted = {}
for _, row in ipairs(args.parts) do wanted[row] = true end
local slots = {}
for index = 1, 4 do
  local dropdown = window['WeaponPartDropdown' .. index]
  local box = dropdown.ComboBox
  local options = {}
  for option = 0, box:GetOptionCount() - 1 do options[#options + 1] = box:GetOptionAtIndex(option):ToString() end
  local chosen
  for option = 0, box:GetOptionCount() - 1 do
    dropdown:SetSelectedIndex(option)
    if wanted[dropdown.RowName:ToString()] then chosen = option break end
  end
  slots[index] = { options = options, chosen = chosen, row = dropdown.RowName:ToString() }
end
local sums = {}
for _, stat in ipairs({ 'Damage', 'Speed', 'Value' }) do
  local parts, total = {}, 0
  for index = 1, 4 do
    local value = window['Component ' .. index .. ' ' .. stat]
    parts[index] = value
    total = total + value
  end
  sums[stat:lower()] = { parts = parts, total = total }
end
return { slots = slots, sums = sums, enabled = window.CraftButtonWeaponAssembly:GetIsEnabled() }
