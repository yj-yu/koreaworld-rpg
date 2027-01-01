// Cheommangdae, the lookout of the Gwaneumpo site in Namhae, on the headland above the bay where Admiral Yi fell in 1598.
// Sources: two-storey pavilion at the end of the hill behind the Irak shrine, looking over the Gwaneumpo sea
// (https://knnews.co.kr/news/articleView.php?idxno=1457896); shrine and site: https://encykorea.aks.ac.kr/Article/E0004987.
// Estimated: 3 x 2 bays, all sizes, stair, roof form, colours, and the exact spot (end of the ridge in the terrain data).
import { createLeveled, addBox, addStrut, ribbon, tube } from '../leveled-kit.mjs';
import { placedL, giwa, beams, column, rail, stairs } from './parts.mjs';

const STONE = 0xb5b0a4, STONE2 = 0xa8a397, RED = 0x8c4a3a, GREEN = 0x4f7565, CREAM = 0xcfc6b2, FLOOR = 0x9a7a5c;
export function gwaneumpo() {
  const R = createLeveled({ seed: 75, flat: true }), L = placedL(R, { ry: -1.97 }), { b, d } = L;
  const xs = [-4.2, -1.4, 1.4, 4.2], zs = [-2.8, 0, 2.8], F = 3.55, T = 6.35;
  // Stone terrace in two courses with joints, brown gravel ring around it.
  addBox(b, -6.3, 6.3, -4, .3, -4.9, 4.9, STONE2); addBox(b, -5.8, 5.8, .3, .62, -4.4, 4.4, STONE);
  for (const [x, z, y0, y1] of [[6.3, 4.9, -.4, .3], [5.8, 4.4, .3, .62]]) for (const s of [1, -1]) { for (let k = -Math.floor(x / 1.1); k <= x / 1.1; k++) ribbon(d, [[k * 1.1, y0, s * (z + .006)], [k * 1.1, y1, s * (z + .006)]], .03, 0x858074, { across: [1, 0, 0] }); for (let k = -Math.floor(z / 1.1); k <= z / 1.1; k++) ribbon(d, [[s * (x + .006), y0, k * 1.1], [s * (x + .006), y1, k * 1.1]], .03, 0x858074, { across: [0, 0, 1] }); }
  for (let k = -5; k <= 5; k++) ribbon(d, [[k * 1.05, .626, -4.4], [k * 1.05, .626, 4.4]], .025, 0x918c80, { across: [1, 0, 0] }); for (let k = -3; k <= 3; k++) ribbon(d, [[-5.8, .626, k * 1.1], [5.8, .626, k * 1.1]], .025, 0x918c80, { across: [0, 0, 1] });
  for (const s of [1, -1]) { addBox(b, -1.1, 1.1, -2, .15, s * 4.9, s * 5.35, STONE); addBox(b, -1.1, 1.1, .3, .46, s * 4.4, s * 4.75, STONE); }
  // Lower storey: thick stone posts, red upper half, open on every side.
  for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < 4) continue; addBox(b, x - .34, x + .34, .6, .82, z - .34, z + .34, STONE2); tube(b, [[x, .8, z], [x, 1.75, z]], .27, STONE, { sides: 8 }); tube(b, [[x, 1.75, z], [x, 3.1, z]], .23, RED, { sides: 8 }); }
  // Floor of the upper storey, beam ends and carved corner brackets.
  for (const s of [1, -1]) { addBox(b, -4.5, 4.5, 2.95, 3.3, s * 2.8 - .15, s * 2.8 + .15, GREEN, 0, { bottom: true }); addBox(b, s * 4.2 - .15, s * 4.2 + .15, 2.95, 3.3, -2.65, 2.65, GREEN, 0, { bottom: true }); addBox(d, -4.5, 4.5, 3.05, 3.13, s * 2.96 - .012, s * 2.96 + .012, CREAM); }
  for (const x of [-1.4, 1.4]) addBox(b, x - .13, x + .13, 2.95, 3.3, -2.65, 2.65, GREEN, 0, { bottom: true });
  // Floor in four parts around the stair well at the back right corner.
  const well = [1.75, 3.85, -2.5, .5]; for (const [x0, x1, z0, z1] of [[-5.25, well[0], -3.85, 3.85], [well[1], 5.25, -3.85, 3.85], [well[0], well[1], well[3], 3.85], [well[0], well[1], -3.85, well[2]]]) addBox(b, x0, x1, 3.3, F, z0, z1, FLOOR, 0, { bottom: true });
  for (const s of [1, -1]) { addBox(b, -5.32, 5.32, 3.22, F + .04, s * 3.92 - .07, s * 3.92 + .07, RED, 0, { bottom: true }); addBox(b, s * 5.32 - .07, s * 5.32 + .07, 3.22, F + .04, -3.85, 3.85, RED, 0, { bottom: true }); }
  for (let k = -12; k <= 12; k++) ribbon(d, [[k * .42, F + .006, k > 4 && k < 9.2 ? .5 : -3.85], [k * .42, F + .006, 3.85]], .02, 0x7b5f48, { across: [1, 0, 0] });
  stairs(b, { x: 2.8, y: .62, z: .5, n: 14, rise: .209, run: .21, w: 1.7, foot: .62, hex: 0x8f7156 });
  addBox(b, 1.95, 3.65, .62, 3.3, -2.5, -2.44, 0x86684f); // boarded back of the stair
  // Balustrade: posts, top rail, panels with cloud slots, on all four sides.
  const side = (len, at) => { const n = Math.round(len / 1.3), P = (s, y, o = 0) => at(s, y, o); for (let k = 0; k <= n; k++) addStrut(b, P(-len / 2 + len * k / n, F), P(-len / 2 + len * k / n, F + 1.02), .055, RED);
    for (const [y, h, B, c] of [[F + 1, .1, b, RED], [F + .62, .07, b, GREEN], [F + .12, .08, b, RED]]) ribbon(B, [P(-len / 2, y), P(len / 2, y)], h, c); ribbon(b, [P(-len / 2, F + .37), P(len / 2, F + .37)], .42, 0x7d5140);
    for (let k = 0; k < n; k++) for (const o of [.012, -.012]) ribbon(d, [P(-len / 2 + len * (k + .24) / n, F + .37, o), P(-len / 2 + len * (k + .76) / n, F + .37, o)], .15, CREAM); };
  for (const s of [1, -1]) { side(10.4, (t, y, o) => [t, y, s * 3.78 + o]); side(7.56, (t, y, o) => [s * 5.2 + o, y, t]); }
  rail(L, [[well[0], F, .5], [well[0], F, -2.6], [well[1], F, -2.6], [well[1], F, .5]], { h: .95, gap: 1.6, hex: RED });
  // Upper columns, painted beams, brackets, ceiling and the tiled roof.
  for (const x of xs) for (const z of zs) { if (z === 0 && Math.abs(x) < 4) continue; column(L, x, z, F, T - .3, .17); }
  beams(L, { X: 4.2, Z: 2.8, xs, zs, y0: T - .55, y1: T + .25 });
  for (const x of xs) for (const s of [1, -1]) for (const q of [1, -1]) if (Math.abs(x + q * .5) < 4.3) addStrut(d, [x + q * .12, T - .95, s * 2.8], [x + q * .62, T - .58, s * 2.8], .05, GREEN);
  addBox(b, -4.2, 4.2, T + .2, T + .28, -2.8, 2.8, 0x8f6a50, 0, { bottom: true, top: false }); for (const x of [-1.4, 1.4]) addBox(b, x - .12, x + .12, T - .05, T + .2, -2.7, 2.7, GREEN, 0, { bottom: true });
  giwa(L, { eaveX: 6.1, eaveZ: 4.7, ridgeX: 3.35, eaveH: T + .22, ridgeH: T + 2.75, colX: 4.2, colZ: 2.8, lift: .52, roll: .5 });
  // Dark name board under the sea-side eave, left blank.
  addBox(b, -.95, .95, T - 1.02, T - .42, 3.02, 3.1, 0x2f3331, 0, { bottom: true }); for (const y of [T - 1.04, T - .46]) addBox(d, -1.02, 1.02, y, y + .07, 3.02, 3.14, 0xb3925a, 0, { bottom: true });
  // Low guard fence along the headland and a stone map table.
  rail({ b, d: b }, Array.from({ length: 9 }, (_, i) => { const a = .1 * Math.PI + .8 * Math.PI * i / 8; return [Math.cos(a) * 8.6, -.65, Math.sin(a) * 7.8]; }), { h: 1.4, gap: 1.8, hex: 0x86705a, top: .1 });
  addBox(b, -.8, .8, -1, .75, 6, 6.7, STONE2); addBox(b, -.9, .9, .75, .85, 5.9, 6.8, 0x5a6166);
  return R;
}
