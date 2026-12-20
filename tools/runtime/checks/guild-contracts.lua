-- lab setup: sets membership after a nonmember control and supplies objective events to the assignment manager.
-- On a fresh disposable save enter Elderglen_Improved with placed-pickups.lua. For each of "lionsmane"
-- and "arosa", run {"guild":"lionsmane","action":"open"}, then {"guild":"lionsmane","action":"complete"}.
-- The live board generates the job. This checks membership and payout, not the journey or objective itself.
local guilds = {
  lionsmane = { title = "Lionsmane Contract Board", flag = "Joined Lionsmane?", reward = "Iuba", class = "Lionsmane Iuba" },
  arosa = { title = "Church of Arosa", flag = "Member Of The Church Of Arosa?", reward = "Tithes", class = "Tithe Reference" }
}
local guild = assert(guilds[args.guild], "Choose lionsmane or arosa")
local pawn = requirePlayer()
local saved = pawn["Persistant Ref"]
local manager = assert(live("AssignmentManager_C"))
local jobs = saved["Ongoing Achievement-Based Assignments"]
assert(#jobs == 0, "Start with no accepted jobs")
local board
for _, candidate in ipairs(liveAll("AssignmentBoard_AchievementBased_C")) do
  if candidate["Assignment Window Title"]:ToString() == guild.title then
    assert(not board, "More than one matching board")
    board = candidate
  end
end
assert(board, "No live " .. guild.title)
local function window()
  for _, widget in ipairs(liveAll("AchievementAssignmentSelectionWindow_C")) do
    if widget:IsInViewport() and widget["Parent Board"]:IsValid()
        and widget["Parent Board"]:GetFullName() == board:GetFullName() then return widget end
  end
end

if args.action == "open" then
  assert(not saved[guild.flag] and not board["Job Generated"] and not window(), "Use a fresh board and nonmember")
  board["Open Assignments"](board)
  assert(not board["Job Generated"] and not window(), "Board opened before membership")
  saved[guild.flag] = true
  local ok, err = pcall(function() board["Open Assignments"](board) end)
  saved[guild.flag] = false
  if not ok then error(err) end
  assert(board["Job Generated"], "Member received no jobs")
  return { board = board:GetFullName(), flag = guild.flag, nonmemberGenerated = false, memberGenerated = true, restored = not saved[guild.flag] }
end

assert(args.action == "complete", "Choose open or complete")
local widget = assert(window(), "Open the board first")
local path = "/Game/BloodlinesAlpha/UI/CharacterSheet/AchievementBasedAssignmentStruct.AchievementBasedAssignmentStruct"
local function read(job)
  return {
    target = field(job, path, "AchievementtotrackforAssignment"):ToString(),
    required = field(job, path, "RequiredProgress"),
    reward = field(job, path, "Reward"):ToString(),
    quantity = field(job, path, "RewardQuantity")
  }
end
local selected = math.tointeger(args.slot or 1)
assert(selected and selected >= 1 and selected <= 4, "Choose a slot from 1 to 4")
local button = widget["Assignment" .. selected]
local offer = read(button["Assignment Info"])
assert(offer.reward == guild.reward and offer.quantity > 0, "Unexpected offer")
assert(offer.required >= 1 and offer.required <= 100 and offer.target ~= "None", "Choose a short objective")
local currency = classPath(manager[guild.class])
local function balance()
  local total = 0
  for _, entry in ipairs(items(pawn.Inventory)) do
    if entry.item == currency then total = total + entry.quantity end
  end
  return { tokens = total, gold = pawn.Money }
end
local before = balance()
local pressed = press(button, "AcceptButton")
assert(#jobs == 1, "The board did not accept exactly one job")
local accepted = read(jobs[1])
for k, value in pairs(offer) do assert(accepted[k] == value, "Accepted job changed " .. k) end
assert(field(jobs[1], path, "CurrentProgress") == 0, "Expected an unstarted job")
for i = 1, offer.required do
  manager["Progress Single Assignment Objective"](manager, FName(offer.target))
  if i < offer.required then
    assert(#jobs == 1 and field(jobs[1], path, "CurrentProgress") == i, "Unexpected progress")
    assert(balance().tokens == before.tokens, "Paid before completion")
  end
end
local after = balance()
assert(#jobs == 0, "Completed job still active")
assert(after.tokens - before.tokens == accepted.quantity, "Token payout differs from accepted job")
assert(after.gold == before.gold, "Gold changed during the job")
return { board = board:GetFullName(), handler = pressed, offer = offer, accepted = accepted,
  currency = currency, before = before, after = after }
