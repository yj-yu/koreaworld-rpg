// The shape of one roundabout as the road tiles need it.
const { PI, cos, sin, ceil, max, round, hypot } = Math;
export const middle = r => (r.inner + r.outer) / 2;
export const width = r => round((r.outer - r.inner) * 10) / 10;
const dm = v => round(v * 10) / 10; // the grid of the chunk format

// One closed line along the middle of the circulating lane, anticlockwise seen from above (traffic keeps right). z runs south, so
// the angle falls. The chords stay within 5 cm of the circle.
export function ringLine(r) {
  const R = middle(r), n = max(16, ceil(PI / Math.acos(1 - .05 / R))), pts = [];
  for (let i = 0; i < n; i++) { const a = r.start - i * 2 * PI / n; pts.push(dm(r.x + R * cos(a)), dm(r.z + R * sin(a))); }
  pts.push(pts[0], pts[1]);
  return pts;
}

// The radius of a closed one-way line that runs round one point, else 0. The road rules of the chunk worker know a drawn
// roundabout by the same test (chunk-worker.js tryRbt).
export function ringRadius(p, from = 0) {
  const n = (p.length - from) / 2;
  if (n < 7 || hypot(p[from] - p[p.length - 2], p[from + 1] - p[p.length - 1]) > .3) return 0;
  let x = 0, z = 0, lo = Infinity, hi = 0, sum = 0;
  for (let i = from; i < p.length - 2; i += 2) { x += p[i]; z += p[i + 1]; }
  x /= n - 1; z /= n - 1;
  for (let i = from; i < p.length - 2; i += 2) { const d = hypot(p[i] - x, p[i + 1] - z); if (d < lo) lo = d; if (d > hi) hi = d; sum += d; }
  const R = sum / (n - 1);
  return R >= 5 && R <= 80 && lo > .85 * hi ? R : 0;
}
