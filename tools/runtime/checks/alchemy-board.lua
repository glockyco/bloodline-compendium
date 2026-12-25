-- lab setup: supply a boundary balance on a disposable character with a fresh Alchemy board open.
-- Run through issues.sh alchemy-board. Reopen the level without saving after this check.
local p = requirePlayer()
local window
for _, w in ipairs(liveAll('AchievementAssignmentSelectionWindow_C')) do
  if w:IsInViewport() and texts(w).TextBlock_0 == 'Alchemy Class Assignments' then window = w end
end
assert(window and window.Upgrade1:GetIsEnabled(), 'Open a fresh Alchemy board after The Master\'s Notes')
local function read()
  local offer = texts(window.Assignment1)
  return { gold = p.Money, objective = offer.ObjectiveText, rewards = offer.RewardText,
    available = window.Upgrade1:GetIsEnabled() }
end
local before = read()
assert(before.objective and before.rewards)
p.Money = 499
press(window, 'Upgrade1')
local short = read()
assert(short.available and short.gold == 499 and short.objective == before.objective, 'Review price threshold')
p.Money = 500
press(window, 'Upgrade1')
local upgraded = read()
assert(not upgraded.available and upgraded.objective ~= before.objective and upgraded.rewards ~= before.rewards,
  'Review upgrade behavior')
return { before = before, short = short, upgraded = upgraded, reproduced = upgraded.gold == 500 }
