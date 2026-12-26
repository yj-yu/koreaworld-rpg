// Which buildings are nurseries (nurseries-data.js), for nurseries.js and for the modules that would hang or put their own things there:
//   gates (house-gates.js), entrances (civic-fronts.js), garden walls (props/civic-props.js), pipes and units (alley-life.js, wall-signs.js), pots and bags (house-goods.js).
import { NURSERIES } from './nurseries-data.js';
const C = 100, cells = new Map(), key = (i, j) => i * 4099 + j;
for (const r of NURSERIES) { const k = key(Math.floor(r[0] / C), Math.floor(r[1] / C)); if (cells.has(k)) cells.get(k).push(r); else cells.set(k, [r]); }
// Rows whose front lies within r m of the point
export function nurseriesNear(x, z, r) {
  const out = [];
  for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++)
    for (const q of cells.get(key(i, j)) || []) if (Math.hypot(q[0] - x, q[1] - z) < r) out.push(q);
  return out;
}
// A point .6 m behind the front, in the building
export const behind = ([x, z, ux, uz]) => [x - uz * .6, z + ux * .6];
const inside = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const zi = P[i * 2 + 1], zj = P[j * 2 + 1]; if (zi > z !== zj > z && x < (P[j * 2] - P[i * 2]) * (z - zi) / (zj - zi) + P[i * 2]) c = !c; } return c; };
// The row of a building of the collision list, or undefined
export function nurseryOf(b) {
  const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
  for (const q of nurseriesNear(x, z, Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 2)) if (inside(...behind(q), b.pts)) return q;
}
// Is the point on the front or in the yard, or less than m from it?
export const onNursery = (x, z, m = 0) => nurseriesNear(x, z, 16 + m).some(([a, b, ux, uz, W, D]) => {
  const s = (x - a) * ux + (z - b) * uz, d = (x - a) * uz - (z - b) * ux;
  return Math.abs(s) < W / 2 + m && d > -.6 - m && d < (D || 1.4) + m;
});
globalThis.__koopNursery = onNursery; // for app-ext/rooftops.js, which imports nothing (baked awnings, canopies and stair entries)
