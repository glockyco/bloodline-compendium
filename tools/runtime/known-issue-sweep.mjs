// Repeats known issues in the lab and says for each whether it still reproduces, so a game update needs no hand-made
// recheck. Results go to artifacts/<build>/runtime/known-issues.json after each case, and a case with a verdict is not
// run again, so the sweep can resume.
//   bun tools/runtime/known-issue-sweep.mjs <build> <headless|render> [issue id,...]
// An attack that lands no hit gives the verdict "missed", because it shows nothing about the weapon. Shots, projectiles
// and a few daggers miss without graphics, so those cases need render mode, which takes about 13 GB of memory.
// Issues without a case here are listed at the end. skill-ranks.sh covers the spells that ignore damage passives,
// noted-armor.mjs every single armor item, and devastation-arrow.sh Devastation Arrow.
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { footprintGb, RESTART_ABOVE_GB } from "./memory-guard.mjs";
import {
  call,
  check,
  startGame,
  startRenderGame,
  travel,
} from "./sweep-game.mjs";
const [build, mode, only] = process.argv.slice(2);
if (!build || !["headless", "render"].includes(mode))
  throw new Error(
    "Usage: known-issue-sweep.mjs <build> <headless|render> [ids]",
  );
const root = join(import.meta.dirname, "../..");
const artifacts = join(root, "artifacts", build);
const items = "/Game/BloodlinesAlpha/Interactables/";
const item = (path) => `${items}${path}.${path.split("/").at(-1)}_C`;
const lab = (command, args = {}) => call(command, JSON.stringify(args));
const give = (...keys) => {
  lab("give", { items: keys });
  lab("open-sheet", { refresh: true });
};
const armor = () =>
  lab("player", { values: ["PlayerPassiveLevelStatComponent.Total Armor"] })
    .values["PlayerPassiveLevelStatComponent.Total Armor"];
const wear = (key) => {
  lab("equip", { item: key });
  return armor();
};
// An empty Lua table arrives as an object instead of a list.
const list = (value) => (Array.isArray(value) ? value : []);
const pack = () =>
  list(lab("player", { values: ["Money"] }).inventory).map((entry) =>
    entry.item.split(".").at(-1).replace(/_C$/, ""),
  );
const drops = (values) =>
  Math.max(0, ...values.slice(1).map((value, i) => values[i] - value));

/** What one use of an item restores at once, beyond the steps of natural regeneration around it. */
function restores(key) {
  give(key);
  lab("take-damage", { toHealth: 10 });
  check("lower-bars", { mana: 5, stamina: 5 });
  lab("close-tutorials");
  const values = ["Health", "Current Mana", "Stamina"];
  const { rows, actions } = lab("sample", {
    seconds: 2,
    values,
    actions: [{ at: 1, command: "use", args: { item: key } }],
  });
  const used = actions[0].at;
  const near = rows.filter((row) => row.t > used - 0.1 && row.t < used + 0.4);
  if (near.length < 2) throw new Error(`No samples around the use of ${key}`);
  return Object.fromEntries(
    values.map((name) => [
      name,
      Math.max(
        0,
        ...near.slice(1).map((row, i) => {
          const at = (r) => (r.values ?? r)[name];
          return Math.round((at(row) - at(near[i])) * 10) / 10;
        }),
      ),
    ]),
  );
}
// Natural regeneration adds up to 1 Health, 2 Mana and 15 Stamina in a step, which can fall on the moment of the use.
const about = (gain, amount, step) => gain >= amount && gain <= amount + step;
const nothing = (gain) =>
  gain.Health <= 1 && gain["Current Mana"] <= 2 && gain.Stamina <= 15;

