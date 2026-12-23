// Dolsan boarding station of the Yeosu Maritime Cable Car, a Poma gondola
// line opened in 2014 with eight-seat cabins. The station stands on the
// Dolsan Park hill and its ropes leave the back (-Z) over the strait. No
// drawings are published: the hall, terrace, first support and every
// dimension are estimated from how a line of this type works.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(127), id = 'cablecar-yeosu-marine';
const G = 1.5, F2 = 4.6, D = 7.7;      // real ground, first floor, boarding deck
const WHITE = 0xc4c6c1, PALE = 0xaaa9a1, STEEL = 0x9aa1a4, DARK = 0x3d454a, BLUE = 0x3f6478, WOOD = 0x8a6848;
const X = 12, Z0 = -9.5, Z1 = 11, HX = 8.2, H1 = 6, RY = 12.35, LX = 3.1; // block, hall, rope height, half gauge

// Lower block: two floors on a buried plinth.
addBox(b, -X - .35, X + .35, 0, G + .14, Z0 - .35, Z1 + .35, 0x86827a);
addBox(b, -X, X, G, D - .3, Z0, Z1, shade(PALE, .9));
addBox(b, -X - .3, X + .3, D - .34, D, Z0 - .3, Z1 + .3, WHITE, 0, { bottom: true });
const mid = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
for (const [side, U, dist, cz] of [['front', X, Z1, 0], ['back', X, -Z0, 0], ['left', hz, X, mid], ['right', hz, X, mid]]) {
  const f = wallFrame(side, dist, 0, cz), n = Math.round(U / 2);
  for (let i = 0; i <= n; i++) { const u = -U + .2 + i * (2 * U - .4) / n; bar(b, f, u - .2, u + .2, side === 'front' && i * 2 === n ? F2 - .22 : G, D - .34, 0, .2, WHITE); }
  bar(b, f, -U, U, F2 - .22, F2 + .16, 0, .26, WHITE);
  for (let i = 0; i < n; i++) {
    const w = (2 * U - .4) / n, a = -U + .4 + i * w, c = a + w - .4, solid = side === 'back' ? i % 2 : side !== 'front' && i === 0;
    for (const [lo, hi] of [[G + .14, F2 - .22], [F2 + .16, D - .34]]) {
      if (side === 'front' && lo < F2 && i >= n / 2 - 1 && i < n / 2 + 1) continue;
      if (solid) for (let k = 0; k < 9; k++) { const h = (hi - lo) / 9; panel(b, f, a, c, lo + k * h, lo + (k + 1) * h - .03, .03 + (k % 2) * .02, jitter(b, 0x8d8a82, .08)); }
      else curtainWall(b, f, a, c, lo, hi, { cols: 3, rows: 2, d: .04, lit: lo < F2 ? .5 : .3, frame: DARK, bar: .055, spandrel: lo < F2 ? 0 : .12 });
    }
  }
}
// Entrance: recessed sliding doors, canopy on slender posts, blank sign band.
const f = wallFrame('front', Z1);
for (let i = 0; i < 6; i++) {
  const u = -3.6 + i * 1.2;
  panel(b, f, u + .03, u + 1.17, G + .14, F2 - .95, .05, i % 2 ? 0x6f8792 : 0x61767f, GLOW);
  for (const [p, q] of [[u, u + .07], [u + 1.13, u + 1.2]]) bar(b, f, p, q, G + .14, F2 - .95, .04, .14, DARK);
  bar(b, f, u + (i % 2 ? .16 : .98), u + (i % 2 ? .2 : 1.02), G + 1, G + 1.6, .1, .2, 0xb4b8b8);
}
bar(b, f, -3.7, 3.7, F2 - .95, F2 - .22, .04, .2, DARK);
addBox(b, -5.2, 5.2, F2 - .32, F2 - .06, Z1, Z1 + 3.1, WHITE, 0, { bottom: true });
addBox(b, -5.25, 5.25, F2 - .4, F2 + .02, Z1 + 3.1, Z1 + 3.18, BLUE);
for (let i = 0; i < 5; i++) addBox(b, -4.2 + i * 2, -3.8 + i * 2, F2 - .36, F2 - .33, Z1 + 1.2, Z1 + 1.6, 0xe8dcc0, GLOW, { bottom: true });
for (const s of BOTH) addPolyFrustum(b, { cx: s * 4.8, cz: Z1 + 2.7, y0: G, y1: F2 - .3, r0: .11, r1: .11, sides: 10, hex: STEEL });
bar(b, f, -4.6, 4.6, F2 + .5, D - .75, .2, .32, 0x2f3c44);
panel(b, f, -4.4, 4.4, F2 + .64, D - .89, .335, 0x4d6470);
panel(b, f, -4.4, 4.4, F2 + .68, F2 + .8, .345, 0xc9d2d0, GLOW);
paving(b, -8, 8, Z1 + .35, Z1 + 4.3, G + .05, { size: .8, hex: 0x9b958a });

