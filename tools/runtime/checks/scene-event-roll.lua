-- lab setup: moves to a live terrain marker and calls the game's normal weighted event roll repeatedly.
-- Unmatched actors are discarded so they do not fill the active-event cap. The selected event is never set by the lab.
local world = UEHelpers.GetWorld()
local pawn = requirePlayer()
assert(world:GetFullName() == args.world, 'Not on the requested world map')
assert(pawn:GetClass():GetFName():ToString() == 'TopDownCharacter_Working_C', 'Not the map pawn')
local names = {}
for _, name in ipairs(args.names) do names[name] = true end
local events = pawn['Spawned Events']
local function listed()
  local actors = {}
  events:ForEach(function(_, entry)
    local actor = entry:get()
    if actor:IsValid() then actors[#actors + 1] = actor end
  end)
  return actors
end
local function release(actors)
  events:Empty()
  for _, actor in ipairs(actors) do
    if actor:IsValid() then
      local child = actor['Spawned Actor']
      if child and child:IsValid() then child:K2_DestroyActor() end
      if actor['Selected Event']:ToString() == 'Airship' then
        -- The airship branch spawns its model without storing it on the event actor.
        for _, airship in ipairs(liveAll('Overworld_Airship_Actor_C')) do airship:K2_DestroyActor() end
      end
      actor:K2_DestroyActor()
    end
  end
end
local function scene(actor)
  local p = actor:K2_GetActorLocation()
  return { name = actor['Selected Event']:ToString(), actor = actor:GetFullName(),
    terrain = actor['Nearest Location Type']:ToString(), location = { X = p.X, Y = p.Y, Z = p.Z } }
end
local first = listed()
for _, actor in ipairs(first) do
  local event = scene(actor)
  if names[event.name] and event.terrain == args.terrain and not args.reposition then
    return { match = event, attempts = 0, rolled = {}, terrain = args.terrain }
  end
end
release(first)
local closest, nearby, secondDistance, second
local p = pawn:K2_GetActorLocation()
for _, marker in ipairs(liveAll('Overworld_LocationThemeTagActor_C')) do
  if marker['Location Type']:ToString() == args.terrain then
    local v = marker:K2_GetActorLocation()
    local distance = (p.X-v.X)^2 + (p.Y-v.Y)^2
    if not closest or distance < closest then
      secondDistance, second = closest, nearby
      closest, nearby = distance, marker
    elseif not secondDistance or distance < secondDistance then
      secondDistance, second = distance, marker
    end
  end
end
assert(nearby, 'No live marker for terrain ' .. args.terrain)
if args.reposition and second then nearby = second end
if pawn['Nearest Camp Tag']:ToString() ~= args.terrain or args.reposition then
  pawn:K2_SetActorLocation(nearby:K2_GetActorLocation(), false, {}, true)
end
-- Tick normally refreshes the nearest tag from this marker before it calls the spawn function.
pawn['Nearest Camp Tag'] = nearby['Location Type']:ToString()
local paused = pawn['World Paused']
pawn['World Paused'] = false
local rolled, match, attempts = {}, nil, 0
for attempt = 1, args.attempts do
  attempts = attempt
  pawn['Spawn Overworld Event Actor'](pawn)
  local actors = listed()
  for _, actor in ipairs(actors) do
    local event = scene(actor)
    rolled[#rolled + 1] = event.name
    if names[event.name] then match = event end
  end
  if match then break end
  if #actors > 0 then release(actors) end
end
pawn['World Paused'] = paused
return { match = match, attempts = attempts, rolled = rolled, terrain = args.terrain, marker = nearby:GetFullName() }
