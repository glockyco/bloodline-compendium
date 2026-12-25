// The lab stores a Steam manifest when it clones an installation. A build number
// alone cannot identify which depots went into the extracted catalog.
export function verifyArchivedBuild(saved, records, appId, buildId) {
  const field = (key) => new RegExp(`"${key}"\\s+"([^"]*)"`).exec(saved)?.[1];
  const installed =
    saved.match(/"InstalledDepots"\s*\{((?:[^{}]|\{[^{}]*\})*)\}/)?.[1] ?? "";
  const depots = [
    ...installed.matchAll(/"(\d+)"\s*\{[^{}]*"manifest"\s*"(\d+)"/g),
  ].map(([, id, manifest]) => [id, manifest]);
  const byId = new Map(depots);
  if (
    field("appid") !== String(appId) ||
    field("StateFlags") !== "4" ||
    field("buildid") !== buildId ||
    records.appId !== appId ||
    String(records.buildId) !== buildId ||
    !depots.length ||
    byId.size !== depots.length ||
    records.depots.length !== depots.length ||
    new Set(records.depots.map(({ depotId }) => String(depotId))).size !==
      byId.size ||
    !records.depots.every(
      ({ depotId, manifestId }) =>
        typeof manifestId === "string" &&
        byId.get(String(depotId)) === manifestId,
    )
  )
    throw new Error(
      "Lab manifest does not match the extracted build and depots.",
    );
}
