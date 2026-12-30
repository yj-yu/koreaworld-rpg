// Where a jetty or an outlet leaves the land: from a hint in the plan, the nearest open water in any direction that stays water for the whole length.
import { WATER, BUILT, WAY, TAKEN } from '../industry/map.mjs';
const { sin, cos, PI } = Math,
  RAYS = 48;
/** { d, x, z, yaw } of the middle of a piece of length l whose foot stands on the shore and whose +z runs out to sea, or null. broad: width at the far end; out: share of l that lies over water */
function from(M, hx, hz, l, broad, out = 0.94, far = 420) {
  let best = null;
  for (let i = 0; i < RAYS; i++) {
    const yaw = (i / RAYS) * 2 * PI,
      s = sin(yaw),
      c = cos(yaw);
    for (let d = 0; d < far; d += 6) {
      const at = (u, v) => M.at(hx + s * (d + v) + c * u, hz + c * (d + v) - s * u);
      if (at(0, 0) & WATER || !(at(0, 6) & WATER)) continue; // the last cell of land
      let ok = [0.02, 0.06, 0.1, 0.25].every(v => !(at(0, -v * l) & WATER)); // firm ground behind, not a rock in the sea
      for (let v = 12; ok && v <= l * out; v += 8) for (const u of [-0.5, 0, 0.5]) ok &&= !!(at(u * broad * (v > l * 0.7 ? 1 : 0.15), v) & WATER) && !(at(u * broad * 0.15, v) & (BUILT | WAY | TAKEN));
      if (ok && (!best || d < best.d)) best = { d, x: hx + s * (d + l * (out - 0.5)), z: hz + c * (d + l * (out - 0.5)), yaw };
      break;
    }
  }
  return best;
}
/** The same, asked from the hint and, if the shore there is too crooked, from a ring of places round it */
export function seaward(M, x, z, ...rest) {
  for (const r of [0, 120, 240, 360])
    for (let i = 0, n = r ? 12 : 1; i < n; i++) {
      const a = (i / n) * 2 * PI,
        q = from(M, x + sin(a) * r, z + cos(a) * r, ...rest);
      if (q) return q;
    }
  return null;
}
