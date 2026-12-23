// Seolli skywalk: 79 m deck, 36 m back span on the ridge and 43 m free over the slope, with the swing at its tip.
import { createLeveled, addBox, addStrut, tube, lathe, slab, surface, walls, edge, railing, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, plate, steps, lamp } from './kit.mjs';

export const RY = -Math.PI / 4; // the free end points south-west to the sea
const WHITE = 0xd2d3d0, STEEL = 0xb6bdc1, GREY = 0x858f95, CONC = 0xaaa69c, WOOD = 0xa98360, Y = 14, HW = 2.25, TAU = Math.PI * 2;

export function seolliSkywalk() {
  const R = createLeveled({ seed: 14, emissive: [.78, .9, 1] }), L = placedL(R, { ry: RY }), { b, d } = L;
  // Twin haunched box girders, deepest at the round pier.
  const depth = z => .75 + 2.7 * Math.max(0, 1 - Math.abs(z) / (z > 0 ? 42 : 34)) ** 1.5, zs = Array.from({ length: 27 }, (_, i) => -36 + 79 * i / 26);
  for (let i = 0; i + 1 < zs.length; i++) { const p = zs[i], q = zs[i + 1], y0 = Y - .3, a = Y - .3 - depth(p), c = Y - .3 - depth(q);
    for (const s of [1, -1]) { const X = s * (HW - .15), I = s * (HW - .95);
      const f = (x, k) => { const g = [[x, a, p], [x, c, q], [x, y0, q], [x, y0, p]]; b.pushQuad(0, ...(k < 0 ? g : g.reverse()), k * s > 0 ? WHITE : 0xc2c6c5); };
      f(X, s); f(I, -s); const u = [[X, a, p], [X, c, q], [I, c, q], [I, a, p]]; b.pushQuad(0, ...(s > 0 ? u : u.reverse()), 0xb9bfc0, [0, -1, 0]); }
    addBox(i % 2 ? d : b, -HW + .9, HW - .9, Y - .62, Y - .34, p - .1, p + .1, STEEL, 0, { bottom: true }); 
    if (i % 2 === 0) addStrut(d, [-HW + .95, a + .3, p], [HW - .95, Math.min(y0 - .3, c + .3), q], .06, STEEL); }
  for (const s of [1, -1]) { addBox(b, s * HW - .12, s * HW + .12, Y - .42, Y + .12, -36, 43, WHITE, 0, { bottom: true }); addBox(b, s * (HW + .13) - .015, s * (HW + .13) + .015, Y - .28, Y - .14, -8, 43, 0xcfe6ff, GLOW, { bottom: true }); }
  addBox(b, -HW, HW, Y - .42, Y + .12, 42.8, 43, WHITE, 0, { bottom: true });
  // Floor: timber walk on both sides, laminated glass down the middle beyond the pier.
  addBox(b, -HW + .12, HW - .12, Y - .1, Y, -36, -7, WOOD, 0, { bottom: true });
  for (const s of [1, -1]) addBox(b, Math.min(s * 1.45, s * (HW - .12)), Math.max(s * 1.45, s * (HW - .12)), Y - .1, Y, 7, 42.8, WOOD, 0, { bottom: true });
  b.pushQuad(GLASS, [-1.45, Y - .02, 42.8], [1.45, Y - .02, 42.8], [1.45, Y - .02, 7], [-1.45, Y - .02, 7], 0x86b3c0, [0, 1, 0]); 
  for (let k = 0; k <= 20; k++) addBox(b, -1.45, 1.45, Y - .06, Y, 7 + k * 1.79 - .04, 7 + k * 1.79 + .04, STEEL); addBox(b, -.04, .04, Y - .06, Y, 7, 42.8, STEEL);
  for (let k = 0; k < 60; k++) addBox(d, -HW + .12, HW - .12, Y, Y + .005, -35.5 + k * .48, -35.48 + k * .48, 0x7d5f45);
  // Glass parapets with a steel handrail.
  const guard = (p, q, B = b) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.9)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, Y + y, p[1] + (q[1] - p[1]) * t]; b.pushQuad(GLASS, at(0, .12), at(1, .12), at(1, 1.25), at(0, 1.25), 0x9cc0ca); addStrut(b, at(0, 1.32), at(1, 1.32), .05, STEEL); for (let k = 0; k <= n; k++) addStrut(k % 4 ? d : B, at(k / n, 0), at(k / n, 1.32), .04, STEEL); };
  for (const s of [1, -1]) { guard([s * HW, 7.7], [s * HW, 43]); guard([s * HW, -7.7], [s * HW, -25]); }
  guard([-HW, 42.95], [-.9, 42.95]); guard([.9, 42.95], [HW, 42.95]);
  // Round pier: lift core, fins, and the round viewing platform with a disc roof.
  lathe(b, 0, 0, [[4.4, -14], [4.4, .3], [3.3, .5], [3.3, Y - 3.2], [4.2, Y - 1.2], [7.9, Y - .5], [8.05, Y - .45], [8.05, Y]], CONC, { sides: 32 });
  slab(b, Array.from({ length: 32 }, (_, i) => [Math.cos(i / 32 * TAU) * 8.05, Math.sin(i / 32 * TAU) * 8.05]), Y + .01, WOOD);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = Math.cos(a), s = Math.sin(a); addStrut(b, [c * 3.75, .4, s * 3.75], [c * 3.75, Y - 3, s * 3.75], .11, WHITE); addStrut(d, [c * 3.75, Y - 3, s * 3.75], [c * 7.2, Y - .75, s * 7.2], .09, WHITE); }
  for (const y of [3.2, 6.4, 9.4]) tube(b, Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * 3.75, y, Math.sin(i / 28 * TAU) * 3.75]), .08, STEEL, { sides: 4, closed: true });
  { const n = 28, on = i => { const a = (i + .5) / n * TAU, x = Math.cos(a) * 7.9; return Math.abs(x) < HW + .35; }; for (let i = 0; i < n; i++) if (!on(i)) guard([Math.cos(i / n * TAU) * 7.9, Math.sin(i / n * TAU) * 7.9], [Math.cos((i + 1) / n * TAU) * 7.9, Math.sin((i + 1) / n * TAU) * 7.9], d); }
  // Pavilion in the middle of the platform: lift lobby and glass drum.
  lathe(b, 0, 0, [[1.5, Y], [1.5, Y + 4.1]], 0xc9c6bc, { sides: 16 });
  lathe(b, 0, 0, [[3.1, Y + .1], [3.1, Y + 3.3]], 0x6f98a8, { sides: 20, hard: true, bucket: GLASS, from: .5, to: TAU - .5 });
  for (let i = 0; i < 20; i++) { const a = .5 + i / 19 * (TAU - 1); addStrut(i % 3 ? d : b, [Math.cos(a) * 3.12, Y, Math.sin(a) * 3.12], [Math.cos(a) * 3.12, Y + 3.4, Math.sin(a) * 3.12], .06, WHITE); }
  lathe(b, 0, 0, [[2.6, Y + 3.3], [6.2, Y + 3.75], [6.35, Y + 3.85], [6.35, Y + 4.05], [1.4, Y + 4.55], [0, Y + 4.6]], WHITE, { sides: 32 });
  tube(b, Array.from({ length: 32 }, (_, i) => [Math.cos(i / 32 * TAU) * 6.2, Y + 3.72, Math.sin(i / 32 * TAU) * 6.2]), .06, 0xcfe6ff, { sides: 4, bucket: GLOW, closed: true });
  lathe(b, 0, 0, [[.08, Y + 4.6], [.05, Y + 7.6]], STEEL, { sides: 6 });
  // Swing at the tip: a leaning portal reaches past the end, a seat on two garlanded ropes.
  const top = [Y + 6.4, 45.6];
  for (const s of [1, -1]) { tube(b, [[s * 2.0, Y - .3, 41], [s * 1.95, Y + 3.4, 42.9], [s * 1.75, top[0] - .35, 45.1], [s * 1.3, top[0], top[1]]], .17, WHITE, { sides: 8 }); addStrut(b, [s * 2.05, Y, 37.6], [s * 1.95, Y + 3.4, 42.9], .1, WHITE); }
  tube(b, [[-1.3, top[0], top[1]], [0, top[0] + .12, top[1]], [1.3, top[0], top[1]]], .17, WHITE, { sides: 8 });
  for (const s of [1, -1]) { const p = [s * .55, top[0], top[1]], q = [s * .45, Y + .75, 45.0], n = 9; tube(b, [p, q], .025, 0x8a7a5a, { sides: 4 }); for (let k = 1; k < n; k++) { const t = k / n, c = p.map((v, m) => v + (q[m] - v) * t); lathe(d, c[0], c[2], [[0, c[1] - .13], [.14, c[1]], [0, c[1] + .13]], [0x5f8a58, 0xc98a94, 0xd8cfae][k % 3], { sides: 5 }); } }
  addBox(b, -.6, .6, Y + .66, Y + .75, 44.75, 45.25, 0x9b7650, 0, { bottom: true }); for (const s of [1, -1]) addStrut(b, [s * .55, Y + .75, 45.22], [s * .55, Y + 1.35, 45.4], .03, 0x9b7650); addBox(b, -.6, .6, Y + 1.2, Y + 1.5, 45.34, 45.4, 0x9b7650);
  // Entrance house at the back, dug into the ridge; its roof meets the deck.
  const ring = [[-7.5, -39], [7.5, -39], [7.5, -25], [-7.5, -25]];
  walls(ring, (e, i) => { e.quad(b, 0, e.len, -2, Y - 4, 0, CONC); e.quad(b, 0, e.len, Y - .75, Y + .02, 0, WHITE);
    const n = Math.round(e.len / 2.3); for (let k = 0; k < n; k++) { const a = e.len / n * k, c = a + e.len / n, solid = i === 0 && k !== 2 && k !== 3 && k !== 4 && k % 2; e.quad(b, a, a + .12, Y - 4, Y - .75, 0, WHITE); e.quad(b, c - .12, c, Y - 4, Y - .75, 0, WHITE); e.quad(b, a + .12, c - .12, Y - 4, Y - .75, -.1, solid ? CONC : (k + i) % 4 === 1 ? 0xdfeaf2 : 0x4a6673, solid ? 0 : (k + i) % 4 === 1 ? GLOW : GLASS); e.bar(d, (a + c) / 2 - .03, (a + c) / 2 + .03, Y - 4, Y - .75, -.1, -.02, STEEL); e.bar(d, a + .12, c - .12, Y - 1.8, Y - 1.73, -.1, -.02, STEEL); }
    e.bar(b, 0, e.len, Y - .75, Y - .45, 0, .6, GREY); });
  slab(b, ring, Y + .02, 0xa9a69d);
  for (const [p, q] of [[[-7.4, -25.1], [-HW, -25.1]], [[HW, -25.1], [7.4, -25.1]], [[-7.4, -38.9], [-7.4, -25.1]], [[7.4, -25.1], [7.4, -34]], [[-7.4, -38.9], [7.4, -38.9]]]) guard(p, q, d);
  addBox(b, -3.4, 3.4, Y - 1.1, Y - .85, -42.2, -39, WHITE, 0, { bottom: true }); addBox(b, -2.4, 2.4, Y - .85, Y + .1, -42.1, -41.95, 0x3d7a96); for (const x of [-3, 3]) tube(b, [[x, 7, -41.8], [x, Y - 1, -41.8]], .1, STEEL, { sides: 6 });
  addBox(b, -4.4, 4.4, 4, Y - 4, -43, -39, 0xb4b0a6); lamp(L, 0, Y - 1.2, -40.6, 2, .08, .2, 0xcfe6ff);
  addBox(b, -6.6, -3.6, Y, Y + 3.2, -38, -35, 0xc9c6bc); addBox(b, -6.8, -3.4, Y + 3.2, Y + 3.45, -38.2, -34.8, GREY); addBox(b, -5.8, -4.4, Y + .02, Y + 2.2, -35.02, -34.94, 0x5d6b72);
  steps(b, { x: 9, y: Y - 4.05, z: -28.2, n: 24, rise: .169, run: .3, w: 2.2, foot: 0, ry: 0, hex: 0xb7b3a8 }); addBox(b, 7.5, 10.1, 3, Y + .01, -38.5, -35.4, CONC); railing(d, [[10.05, Y - 4.05, -28.2], [10.05, Y, -35.4], [10.05, Y, -38.5], [7.5, Y, -38.5]], { h: 1.15, gap: 1.6 });
  addBox(b, 7.6, 10.4, 3, Y - 4.05, -28.2, -25.6, 0xb4b0a6);
  return R;
}