// Boarding hall: a white vault along the line, open to the sea.
const N = 18, HZ = -11.4, hall = q => [Math.cos(q) * HX, D + 2.5 + Math.sin(q) * 5.35];
const len = H1 + 1.2 - HZ, strips = 15;
for (let i = 0; i < N; i++) {
  const [x0, y0] = hall(Math.PI * i / N), [x1, y1] = hall(Math.PI * (i + 1) / N);
  for (let k = 0; k < strips; k++) {
    const z0 = HZ + k * len / strips, z1 = z0 + len / strips, sky = (i === 5 || i === 12) && k % 3 === 1;
    addQuad(b, [x0, y0, z1], [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], sky ? 0x7f929a : jitter(b, WHITE, .04), sky ? GLOW : 0);
    if (i < N - 1) { const nx = x1 / HX, ny = (y1 - D - 2.5) / 5.35; addStrut(b, [x1 + nx * .02, y1 + ny * .02, z0], [x1 + nx * .02, y1 + ny * .02, z1], .035, 0xaeb1ae); }
  }
  // Rolled rim at both ends and the steel arches under the skin.
  for (const z of [HZ, HZ + len]) addStrut(b, [x0, y0, z], [x1, y1, z], .2, i % N < 1 ? BLUE : 0x8fa0a8);
  for (let k = 0; k < 5; k++) { const z = HZ + .9 + k * (len - 1.8) / 4, m = v => [v[0] * .975, D + 2.5 + (v[1] - D - 2.5) * .96, z]; addStrut(b, m([x0, y0]), m([x1, y1]), .11, STEEL); }
}
for (const s of BOTH) {
  addBox(b, Math.min(s * HX, s * (HX - .3)), Math.max(s * HX, s * (HX - .3)), D + 2.35, D + 2.62, HZ, HZ + len, STEEL, 0, { bottom: true });
  for (let k = 0; k < 5; k++) { const z = HZ + .9 + k * (len - 1.8) / 4; addBox(b, s * (HX - .15) - .14, s * (HX - .15) + .14, D, D + 2.4, z - .14, z + .14, STEEL); }
  const g = wallFrame(s > 0 ? 'right' : 'left', HX - .15, 0, (Z0 + H1) / 2);
  curtainWall(b, g, -(H1 - Z0) / 2, (H1 - Z0) / 2, D, D + 2.35, { cols: 10, rows: 2, d: -.05, lit: .25, frame: DARK, bar: .05 });
}
// Glazed gable to the terrace, cut to the arch.
{
  const cols = 14, w = 2 * (HX - .2) / cols, g = wallFrame('front', H1), top = u => D + 2.5 + 5.1 * Math.sqrt(Math.max(0, 1 - (u / HX) ** 2));
  for (let i = 0; i < cols; i++) {
    const u0 = -HX + .2 + i * w, u1 = u0 + w, rows = [D, D + 2.35, D + 4.3, D + 6.1, D + 9];
    for (let k = 0; k < 4; k++) {
      const lo = rows[k], h0 = Math.min(rows[k + 1], top(u0)), h1 = Math.min(rows[k + 1], top(u1));
      if (h0 <= lo && h1 <= lo) continue;
      const lit = b.rng() < .3, hex = lit ? shade(HUE.glassPale, .8 + b.rng() * .4) : jitter(b, 0x4a636f, .2);
      addQuad(b, g(u0, lo), g(u1, lo), g(u1, Math.max(lo, h1)), g(u0, Math.max(lo, h0)), hex, lit ? GLOW : 0);
      bar(b, g, u0, u1, lo - .035, lo + .035, 0, .1, DARK);
    }
    bar(b, g, u0 - .035, u0 + .035, D, top(u0), 0, .14, DARK);
  }
  for (const s of BOTH) bar(b, g, s * 1.15 - 1.05, s * 1.15 + 1.05, D + .05, D + 2.3, .02, .09, 0x6f8792, GLOW);
}
// Terrace with a timber deck, rail, benches and coin viewers.
for (let z = H1 + .15; z < Z1 - .1; z += .3) addQuad(b, [-X + .15, D + .02, z + .27], [X - .15, D + .02, z + .27], [X - .15, D + .02, z], [-X + .15, D + .02, z], jitter(b, WOOD, .14));
for (const s of BOTH) {
  handrail(b, [[0, D, Z1 + .15], [s * (X + .15), D, Z1 + .15], [s * (X + .15), D, s > 0 ? 9.6 : Z0]], { step: 1.5, r: .025 });
  addBox(b, s * 6.5 - 1.1, s * 6.5 + 1.1, D + .4, D + .5, 8.1, 8.6, WOOD, 0, { bottom: true });
  for (const k of BOTH) addBox(b, s * 6.5 + k * .8 - .06, s * 6.5 + k * .8 + .06, D, D + .4, 8.15, 8.55, DARK);
  addPolyFrustum(b, { cx: s * 3.2, cz: 10.4, y0: D, y1: D + 1.15, r0: .13, r1: .07, sides: 8, hex: DARK });
  addStrut(b, [s * 3.2, D + 1.3, 10.15], [s * 3.2, D + 1.38, 10.75], .13, BLUE);
}
handrail(b, [[X + .15, D, 6.2], [X + .15, D, Z0]], { step: 1.5, r: .025 });
// Outside stair from the plaza to the terrace, along the east wall.
{
  const n = 38, z1 = 7.9, tread = .36, w0 = X + .4, w1 = X + 2.3;
  addBox(b, X, w1, D - .3, D, z1, z1 + 1.7, PALE, 0, { bottom: true });
  for (let i = 0; i < n; i++) {
    const y = D - (i + 1) * (D - G) / (n + 1), z = z1 - i * tread;
    addBox(b, w0, w1, y - .22, y, z - tread, z + .02, i % 2 ? 0x98948b : 0x8f8b83, 0, { bottom: true });
  }
  const zb = z1 - n * tread;
  for (const x of [w0, w1]) {
    addStrut(b, [x, D - .25, z1], [x, G + .05, zb], .13, STEEL);
    addStrut(b, [x, D + 1, z1], [x, G + 1.1, zb], .035, STEEL);
    for (let i = 0; i <= 9; i++) { const t = i / 9; addStrut(b, [x, D - t * (D - G - .1), z1 - t * n * tread], [x, D + 1 - t * (D - G - .1), z1 - t * n * tread], .022, STEEL); }
  }
  for (const z of [z1 + 1.4, 3.4, -.6]) for (const x of [w1 - .15]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: z > z1 ? D - .3 : D - .35 - (z1 - z) / tread * (D - G) / (n + 1), r0: .13, r1: .13, sides: 8, hex: STEEL });
  handrail(b, [[w1, D, z1], [w1, D, z1 + 1.7], [X + .15, D, z1 + 1.7]], { step: 1.2, r: .025 });
}

