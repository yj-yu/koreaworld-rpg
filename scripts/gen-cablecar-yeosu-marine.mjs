// Dolsan station of the Yeosu Maritime Cable Car, on Dolsan Park hill. Plan
// follows the mapped footprint and aerial views: three halls set in a zigzag
// under blue-grey metal roofs that curve like waves, a small green court, and
// a brown terrace along the front. The ropes leave the north-east hall (-Z)
// towards the harbour pylon. Heights come from shadow lengths; facades,
// machinery, cabins and stair are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(127), id = 'cablecar-yeosu-marine';
const FL = 9.4, D = 15.2, RY = 19.8, CX = -4.85, LX = 3.1; // main floor, boarding deck, rope height, terminal axis, half gauge
const WHITE = 0xc6c7c2, PALE = 0xa9a79f, STEEL = 0x9aa1a4, DARK = 0x3d454a, ROOF = 0x586470, DECK = 0x7d5f4d, STONE = 0x827d74, RED = 0x9a3b32, GREY = 0xa3a8a8;
const lerp = (a, c, t) => a + (c - a) * t;

// Roof profiles across the halls (x), all barrels run along z.
const nw = x => 19.2 + 1.5 * Math.max(0, Math.sin((x + 29.3) / 15.4 * Math.PI)) ** .8 + (x + 29.3) * .035;
const ne = x => 20.6 + 5.2 * Math.max(0, Math.sin((x + 15.6) / 21.2 * Math.PI)) ** .8;
const se = x => { const t = (x - 2.8) / 35.4; return 20.4 + 1.7 * Math.cos(t * Math.PI * 1.85 + .1) - Math.max(0, t - .72) * 5.5 + t * 2.4; };
const roof = (x0, x1, z0, z1, h, n, T = .5) => {
  const m = Math.max(2, Math.round((z1 - z0) / 7.5)), at = (i, k, d = 0) => { const x = lerp(x0, x1, i / n); return [x, h(x) - d, lerp(z0, z1, k / m)]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) addQuad(b, at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), jitter(b, ROOF, .05));
    addQuad(b, at(i, 0, T), at(i + 1, 0, T), at(i + 1, m, T), at(i, m, T), 0xa8a59c);
    addQuad(b, at(i, m, T), at(i + 1, m, T), at(i + 1, m), at(i, m), WHITE); addQuad(b, at(i + 1, 0, T), at(i, 0, T), at(i, 0), at(i + 1, 0), WHITE);
    if (i) addStrut(b, at(i, 0, -.02), at(i, m, -.02), .045, 0x6f7c88);
  }
  addQuad(b, at(0, 0, T), at(0, m, T), at(0, m), at(0, 0), WHITE); addQuad(b, at(n, m, T), at(n, 0, T), at(n, 0), at(n, m), WHITE);
};
roof(-29.4, -14.1, -18.8, 20.6, nw, 10);
addBox(b, -14.3, -10.4, 19.35, 19.75, 9.8, 20.6, ROOF, 0, { bottom: true });
roof(-15.5, 5.5, -33, -1.4, ne, 18);
roof(3.2, 38.2, -9, 17, se, 20);

