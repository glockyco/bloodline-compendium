-- lab setup: moves the player to a placed fishing spot, clears the swimming state, unlocks the rods with args.rods,
-- starts a cast at the point the interact key leads to and ends it with the minigame's own Force-Catch Fish, which
-- skips the reeling.
-- Records the catch table the minigame holds at each change from opening to catch, beside the spot's own table and the
-- fish caught, so a run shows which table a cast uses. Without args.rods, a sand or lava spot should refuse the cast.
-- UE4SS crashes when the check casts at the spots Parford Lake's spawners place.
-- Arguments: {"index": 1, "casts": 3, "rods": true, "seconds": 90}. index picks the first of the level's live spots and
-- each cast uses the next one. seconds extends how long the lab waits, about 30 for each cast. Open the level first with
-- placed-pickups.lua's args.open and wait for it to load.
local p = requirePlayer()
local world = UEHelpers.GetWorld()
local function valid(o) return o and o:IsValid() end
local spots = liveAll('FishingSpot_C')
local first, casts = args.index or 1, args.casts or 1
assert(spots[first + casts - 1], 'The level has ' .. #spots .. ' live fishing spots')
for _, w in ipairs(liveAll('Fishing_Minigame_C')) do assert(not w:IsInViewport(), 'Another cast is still open') end
commands['close-tutorials']({})
statics:SetGamePaused(world, false)

-- The table as sorted "item=weight" text, so two tables compare as one value.
local function show(map)
  local rows = {}
  map:ForEach(function(key, value)
    local item = key:get()
    rows[#rows + 1] = (valid(item) and item:GetFName():ToString() or 'none') .. '=' .. tostring(value:get())
  end)
  table.sort(rows)
  return table.concat(rows, ' ')
end

local persistent = p['Persistant Ref']
if args.rods then
  persistent['Has Magma Rod?'] = true
  local done = persistent['Completed Achievements']
  done[#done + 1] = FName('SandfishRod')
end

local out = { level = world:GetFullName(), spots = #spots, casts = {} }
local known = {}
local function widget()
  for _, w in ipairs(liveAll('Fishing_Minigame_C')) do
    if not known[w:GetFullName()] then return w end
  end
end
for _, w in ipairs(liveAll('Fishing_Minigame_C')) do known[w:GetFullName()] = true end

local finish = defer()
local handle, cast, began, game
local function start()
  local spot = spots[first + #out.casts]
  cast = {
    spot = spot:GetFName():ToString(),
    range = { spot['Min Difficulty'], spot['Max Difficulty'] },
    usesSpecific = spot['Use Specific Loot table?'],
    sand = spot['Sand Fish'],
    lava = spot['Lava Fish'],
    specific = show(spot['Specific Loot Table']),
    tables = {},
  }
  local at = spot:K2_GetActorLocation()
  p:K2_TeleportTo({ X = at.X + 150, Y = at.Y, Z = at.Z + 120 }, p:K2_GetActorRotation())
  -- A spot refuses a swimming player, and the teleport can end in the water where a player would stand on the shore.
  p['Swimming?'] = false
  began = statics:GetTimeSeconds(world)
  spot:ExecuteUbergraph_FishingSpot(30227)
end
local function close(seconds)
  cast.seconds, cast.last, cast.changed, cast.forced = seconds, nil, nil, nil
  out.casts[#out.casts + 1] = cast
  cast, game = nil, nil
  if #out.casts < casts then return end
  CancelDelayedAction(handle)
  finish(out)
end
local settle = statics:GetTimeSeconds(world) + 2
handle = LoopInGameThreadAfterFrames(1, function()
  local ok, problem = pcall(function()
    -- The first cast opens the fishing tutorial, which pauses the game until it is closed.
    if statics:IsGamePaused(world) then
      commands['close-tutorials']({})
      statics:SetGamePaused(world, false)
      return
    end
    local now = statics:GetTimeSeconds(world)
    if now < settle then return end
    if not cast then return start() end
    local t = now - began
    game = game or widget()
    if not game then
      if t > 12 then
        cast.refused = true
        close(t)
      end
      return
    end
    known[game:GetFullName()] = true
    if valid(game) then
      cast.difficulty = cast.difficulty or game.Difficulty
      local held = show(game['Loot Table'])
      if held ~= cast.last then
        cast.last, cast.changed = held, t
        cast.tables[#cast.tables + 1] = { t = t, table = held }
      end
      -- The minigame also waits 1.25 seconds after opening, so the catch comes after the table held still for longer.
      if not cast.forced and t - cast.changed > 4 then
        cast.forced = true
        game['Force-Catch Fish'](game)
      end
      if cast.forced and valid(game['Caught Fish']) then cast.caught = game['Caught Fish']:GetFName():ToString() end
    end
    if cast.caught or t > 25 then
      settle = now + 6
      close(t)
    end
  end)
  if not ok then
    CancelDelayedAction(handle)
    out.error = tostring(problem)
    finish(out)
  end
end)
