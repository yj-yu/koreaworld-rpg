// The detailed model of the large cruise ship, for graphics settings above low and only near the ship: the normal shapes of ./cruise-hull.js at their
// finest level, and what makes a balcony or a promenade look lived in: posts of the glass fronts, chairs and tables, lamps, life buoys, deck lights.
// These small things come as two kits, one for each side of the ship, so that only the side you can see is drawn. Furniture and its places are estimates.
import { kit, poly, block, tube, lathe, ring, PAINT, DECK, STEEL, LAMP } from './boat-geometry.js';
import { Y, STEP, CABINS, CORES, HL, BLOCK, HOUSE, PITCH, OPEN, TOP, halfAt } from './cruise-plan.js';
import { cruiseHull } from './cruise-hull.js';
import { beam } from './cruise-fittings.js';
const { abs, sin, floor, min, max } = Math;
const W = [0.93, 0.94, 0.95], SOFT = [0.8, 0.83, 0.86], GR = [0.45, 0.48, 0.5], K = [0.05, 0.055, 0.065], TEAK = [0.36, 0.235, 0.14], RED = [0.75, 0.07, 0.05], WARM = [1, 0.95, 0.85], ORANGE = [0.92, 0.27, 0.06];
const CLOTH = [[0.1, 0.25, 0.5], [0.85, 0.84, 0.8], [0.12, 0.42, 0.45], [0.75, 0.3, 0.12], [0.8, 0.68, 0.3]];
const rnd = n => { const v = sin(n * 91.7 + 4.1) * 43758.5453; return v - floor(v); };