// Wall from p to q (outside on the right): white piers, glass, floor bands.
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; return [(u, y, d = 0) => [p[0] + dx * u - dz * d, y, p[1] + dz * u + dx * d], l]; };
const wall = (p, q, n, h, { lo = FL, base = 0, rows = [FL, 13.1, 14, 17.2, 18], solid = () => false, piers = true } = {}) => {
  const [f, l] = run(p, q), top = u => h(f(u, 0)[0]) - .45, w = l / n;
  if (base < lo) panel(b, f, 0, l, base, lo, .02, STONE);
  bar(b, f, 0, l, lo - .25, lo + .1, 0, .16, PALE);
  for (let i = 0; i < n; i++) {
    const u0 = i * w, u1 = u0 + w, blank = solid(i);
    for (let k = 0; k < rows.length; k++) {
      const a = rows[k], c0 = Math.min(rows[k + 1] ?? 99, top(u0)), c1 = Math.min(rows[k + 1] ?? 99, top(u1));
      if (a < lo - .01 || (c0 <= a && c1 <= a)) continue;
      const band = k % 2, lit = !band && !blank && b.rng() < .3, hex = band || blank ? jitter(b, WHITE, .025) : lit ? shade(HUE.glassPale, .8 + b.rng() * .4) : jitter(b, 0x3f5866, .2);
      addQuad(b, f(u0, a), f(u1, a), f(u1, Math.max(a, c1)), f(u0, Math.max(a, c0)), hex, lit ? GLOW : 0);
      if (!band && !blank) for (const t of [1 / 3, 2 / 3]) bar(b, f, lerp(u0, u1, t) - .03, lerp(u0, u1, t) + .03, a, Math.max(a + .02, Math.min(c0, c1)), 0, .07, DARK);
      if (!band && !blank && c0 - a > 2.6) panel(b, f, u0, u1, a + 1, a + 1.07, .05, DARK);
    }
    if (piers) bar(b, f, u0 - (i ? .22 : 0), u0 + .22, lo, top(u0), 0, .32, WHITE);
  }
  if (piers) bar(b, f, l - .22, l, lo, top(l), 0, .32, WHITE);
};
// North-west hall. The ground falls to the west, so a lower storey shows there.
wall([-28.6, -18], [-28.6, 20], 9, nw, { solid: i => i === 0 });
{ const f = wallFrame('left', 28.6, 0, 0); for (let i = 0; i < 8; i++) { const u = -13.6 + i * 4.2; panel(b, f, u + .4, u + 3.6, 5, 8.3, .05, DARK); panel(b, f, u + .55, u + 3.45, 5.1, 8.2, .07, i === 6 ? 0x6f8792 : jitter(b, 0x41525c, .15), i === 6 ? GLOW : 0); bar(b, f, u + 1.95, u + 2.05, 5.1, 8.2, .07, .14, DARK); } bar(b, f, -18, 20, 8.6, 9, 0, .25, WHITE); }
wall([-28.6, 20], [-10.9, 20], 5, nw);
wall([-14.6, -18], [-28.6, -18], 4, nw, { solid: i => i % 3 === 0 });
wall([-10.9, 20], [-10.9, 1], 4, () => 19.8);
// Grey lift and stair block that rises over the inner side of this hall.
addBox(b, -16.3, -7.9, 0, 21.3, .6, 10.2, 0xa4a49e); addBox(b, -16.6, -7.6, 21.3, 21.6, .3, 10.5, ROOF);
// Cable hall: open to the sea on the north-east from the boarding deck up.
const back = x => Math.min(ne(x), 99);
wall([-14.6, -32], [-14.6, -18], 3, () => ne(-14.6)); wall([4.7, -1.8], [4.7, -32], 6, () => ne(4.7), { solid: i => i === 2 });
wall([4.7, -32], [-14.6, -32], 5, () => D + .1, { rows: [FL, 13.1] });
wall([-14.6, -2.2], [4.7, -2.2], 7, back, { rows: [FL, 13.1, 14, 17.2, 18, 21.4, 21.8] });
addQuad(b, [-14.6, D, -2.4], [4.7, D, -2.4], [4.7, D, -32.2], [-14.6, D, -32.2], 0x8f8d86); addBox(b, -14.8, 4.9, D - .5, D + .12, -32.5, -32, WHITE);
for (let k = 0; k < 4; k++) for (let i = 1; i < 15; i += 2) { const z = -31.6 + k * 9.4, p = j => { const x = lerp(-14.6, 4.7, j / 16); return [x, ne(x) - .72, z]; }; addStrut(b, p(i - 1), p(i + 1), .13, STEEL); }
// South-east hall with the tall white bays on its end.
wall([3.2, 16], [37.4, 16], 9, se); wall([37.4, 16], [37.4, -8.2], 6, () => se(37.4)); wall([37.4, -8.2], [4.8, -8.2], 9, se, { solid: i => i % 4 === 0 }); wall([3.2, -1.8], [3.2, 16], 4, () => se(3.2));
for (let i = 0; i < 5; i++) { const z = -6.6 + i * 4.9; addBox(b, 37.5, 39.3, 5, FL + 3.9, z, z + .5, WHITE); addBox(b, 37.5, 39.3, FL + 3.6, FL + 3.9, z, Math.min(z + 4.9, 15.4), WHITE, 0, { bottom: true }); addQuad(b, [37.5, FL, z + 4.8], [39.2, FL, z + 4.8], [39.2, FL, z + .5], [37.5, FL, z + .5], STONE); }

