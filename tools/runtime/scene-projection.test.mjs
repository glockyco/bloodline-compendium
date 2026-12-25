import { test } from "node:test";
import assert from "node:assert/strict";
import { projectMarker } from "./scene-projection.mjs";
const camera = { location: { X: 1, Y: 2, Z: 3 }, pitch: 0, yaw: 0, fov: 90 };
test("frame coordinates account for origin, horizontal FOV and image aspect", () => {
  const p = projectMarker(camera, [11, 7, 5], 2);
  assert.ok(Math.abs(p.left - 75) < 1e-8 && Math.abs(p.top - 30) < 1e-8);
});
test("an overhead view can rotate without mirroring the village", () => {
  const top = { ...camera, pitch: -90, yaw: 90 };
  const point = projectMarker(top, [3, 6, -7], 1);
  assert.ok(
    Math.abs(point.left - 40) < 1e-8 && Math.abs(point.top - 30) < 1e-8,
  );
});
test("reject invalid lenses and omit points beyond the crop or behind the camera", () => {
  assert.throws(
    () => projectMarker({ ...camera, fov: 180 }, [2, 3, 4], 1),
    RangeError,
  );
  for (const p of [
    [0, 2, 3],
    [1, 2, 3],
    [2, 4, 3],
    [3, 2, 5],
  ])
    assert.equal(projectMarker(camera, p, 2), null);
});