// Detachable-grip terminal: housing, bullwheel, cabin rail and tyre drive.
const T0 = -9.8, T1 = 2.4;
for (const z of [-7.4, -.6]) { addBox(b, -.55, .55, D, RY + .2, z - .45, z + .45, 0x8b9194); addBox(b, -2.9, 2.9, RY + .1, RY + .55, z - .28, z + .28, DARK, 0, { bottom: true }); }
for (const s of BOTH) {
  const x = s * LX;
  addBox(b, x - .55, x + .55, RY - .1, RY + .95, T0, T1, 0xa9adad, 0, { bottom: true });
  addBox(b, x - .62, x + .62, RY + .95, RY + 1.08, T0 - .1, T1, BLUE, 0, { bottom: true });
  for (let z = T0 + .8; z < T1; z += 1.1) addPolyFrustum(b, { cx: x - s * .72, cz: z, y0: RY - .05, y1: RY + .12, r0: .26, r1: .26, sides: 8, hex: 0x25282a, capBot: true });
  addBox(b, x - .6, x + .6, RY - .02, RY + .1, T0 - .6, T0, DARK, 0, { bottom: true });
  // Queue rails and a lit edge line on the platform.
  addBox(b, x + s * 1.5 - .05, x + s * 1.5 + .05, D + .02, D + .05, T0 + .8, T1 + 1, 0xb79f58);
  handrail(b, [[x + s * 2.3, D, -4.6], [x + s * 2.3, D, 3.2]], { step: 1.6, rails: 2, r: .022 });
}
for (let i = 0; i < 12; i++) { // rail round the end, over the bullwheel
  const a = Math.PI * i / 12, c = Math.PI * (i + 1) / 12, p = (q, r, y) => [Math.cos(q) * r, y, T1 + Math.sin(q) * r * .9];
  addQuad(b, p(a, LX + .55, RY + .9), p(c, LX + .55, RY + .9), p(c, LX - .55, RY + .9), p(a, LX - .55, RY + .9), BLUE);
  addQuad(b, p(a, LX + .55, RY - .1), p(c, LX + .55, RY - .1), p(c, LX + .55, RY + .9), p(a, LX + .55, RY + .9), 0xa9adad);
  addQuad(b, p(a, LX - .55, RY - .1), p(c, LX - .55, RY - .1), p(c, LX + .55, RY - .1), p(a, LX + .55, RY - .1), 0x777d80);
}
addPolyFrustum(b, { cx: 0, cz: -.6, y0: RY + .56, y1: RY + .82, r0: 2.45, r1: 2.45, sides: 24, hex: 0x59636a, capBot: true });
addPolyFrustum(b, { cx: 0, cz: -.6, y0: RY + .82, y1: RY + 1.3, r0: .5, r1: .4, sides: 10, hex: DARK });

