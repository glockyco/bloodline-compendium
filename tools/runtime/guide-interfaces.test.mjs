import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { verifyFrame, stageFor } from "./guide-interfaces.mjs";

test("interface shots require a unique kept UI frame and the reviewed bytes", () => {
  const bytes = Buffer.from("invented fixture");
  const file = "/test/example.png";
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const capture = { command: "capture-screen", args: { ui: true }, ok: true };
  const keep = { command: "keep", file, sha256 };
  const log = [capture, keep];
  verifyFrame(log, file, bytes, sha256);
  for (const invalid of [
    [],
    [...log, ...log],
    [{ ...capture, ok: false }, keep],
    [{ ...capture, args: { ui: false } }, keep],
    [capture, { ...keep, sha256: "other" }],
    [capture, {}, keep],
  ]) {
    assert.throws(
      () => verifyFrame(invalid, file, bytes, sha256),
      /reviewed UI/,
    );
  }
  assert.throws(
    () => verifyFrame(log, file, Buffer.from("different"), sha256),
    /reviewed UI/,
  );
  assert.throws(
    () => verifyFrame(log, file, bytes, "another selection"),
    /reviewed UI/,
  );
});
test("a later station belongs to its own stage and optional sections must exist", () => {
  const quest = {
    entity: { key: "start" },
    stops: [{ slug: "later", stageKey: "next" }],
  };
  assert.equal(stageFor(quest, "task"), "start");
  assert.equal(stageFor(quest, "later"), "next");
  assert.equal(stageFor(quest, "finish"), "next");
  assert.equal(stageFor({ ...quest, autoCompletes: true }, "finish"), null);
  assert.equal(stageFor({ ...quest, stops: [] }, "finish"), "start");
  for (const step of ["board", "approach", "missing"])
    assert.equal(stageFor(quest, step), null);
  assert.equal(stageFor({ ...quest, approach: {} }, "approach"), "start");
  assert.equal(
    stageFor({ ...quest, board: { subject: "Magic" } }, "board"),
    "Magic",
  );
});
