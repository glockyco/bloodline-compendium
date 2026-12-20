// Project a world point onto an uncropped scene-camera frame (zero roll,
// horizontal FOV). Preserve off-frame points as null, never clamp a pin
// to the wrong building. Occlusion still requires visual review.
export function projectMarker(
  { location: { X, Y, Z }, pitch, yaw, fov },
  [x, y, z],
  aspect,
) {
  if (
    ![X, Y, Z, pitch, yaw, fov, x, y, z, aspect].every(Number.isFinite) ||
    aspect <= 0 ||
    fov <= 0 ||
    fov >= 180
  )
    throw new RangeError("Invalid scene projection");
  const rad = Math.PI / 180;
  const horizontal =
    (x - X) * Math.cos(yaw * rad) + (y - Y) * Math.sin(yaw * rad);
  const right = (y - Y) * Math.cos(yaw * rad) - (x - X) * Math.sin(yaw * rad);
  const depth =
    horizontal * Math.cos(pitch * rad) + (z - Z) * Math.sin(pitch * rad);
  if (depth <= 0) return null;
  const up =
    (z - Z) * Math.cos(pitch * rad) - horizontal * Math.sin(pitch * rad);
  const scale = 50 / (Math.tan((fov * rad) / 2) * depth);
  const left = 50 + right * scale,
    top = 50 - up * scale * aspect;
  return left < 0 || left > 100 || top < 0 || top > 100 ? null : { left, top };
}
