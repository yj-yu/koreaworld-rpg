// Busan toll plaza: two flat blue-roofed canopies left and right of the open fast lanes.
// Real: 114.5 x 16.6 m canopy outline (OpenStreetMap), split in two in 2019 for three free-flow
// lanes a side, an oval name board on each half. Compared by eye with public aerial imagery (nothing stored):
// flat light blue roofs with a straight white rim, 61 and 33 m long, boards on two posts in the middle of the roof.
// Estimated: heights, edge profile, islands, gantries.
import { createLeveled, addStrut } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox, ribbon, surface, slab } from './common.mjs';

export const base = 43, angle = -2.687;
const gy = ground([[40.9, 41.2, 41.2, 41.5, 41.8, 42, 42.3, 42.6, 42.7, 43.3, 43.8, 44, 44.1], [41.2, 41.7, 41.8, 42, 42.5, 42.8, 42.8, 43.1, 43.1, 43.6, 43.9, 44, 44.1], [41.5, 41.9, 42, 42.3, 42.9, 43.1, 43.2, 43.5, 43.6, 43.8, 44, 44, 44]], base);
export const isles = [-53, -49.1, -2, 1.9, 5.8, 9.7, 13.5, 16.9, 34.3, 38.2, 42, 44.5, 52.3, 56.2];
const Y = 7.1, D = 8.3;

