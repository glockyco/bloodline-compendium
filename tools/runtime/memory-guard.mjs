// Usage: bun tools/runtime/memory-guard.mjs <pid> <limit in GB>
// Ends the lab game when its footprint passes the limit, when the system has too little free memory or when the
// battery runs low. It stops when the game does. A sweep runs it beside
// itself, because its own calls to the lab block, so a single place could otherwise fill the memory unnoticed.
import { fileURLToPath } from "node:url";

/** The limits for a game that renders, which takes about 13 GB from the start, and for a headless one. */
export const GUARD_GB = { render: 17, headless: 5 };

/** A sweep that renders starts a new game between two steps when the game has grown past this. */
export const RESTART_ABOVE_GB = 15;

/** Guards a game that has just started. The guard ends with the game and does not keep a finished script waiting. */
export function guardGame(pid, limitGb) {
  Bun.spawn(["bun", fileURLToPath(import.meta.url), pid, limitGb].map(String), {
    stdout: "inherit",
    stderr: "inherit",
  }).unref();
}

export function footprintGb(pid) {
  const text = Bun.spawnSync(["footprint", String(pid)]).stdout.toString();
  const [, size, unit] = text.match(/Footprint: ([\d.]+) (KB|MB|GB)/) ?? [];
  return size
    ? Number(size) / { KB: 1024 ** 2, MB: 1024, GB: 1 }[unit]
    : undefined;
}

/** How much of the system's memory is free, in percent. */
export function freePercent() {
  const text = Bun.spawnSync(["memory_pressure", "-Q"]).stdout.toString();
  return Number(text.match(/free percentage: (\d+)%/)?.[1] ?? 100);
}

if (import.meta.main) {
  const CHECK_MS = 1000;
  // The pressure level is 2 for most of a rendering run although memory is left, so only the critical level counts.
  const CRITICAL_PRESSURE = 4;
  const LOW_FREE_PERCENT = 25;
  const LOW_BATTERY_PERCENT = 25;
  const [pid, limit] = process.argv.slice(2).map(Number);
  if (!pid || !limit)
    throw new Error("Name the process and limit: memory-guard.mjs <pid> <GB>");
  for (;;) {
    const size = footprintGb(pid);
    if (size === undefined) break;
    if (size > limit) {
      process.kill(pid, "SIGKILL");
      console.error(
        `Ended the game at ${size.toFixed(1)} GB, above the limit of ${limit} GB.`,
      );
      break;
    }
    const battery = Bun.spawnSync(["pmset", "-g", "batt"]).stdout.toString();
    const charge = Number(battery.match(/(\d+)%/)?.[1] ?? 100);
    if (battery.includes("Battery Power") && charge < LOW_BATTERY_PERCENT) {
      process.kill(pid, "SIGKILL");
      console.error(`Ended the game at ${charge}% battery charge.`);
      break;
    }
    const level = Number(
      Bun.spawnSync([
        "sysctl",
        "-n",
        "kern.memorystatus_vm_pressure_level",
      ]).stdout.toString(),
    );
    const free = freePercent();
    if (free < LOW_FREE_PERCENT || level >= CRITICAL_PRESSURE) {
      process.kill(pid, "SIGKILL");
      console.error(
        `Ended the game at ${free}% free memory and pressure level ${level}.`,
      );
      break;
    }
    await Bun.sleep(CHECK_MS);
  }
}