// Green court and the brown terrace with its retaining wall.
const X0 = -24, X1 = 45.6, Z1 = 31;
addBox(b, X0, X1, 0, FL - .02, 15.9, Z1, STONE); addBox(b, -10.9, 3.2, 0, FL - .02, -2, 16, STONE);
for (let i = 0; i < 35; i++) { const x = X0 + i * (X1 - X0) / 35, w = (X1 - X0) / 35 - .03; addQuad(b, [x, FL + .02, Z1], [x + w, FL + .02, Z1], [x + w, FL + .02, x < -11 ? 20.1 : x > 37 ? 12 : 16.1], [x, FL + .02, x < -11 ? 20.1 : x > 37 ? 12 : 16.1], jitter(b, i % 6 ? DECK : 0x92796a, .07)); }
addBox(b, 37.5, X1, 0, FL - .02, 12, 16, STONE);
addQuad(b, [-10.8, FL + .02, 16], [3.1, FL + .02, 16], [3.1, FL + .02, -2], [-10.8, FL + .02, -2], jitter(b, 0x8d7363, .04));
addBox(b, -7, 2.8, FL, FL + .45, .2, 8.4, 0x9b978d); addQuad(b, [-6.7, FL + .47, 8.1], [2.5, FL + .47, 8.1], [2.5, FL + .47, .5], [-6.7, FL + .47, .5], 0x4c5a38);
for (let i = 0; i < 9; i++) { const x = -5.6 + (i % 5) * 1.9, z = 1.7 + (i % 3) * 2.4; addPolyFrustum(b, { cx: x, cz: z, y0: FL + .4, y1: FL + 1.2 + b.rng() * .7, r0: .85, r1: .3, sides: 7, hex: jitter(b, 0x405032, .15) }); }
{ // Banded retaining wall with a pale coping.
  const f = wallFrame('front', Z1, (X0 + X1) / 2), U = (X1 - X0) / 2;
  for (let i = 0; i < 14; i++) for (let k = 0; k < 4; k++) { const w = 2 * U / 14; panel(b, f, -U + i * w + .04, -U + (i + 1) * w - .04, .1 + k * 2.2, 2.2 + k * 2.2, .03, jitter(b, 0x8d877c, .07)); }
  bar(b, f, -U, U, FL - .25, FL + .12, 0, .2, 0xb3afa5);
  addBox(b, X1, X1 + .2, FL - .25, FL + .12, 12, Z1, 0xb3afa5);
}
handrail(b, [[X0 + .1, FL, Z1 - .15], [X1 - .15, FL, Z1 - .15], [X1 - .15, FL, 12.2], [39.5, FL, 12.2]], { step: 2.4, rails: 3, r: .028, hex: 0x8d9296 });
handrail(b, [[X0 + .1, FL, 22], [X0 + .1, FL, 20.3]], { step: 1.6 });
for (let i = 0; i < 12; i++) { // terrace tables and parasols folded for winter
  const x = 7 + (i % 6) * 3.6, z = 20.4 + Math.floor(i / 6) * 3.8;
  addPolyFrustum(b, { cx: x, cz: z, y0: FL, y1: FL + .74, r0: .06, r1: .06, sides: 6, hex: DARK, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: FL + .74, y1: FL + .79, r0: .5, r1: .5, sides: 10, hex: 0xa49c90, capBot: true });
  for (const s of BOTH) { addBox(b, x + s * .85 - .22, x + s * .85 + .22, FL + .42, FL + .47, z - .22, z + .22, 0x4a4540, 0, { bottom: true }); addBox(b, x + s * 1.05 - .03, x + s * 1.05 + .03, FL, FL + .9, z - .2, z + .2, 0x4a4540); }
}
// Long stair from the park road, up the west side.
steps(b, { u: 26.4, w: 7.6, edge: X0, y0: .2, y1: FL, n: 46, tread: .3, dir: 'x-', hex: 0x958f84, cheek: false, base: 0 });
for (const z of [22.4, 30.4]) { const q = [[X0, z], [X0 - 13.8, z]]; for (const s of BOTH) { const y = s * .14; const k = [[q[0][0], 0, z + y], [q[1][0], 0, z + y], [q[1][0], .5, z + y], [q[0][0], FL + .25, z + y]]; addQuad(b, ...(s < 0 ? k : k.reverse()), STONE); } addQuad(b, [q[1][0], .5, z + .14], [q[0][0], FL + .25, z + .14], [q[0][0], FL + .25, z - .14], [q[1][0], .5, z - .14], 0xb3afa5); addStrut(b, [X0, FL + 1.2, z], [X0 - 13.8, 1.4, z], .04, STEEL); for (let i = 0; i < 8; i++) { const t = i / 7; addStrut(b, [X0 - 13.8 * t, lerp(FL + .2, .4, t), z], [X0 - 13.8 * t, lerp(FL + 1.2, 1.4, t), z], .03, STEEL); } }
// Entrance in the north-west hall: porch, doors and the station name.
{
  const f = wallFrame('front', 20, -19.7);
  addBox(b, -25.6, -13.8, 12.9, 13.2, 20, 23.4, WHITE, 0, { bottom: true });
  for (const x of [-25.2, -19.7, -14.2]) addPolyFrustum(b, { cx: x, cz: 23, y0: FL, y1: 12.9, r0: .14, r1: .14, sides: 8, hex: WHITE, capTop: false });
  for (let i = 0; i < 6; i++) { const u = -3.6 + i * 1.2; panel(b, f, u + .04, u + 1.16, FL, 12.2, .36, 0x5f7680, GLOW); bar(b, f, u - .04, u + .04, FL, 12.3, .3, .44, DARK); }
  bar(b, f, -3.7, 3.7, 12.2, 12.5, .3, .46, DARK);
  bar(b, f, -7.6, 7.6, 13.5, 15.5, .33, .55, 0x2f5a72);
  signText(b, f, '여수해상케이블카', 0, 13.95, 1.12, { d: .58, bucket: GLOW, gap: .22 });
}

