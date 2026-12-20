-- lab setup: open a default guild shop directly and top up a disposable character to the exact price.
-- Run after guild-contracts.lua on a character with less than the price. Use {"guild":"lionsmane"} or {"guild":"arosa"}.
local settings = {
  lionsmane = {preset = "Default Lionsmane Content?", product = "LionsmaneAxe", price = 300, token = "Lionsmane Iuba"},
  arosa = {preset = "Default Church of Arosa Content?", product = "HeadArmor_PriestsHat", price = 150, token = "Tithe Reference"}
}
local setup = assert(settings[args.guild])
local pawn = requirePlayer()
local manager = assert(live("AssignmentManager_C"))
local currency = classPath(manager[setup.token])
local function open()
  local path = "/Game/fantasy_gui_4/widgets/sample_windows/CustomCurrencyShop"
  LoadAsset(path)
  local cls = StaticFindObject(path .. ".CustomCurrencyShop_C")
  local library = StaticFindObject("/Script/UMG.Default__WidgetBlueprintLibrary")
  local shop = library:Create(pawn, cls, nil)
  shop[setup.preset] = true
  shop:AddToViewport(0)
  assert(classPath(shop["Currency Item Type"]) == currency, "Unexpected currency")
  for i = 0, shop.ShopGrid:GetChildrenCount() - 1 do
    local child = shop.ShopGrid:GetChildAt(i)
    if classPath(child.Item):find("." .. setup.product .. "_C", 1, true) then
      assert(child.Value == setup.price, "Price changed")
      return shop, child
    end
  end
  error("Missing product")
end
local function balance(product)
  local r = {gold = pawn.Money, tokens = 0, owned = 0}
  for _, entry in ipairs(items(pawn.Inventory)) do
    if entry.item == currency then r.tokens = r.tokens + entry.quantity end
    if entry.item == product then r.owned = r.owned + entry.quantity end
  end
  return r
end
-- The purchase button uses OnPressed, unlike the usual OnClicked.
local function buy(button)
  local name
  button:GetClass().DynamicBindingObjects:ForEach(function(_, element)
    local binding = element:get()
    if binding:IsValid() and binding.ComponentDelegateBindings then
      binding.ComponentDelegateBindings:ForEach(function(_, entry)
        local value = entry:get()
        if value.ComponentPropertyName:ToString() == "PurchaseButton"
            and value.DelegatePropertyName:ToString() == "OnPressed" then
          name = value.FunctionNameToBind:ToString()
        end
      end)
    end
  end)
  assert(name, "Missing purchase handler")
  button[name](button)
  return name
end
local window, button = open()
local product = classPath(button.Item)
local start = balance(product)
assert(start.tokens < setup.price and start.tokens == window["Total Currency Held"], "Expected insufficient funds")
local handler = buy(button)
local refused = balance(product)
assert(refused.owned == start.owned and refused.tokens == start.tokens and refused.gold == start.gold, "Underfunded purchase changed inventory")
window:RemoveFromParent()
commands.give({items = {currency}, count = setup.price - start.tokens})
window, button = open()
local funded = balance(product)
assert(funded.tokens == setup.price and window["Total Currency Held"] == setup.price, "Top-up failed")
buy(button)
local paid = balance(product)
assert(paid.tokens == 0 and paid.owned == funded.owned + 1 and paid.gold == funded.gold, "Unexpected purchase result")
window:RemoveFromParent()
return {product = product, currency = currency, price = setup.price, handler = handler, start = start, refused = refused, funded = funded, paid = paid}
