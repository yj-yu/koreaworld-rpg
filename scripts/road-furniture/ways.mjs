// The regional streets of the game (public/korea/r_*.bin) in the shape the runtime queries give them.
import { cellOf } from '../lib/korea-cells.mjs';

const cells = new Map();
function cell(tx, tz) {
  const k = tx + ',' + tz;
  if (!cells.has(k)) {
    if (cells.size > 4000) cells.delete(cells.keys().next().value);
    cells.set(k, cellOf(tx, tz).r.map(([hw, P, c, bridge]) => ({ c, w: hw * 2, bridge, pts: Array.from({ length: P.length / 2 }, (_, i) => [P[i * 2], P[i * 2 + 1]]) })));
  }
  return cells.get(k);
}
// 45 m is the widest look of the renderers (stop-signs.js)
export function waysNear(x, z, r = 45) {
  const c = v => Math.floor(v / 500), out = [];
  for (let i = c(x - r); i <= c(x + r); i++) for (let j = c(z - r); j <= c(z + r); j++) out.push(...cell(i, j));
  return out;
}
