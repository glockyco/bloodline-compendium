-- lab setup: test a paper contract on a disposable Elderglen save. Supply temporary membership to the board.
-- Use {"action":"open"} then {"action":"finish"}. Finish bypasses the objective with the accepted offer.
-- This tests payment only. Never pass a Lua table in place of the game's assignment struct.
local manager = assert(live("AssignmentManager_C"))
local pawn = requirePlayer()
local saved = pawn["Persistant Ref"]
local assignments = saved["Additional Assignments"]
assert(#assignments == 0, "Use a save without active paper assignments")
local board = assert(live("AssignmentBoard_C"), "No paper board")
local guild = board.Guild
assert(guild == 0, "Expected the Elderglen Lionsmane board")
if args.action == "open" then
  for _, widget in ipairs(liveAll("Assignment_Popup_C")) do
    assert(not widget:IsInViewport(), "Close the previous offer first")
  end
  if #liveAll("Contract_Interactable_C") == 0 then
    local flag = "Joined Lionsmane?"
    local original = saved[flag]
    saved[flag] = true
    local ok, err = pcall(function() board["Joined Guild"](board) end)
    saved[flag] = original
    if not ok then error(err) end
  end
  for _, paper in ipairs(liveAll("Contract_Interactable_C")) do
    if paper.Guild == guild and paper["Assignment Selected"] == 0 then
      paper["Check Contract"](paper)
      return { paper = paper:GetFullName(), board = board:GetFullName(), guild = guild }
    end
  end
  error("No unused contract")
end

assert(args.action == "finish", "Choose open or finish")
local popup
for _, widget in ipairs(liveAll("Assignment_Popup_C")) do
  if widget:IsInViewport() then
    assert(not popup, "Several offers are open")
    popup = widget
  end
end
assert(popup, "Open a paper contract first")
local path = "/Game/BloodlinesAlpha/UI/CharacterSheet/AdditionalAssignment_Struct.AdditionalAssignment_Struct"
local function read(value)
  return { guild = field(value, path, "Guild"), goldReward = field(value, path, "GoldReward"),
    name = field(value, path, "AssignmentName"):ToString(), required = field(value, path, "RequiredProgress") }
end
local currency = classPath(manager["Lionsmane Iuba"])
local function balance()
  local total = 0
  for _, item in ipairs(items(pawn.Inventory)) do
    if item.item == currency then total = total + item.quantity end
  end
  return { gold = pawn.Money, tokens = total }
end
local offer = read(popup["Assignment Info"])
assert(offer.guild == guild and offer.goldReward > 0, "Unexpected offer")
local before = balance()
local pressed = press(popup, "Accept")
assert(#assignments == 1, "Expected one accepted contract")
local accepted = read(assignments[1])
for k, value in pairs(offer) do assert(accepted[k] == value, "Accepted job changed " .. k) end
local pending = balance()
manager["Finish Assignment"](manager, 0, popup["Assignment Info"])
assert(#assignments == 0, "Job still active")
local after = balance()
assert(pending.gold == before.gold and pending.tokens == before.tokens, "Paid on acceptance")
assert(after.gold - pending.gold == accepted.goldReward, "Check the ordinary gold payment")
assert(after.tokens - pending.tokens == math.floor(accepted.goldReward / 2), "Check the Iuba payment")
if popup:IsInViewport() then popup:RemoveFromParent() end
return { offer = offer, accepted = accepted, handler = pressed, currency = currency,
  before = before, pending = pending, after = after }
