// Makes a rectangle smaller until nothing of the game stands on it
import { gridOver } from '../clear.mjs';
import { placer } from '../shapes.mjs';
import { local } from './overlap.mjs';

const STEP = 3;

/** Corners of buildings inside a rectangle, in its own metres */
const cornersIn = (r, near) => (near.corners || []).map(([x, z]) => local(r, x, z)).filter(([u, v]) => Math.abs(u) < r.long / 2 && Math.abs(v) < r.wide / 2);

export const isOpen = (r, near, step = STEP) => {
  const at = placer(r);
  for (const [u, v] of gridOver(r, step)) if (near.blocked(...at(u, v))) return false;
  return !cornersIn(r, near).length;
};

/** The rectangle without what is blocked at its edges, or null if more than a share of it would go. Always cuts the side that costs least */
export function trim(r, near, most = .3) {
  const at = placer(r);
  let [u0, u1, v0, v1] = [-r.long / 2, r.long / 2, -r.wide / 2, r.wide / 2];
  let bad = [...[...gridOver(r, STEP)].filter(([u, v]) => near.blocked(...at(u, v))), ...cornersIn(r, near)];
  if (!bad.length) return r;
  while (bad.length) {
    const cuts = [
      [(Math.max(...bad.filter(p => p[0] < (u0 + u1) / 2).map(p => p[0]), -Infinity) - u0) / (u1 - u0), 0],
      [(u1 - Math.min(...bad.filter(p => p[0] >= (u0 + u1) / 2).map(p => p[0]), Infinity)) / (u1 - u0), 1],
      [(Math.max(...bad.filter(p => p[1] < (v0 + v1) / 2).map(p => p[1]), -Infinity) - v0) / (v1 - v0), 2],
      [(v1 - Math.min(...bad.filter(p => p[1] >= (v0 + v1) / 2).map(p => p[1]), Infinity)) / (v1 - v0), 3],
    ].filter(c => c[0] >= 0).sort((a, b) => a[0] - b[0]);
    // the line that takes only the outermost blocked points of the cheapest side first
    const side = cuts[0][1];
    const k = side < 2 ? 0 : 1;
    const edge = (side % 2 ? Math.max : Math.min)(...bad.map(p => p[k]));
    const cut = edge + (side % 2 ? -1.5 : 1.5);
    if (side === 0) u0 = cut;
    else if (side === 1) u1 = cut;
    else if (side === 2) v0 = cut;
    else v1 = cut;
    if ((u1 - u0) * (v1 - v0) < (1 - most) * r.long * r.wide || u1 - u0 < 4 || v1 - v0 < 4) return null;
    bad = bad.filter(([u, v]) => u >= u0 && u <= u1 && v >= v0 && v <= v1);
  }
  const [x, z] = at((u0 + u1) / 2, (v0 + v1) / 2);
  const out = { ...r, x, z, long: u1 - u0, wide: v1 - v0 };
  return isOpen(out, near) ? out : trim({ ...out, long: out.long - 1, wide: out.wide - 1 }, near, most / 2);
}
