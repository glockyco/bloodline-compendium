// Usage: bun tools/runtime/memory-guard.mjs <pid> <limit in GB>
// Ends the lab game when its footprint passes the limit or the system stays short of memory for a minute, and stops
// when the game does. A sweep runs it beside itself,
// because its own calls to the lab block, so a single place could otherwise fill the memory unnoticed.
export function footprintGb(pid) {
  const text = Bun.spawnSync(["footprint", String(pid)]).stdout.toString();
  const [, size, unit] = text.match(/Footprint: ([\d.]+) (KB|MB|GB)/) ?? [];
  return size
    ? Number(size) / { KB: 1024 ** 2, MB: 1024, GB: 1 }[unit]
    : undefined;
}

if (import.meta.main) {
  const CHECK_MS = 5000;
  const PRESSURE_CHECKS = 12;
  let pressured = 0;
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
    // 1 is normal, 2 a warning and 4 critical.
    const level = Number(
      Bun.spawnSync([
        "sysctl",
        "-n",
        "kern.memorystatus_vm_pressure_level",
      ]).stdout.toString(),
    );
    pressured = level > 1 ? pressured + 1 : 0;
    if (pressured >= PRESSURE_CHECKS) {
      process.kill(pid, "SIGKILL");
      console.error("Ended the game after a minute of memory pressure.");
      break;
    }
    await Bun.sleep(CHECK_MS);
  }
}
