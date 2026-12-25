-- lab setup: opens the assignment board whose window has the title args.title in the loaded level, after storing the
-- achievement args.achievement that the board asks for. The Alchemy board stands in TheMagesCollege_MainHall.
local instance = live('BP_PersistantGameInstance_C')
local saved = instance['Completed Achievements']
if args.achievement then saved[#saved + 1] = FName(args.achievement) end
for _, board in ipairs(liveAll('AssignmentBoard_AchievementBased_C')) do
  if board['Assignment Window Title']:ToString() == args.title then
    board['Open Assignments'](board)
    return { opened = board:GetFullName() }
  end
end
error('No board named ' .. args.title)
