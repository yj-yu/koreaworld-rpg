// The body of a steam power station: boiler houses, the long turbine hall in front of them, and the filters between boiler and chimney.
//   Pieces: boiler [height, breadth, depth, unit], hall [length, breadth, height], filter [breadth, depth, unit].
//   A boiler of 500 MW hangs in a frame of some 75 m, one of 1,000 MW in one of some 95 m. ESTIMATED: every size and colour, and the split into cladding and open frame.
import { C, beam, drum, frame, lights, sides } from '../industry/kit.js';
const { round, max } = Math;
const CLAD = [0.68, 0.7, 0.71],
  BAND = [0.3, 0.46, 0.58],
  LOUVRE = [0.45, 0.48, 0.5],
  GLASS = [0.4, 0.46, 0.5];
/** Upright ribs of the cladding on all four faces of a box w by d, from y0 to y1 */
function ribs(S, w, d, y0, y1, n) {
  for (let i = 0; i <= n; i++)
    for (const s of [-1, 1]) {
      S.box((i / n - 0.5) * w, y0, (s * d) / 2, 0.45, y1 - y0, 0.4, LOUVRE);
      if (i && i < n) S.box((s * w) / 2, y0, (i / n - 0.5) * d, 0.4, y1 - y0, 0.45, LOUVRE);
    }
}
/** Rows of small windows on the two long faces (x = +-a), lit at night */
function panes(S, a, z0, z1, y, n, h = 1.2) {
  S.mark(0, 0.85);
  const x = a + 0.08,
    half = ((z1 - z0) / n) * 0.31;
  for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * (i + 0.5)) / n;
    S.quad([x, y, z + half], [x, y, z - half], [x, y + h, z - half], [x, y + h, z + half], GLASS);
    S.quad([-x, y, z - half], [-x, y, z + half], [-x, y + h, z + half], [-x, y + h, z - half], GLASS);
  }
  return S.mark();
}
/** Boiler house. It faces the hall with -z; the open lower frame shows the hopper and the ducts to the filter leave at +z */
export function boiler(S, [h, w, d], lod) {
  const open = h * 0.24,
    a = w / 2,
    b = d / 2;
  // the hopper of the furnace in the open foot, the clad box hung in the frame over it
  S.box(0, open * 0.45, 0, w * 0.4, open * 0.56, d * 0.4, LOUVRE, { bottom: true });
  S.box(0, -2, 0, w * 0.5, open * 0.5, d * 0.55, C.conc);
  for (const i of [-1, 1]) for (const j of [-1, 1]) S.box(i * (a - 1), -2, j * (b - 1), 2, open + 2, 2, C.steel);
  S.box(0, open, 0, w, h * 0.7 - open, d, CLAD, { bottom: true });
  S.box(0, h * 0.7, 0, w + 0.4, h * 0.045, d + 0.4, BAND, { bottom: true });
  S.box(0, h * 0.745, 0, w, h * 0.2, d, CLAD);
  S.box(0, h * 0.945, -d * 0.12, w * 0.62, h * 0.055, d * 0.42, LOUVRE);
  // the coal bunkers stand between boiler and hall
  S.box(0, -2, -b - 6, w * 0.96, h * 0.62 + 2, 12, BAND);
  if (!lod) return S;
  // flue gas duct down the back
  S.box(-w * 0.2, open * 0.5, b + 3, w * 0.2, h * 0.42, 6, C.grey, { bottom: true });
  S.box(w * 0.2, open * 0.5, b + 3, w * 0.2, h * 0.42, 6, C.grey, { bottom: true });
  for (const s of [-1, 1]) {
    const n = lod > 1 ? 7 : 3;
    for (let k = 0; k < n; k++) S.box(s * (a + 0.12), open + 3 + (k * (h * 0.66 - open)) / n, 0, 0.25, 0.7, d * 0.96, LOUVRE, { bottom: true });
  }
  S.box(a + 2, -2, -b * 0.5, 4, h * 0.9 + 2, 5, C.pale); // lift and stairs
  if (lod < 2) return S;
  for (const s of [-1, 1]) for (const j of [-0.33, 0, 0.33]) S.box(s * (a - 1), -2, j * d, 1.2, open + 2, 1.2, C.steel);
  for (const s of [-1, 1]) {
    beam(S, [s * (a - 1), 0, -b + 1], [s * (a - 1), open, 0], 0.7, C.steel);
    beam(S, [s * (a - 1), open, 0], [s * (a - 1), 0, b - 1], 0.7, C.steel);
  }
  for (let i = 0; i < 4; i++) drum(S, -a * 0.6 + i * a * 0.4, b * 0.55, 0.7, 0.7, h * 0.944, h * 0.944 + 4.5, 8, C.steel); // steam vents
  for (const s of [-1, 1]) S.box(s * a * 0.98, h * 0.945, 0, 0.12, 1.1, d, C.yellow);
  ribs(S, w, d, open, h * 0.7, 6);
  panes(S, a, -b, b, h * 0.56, 5);
  return lights(S, [[a + 4.2, h * 0.25, -b * 0.5], [a + 4.2, h * 0.5, -b * 0.5], [a + 4.2, h * 0.75, -b * 0.5], [0, open - 0.5, b + 0.5], [0, open - 0.5, -b * 0.4]], 0.6);
}
/** Boiler house drawn round a building of the map, which it hides: [height, breadth, depth, unit]. Closed to the ground, without the open foot */
export function cover(S, [h, w, d], lod) {
  S.box(0, -2, 0, w, h * 0.3 + 2, d, LOUVRE);
  S.box(0, h * 0.3, 0, w - 0.3, h * 0.45, d * 0.62, CLAD);
  S.box(0, h * 0.75, 0, w, h * 0.05, d * 0.63, BAND, { bottom: true });
  S.box(0, h * 0.8, 0, w - 0.3, h * 0.2, d * 0.62, CLAD);
  if (!lod) return S;
  ribs(S, w - 0.3, d * 0.62, h * 0.3, h * 0.98, lod > 1 ? 7 : 4);
  for (const s of [-1, 1]) for (let k = 0; k < (lod > 1 ? 6 : 3); k++) S.box(s * (w / 2), h * 0.36 + k * h * 0.06, 0, 0.3, 0.7, d * 0.58, LOUVRE, { bottom: true });
  S.box(0, h * 0.3, d * 0.36, w * 0.5, h * 0.3, d * 0.1, BAND);
  if (lod < 2) return S;
  for (let i = 0; i < 4; i++) drum(S, (i - 1.5) * w * 0.2, 0, 0.7, 0.7, h - 0.1, h + 4, 8, C.steel);
  panes(S, w / 2 - 0.1, -d * 0.28, d * 0.28, h * 0.62, 5);
  return lights(S, [[w / 2 + 0.3, h * 0.3, d * 0.4], [-w / 2 - 0.3, h * 0.3, -d * 0.4]], 0.6);
}
/** Turbine hall along z: one roof over the machines of all units */
export function hall(S, [l, w, h], lod) {
  const a = w / 2;
  S.box(0, -2, 0, w, h * 0.34 + 2, l, C.conc);
  S.box(0, h * 0.34, 0, w - 0.6, h * 0.66, l - 0.6, CLAD);
  S.box(0, h, 0, w * 0.3, h * 0.1, l * 0.94, LOUVRE);
  if (!lod) return S;
  S.box(0, h * 0.78, 0, w, h * 0.08, l, BAND, { bottom: true });
  const n = max(2, round(l / (lod > 1 ? 9 : 30)));
  panes(S, a - 0.3, -l / 2 + 2, l / 2 - 2, h * 0.5, n, h * 0.07);
  if (lod < 2) return S;
  for (const s of [-1, 1])
    for (let i = 0; i <= n; i++) S.box(s * (a - 0.1), h * 0.34, -l / 2 + 0.6 + ((l - 1.2) * i) / n, 0.5, h * 0.44, 0.5, LOUVRE);
  for (const s of [-1, 1]) S.box(0, -0.2, s * (l / 2 + 0.05), 7, 8, 0.2, BAND);
  return lights(S, [-1, 1].flatMap(s => [-0.3, 0, 0.3].map(k => [s * (a + 0.4), h * 0.3, k * l])), 0.6);
}
/** Dust filter on legs, with its rows of hoppers, and the round tower that washes the sulphur out */
export function filter(S, [w, d], lod) {
  const r = Math.min(8, w * 0.17),
    fd = d - r * 2 - 5,
    z = -d / 2 + fd / 2;
  S.box(0, 9, z, w, 14, fd, C.pale, { bottom: true });
  S.box(0, 23, z, w * 0.9, 1.6, fd * 0.9, LOUVRE);
  for (const i of [-1, 1]) for (const j of [-1, 1]) S.box(i * (w / 2 - 1), -2, z + j * (fd / 2 - 1), 1, 11, 1, C.steel);
  const zt = d / 2 - r - 0.5;
  drum(S, w * 0.22, zt, r, r, -2, 26, sides(lod, 6, 10, 18), C.pale);
  drum(S, w * 0.22, zt, r, r * 0.45, 26, 31, sides(lod, 6, 10, 18), C.grey);
  if (!lod) return S;
  S.box(w * 0.22, 14, zt - r - 1.5, r, 6, 5, C.grey, { bottom: true });
  const n = lod > 1 ? 4 : 2;
  for (let i = 0; i < n; i++) for (const j of [-1, 1]) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    S.bar([x, 9.2, z + j * fd * 0.24], [x, 3.4, z + j * fd * 0.24], (w / n) * 0.62, 0.5, 4, C.grey);
  }
  if (lod < 2) return S;
  for (const y of [8, 17]) drum(S, w * 0.22, zt, r + 1, r + 1, y, y + 0.25, 18, C.steel);
  frame(S, -w * 0.28, zt, w * 0.3, r * 1.4, -1, 12, 2, C.steel, 1);
  return lights(S, [[-w / 2 - 0.3, 8, z], [w / 2 + 0.3, 8, z], [w * 0.22, 27, zt + r]], 0.6);
}
