// What the sweeps share that visit many levels in one render game.
import { basename, join } from "node:path";
import { footprintGb } from "./memory-guard.mjs";
import { lab } from "./renders.mjs";

export const call = (...args) => JSON.parse(lab(...args));
export const check = (name, args) =>
  call(
    "eval",
    join(import.meta.dirname, "checks", `${name}.lua`),
    JSON.stringify(args),
  );

const RENDER_END_ABOVE_GB = 17;
let saves = 0;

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
  const { pid } = call("launch", mode);
  Bun.spawn(
    ["bun", join(import.meta.dirname, "memory-guard.mjs"), pid, endAboveGb].map(
      String,
    ),
    { stdout: "inherit", stderr: "inherit" },
    // The guard ends with the game. It must not keep a finished script waiting for that.
  ).unref();
  lab("new-save", `sweep${Date.now().toString(36).slice(-6)}${saves++}`);
  lab("close-tutorials");
}

export const startRenderGame = () => startGame("render", RENDER_END_ABOVE_GB);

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