function canopy(L, x0, x1) {
  const { b, d } = L, W = x1 - x0, n = Math.round(W / 2.2), wave = () => 1.5;
  surface(b, (u, v) => { const x = x0 + W * u; return [x, Y + .9 + .25 * Math.sin(Math.PI * v), D - 2 * D * v]; }, 1, 4, 0x749cc6);
  for (const z of [-4.2, 0, 4.2]) ribbon(d, [[x0 + .6, Y + 1.12, z], [x1 - .6, Y + 1.12, z]], .07, 0x6f8fae, { across: [0, 0, 1] });
  slab(b, [[x0, -D], [x1, -D], [x1, D], [x0, D]], Y, 0xc4c5c0, { down: true });
  for (const s of [-1, 1]) {
    const z = s * D;
    for (let i = 0; i < n; i++) {
      const a = x0 + W * i / n, c = x0 + W * (i + 1) / n, p = wave(a), q = wave(c);
      const band = (l0, l1, m0, m1, o, hex) => b.pushQuad(0, [a, Y + l0, z + s * o], [c, Y + m0, z + s * o], [c, Y + m1, z + s * o], [a, Y + l1, z + s * o], hex, [0, 0, s]);
      band(0, p * .42, 0, q * .42, 0, C.blue); band(p * .42, p * .56, q * .42, q * .56, 0, 0x8fb3c9); band(p * .56, p, q * .56, q, 0, C.white);
      b.pushQuad(0, [a, Y + p, z], [c, Y + q, z], [c, Y + q, z - s * .5], [a, Y + p, z - s * .5], C.white, [0, 1, 0]);
      b.pushQuad(0, [a, Y + .9, z - s * .5], [c, Y + .9, z - s * .5], [c, Y + q, z - s * .5], [a, Y + p, z - s * .5], 0xaeb0ad, [0, 0, -s]);
      ribbon(d, [[a, Y + .02, z + s * .03], [a, Y + p, z + s * .03]], .035, 0x9aa5aa, { across: [1, 0, 0] });
    }
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { b.pushQuad(0, [x, Y, -D], [x, Y, D], [x, Y + wave(x), D], [x, Y + wave(x), -D], C.white, [s, 0, 0]); b.pushQuad(0, [x + s * .03, Y, -D], [x + s * .03, Y, D], [x + s * .03, Y + .7, D], [x + s * .03, Y + .7, -D], C.blue, [s, 0, 0]); }
  // Ceiling joints.
  for (let x = x0 + 2.4; x < x1; x += 2.4) ribbon(d, [[x, Y - .015, -D], [x, Y - .015, D]], .05, 0x9b9d99, { across: [1, 0, 0] });
  for (const z of [-5, 5]) addBox(b, x0 + 1, x1 - 1, Y - .32, Y, z - .22, z + .22, 0xa9acab, 0, { top: false, bottom: true });
  const xs = []; for (let x = x0 + 3; x < x1 - 1; x += 3.9) xs.push(x);
  lamps(b, xs, Y - .02, [-2.4, 2.4]);
}

function oval(b, cx, cy, rx, ry, s) {
  // Two posts and a base beam on the roof.
  if (s > 0) { for (const x of [-1.9, 1.9]) addBox(b, cx + x - .14, cx + x + .14, Y + .9, cy - ry * .8, -1.14, -.86, C.steel, 0, { top: false }); addBox(b, cx - 4.4, cx + 4.4, Y + 1.1, Y + 1.35, -1.2, -.8, C.steel); }
  const z = -1 + s * .2, m = 28;
  for (const [k, o, hex] of [[1, 0, C.white], [.93, .03, 0x2f5f8c]]) for (let i = 0; i < m; i++) {
    const p = [i, i + 1].map(j => [cx + Math.cos(j / m * 2 * Math.PI) * rx * k, cy + Math.sin(j / m * 2 * Math.PI) * ry * k]);
    b.pushTri(0, [cx, cy, z + s * o], [...p[0], z + s * o], [...p[1], z + s * o], hex);
    if (!o) b.pushQuad(0, [...p[0], z], [...p[1], z], [...p[1], -1], [...p[0], -1], C.panel);
  }
  letters(b, '부산', cx, cy - 1.05, z + s * .06, 2.1, s, C.white);
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .92, .78], seed: 5101 }), { b, d } = L;
  for (const [x0, x1] of [[-53.7, -48], [-2.8, 17.6], [33.6, 45.2], [51.6, 57.2]]) paving(L, gy, x0, x1);
  canopy(L, -58.2, -25.4); canopy(L, -3.2, 57.7);
  isles.forEach((x, i) => island(L, gy, x, { cols: [0, 1, 2, 4, 6, 8, 10, 11, 13].includes(i) ? [-5, 5] : [], top: Y - .3, closed: true, w: 1.05, lit: i < 2 || i > 7 }));
  // End posts in the narrow strip beside the fast lanes.
  for (const z of [-5, 5]) { const g = gy(-25.8, z); addBox(b, -25.97, -25.63, g - 1.5, Y, z - .3, z + .3, C.white, 0, { top: false }); }
  for (const x of [-41, 24.5]) for (const s of [-1, 1]) oval(b, x, Y + 4.6, 4.9, 2.1, s);
  // Lane signals. Open on the working side, crosses over the shut lanes.
  const over = [[-57, 1], [-45.6, 1], [-42, 1], [-38.4, 1], [-34.8, 1], [-30.4, 1], [0, 0], [3.9, 0], [7.8, 0], [11.6, 0], [15.2, 0], [20.2, 1], [23.8, 1], [27.4, 1], [31, 1], [36.2, 1], [40.1, 1], [48.4, 1]];
  for (const [x, on] of over) for (const s of [-1, 1]) signal(L, x < -56 ? -55.9 : x, Y - .62, s * (D - .25), s, { open: !!on });
  // Open lanes between the halves: two truss gantries with readers, posts off the carriageway.
  for (const z of [-4.5, 4.5]) {
    const y0 = 7.3, y1 = 8.4, xa = -25.5, xb = -3.1;
    for (const x of [-14.3]) addBox(b, x - .26, x + .26, gy(x, z) - 2, y1, z - .26, z + .26, C.steel, 0, { top: false });
    for (const [y, o] of [[y0, -.45], [y0, .45], [y1, -.45], [y1, .45]]) addStrut(b, [xa, y, z + o], [xb, y, z + o], .09, C.steel);
    const n = 16;
    for (let i = 0; i < n; i++) { const p = xa + (xb - xa) * i / n, q = xa + (xb - xa) * (i + 1) / n; for (const o of [-.45, .45]) ribbon(b, [[p, i % 2 ? y1 : y0, z + o], [q, i % 2 ? y0 : y1, z + o]], .1, C.steel); ribbon(d, [[p, y0, z - .45], [q, y0, z + .45]], .08, C.steel, { across: [1, 0, 0] }); }
    for (const x of [-23, -20, -17, -11.6, -8.6, -5.6]) { addBox(b, x - .35, x + .35, y0 - .55, y0 - .05, z - .3, z + .3, C.white, 0, { bottom: true }); addBox(d, x + .7, x + .95, y0 - .4, y0 - .05, z - .25, z + .25, C.dark, 0, { bottom: true }); }
    const s = Math.sign(z); for (const x of [-20, -8.6]) { addBox(b, x - 4.6, x + 4.6, y1 - .1, y1 + 1.5, z + s * .5 - .08, z + s * .5 + .08, 0x3d6f98, 0, { bottom: true }); for (const k of [-3.2, 0, 3.2]) b.pushQuad(0, [x + k - 1.1, y1 + .5, z + s * .6], [x + k + 1.1, y1 + .5, z + s * .6], [x + k + 1.1, y1 + .85, z + s * .6], [x + k - 1.1, y1 + .85, z + s * .6], C.white, [0, 0, s]); }
  }
  return finish(L, angle);
}
