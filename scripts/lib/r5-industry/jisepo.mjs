// Fish landing shed and working yard on the quay of Jisepo port, Geoje. The
// shed follows the plan and single storey height mapped in OpenStreetMap; its flat
// grey roof and the white annex follow aerial views. Open sides, tanks, crane, racks and colours are estimated.
import { createLeveled, addPolyFrustum, addStrut, edge, lathe, ribbon, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { lamp, prism, turned } from './parts.mjs';

// Shed corners round the origin, 25 m east and 28 m south of the old point.
export const SHED = [[0, -11.2], [11.4, .7], [-.2, 11.7], [-11.6, -.2]];
const A = Math.atan2(11.9, 11.4), C = Math.cos(A), S = Math.sin(A);
export const at = (s, t) => [s * C - t * S, s * S + t * C]; // s along the quay, t to the town
const HX = 8.24, HZ = 8.0, ROOF = 0x9a958b, STEEL = 0xb9bfc0, CON = 0xb1ada2, BLUE = 0x4a7393;

export function jisepo() {
  const L = createLeveled({ flat: true, emissive: [1, .95, .82], matte: { rough: .7, metal: .06 } }), { b, d } = L;
  const box = (k, s, t, w, dd, y0, y1, hex, o) => turned(k, ...at(s, t), A, w, dd, y0, y1, hex, o);
  prism(b, [at(-HX, -HZ), at(HX, -HZ), at(HX, HZ), at(-HX, HZ)], -4, .16, CON);
  prism(b, [at(-17.4, -HZ + .5), at(-HX, -HZ + .5), at(-HX, HZ - .5), at(-17.4, HZ - .5)], -4, .1, 0xa5a196);
  // Steel frames and a low gable roof with wide eaves.
  const yr = t => 4.75 - Math.abs(t) * .012;
  const P3 = (s, y, t) => { const [x, z] = at(s, t); return [x, y, z]; };
  const SX = [-7.8, -3.9, 0, 3.9, 7.8];
  for (const s of SX) {
    for (const t of [-7.5, 7.5]) { box(b, s, t, .24, .24, .16, 4.05, STEEL); box(b, s, t, .5, .5, .16, .62, 0xc2a53f); box(d, s, t, .38, .38, .62, .7, 0x6c7274); }
    for (const k of [-1, 1]) { // rafter, lower chord and web
      ribbon(b, [P3(s, yr(7.5) - .16, 7.5 * k), P3(s, yr(0) - .16, 0)], .2, STEEL); ribbon(b, [P3(s, 3.95, 7.5 * k), P3(s, 3.95, 0)], .12, STEEL);
      for (const [u, v] of [[5, 5], [5, 2.5], [2.5, 2.5], [2.5, 0]]) ribbon(d, [P3(s, 3.95, u * k), P3(s, yr(v) - .2, v * k)], .07, STEEL);
    }
    ribbon(d, [P3(s, 3.95, 0), P3(s, yr(0) - .2, 0)], .07, STEEL, { across: [C, 0, S] });
  }
  for (const k of [-1, 1]) {
    const q = [P3(-9.3, yr(0), 0), P3(9.3, yr(0), 0), P3(9.3, yr(7.7), 7.7 * k), P3(-9.3, yr(7.7), 7.7 * k)], n = [0, 1, 0];
    b.pushQuad(0, ...q, ROOF, n); b.pushQuad(0, ...q.map(([x, y, z]) => [x, y - .1, z]), 0xaab2b2, n.map(v => -v));
    ribbon(b, [P3(-9.3, yr(7.7) + .02, 7.72 * k), P3(9.3, yr(7.7) + .02, 7.72 * k)], .5, 0xd0d2ce);
    for (const s of [-9.32, 9.32]) ribbon(b, [P3(s, yr(7.7) + .02, 7.7 * k), P3(s, yr(0) + .02, 0)], .5, 0xd0d2ce);
    for (let i = 1; i < 5; i++) ribbon(d, [P3(-9.3 + i * 3.72, yr(0) + .025, .1 * k), P3(-9.3 + i * 3.72, yr(7.6) + .025, 7.6 * k)], .1, 0x847f75);
    for (const t of [2.5, 5, 7.5]) ribbon(d, [P3(-9.2, yr(t) - .16, t * k), P3(9.2, yr(t) - .16, t * k)], .1, STEEL);
    for (const s of [-5.8, -1.9, 1.9, 5.8]) box(b, s, 3.4 * k, 1.3, .16, 3.78, 3.88, 0xe6e6dc, { bucket: GLOW, bottom: true });
  }
  // Low white annex against the end wall: pale roof, strip windows and a door to the quay road.
  { const N = [at(9.4, -5.2), at(18.4, -5.2), at(18.4, 4.2), at(9.4, 4.2)]; prism(b, N, -4, 3.7, 0xd3d0c7, { cap: 0xd9d6cd });
    N.forEach((p, i) => { const e = edge(p, N[(i + 1) % 4], 1); e.bar(b, 0, e.len, 3.5, 3.95, 0, .12, 0xb9b6ad); if (i === 3) return; for (let k = 0; k < 3; k++) { const a = .8 + k * e.len / 3, dr = i === 0 && k === 1, y = dr ? .15 : 1.2; e.quad(b, a, a + 1.7, y, 2.6, .03, dr ? 0x64727a : 0x4a6273, k === 2 ? GLOW : GLASS); e.bar(d, a - .06, a + 1.76, 2.6, 2.68, 0, .08, 0xb9b6ad); e.quad(d, a + .82, a + .88, y, 2.6, .05, 0xd8d8d2); if (!dr) e.bar(d, a - .06, a + 1.76, 1.12, 1.2, 0, .1, 0xb9b6ad); } }); }
  // Site office in the inland corner.
  const O = [at(3.7, 3.9), at(7.65, 3.9), at(7.65, 7.35), at(3.7, 7.35)];
  prism(b, O, .16, 3.1, 0xcfccc2, { cap: 0xa9a69c });
  for (const [i, s, w, y0, y1, h] of [[0, .4, 1, .2, 2.3, 0x64727a], [0, 1.8, 1.7, 1.1, 2.3, 0x4a6273], [3, .8, 1.9, 1.1, 2.3, 0x4a6273], [1, .8, 1.9, 1.1, 2.3, 0x4a6273]]) { const e = edge(O[i], O[(i + 1) % 4], 1); e.quad(b, s, s + w, y0, y1, .03, h, i || s > 1 ? GLASS : 0); e.bar(d, s - .06, s + w + .06, y1, y1 + .08, 0, .07, 0xd8d8d2); if (y0 > 1) { e.quad(d, s + w / 2 - .03, s + w / 2 + .03, y0, y1, .05, 0xd8d8d2); e.bar(d, s - .06, s + w + .06, y0 - .08, y0, 0, .1, 0xd8d8d2); } }
  // Rows of live fish tanks with water, pipes and a sorting floor between.
  for (const t of [-5.6, -2.5]) for (let i = 0; i < 6; i++) {
    const s = -6.4 + i * 2.35;
    box(b, s, t, 2.1, 1.5, .16, .98, BLUE, { top: false });
    box(b, s, t, 1.9, 1.3, .7, .82, 0x5d7f86);
    const p = [at(s - 1.05, t - .75), at(s + 1.05, t - .75), at(s + 1.05, t + .75), at(s - 1.05, t + .75)];
    for (let k = 0; k < 4; k++) { const u = p[k], v = p[(k + 1) % 4]; ribbon(b, [[u[0], .98, u[1]], [v[0], .98, v[1]]], .1, 0x7fa0b4); }
    tube(d, [P3(s + .8, 1.55, t), P3(s + .8, .85, t)], .04, 0xc9ccc8, { sides: 4 });
  }
  for (const t of [-5.6, -2.5]) tube(b, [P3(-7.4, 1.6, t), P3(6.6, 1.6, t)], .06, 0xc9ccc8, { sides: 4 });
  // Fish boxes in stacks.
  const crate = (s, t, n, hex, a = 0) => { for (let k = 0; k < n; k++) { turned(b, ...at(s, t), A + a, .72, .46, .16 + k * .27, .16 + k * .27 + .22, hex, { top: k === n - 1 }); if (k) turned(d, ...at(s, t), A + a, .64, .38, .16 + k * .27 - .05, .16 + k * .27, 0x3f4a50, { top: false }); } };
  [[-6.8, .8, 6, 0xb9b5a4], [-5.9, .8, 5, 0xb9b5a4], [-6.8, 1.5, 4, 0x5b86a0], [-5.9, 1.5, 6, 0x5b86a0], [-1.4, 6.4, 7, 0x5b86a0], [-.5, 6.4, 5, 0xb9b5a4], [.4, 6.4, 6, 0x5b86a0, .1], [-11, 6, 5, 0xb9b5a4, .2], [-11.9, 6.1, 4, 0x5b86a0]].forEach(a => crate(...a));
  box(b, -1.2, 2.2, 3.2, 1.1, .85, .92, 0xb4babb, { bottom: true }); for (const [u, v] of [[-2.6, 1.8], [.2, 1.8], [-2.6, 2.6], [.2, 2.6]]) box(b, u, v, .07, .07, .16, .85, 0x8b9294);
  // Yard: net heaps with floats, slewing hoist, drying racks, buoys.
  const heap = (s, t, r, h, hex) => { const [x, z] = at(s, t); lathe(b, x, z, [[r, .08], [r * .9, h * .45], [r * .5, h * .86], [.05, h]], hex, { sides: 10 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = r * (.35 + .5 * (i % 5) / 5), y = h * (1 - (q / r) ** 2 * .75) + .03; addPolyFrustum(d, { cx: x + Math.cos(a) * q, cz: z + Math.sin(a) * q, y0: y - .08, y1: y + .1, r0: .11, r1: .07, sides: 5, hex: i % 3 ? 0xc98a4a : 0xd8d4c6 }); } };
  heap(-15.4, 4.6, 1.5, 1.05, 0x4f6b5c); heap(-13.4, 2.6, 1.2, .85, 0x55707c); heap(-15.8, 1.6, 1, .7, 0x6a5e4c);
  const [cx, cz] = at(-15.2, -5.6);
  addPolyFrustum(b, { cx, cz, y0: .1, y1: .5, r0: .8, r1: .8, sides: 10, hex: CON });
  tube(b, [[cx, .5, cz], [cx, 4.6, cz]], .17, 0xc2a53f, { sides: 8 });
  const tip = at(-10.8, -6.8); addStrut(b, [cx, 4.4, cz], [tip[0], 5.1, tip[1]], .12, 0xc2a53f); addStrut(b, [cx, 2.9, cz], [(cx + tip[0]) / 2, 4.72, (cz + tip[1]) / 2], .07, 0xc2a53f);
  tube(b, [[tip[0], 5, tip[1]], [tip[0], 2.2, tip[1]]], .02, 0x3c4144, { sides: 3 }); turned(b, ...tip, A, .22, .16, 1.95, 2.25, 0x4a4e50, { bottom: true }); box(d, -15.2, -5.35, .5, .3, 1.1, 1.7, 0x8b9294);
  for (const t of [-3.4, -1.4]) {
    for (const s of [-16.4, -13.6, -10.8]) for (const k of [-.45, .45]) ribbon(b, [P3(s, .1, t + k), P3(s, 1.02, t + k)], .07, 0x857259, { across: [C, 0, S] });
    b.pushQuad(0, P3(-16.6, 1.05, t - .6), P3(-10.6, 1.05, t - .6), P3(-10.6, 1, t + .6), P3(-16.6, 1, t + .6), 0x5b7f78, [0, 1, 0]);
    for (const k of [-.6, .6]) ribbon(d, [P3(-16.6, 1.03, t + k), P3(-10.6, 1.03, t + k)], .1, 0x8d7a60);
    for (let i = 0; i < 26; i++) { const s = -16.4 + i * .222, q = (i * 37 % 10) / 10 - .45; d.pushQuad(0, P3(s, 1.075, t + q - .15), P3(s + .07, 1.075, t + q - .12), P3(s + .1, 1.075, t + q + .15), P3(s + .04, 1.075, t + q + .14), 0xb4b7b4, [0, 1, 0]); }
  }
  for (const [s, t, h] of [[-9.4, 5.2, 0xc06a3e], [-9.3, 4.1, 0xc06a3e], [-9.9, 4.6, 0xd0ccbe]]) { const [x, z] = at(s, t); lathe(b, x, z, [[.05, .1], [.36, .3], [.44, .55], [.34, .8], [.06, .95]], h, { sides: 9 }); }
  // Blank sign board on the fascia toward the yard.
  turned(b, ...at(-9.4, 0), A, .1, 5.4, 3.62, 4.62, 0x48708a, { bottom: true }); turned(b, ...at(-9.46, 0), A, .02, 5.1, 3.76, 4.48, 0xd3d1c8);
  lamp(b, d, ...at(-17, -6.9), 5.4, { a: A }); lamp(b, d, ...at(-17, 6.9), 5.4, { a: A });
  return { L };
}