/** The largest single loss of the target's health, or null when no attack in any of the distances hit. */
function hit(
  key,
  { tool = "staff-issues", distances = [130], ...attack } = {},
) {
  check(tool, { action: "equip", item: key });
  for (const distance of distances) {
    const { values } = check(tool, { action: "target", distance, pitch: 0 });
    if (!values.weapon?.includes(key.split(".").at(-1)))
      throw new Error(`${key} is not in hand, but ${values.weapon}`);
    const result = check(tool, {
      action: "attack",
      pauseOnHit: true,
      seconds: 3,
      ...attack,
    });
    const lost = drops(
      result.rows.map((row) => row.enemyHealth).filter(Number.isFinite),
    );
    if (lost >= 1)
      return {
        lost,
        distance,
        trained: Object.keys(result.final.experience).filter(
          (name) =>
            result.final.experience[name] > result.initial.experience[name],
        ),
      };
  }
  return null;
}
const melee = [130, 110, 150, 90];
const verdict = (reproduced, values) => ({
  verdict: reproduced ? "reproduced" : "not reproduced",
  values,
});
const missed = (values) => ({ verdict: "missed", values });

/** Orders one thing at a waitress and returns the named price, the gold taken and what the pack gained. */
function order(actor, menu, reply) {
  const talk = (args) => check("design-facts", args);
  talk({ talk: actor, handler: "Force Conversation" });
  talk({ reply: menu });
  talk({ reply });
  const shown = talk({});
  const gold = () => lab("player", { values: ["Money"] }).values.Money;
  const before = gold();
  const had = pack();
  talk({ reply: shown.replies[0].text.TextBlock });
  const taken = before - gold();
  const gained = pack().filter((name) => !had.includes(name));
  talk({ reply: "Close" });
  return {
    named: Number(shown.text.NPCText.match(/(\d+) gold/)?.[1]),
    taken,
    gained,
  };
}

/** Takes everything off, as a player does on the character sheet. */
function emptyHands() {
  lab("open-sheet");
  lab("unequip-all");
  check("ranged", { action: "close-tooltip" });
}

/** The Health of the enemy the weapon checks aim at. */
const TARGET_HEALTH = 250;

/** Whether up to so many pellets, which can land in the same frame, take this much Health with these two damages. */
function explains(lost, body, head = 0, pellets = 1) {
  for (let heads = 0; heads <= pellets; heads++)
    for (let bodies = 0; bodies + heads <= pellets; bodies++) {
      const damage = heads * head + bodies * body;
      if (Math.abs(Math.min(damage, TARGET_HEALTH) - lost) < 0.05) return true;
    }
  return false;
}

