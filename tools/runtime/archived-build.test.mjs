import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyArchivedBuild } from "./archived-build.mjs";

const manifest = `"AppState" {
 "appid" "42" "StateFlags" "4" "buildid" "23"
 "InstalledDepots" {
 "22" { "manifest" "9100000000000000001" "size" "15" }
 "10" { "manifest" "44" }
 }
 "SharedDepots" { "99" "98" }
}`;
const records = {
  appId: 42,
  buildId: 23,
  depots: [
    { depotId: 10, manifestId: "44" },
    { depotId: 22, manifestId: "9100000000000000001" },
  ],
};
test("a prepared copy can be checked against the exact records regardless of depot order", () => {
  verifyArchivedBuild(manifest, records, 42, "23");
});
test("reject a different installation, incomplete update or missing or mismatched depot", () => {
  for (const saved of [
    manifest.replace("42", "41"),
    manifest.replace("23", "21"),
    manifest.replace('"4"', '"6"'),
    manifest.replace("00001", "00002"),
    manifest.replace('"10"', '"22"'),
    manifest.replace('"10" { "manifest" "44" }', ""),
  ])
    assert.throws(
      () => verifyArchivedBuild(saved, records, 42, "23"),
      /does not match/,
    );
  assert.throws(() =>
    verifyArchivedBuild(manifest, { ...records, buildId: 24 }, 42, "23"),
  );
});