// Rope path: level in the hall, then up over the first support.
const PZ = -20.4, PY = 18.3, rope = z => z > T0 ? RY : z > PZ ? RY + (PY - RY) * ((T0 - z) / (T0 - PZ)) ** 1.18 : PY + (PZ - z) * .42;
for (const s of BOTH) for (let z = 1; z > -24.6; z -= 1) addStrut(b, [s * LX, rope(z), z], [s * LX, rope(z - 1), z - 1], .035, 0x2d3032);

// Eight-seat cabin hung from its grip.
const cabin = (x, z, hex) => {
  const y = rope(z) - 4.05, S = 12;
  const lay = [[0, .74], [.16, .95], [.8, 1.02], [1.72, .96], [2, .8], [2.1, .5]];
  const pt = (i, k) => { const a = (i + .5) / S * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), r = 1 / Math.max(Math.abs(c), Math.abs(n)) ** .7; return [x + c * r * lay[k][1] * .95, y + lay[k][0], z + n * r * lay[k][1] * 1.05]; };
  for (let k = 0; k < 5; k++) for (let i = 0; i < S; i++) {
    const c = k === 2 ? 0x51666f : k > 2 ? 0xb9bcba : hex, lamp = k === 2 && i % 6 === 2;
    addQuad(b, pt(i + 1, k), pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), lamp ? 0x7d9096 : typeof c === 'number' ? shade(c, k ? 1 : .6) : c, lamp ? GLOW : 0);
    if (k === 2 && i % 3 === 0) addStrut(b, pt(i, 2), pt(i, 3), .045, DARK);
  }
  for (const k of [2, 3]) for (let i = 0; i < S; i++) addStrut(b, pt(i, k), pt(i + 1, k), .035, DARK);
  addBox(b, x - .5, x + .5, y + 2.08, y + 2.16, z - .5, z + .5, 0x9da1a0);
  for (const s of BOTH) addStrut(b, [x, y + 2.14, z + s * .45], [x, y + 2.5, z], .05, DARK);
  addStrut(b, [x, y + 2.48, z], [x, y + 3.9, z], .06, 0x7d8487);
  addBox(b, x - .1, x + .1, y + 3.85, y + 4.13, z - .3, z + .3, DARK, 0, { bottom: true });
};
const RED = 0x9a3b32, GREY = 0xa3a8a8;
for (const [s, z, c] of [[-1, -7.2, RED], [-1, -3.2, GREY], [1, -6.4, RED], [1, -2.2, RED], [1, -16, RED], [-1, -23.4, GREY]]) cabin(s * LX, z, c);