/** The weapons a known issue names, with the damage that their notes give. */
async function notedWeapons() {
  const found = [];
  for (const file of await readdir(join(artifacts, "site/items"))) {
    const page = await Bun.file(join(artifacts, "site/items", file)).json();
    const note = page.notes.find((n) => n.issue === "weapon-tooltip-damage");
    if (!note || page.type === "Shield") continue;
    const [damage, headshot] = note.effect
      .match(/[\d.]+(?= damage| on a)/g)
      .map(Number);
    found.push({
      key: page.key,
      name: page.name,
      type: page.type,
      damage,
      headshot,
    });
  }
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

const cases = {
  headless: {
    "armor-without-row": () => {
      const pants = item("Armor/Legs/Leather_Pants");
      give(pants);
      const total = wear(pants);
      return verdict(total === 0, { total });
    },
    "armor-slot-adds-none": () => {
      const [hood, band] = [
        item("Armor/Head/Head_Armor_ClothHood"),
        item("Armor/ETC/BonecallersBand"),
      ];
      give(hood, band);
      const [before, after] = [wear(hood), wear(band)];
      return verdict(before > 0 && after === before, { before, after });
    },
    "knee-armor-not-counted": () => {
      const [knees, hood] = [
        item("Armor/Knees/Knee_Armor_01"),
        item("Armor/Head/Head_Armor_ClothHood"),
      ];
      give(knees, hood);
      const [alone, withHood] = [wear(knees), wear(hood)];
      return verdict(alone === 0 && withHood > 3, { alone, withHood });
    },
    "foragers-feast-gives-flower": async () => {
      const flower = item("Crafting_Items/Herbs_And_Roots/LoveMeNotFlower");
      lab("give", { items: [item("ChickenMeat")] });
      lab("give", { count: 2, items: [flower] });
      check("foragers-feast", { action: "open" });
      for (const name of [
        "Chicken Meat",
        "Love-me-not Flower",
        "Love-me-not Flower",
      ])
        check("foragers-feast", { action: "add", name });
      check("foragers-feast", { action: "cook" });
      const { meal } = check("foragers-feast", { action: "wait" });
      return verdict(meal === flower && pack().includes("LoveMeNotFlower"), {
        meal,
        pack: pack(),
      });
    },
    "food-without-row": () => {
      const [steak, apple] = [
        restores(item("Steak")),
        restores(item("Crafting_Items/RoastedApple")),
      ];
      return verdict(nothing(steak) && !nothing(apple), { steak, apple });
    },
    "food-description-mismatch": () => {
      const bread = restores(
        item("Crafting_Items/GeneralFoodItems/ButteredBread"),
      );
      const spud = restores(item("Crafting_Items/SpudColossus"));
      return verdict(
        about(bread.Health, 15, 1) &&
          about(bread["Current Mana"], 30, 2) &&
          spud.Health > 100 &&
          spud.Stamina <= 15,
        { bread, spud },
      );
    },
    "potions-without-effect": () => {
      const health = restores(item("HealthPotion"));
      const mana = restores("/Game/ManaPotion.ManaPotion_C");
      const cider = restores(item("CastlesideCider"));
      const flaggon = restores(item("TheDwarfsFlaggonBeer"));
      return verdict(
        [health, mana, cider].every(nothing) &&
          about(flaggon.Stamina, 60, 15) &&
          flaggon.Health <= 1,
        {
          health,
          mana,
          cider,
          flaggon,
        },
      );
    },
    "food-effect-not-applied": async () => {
      const effects = {};
      for (const name of ["DruidsStew", "CarrotCake"]) {
        const key = item(`Crafting_Items/GeneralFoodItems/${name}`);
        give(key);
        lab("use", { item: key });
        await Bun.sleep(1500);
        effects[name] = check("design-facts", { status: true }).effects.map(
          (effect) => effect.name,
        );
      }
      return verdict(
        !effects.DruidsStew.includes("Foraging EXP Buff") &&
          effects.CarrotCake.includes("Foraging EXP Buff"),
        effects,
      );
    },
    "assembled-weapon-trade-damage": async () => {
      const name = "Copper Test Spear";
      const craft = (action) => check("crafting-issues", { action, name });
      const shown = (action) =>
        check("assembled-weapon-tooltips", { action, name, capture: true }).text
          .TextBlock_3;
      lab("give", {
        items: ["WC_PinePolearmShaft", "WC_SmallCopperSpearhead"].map((part) =>
          item(`Crafting_Items/WeaponComponents/${part}`),
        ),
      });
      for (const action of [
        "open",
        "assemble",
        "hit",
        "hit",
        "finish",
        "close",
      ])
        craft(action);
      lab("open-sheet", { refresh: true });
      const inventory = shown("inventory");
      check("assembled-weapon-tooltips", { action: "clear" });
      lab("press", { widget: "CharacterSheet_C", button: "WBP_CloseButton" });
      check("design-facts", {
        near: "ShopKeeper_Base_C",
        name: "Shopkeeper_Base_4",
        offset: { X: 180, Y: 0, Z: 5 },
      });
      check("design-facts", { input: "IA_Interact" });
      check("design-facts", { reply: "have in stock" });
      const trade = shown("trade");
      return verdict(inventory !== trade, { inventory, trade });
    },
    "staves-without-fireballs": () => {
      const control = check("staff-issues", {
        action: "equip",
        item: item("Weapons/Staves/AcolyteGeomancerStaff"),
      });
      const swing = () => {
        const { initial, final, spawns } = check("staff-issues", {
          action: "attack",
          seconds: 2,
        });
        return {
          mana: initial.mana - final.mana,
          spawns: Object.keys(spawns).length,
        };
      };
      const values = { control: swing() };
      for (const staff of [
        "FairyStaff",
        "NecroStaff",
        "DeathsGrasp_Soulstaff",
        "PriestsSoulStaff",
      ]) {
        check("staff-issues", {
          action: "equip",
          item: item(`Weapons/Halberds/${staff}`),
        });
        values[staff] = swing();
      }
      const { control: works, ...staves } = values;
      return verdict(
        control &&
          works.spawns > 0 &&
          Object.values(staves).every((s) => s.spawns === 0 && s.mana <= 0),
        values,
      );
    },
    "halberds-train-no-proficiency": () => {
      const values = {
        halberd: hit(item("Weapons/Halberds/LonlandHalberd"), {
          distances: melee,
          releaseOnly: true,
        }),
        battleaxe: hit(item("Weapons/Copper1HWeapons/Copper_Great_Battleaxe"), {
          distances: melee,
          releaseOnly: true,
        }),
        blade: hit(item("Weapons/1HandedWeapons/1HSword_BloodforgedBlade"), {
          distances: melee,
        }),
      };
      if (Object.values(values).includes(null)) return missed(values);
      return verdict(
        values.halberd.trained.length === 0 &&
          values.battleaxe.trained.includes("twoHanded") &&
          values.blade.trained.includes("oneHanded"),
        values,
      );
    },
    "copied-item-names": () => {
      const expected = {
        "Crafting_Items/Ore_And_Ingots/EarthOrb": "Bolt-Orb",
        "Crafting_Items/Ore_And_Ingots/Whisperquartz": "Earthshard Heart",
        "Crafting_Items/WeaponComponents/WC_TerrashardWandCore":
          "Stormbound Wand Core",
        "Weapons/1HandedWeapons/1HAXE_Woodaxe": "Askillian Gladus",
        "Crafting_Items/WeaponComponents/WC_BonemetalBlade": "Bonemetal Grip",
      };
      give(...Object.keys(expected).map(item));
      const names = Object.fromEntries(
        lab("read-tooltips").map((t) => [t.item, t.text.TextBlock_0]),
      );
      return verdict(
        Object.entries(expected).every(
          ([path, name]) => names[item(path)] === name,
        ),
        names,
      );
    },
    "shared-save-tags": async () => {
      const level = "/Game/Overworld/OpenWorldAreas/HillsOfDelvenaugh";
      const lying = () =>
        check("placed-pickups", {})
          .actors.filter((actor) => actor.item?.includes("Emberglass"))
          .map((actor) => actor.name);
      await travel(level);
      await Bun.sleep(5000);
      // The tutorial windows of a new area pause the game, and a paused game does not finish taking the item.
      lab("close-tutorials");
      const before = lying();
      check("placed-pickups", { take: "TagBasedInteractionObject12_20" });
      await Bun.sleep(6000);
      const taken = pack().includes("Emberglass");
      check("save-game", {});
      await travel(level);
      await Bun.sleep(3000);
      const after = lying();
      if (!taken) throw new Error("The Emberglass was not taken");
      return verdict(before.length === 2 && after.length === 0, {
        before,
        after,
      });
    },
    "blood-magic-points-follow-blood-setting": () => {
      const none = check("blood-setting", { index: 0 }).after.points;
      const most = check("blood-setting", { index: 4 }).after.points;
      return verdict(none === 2 && most === 6, { none, most });
    },
    "sellers-name-another-price": async () => {
      await travel("/Game/Cities/Woodhurst/Woodhurst");
      check("design-facts", { gold: 500 });
      const chicken = order(
        "CastlesideWaitress_C",
        "What do you have to eat?",
        "chicken",
      );
      return verdict(chicken.taken > 0 && chicken.named !== chicken.taken, {
        chicken,
      });
    },
    "rum-order-gives-ale": async () => {
      await travel("/Game/Cities/HarbingerStronghold/Harbingers_Arena");
      check("design-facts", { gold: 500 });
      const rum = order(
        "ArenaTavernWatiress_C",
        "What do you have to drink?",
        "Rum.",
      );
      return verdict(rum.gained.join() === "Ale", { rum });
    },
    "alchemy-board-upgrade-price": async () => {
      await travel("/Game/Overworld/OpenWorldAreas/TheMagesCollege_MainHall");
      await Bun.sleep(4000);
      check("assignment-board", {
        title: "Alchemy Class Assignments",
        achievement: "Alchemy_Class",
      });
      await Bun.sleep(3000);
      const { reproduced, upgraded } = check("alchemy-board", {});
      return verdict(reproduced, { upgraded });
    },
  },
  render: {
    "staff-point-blank-damage": () => {
      const values = {};
      for (const [path, usual] of [
        ["Staves/AcolyteGeomancerStaff", 20],
        ["Halberds/WalkingStick", 12],
        ["Staves/MoonstoneStaff", 35],
      ]) {
        const key = item(`Weapons/${path}`);
        const far = hit(key, { distances: [600, 600, 400] });
        check("staff-issues", { action: "prime" });
        check("staff-issues", { action: "target", distance: 130 });
        const near = check("staff-issues", {
          action: "attack",
          pauseOnHit: true,
          seconds: 3,
        });
        values[path] = {
          usual,
          far: far?.lost ?? null,
          near: drops(near.rows.map((row) => row.enemyHealth)),
        };
      }
      const all = Object.values(values);
      if (all.some(({ far, near }) => far === null || !near))
        return missed(values);
      return verdict(
        all.every(({ usual, far, near }) => far === usual && near >= 95),
        values,
      );
    },
    "weapon-tooltip-damage": async () => {
      lab("give", {
        items: [
          item("Crafting_Items/Bullet_Item"),
          item("Blastpowder"),
          item("Crafting_Items/Arrow_Item"),
        ],
        count: 200,
      });
      const values = {};
      for (const {
        key,
        name,
        type,
        damage,
        headshot,
      } of await notedWeapons()) {
        const ranged = ["Gun", "Pistol", "Bow"].includes(type);
        const staff = type === "Staff" && key.includes("/Staves/");
        const options = ranged
          ? {
              tool: "ranged",
              distances: [300, 200, 100],
              hold: type === "Bow" ? 1.2 : 0.08,
            }
          : {
              distances: staff || name === "Walking Stick" ? [600, 400] : melee,
              releaseOnly: type === "Halberd",
            };
        // A gun or bow lies in a slot of its own, so a melee weapon stays in hand and attacks instead of it.
        emptyHands();
        const result = hit(key, options);
        const lost = result?.lost ?? null;
        const pellets = /Blunderbus/.test(key) ? 12 : 1;
        values[name] = {
          damage,
          headshot,
          lost,
          agrees: lost !== null && explains(lost, damage, headshot, pellets),
        };
      }
      const all = Object.values(values);
      if (all.some(({ lost }) => lost === null)) return missed(values);
      return verdict(
        all.every(({ agrees }) => agrees),
        values,
      );
    },
    "rusty-crossbow-fires-nothing": () => {
      lab("give", { items: [item("Crafting_Items/Arrow_Item")], count: 40 });
      const shoot = (name) =>
        hit(item(`Weapons/Crossbows/${name}`), {
          tool: "ranged",
          distances: [300, 100, 600],
        })?.lost ?? null;
      const values = {
        control: shoot("Rusty_Crossbow"),
        affected: shoot("RustyCrossbow"),
      };
      return values.control === null
        ? missed(values)
        : verdict(values.affected === null, values);
    },
  },
};

const path = join(artifacts, "runtime/known-issues.json");
const results = (await Bun.file(path).exists())
  ? await Bun.file(path).json()
  : {};
const ids = only?.split(",");
for (const id of ids ?? [])
  if (!cases[mode][id]) throw new Error(`No ${mode} case for ${id}`);
let running;
for (const [id, repeat] of Object.entries(cases[mode])) {
  if (ids ? !ids.includes(id) : /reproduced/.test(results[id]?.verdict))
    continue;
  try {
    // Every case starts on a new save, because worn items, skills and stored tags of one change the next.
    if (mode === "render") {
      if (running && footprintGb(running) > RESTART_ABOVE_GB) call("quit");
      startRenderGame();
    } else startGame("headless", 5);
    running = call("status").session.pid;
    results[id] = { mode, at: new Date().toISOString(), ...(await repeat()) };
  } catch (error) {
    results[id] = {
      mode,
      at: new Date().toISOString(),
      verdict: "failed",
      values: String(error.stderr || error)
        .trim()
        .slice(0, 600),
    };
  }
  console.log(id, results[id].verdict, JSON.stringify(results[id].values));
  await Bun.write(path, `${JSON.stringify(results, null, 2)}\n`);
}
if (call("status").running) call("quit");
const known = await Bun.file(join(root, "issues/known-issues.json")).json();
const covered = new Set(Object.values(cases).flatMap(Object.keys));
console.log(
  "Without a case here:",
  (known.issues ?? known)
    .map((issue) => issue.id)
    .filter((id) => !covered.has(id))
    .join(", "),
);
