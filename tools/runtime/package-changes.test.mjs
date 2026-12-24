import assert from "node:assert/strict";
import { test } from "node:test";
import { sceneryChanges, unchangedPackages } from "./package-changes.mjs";

const before = [
  { path: "/Game/Wolf", hash: "a", imports: [1, 3] },
  { path: "/Game/Fur", hash: "b", imports: [2] },
  { path: "/Game/FurTexture", hash: "c", imports: [1] },
  { path: "/Game/Player", hash: "d", imports: [] },
  { path: "/Game/Forest", hash: "e", imports: [1, 0] },
];
const blueprint = (path) => ["/Game/Wolf", "/Game/Player"].includes(path);
const update = (changes) =>
  before.map((entry) => ({ ...entry, ...changes[entry.path] }));

test("a texture deep below a subject changes it, a Blueprint it loads does not", () => {
  const texture = update({ "/Game/FurTexture": { hash: "new" } });
  assert.equal(
    unchangedPackages(before, texture, blueprint)("/Game/Wolf"),
    false,
  );
  const player = update({ "/Game/Player": { hash: "new" } });
  assert.equal(
    unchangedPackages(before, player, blueprint)("/Game/Wolf"),
    true,
  );
});

test("a package that is new or gone counts as changed", () => {
  assert.equal(
    unchangedPackages(before.slice(1), before, blueprint)("/Game/Wolf"),
    false,
  );
  assert.equal(
    unchangedPackages(before, before, blueprint)("/Game/Gone"),
    false,
  );
});

test("a level keeps its scenery when only its own file changed", () => {
  const names = update({ "/Game/Forest": { hash: "new" } });
  assert.deepEqual(
    sceneryChanges(before, names, blueprint)("/Game/Forest"),
    [],
  );
  const passerBy = [
    ...update({ "/Game/Forest": { hash: "new", imports: [1, 0, 5] } }),
    { path: "/Game/ModularCharacters/Hair_21", hash: "g", imports: [] },
  ];
  assert.deepEqual(
    sceneryChanges(before, passerBy, blueprint)("/Game/Forest"),
    [],
  );
  const added = [
    ...update({ "/Game/Forest": { hash: "new", imports: [1, 0, 5] } }),
    { path: "/Game/Tent", hash: "f", imports: [] },
  ];
  assert.deepEqual(sceneryChanges(before, added, blueprint)("/Game/Forest"), [
    "/Game/Tent",
  ]);
});