// Terminal machinery and ropes.
const T0 = -28.5, T1 = -15.5;
for (const z of [-26, -18.5]) { addBox(b, CX - .55, CX + .55, D, RY + .2, z - .45, z + .45, 0x8b9194); addBox(b, CX - 2.9, CX + 2.9, RY + .1, RY + .55, z - .28, z + .28, DARK, 0, { bottom: true }); }
for (const s of BOTH) {
  const x = CX + s * LX;
  addBox(b, x - .55, x + .55, RY - .1, RY + .95, T0, T1, 0xa9adad, 0, { bottom: true }); addBox(b, x - .62, x + .62, RY + .95, RY + 1.08, T0 - .1, T1, 0x3f6478, 0, { bottom: true });
  addBox(b, x + s * 1.5 - .05, x + s * 1.5 + .05, D + .02, D + .05, T0, T1, 0xb79f58);
}
for (let i = 0; i < 10; i++) { const a = Math.PI * i / 10, c = Math.PI * (i + 1) / 10, p = (q, r, y) => [CX + Math.cos(q) * r, y, T1 + Math.sin(q) * r * .9]; addQuad(b, p(a, LX + .55, RY + .9), p(c, LX + .55, RY + .9), p(c, LX - .55, RY + .9), p(a, LX - .55, RY + .9), 0x3f6478); addQuad(b, p(a, LX + .55, RY - .1), p(c, LX + .55, RY - .1), p(c, LX + .55, RY + .9), p(a, LX + .55, RY + .9), 0xa9adad); }
addPolyFrustum(b, { cx: CX, cz: -18.5, y0: RY + .56, y1: RY + .82, r0: 2.45, r1: 2.45, sides: 20, hex: 0x59636a, capBot: true });
const rope = z => z > T0 ? RY : RY + ((T0 - z) / 20) ** 1.3 * 3.4;
for (const s of BOTH) for (let z = T0; z > -52; z -= 4) addStrut(b, [CX + s * LX, rope(z), z], [CX + s * LX, rope(z - 4), z - 4], .04, 0x2d3032);
const cabin = (x, z, hex) => {
  const y = rope(z) - 4.05, S = 10, lay = [[0, .74], [.8, 1.02], [1.72, .96], [2.1, .5]];
  const pt = (i, k) => { const a = (i + .5) / S * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), r = 1 / Math.max(Math.abs(c), Math.abs(n)) ** .7; return [x + c * r * lay[k][1] * .95, y + lay[k][0], z + n * r * lay[k][1] * 1.05]; };
  for (let k = 0; k < 3; k++) for (let i = 0; i < S; i++) addQuad(b, pt(i + 1, k), pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), k === 1 ? 0x51666f : k ? 0xb9bcba : hex);
  for (let i = 0; i < S; i += 2) addStrut(b, pt(i, 1), pt(i, 2), .05, DARK);
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .02, y1: y + .02, r0: .7, r1: .7, sides: 8, hex: DARK, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.08, y1: y + 2.14, r0: .62, r1: .5, sides: 8, hex: 0x9da1a0 });
  addStrut(b, [x, y + 2.1, z], [x, y + 3.9, z], .06, 0x7d8487); addBox(b, x - .1, x + .1, y + 3.85, y + 4.13, z - .3, z + .3, DARK, 0, { bottom: true });
};
for (const [s, z, c] of [[-1, -26.5, RED], [-1, -21, GREY], [1, -24, RED], [1, -18, GREY], [1, -38, RED], [-1, -46, GREY]]) cabin(CX + s * LX, z, c);
await finishModel(b, id, { quantum: .002, slack: .01, fine: .9 });