/** wicker chair with its back to `d` along the ship */
function chair(G, x, y, z, d, col) {
  block(G, x, y + 0.34, z, 0.5, 0.09, 0.5, col, DECK); const a = z - d * 0.25, b = z - d * 0.36; for (const e of [0, 1]) poly(G, [[x - 0.25, y + 0.42, a - d * 0.05 * e], [x + 0.25, y + 0.42, a - d * 0.05 * e], [x + 0.25, y + 0.92, b - d * 0.05 * e], [x - 0.25, y + 0.92, b - d * 0.05 * e]], col, DECK, [0, 0.1, e ? -d : d]);
  for (const i of [-0.22, 0.22]) { block(G, x + i, y, z + d * 0.2, 0.04, 0.6, 0.04, GR, STEEL); block(G, x + i, y, z - d * 0.2, 0.04, 0.6, 0.04, GR, STEEL); block(G, x + i, y + 0.58, z, 0.06, 0.04, 0.46, col, DECK); }
}
function balconies(G, s) {
  const n = (BLOCK.z1 - BLOCK.z0) / PITCH, X = s * (BLOCK.hw - 0.05), I = s * BLOCK.wall, rm = s * (BLOCK.wall + 0.75);
  CABINS.forEach((d, k) => {
    const y = Y[d];
    for (let i = 0; i < n; i++) {
      const z = BLOCK.z0 + (i + 0.5) * PITCH, h = rnd(i + 101 * k + (s > 0 ? 0 : 5000)), own = OPEN.some(([t, c]) => t === s && abs(c - z) < 0.5);
      for (const e of [-1.05, 0.02, 1.05]) block(G, X, y, z + e, 0.05, 1.08, 0.05, GR, STEEL); // posts of the glass front
      block(G, s * (BLOCK.wall + 0.85), y + 2.49, z, 0.22, 0.06, 0.22, WARM, LAMP); block(G, I + s * 0.05, y + 1.5, z + 1.28, 0.1, 0.22, 0.12, WARM, [0.3, 0.5]); block(G, I + s * 0.07, y + 0.95, z - 0.02, 0.05, 0.3, 0.05, SOFT, STEEL);
      if (own) continue; // the cabins you can enter have their own furniture
      const col = CLOTH[k % 2 ? 0 : 2].map(v => v * 0.6 + 0.12);
      if (h < 0.78) { chair(G, rm, y, z - 0.95, 1, col); chair(G, rm, y, z + 0.95, -1, col); lathe(G, [rm + s * 0.05, y, z], [[0.16, 0], [0.03, 0.03], [0.03, 0.5], [0.24, 0.51], [0.24, 0.54]], W, PAINT, { n: 6 }); }
      else { block(G, rm, y + 0.26, z - 0.2, 0.58, 0.08, 1.3, TEAK, DECK); poly(G, [[rm - 0.29, y + 0.34, z + 0.45], [rm + 0.29, y + 0.34, z + 0.45], [rm + 0.29, y + 0.78, z + 0.95], [rm - 0.29, y + 0.78, z + 0.95]], TEAK, DECK, [0, 1, -1]); poly(G, [[rm - 0.29, y + 0.32, z + 0.47], [rm + 0.29, y + 0.32, z + 0.47], [rm + 0.29, y + 0.76, z + 0.97], [rm - 0.29, y + 0.76, z + 0.97]], TEAK, DECK, [0, -1, 1]); for (const e of [-0.7, 0.3]) block(G, rm, y, z + e, 0.5, 0.26, 0.05, TEAK, DECK); }
      if (h > 0.4 && h < 0.52) { const c = CLOTH[floor(h * 997) % 5], u = z + (h - 0.46) * 14; for (const q of [-1, 1]) poly(G, [[X + q * 0.06, y + 0.5, u - 0.35], [X + q * 0.06, y + 0.5, u + 0.35], [X + q * 0.05, y + 1.16, u + 0.35], [X + q * 0.05, y + 1.16, u - 0.35]], c, DECK, [q, 0, 0]); } // towel over the rail
    }
  });
}
function promenade(G, s) {
  const y = Y[5], hw = HOUSE.hw, door = z => CORES.some(c => abs(z - c - 4.5) < 2);
  for (let z = BLOCK.z0 + 3; z < BLOCK.z1; z += 6.4) { beam(G, [s * hw, 18.8, z], [s * (BLOCK.hw - 0.1), 18.8, z], 0.2, 0.28); block(G, s * 18.2, 18.86, z + 3.2, 0.3, 0.08, 1.2, WARM, LAMP); if (!door(z)) block(G, s * (hw + 0.07), y + 2.35, z, 0.16, 0.2, 0.3, WARM, LAMP); }
  let k = 0; for (let z = -150; z < 84; z += 13, k++) { if (door(z)) continue; ring(G, [s * (hw + 0.1), y + 1.45, z + 0.25], 0.33, 0.07, 'x', ORANGE, PAINT, W); if (k % 2) block(G, s * (hw + 0.1), y + 0.75, z + 2.3, 0.2, 0.75, 0.5, RED); else { block(G, s * (hw + 0.24), y, z + 2.6, 0.46, 0.86, 1.7, W); block(G, s * (hw + 0.24), y + 0.86, z + 2.6, 0.5, 0.05, 1.76, SOFT); } }
  for (let z = -148; z < 100; z += 8) block(G, s * (halfAt(13, z) - 0.2), y, z, 0.16, 0.16, 0.16, WARM, LAMP); // low lights along the rail
  // pipes and cable trays under the ceiling
  for (const x of [16.6, 17]) tube(G, [[s * x, 18.72, BLOCK.z0 + 1], [s * x, 18.72, BLOCK.z1 - 2]], 0.07, SOFT, PAINT, 5);
}
function upper(G, s) {
  // under the running track: lamps and beams; on it: deck lights at the screen; aft corner lights
  for (let z = TOP.buffet[0] + 6; z < TOP.fore[1]; z += 4.5) { block(G, s * 19, Y[15] - 0.46, z, 0.9, 0.06, 0.24, WARM, LAMP); beam(G, [s * 17.7, Y[15] - 0.5, z + 2], [s * 20.5, Y[15] - 0.5, z + 2], 0.14, 0.2); }
  for (let z = TOP.buffet[0] + 4; z < TOP.fore[1]; z += 9) block(G, s * 20.46, Y[15] + 0.02, z, 0.1, 0.24, 0.16, WARM, LAMP);
}
/** { G, glass } = the ship at its finest, sides = [small things on the +x side, on the -x side] */
export function cruiseFine() {
  const { G, glass } = cruiseHull(2), sides = [1, -1].map(s => { const S = kit(2); balconies(S, s); promenade(S, s); upper(S, s); return S; });
  return { G, glass, sides };
}
