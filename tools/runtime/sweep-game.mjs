// What the sweeps share that visit many levels in one render game.
import { basename, join } from "node:path";
import {
  footprintGb,
  freePercent,
  GUARD_GB,
  guardGame,
} from "./memory-guard.mjs";
import { lab } from "./renders.mjs";

export const call = (...args) => JSON.parse(lab(...args));
export const check = (name, args) =>
  call(
    "eval",
    join(import.meta.dirname, "checks", `${name}.lua`),
    JSON.stringify(args),
  );

let saves = 0;

/** A render game takes about a third of the memory, so other work needs this much free before it starts. */
const RENDER_START_FREE_PERCENT = 50;

/**
 * Starts the game on a new save, after ending one that runs. A guard ends it when it uses more than endAboveGb. Render
 * mode takes about 13 GB from the start, 10 of them graphics memory, and gains about 2 GB over six levels, so a sweep
 * starts it again after every few. Headless mode stays below 5 GB.
 */
export function startGame(mode, endAboveGb) {
  const { running, session } = call("status");
  if (running) {
    lab("quit");
    // Two games at once would not fit in memory.
    while (footprintGb(session.pid) !== undefined) Bun.sleepSync(500);
  }
  if (mode === "render")
    for (let told = false; freePercent() < RENDER_START_FREE_PERCENT;) {
      if (!told)
        console.log(
          `Waiting for ${RENDER_START_FREE_PERCENT}% free memory, now ${freePercent()}%.`,
        );
      told = true;
      Bun.sleepSync(5000);
    }
  const { pid } = call("launch", mode);
  guardGame(pid, endAboveGb);
  lab("new-save", `sweep${Date.now().toString(36).slice(-6)}${saves++}`);
  lab("close-tutorials");
}

export const startRenderGame = () => startGame("render", GUARD_GB.render);

export async function travel(level) {
  check("placed-pickups", { open: level });
  const world = `World ${level}.${basename(level)}`;
  for (let attempt = 0; attempt < 60; attempt++) {
    await Bun.sleep(attempt ? 500 : 1800);
    const probe = call("probe");
    if (probe.world === world && probe.pawn) return;
  }
  throw new Error(`Did not enter ${level} with a live pawn`);
}
