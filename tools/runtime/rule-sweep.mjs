// Records the game results that `bun run rules:check <build>` compares with the site's rules: required experience,
// prices, respect discounts, what a level grants, what each attribute level adds, proficiency points and passive rank
// costs. Run it for a new build before the check:
//   bun tools/runtime/rule-sweep.mjs
import { call, check, startGame } from "./sweep-game.mjs";

const shop =
  "/Game/fantasy_gui_4/widgets/sample_windows/Window_Trading_Shop.Default__Window_Trading_Shop_C";
const values = [0, 1, 2, 7, 10, 15, 99, 100, 135, 333, 1000, 3500];
const multipliers = [1.5, 1.44, 1.42, 1.4, 1.3, 1.2, 1];
const trades = values.flatMap((Value) =>
  multipliers.map((BuyMultiplier) => ({ Value, BuyMultiplier })),
);
const respects = [
  -9999, -500, -499, -250, -249, -1, 0, 249, 250, 499, 500, 749, 750, 9999,
];
// The level up window also has HealthButton and two like it, which add 25 to a value without raising an attribute.
// Their boxes are collapsed, so a player cannot press them, and the sweep does not either.
const attributes = [
  "Strength",
  "Intelligence",
  "Dexterity",
  "Endurance",
  "Fortitude",
  "Constitution",
  "Vitality",
  "Wisdom",
  "Willpower",
];
const passives = {
  tree: "NecromancyLBSkillTree",
  buttons: [
    ["Summoner2_2", 7],
    ["Summoner", 6],
    ["MaliciousIntent", 3],
  ],
};
const progress = (args) => check("progression", args);

startGame("headless", 5);
call(
  "call",
  JSON.stringify({
    class: "PlayerPassiveLevelStatComponent_C",
    function: "Set Required EXP",
    cases: [1, 2, 3, 10, 50, 100].map((level) => ({
      "Player Ref.Level": level,
    })),
    outputs: ["Player Ref.Required EXP"],
  }),
);
for (const [name, output] of [
  ["GetBuyValueWithMultiplier", "BuyValue"],
  ["GetSellValueWithMultiplier", "SellValue"],
])
  call(
    "call",
    JSON.stringify({
      default: shop,
      function: name,
      parameters: ["Value"],
      out: true,
      cases: trades,
      outputs: [output],
    }),
  );
call(
  "call",
  JSON.stringify({
    default: shop,
    function: "Calculate Discount Based On Respect",
    parameters: ["Respect"],
    cases: respects.map((Respect) => ({ Respect })),
    outputs: ["BuyMultiplier"],
  }),
);

// The experience call above changed the player's level, so progression starts on a new save.
startGame("headless", 5);
progress({ action: "levels", exp: 100, times: 40, frames: 3 });
progress({ action: "levels", exp: 100000000, times: 70, frames: 3 });
progress({
  action: "discipline",
  discipline: "Necromancy",
  exp: 60,
  grow: 1.05,
  times: 60,
  frames: 2,
});
progress({ action: "open", category: "Magic_BTN", button: "necromancy" });
for (const [widget, times] of passives.buttons)
  progress({
    action: "passive",
    tree: passives.tree,
    widget,
    times,
    frames: 10,
  });
progress({ action: "close" });
// An evaluation ends after 60 seconds, so each one raises three attributes from level 1 to 21.
for (let first = 0; first < attributes.length; first += 3)
  progress({
    action: "attributes",
    buttons: attributes
      .slice(first, first + 3)
      .flatMap((name) => Array(20).fill(`${name}Button`)),
    frames: 3,
  });
call("quit");
