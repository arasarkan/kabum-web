// Pure geometry, kept apart so tests can load it without a browser.
/** Was this finger path a fair circle: closed, round and not tiny? */
export function isRound(points, size) {
  if (points.length < 12) return false;
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const radii = points.map((p) => Math.hypot(p.x - cx, p.y - cy));
  const mean = radii.reduce((s, r) => s + r, 0) / radii.length;
  const spread = Math.sqrt(radii.reduce((s, r) => s + (r - mean) ** 2, 0) / radii.length) / mean;
  let turn = 0;
  for (let i = 1; i < points.length; i++) {
    const a = Math.atan2(points[i - 1].y - cy, points[i - 1].x - cx), b = Math.atan2(points[i].y - cy, points[i].x - cx);
    turn += ((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  }
  return mean > size * 0.18 && spread < 0.2 && Math.abs(turn) > Math.PI * 1.8;
}
