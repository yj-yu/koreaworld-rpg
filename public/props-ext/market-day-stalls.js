// The stalls of market days (오일장), night markets (야시장) and festivals, in the shapes of all street stalls (stall-models.js) and in
//   the same two meshes (stall-field.js). journey/city-discovery.js decides when and where they stand and calls standUp.
//   What each stall sells is an estimate. Night markets sell mostly food; market days also socks, hats and accessories.
import { stallField } from './stall-field.js';
import { FORMS, design } from './stall-models.js';
import { inSeason } from './winter-stalls.js';
import { kstMD } from './winter-festa.js';

const { abs, atan2, cos, min, max, sin } = Math;
const LANE_GAP = 2.75;
export const SELLS_AT = {
  'market-day': ['socks', 'tteok', 'hats', 'hotteok', 'socks', 'sundae', 'gear', 'bung', 'hats', 'chicken'],
  'night-market': ['tteok', 'tako', 'chicken', 'potato', 'sundae', 'fruit', 'hotteok', 'chicken', 'egg', 'tteok'],
  festival: ['potato', 'chicken', 'tteok', 'gear', 'fruit', 'tako', 'hotteok', 'hats', 'sundae', 'egg'],
};
/** what stands there once the season of hot snacks is over */
const SUMMER = { bung: 'fruit', hotteok: 'potato', egg: 'tako' };
/** spots [x, z, ...] along a road { x, z, dx, dz } -> rows of the field. Every stall faces the road; in a lane, where they stand on its
 *  middle line, they show one side and leave the other to the sellers */
export function rowsOf(key, spots, road, ground = () => 0, winter = true) {
  const nx = -road.dz, nz = road.dx, sells = SELLS_AT[key];
  // a lane market stands close together: the same stretch, filled at LANE_GAP
  if (spots.every(([x, z]) => abs((x - road.x) * nx + (z - road.z) * nz) < .5)) {
    const s = spots.map(([x, z]) => (x - road.x) * road.dx + (z - road.z) * road.dz), a = min(...s), b = max(...s), n = Math.floor((b - a) / LANE_GAP) + 1;
    spots = Array.from({ length: n }, (_, i) => { const k = (a + b) / 2 + (i - (n - 1) / 2) * LANE_GAP; return [road.x + road.dx * k, road.z + road.dz * k]; });
  }
  return spots.map(([x, z], i) => {
    const off = (x - road.x) * nx + (z - road.z) * nz, k = off < -.5 ? -1 : 1, s = sells[i % sells.length], sell = winter ? s : SUMMER[s] || s, seed = Math.round(x * 7 + z * 3) + i | 0;
    const o = design(sell, seed), yaw = atan2(nx * k, nz * k); // customers on the side of local -z
    return { x, y: ground(x, z) - .02, z, yaw, o, solid: solidOf(x, z, yaw, o.form, ground(x, z)), road: abs(off) < (road.w || 6) / 2 };
  });
}
/** the solid of a stall as the player's collider wants it (street-kiosks.js) */
function solidOf(x, z, yaw, form, y) {
  const [l, d, h] = FORMS[form], c = cos(yaw), s = sin(yaw), pts = new Float32Array(8);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { const a = u * l / 2, b = v * d / 2; pts[i * 2] = x + a * c + b * s; pts[i * 2 + 1] = z - a * s + b * c; });
  const X = [pts[0], pts[2], pts[4], pts[6]], Z = [pts[1], pts[3], pts[5], pts[7]];
  return { pts, x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top: y + h, stall: 1 };
}
/** puts the stalls up and answers with what takes them away again */
export function standUp(g, key, spots, road, now = Date.now()) {
  const field = stallField({ THREE: g.THREE }, g.scene);
  field.set(key, rowsOf(key, spots, road, (x, z) => g.heightAt?.(x, z) ?? 0, inSeason(kstMD(now))));
  return () => { field.set(key); field.release(); };
}
