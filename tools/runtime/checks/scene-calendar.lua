-- lab setup: delivers the existing scheduled event to the level's handler if direct lab travel skipped it.
local world = UEHelpers.GetWorld()
local worldName = world:GetFullName():sub(7) .. ':'
local datePath = '/Game/Date.Date'
local eventPath = '/Game/Overworld/OpenWorldAreas/CalendarEventStruct.CalendarEventStruct'
local instance = assert(live('BP_PersistantGameInstance_C'), 'No live game instance')
local current = instance['Date/Time']
local function isToday(date)
  return field(date, datePath, 'Dayofthemonth') == args.date.day
    and field(date, datePath, 'Month') == args.date.month
    and field(date, datePath, 'Year') == args.date.year
end
local classes = args.classes
local function candidates()
  local actors = {}
  for _, class in ipairs(classes) do
    for _, actor in ipairs(liveAll(class)) do
      if actor:GetFullName():find(worldName, 1, true) then
        actors[#actors + 1] = { actor = actor, class = class }
      end
    end
  end
  return actors
end
assert(isToday(current), 'The requested calendar date is not live')
local spawner, target, seen
for _, candidate in ipairs(liveAll('CalendarEvent_Spawner_C')) do
  if candidate:GetFullName():find(worldName, 1, true) then
    target = target or candidate
    local event = candidate['Event Recieved']
    local name = field(event, eventPath, 'NameofRandomCitizen'):ToString()
    local title = field(event, eventPath, 'EventName'):ToString()
    seen = title
    if name == args.name or title:sub(1, #args.name) == args.name then
      spawner = candidate
      break
    end
  end
end
local before = {}
if args.activate then
  if not spawner then
    assert(target, 'The scheduled level has no live event spawner')
    local scheduled
    instance['Randomized Calendar Events']:ForEach(function(_, entry)
      local event = entry:get()
      local title = field(event, eventPath, 'EventName'):ToString()
      if title == args.date.title and isToday(field(event, eventPath, 'DateTime')) then scheduled = event end
    end)
    assert(scheduled, 'The forecast entry is no longer in the live save')
    for _, entry in ipairs(candidates()) do before[#before + 1] = entry.actor:GetFullName() end
    target['Recieve Event'](target, scheduled, requirePlayer())
  end
  return { alreadyActive = spawner ~= nil, before = before }
end
for _, actor in ipairs(args.before or {}) do before[actor] = true end
assert(spawner, 'The level did not receive ' .. args.name .. ' on the observed date, got ' .. tostring(seen))
local landmarks = {}
for _, entry in ipairs(candidates()) do
  local actor = entry.actor
  local p = actor:K2_GetActorLocation()
  if not before[actor:GetFullName()] and (math.abs(p.X) + math.abs(p.Y) > 100) then
    landmarks[#landmarks + 1] = { class = entry.class, name = actor:GetFName():ToString(),
      location = { X = p.X, Y = p.Y, Z = p.Z } }
  end
end
assert(#landmarks > 0, 'The scheduled event has no live subject among ' .. table.concat(classes, ', '))
return { world = world:GetFullName(), spawner = spawner:GetFullName(), landmarks = landmarks }
