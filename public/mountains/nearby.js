// The nature scan, hiker and summit prompts use the same catalogue.
// Keep catalogue order when a query crosses cells (ties and mesh order).
import { PEAKS } from './peaks.js';

const cells = new Map();
const cell = n => Math.floor(n / 4096);
const key = (i, j) => i * 4096 + j;
for (const p of PEAKS) {
  const k = key(cell(p.x), cell(p.z));
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(p);
}

export function peaksNear(x, z, radius) {
  const list = [];
  const inside = p => Math.abs(p.x - x) < radius && Math.abs(p.z - z) < radius;
  // A national overview or an invalid coordinate must never start a
  // large cell traversal. Preserve the original comparison in that case.
  if (!(radius > 0)) return list;
  if (radius > 8192 || !(Math.abs(x) < 1e7 && Math.abs(z) < 1e7)) {
    return PEAKS.filter(inside);
  }
  const x0 = cell(x - radius), x1 = cell(x + radius);
  const z0 = cell(z - radius), z1 = cell(z + radius);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const group = cells.get(key(i, j));
    if (group) for (const p of group) if (inside(p)) list.push(p);
  }
  if (list.length > 1) list.sort((a, b) => a.i - b.i);
  return list;
}
