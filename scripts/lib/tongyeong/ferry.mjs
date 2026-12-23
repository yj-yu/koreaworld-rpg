// Tongyeong Port passenger terminal: long hall by the quay, stepped storeys of 2,768, 1,724 and 196 m2. x along the hall, z toward the quay.
import { createLeveled, addBox, addStrut, tube, lathe, slab, walls, edge, windowGrid, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, plate, steps, lamp, lampPost } from './kit.mjs';

export const RY = .245;
const WHITE = 0xd4d2cb, GREY = 0x8a9499, BLUE = 0x4a7a98, DARK = 0x46525a, STEEL = 0xbcc3c6, STONE = 0xa7a196, X = 36, Z0 = -19, Z1 = 19;

export function ferryTerminal() {
  const R = createLeveled({ seed: 19 }), L = placedL(R, { ry: RY }), { b, d } = L;
  const one = [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]], two = [[-X, -17], [X, -17], [X, 7], [-X, 7]];
  // Ground floor: glass hall on both long sides, offices at the ends.
  walls(one, (e, i) => {
    const long = i % 2 === 0, n = long ? 20 : 9, w = e.len / n;
    e.quad(b, 0, e.len, -3, .35, .05, STONE); e.quad(b, 0, e.len, 4.2, 5.4, 0, WHITE);
    for (let k = 0; k < n; k++) { const a = k * w, c = a + w, gate = i === 2 && k % 4 === 1, main = i === 0 && k >= 8 && k <= 11, lit = (k * 5 + i) % 4 === 0, low = long ? .35 : 1.2;
      e.quad(b, a, a + .3, .35, 4.2, 0, WHITE); e.quad(b, c - .3, c, .35, 4.2, 0, WHITE); if (!long) e.quad(b, a + .3, c - .3, .35, 1.2, 0, WHITE);
      e.quad(b, a + .3, c - .3, low, 4.2, -.2, lit ? 0xf0dcb0 : 0x47636f, lit ? GLOW : GLASS); b.pushQuad(0, e.p(a + .3, low, 0), e.p(c - .3, low, 0), e.p(c - .3, low, -.2), e.p(a + .3, low, -.2), STEEL, [0, 1, 0]);
      for (const m of [.33, .67]) e.bar(d, a + .3 + (w - .6) * m - .03, a + .3 + (w - .6) * m + .03, low, 4.2, -.2, -.08, STEEL); e.bar(d, a + .3, c - .3, 2.7, 2.78, -.2, -.08, STEEL);
      if (gate || main) { e.bar(b, a + .2, c - .2, 2.6, 2.85, -.2, .25, gate ? 0xc79b45 : BLUE); for (const m of [.47, .53]) e.bar(d, a + w * m - .02, a + w * m + .02, .95, 1.7, -.1, -.02, 0x2f3437); } }
    e.bar(b, 0, e.len, 4.35, 4.6, 0, .12, BLUE); e.bar(b, 0, e.len, 5.2, 5.5, 0, .4, GREY);
    for (let s = 1.8; s < e.len; s += 1.8) e.bar(d, s - .012, s + .012, 4.62, 5.2, 0, .012, 0x9fa4a3);
  });
  slab(b, one, 5.5, 0xa5a49d);
  // First floor, set back over the quay: a terrace there.
  walls(two, (e, i) => {
    const bow = i === 0;
    windowGrid(L, e, { y0: 5.5, y1: 9.6, rows: 1, cols: i % 2 ? 7 : 22, wall: WHITE, spandrel: i === 2 ? .12 : .3, pierW: i === 2 ? .1 : .22, depth: .15, glass: 0x4a6876, lit: c => (c * 5 + i) % 6 === 0 });
    e.quad(b, 0, e.len, 9.6, 10.1, 0, WHITE); if (bow) e.bar(b, 0, e.len, 5.55, 5.8, 0, .2, BLUE);
  });
  railing(d, [[-X + .3, 5.5, 7.2], [-X + .3, 5.5, Z1 - .3], [X - .3, 5.5, Z1 - .3], [X - .3, 5.5, 7.2]], { h: 1.2, gap: 2.4 });
  addBox(b, -X + .15, X - .15, 5.5, 5.75, Z1 - .5, Z1 - .15, WHITE);
  // Long roof like a slow swell, rising to the middle and lifted over the quay side.
  const roofY = (x, z) => 10.75 + .95 * Math.cos(x / X * Math.PI * 2.0) * .8 + .5 * Math.cos(x / X * Math.PI * .5) + 1.0 * Math.max(0, (z + 2) / 12) ** 1.6;
  plate(b, (u, v) => { const x = -X - 1.6 + (X * 2 + 3.2) * u, z = 10.6 - 29.6 * v; return [x, roofY(x, z), z]; }, 30, 5, 0xcfd3d3, 0xd2d0c9, .4);
  for (let k = 0; k <= 40; k++) { const x = -X - 1.55 + (X * 2 + 3.1) * k / 40; tube(d, [10.55, 4, -2, -10, -18.95].map(z => [x, roofY(x, z) + .1, z]), .04, 0xaeb6b8, { sides: 3 }); }
  // Clerestory between the walls and the swell.
  for (const [z, s] of [[-17, -1], [7, 1]]) for (let k = 0; k < 24; k++) { const x0 = -X + k * 3, x1 = x0 + 3, q = [[x0, 10.1, z], [x1, 10.1, z], [x1, roofY(x1, z) - .4, z], [x0, roofY(x0, z) - .4, z]]; b.pushQuad(GLASS, ...(s > 0 ? q : q.reverse()), 0x6c93a2); addBox(d, x0 - .04, x0 + .04, 10.1, roofY(x0, z) - .4, z - .06, z + .06, STEEL); }
  for (const s of [1, -1]) { const e = Array.from({ length: 6 }, (_, k) => -17 + 24 * k / 5); for (let k = 0; k < 5; k++) { const q = [[s * X, 10.1, e[k + 1]], [s * X, 10.1, e[k]], [s * X, roofY(X, e[k]) - .4, e[k]], [s * X, roofY(X, e[k + 1]) - .4, e[k + 1]]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), WHITE); } }
  for (let k = 0; k <= 12; k++) { const x = -X + .6 + k * (X * 2 - 1.2) / 12; tube(b, [[x, 5.5, 9.3], [x, roofY(x, 9.3) - .35, 9.3]], .14, WHITE, { sides: 7 }); addStrut(d, [x, 9.4, 9.3], [x, roofY(x, 7.1) - .5, 7.1], .06, STEEL); }
  // Third storey: round watch room with a flat brim and mast, 196 m2 in plan.
  const cx = 14, cz = -6.5, r = 7.1;
  lathe(b, cx, cz, [[r, 9.8], [r, 13.6]], WHITE, { sides: 28 }); lathe(b, cx, cz, [[r + .06, 13.6], [r + .3, 15.7]], 0x55788a, { sides: 28, hard: true, bucket: GLASS });
  lathe(b, cx, cz, [[r + .3, 15.7], [r + 1.5, 15.95], [r + 1.5, 16.3], [r, 16.55], [0, 16.8]], WHITE, { sides: 28 }); lathe(b, cx, cz, [[r + .12, 13.3], [r + .22, 13.35], [r + .22, 13.62], [r, 13.62]], BLUE, { sides: 28 });
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); addStrut(k % 2 ? d : b, [cx + c * (r + .08), 13.6, cz + s * (r + .08)], [cx + c * (r + .32), 15.7, cz + s * (r + .32)], .055, STEEL); }
  tube(b, [[cx, 16.7, cz], [cx, 22.5, cz]], .12, WHITE, { sides: 7 }); for (const [y, w] of [[19, 1.6], [20.6, 1.1]]) addStrut(b, [cx - w, y, cz], [cx + w, y, cz], .05, WHITE); addBox(d, cx - .9, cx + .9, 21.2, 21.4, cz - .12, cz + .12, 0xc9cbc8); addBox(b, cx - .1, cx + .1, 22.5, 22.75, cz - .1, cz + .1, 0xff9a7a, GLOW);
  // Road side entrance: tall porch, blue sail fins, blank sign panel.
  addBox(b, -9, 9, 4.6, 5.0, -25.6, -19, WHITE, 0, { bottom: true }); addBox(b, -9.2, 9.2, 4.4, 5.25, -25.8, -25.55, BLUE);
  addBox(b, -9.4, 9.4, -3, .15, -26.2, -19, 0xb7b2a6); for (const x of [-8, -2.8, 2.8, 8]) tube(b, [[x, 0, -24.8], [x, 4.65, -24.8]], .24, WHITE, { sides: 10 });
  for (let k = 0; k < 5; k++) lamp(L, -7 + k * 3.5, 4.5, -22.4, 1.2, .08, .3);
  addBox(b, -10.5, 10.5, 7.0, 9.1, -17.5, -17.25, 0xcfd6d8); addBox(d, -10.7, 10.7, 6.88, 7.0, -17.55, -17.2, BLUE); addBox(d, -10.7, 10.7, 9.1, 9.22, -17.55, -17.2, BLUE); for (const x of [-9, 0, 9]) addBox(d, x - .08, x + .08, 7, 9.1, -17.25, -17, STEEL);
  for (const [x, h] of [[-14.2, 17.5], [-17, 15.2], [-19.8, 13]]) for (const o of [.12, -.12]) { const pts = Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x + o, h * t, -19.3 - 3.6 * Math.sin((1 - t) * Math.PI * .5) * (1 - t * .15)]; }); for (let k = 0; k < 8; k++) { const q = [[x + o, pts[k][1], -18.9], pts[k], pts[k + 1], [x + o, pts[k + 1][1], -18.9]]; b.pushQuad(0, ...(o > 0 ? q : q.reverse()), WHITE); if (o > 0) b.pushQuad(0, pts[k], [x - .12, pts[k][1], pts[k][2]], [x - .12, pts[k + 1][1], pts[k + 1][2]], pts[k + 1], BLUE); } }
  for (const [x, h] of [[-14.2, 17.5], [-17, 15.2], [-19.8, 13]]) addBox(b, x - .12, x + .12, 0, h, -18.92, -18.86, BLUE);
  // Quay side: a long boarding canopy on Y posts with a lit edge, gates and bollards.
  plate(b, (u, v) => [-33 + 66 * u, 4.05 + .35 * Math.abs(v - .5) * 2, 26 - 5.6 * v], 1, 4, 0xc9cfd0, 0xd2d0c9, .18);
  for (let k = 0; k < 9; k++) { const x = -31 + k * 7.75; tube(b, [[x, -2, 23.2], [x, 3.2, 23.2]], .13, STEEL, { sides: 7 }); for (const s of [1, -1]) addStrut(b, [x, 3.1, 23.2], [x, 4.1, 23.2 + s * 2.2], .07, STEEL); if (k < 8) addBox(b, x + 2.6, x + 5.2, 3.78, 3.86, 23.1, 23.3, 0xffe6b8, GLOW, { bottom: true });
    if (k < 8) { addBox(d, x + 2.2, x + 5.4, .42, .5, 22.9, 23.5, 0xa57f56); for (const o of [2.6, 5]) addBox(d, x + o - .05, x + o + .05, 0, .42, 23, 23.4, DARK); } }
  for (const x of [-25.2, -10.8, 3.6, 18]) { plate(b, (u, v) => [x - 1.8 + 3.6 * u, 3.55, 21 - 2 * v], 1, 1, 0xc9cfd0, 0xd2d0c9, .15); for (const s of [1, -1]) addStrut(d, [x + s * 1.6, 0, 20.8], [x + s * 1.6, 3.5, 20.8], .06, STEEL); }
  addBox(b, -34, 34, -2.5, .06, 19, 27, 0xb1ada2); for (let k = 0; k < 17; k++) addBox(d, -33.5 + k * 4, -32 + k * 4, .062, .07, 26.2, 26.5, 0xc9a93c);
  // Outside stair to the terrace, roof plant, lamp posts.
  steps(b, { x: X + 1.35, y: 0, z: 18.6, n: 32, rise: .172, run: .3, w: 2.2, foot: -2, hex: 0xbab5a9 }); addBox(b, X, X + 2.45, 5.2, 5.5, 7.2, 9.1, WHITE, 0, { bottom: true }); railing(d, [[X + 2.4, 0, 18.6], [X + 2.4, 5.5, 9], [X + 2.4, 5.5, 7.3], [X + .1, 5.5, 7.3]], { h: 1.1, gap: 1.7 });
  for (const x of [-28, -23, -18]) { addBox(b, x - 1.3, x + 1.3, 5.5, 7.1, 13, 15.4, 0xb9bcba); for (const o of [-.6, .6]) lathe(d, x + o, 14.2, [[.5, 7.12], [.5, 7.24], [.08, 7.24]], 0x50575c, { sides: 9 }); }
  for (const x of [-30, -12, 12, 30]) { lampPost(L, x, -23.5, 5.2); lampPost(L, x, 27.8, 5.2); }
  return R;
}