// First support: a four-legged lattice mast, crossarm and sheave trains.
const mast = (i, y) => { const t = (y - G) / (20.1 - G), r = 1.9 - 1.2 * t; return [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4].map((v, k) => v * r + (k ? PZ : 0)); };
const M = (i, y) => { const [x, z] = mast(i, y); return [x, y, z]; };
addBox(b, -2.6, 2.6, 0, G + .5, PZ - 2.6, PZ + 2.6, 0x8d897f);
const lv = [G + .5, 4.9, 7.6, 10, 12.2, 14.2, 16, 17.6, 19, 20.1];
for (let i = 0; i < 4; i++) {
  addStrut(b, M(i, lv[0]), M(i, 20.1), .15, STEEL);
  addBox(b, M(i, 2)[0] - .35, M(i, 2)[0] + .35, G + .5, G + .7, M(i, 2)[2] - .35, M(i, 2)[2] + .35, DARK);
  for (let k = 0; k + 1 < lv.length; k++) {
    addStrut(b, M(i, lv[k]), M(i + 1, lv[k + 1]), .06, STEEL); addStrut(b, M(i + 1, lv[k]), M(i, lv[k + 1]), .06, STEEL);
    addStrut(b, M(i, lv[k + 1]), M(i + 1, lv[k + 1]), .07, STEEL);
  }
}
addBox(b, -4.2, 4.2, 18.85, 19.35, PZ - .4, PZ + .4, STEEL, 0, { bottom: true });
for (const s of BOTH) {
  const x = s * LX;
  addStrut(b, [x, 18.9, PZ], [x, 17.7, PZ], .16, DARK);
  for (let k = 0; k < 6; k++) { // wheels turn about X; the rope rides on top
    const z = PZ - 1.5 + k * .6, y = rope(z) - .2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = (i + 1) / 8 * Math.PI * 2, p = (q, d) => [x + d, y + Math.sin(q) * .2, z + Math.cos(q) * .2]; addQuad(b, p(a, -.07), p(c, -.07), p(c, .07), p(a, .07), 0x2a2d2f); addQuad(b, [x + s * .07, y, z], p(a, s * .07), p(c, s * .07), [x + s * .07, y, z], 0x59636a); }
  }
  addStrut(b, [x + s * .16, rope(PZ - 1.7) - .22, PZ - 1.7], [x + s * .16, rope(PZ + 1.7) - .22, PZ + 1.7], .09, BLUE);
  addBox(b, x + s * .3 - .02, x + s * .95, 17.55, 17.62, PZ - 1.8, PZ + 1.8, 0x7e8588, 0, { bottom: true });
  handrail(b, [[x + s * .95, 17.6, PZ - 1.8], [x + s * .95, 17.6, PZ + 1.8]], { step: 1.2, rails: 2, r: .02 });
  for (const z of BOTH) addStrut(b, [x + s * .6, 17.6, PZ + z * 1.2], [x + s * .6, 18.9, PZ + z * .3], .04, STEEL);
}
for (const s of BOTH) addStrut(b, [s * .25, G + .5, PZ + 1.95], [s * .25, 19.4, PZ + .8], .03, 0xa8874a);
for (let y = 2.4; y < 19.2; y += .5) { const z = PZ + 1.95 - (y - 2) / 17.4 * 1.15; addStrut(b, [-.25, y, z], [.25, y, z], .02, 0xa8874a); }
addStrut(b, [0, 20.1, PZ], [0, 21.6, PZ], .06, DARK);
for (let i = 0; i < 4; i++) addStrut(b, M(i, 20.1), [0, 20.9, PZ], .06, STEEL);
addPolyFrustum(b, { cx: 0, cz: PZ, y0: 21.55, y1: 21.84, r0: .14, r1: .1, sides: 8, hex: 0xa5483c, bucket: GLOW });
steps(b, { u: 0, w: 7.6, edge: Z1 + 4.3, y0: G - .1, y1: G + .05, n: 1, base: 0, cheek: false });
await finishModel(b, id, { skirt: { boxes: [[-12.3, 12.3, -9.8, 11.3]], depth: 3, hex: 0xb7b4ad }, fine: .8 });
