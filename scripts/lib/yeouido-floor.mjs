// The 50 m squares where the surveyed floor of the Yeouido park lies (public/hanriver/yeouido-grid.js). It is drawn a few
// centimetres above the 1 m ground and brings its own cycle paths and pavement, so no path is added or graded under it.
import cells from '../../public/hanriver/yeouido-grid-data.js';
const floor = new Set(cells.map(([i, j]) => i + ',' + j));
export const onYeouidoFloor = (x, z) => floor.has(Math.floor(x / 50) + ',' + Math.floor(z / 50));
/** Pieces of a line [x, z, ...] outside the floor, cut to STEP metres at its edge. */
export function offYeouidoFloor(p, STEP = 2) {
  const on = (x, z) => onYeouidoFloor(x, z); let any = false; const out = []; let part = [];
  const add = (x, z) => { if (on(x, z)) { any = true; if (part.length > 2) out.push(part); part = []; } else part.push(x, z); };
  add(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
    for (let k = 1; k <= n; k++) add(p[i - 2] + dx * k / n, p[i - 1] + dz * k / n);
  }
  if (part.length > 2) out.push(part);
  return any ? out : [p];
}
