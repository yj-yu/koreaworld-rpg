// Mokpo Marine Cable Car, north (Bukhang) station. The outline and the 14.5 m
// height are the building record in public/korea/m_-4_19.bin at 34.79942 N,
// 126.37005 E, which also carries two shops named for this branch. Tourist
// records list shops on two floors; POMA lists a 10-seat gondola. The hall
// roof, facade, colours and first support tower are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(323, [.62, .5, .32]), id = 'mokpo-cablecar-north', G = 1.5;
const white = 0xc9ccc8, pale = 0xb4b8b5, frame = 0x59636a, conc = 0x9d9b94, glass = 0x526b76, red = 0x8e3b33;
const P = [[-28.3, -11.6], [-28.9, 13.9], [-16.2, 13.9], [-16.2, 17.6], [-.2, 17.6], [-.2, 22.3], [16.2, 22.3], [16.7, -12.5], [18.2, -12.5], [18.2, -18], [-8.3, -25.8]];
const L1 = G + 4.3, L2 = G + 8.5, HX0 = -15.6, HX1 = 16.2, HZ0 = -12, HZ1 = 20.6;   // floors and hall extents

const cap = (ring, y, hex) => { for (const t of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), [])) {
  const [p, q, r] = t.map(i => ring[i]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
  addTri(b, ...(up ? [p, q, r] : [p, r, q]).map(v => [v[0], y, v[1]]), hex); } };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { l, f: (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d] }; };
const edges = P.map((p, i) => edge(p, P[(i + 1) % P.length]));

// Two shop floors: glazed bays between piers, white panel bands above.
edges.forEach(({ l, f }, i) => {
  const small = l < 3, back = i === 0 || i > 6, n = Math.max(1, Math.round(l / 4.1)), w = l / n;
  panel(b, f, 0, l, 0, G + .5, 0, conc);
  bar(b, f, -.05, l + .05, 0, G + .12, 0, .16, 0x85837c);
  if (small) panel(b, f, 0, l, G + .5, L2, 0, white);
  else for (let k = 0; k < n; k++) {
    const a = k * w + .28, c = (k + 1) * w - .28;
    if (back && (k * 7 + i) % 3 === 1) {   // plant room louvres and service doors
      panel(b, f, a, c, G + .12, L1 - .9, 0, 0x7d8386);
      for (let y = G + .7; y < L1 - 1.1; y += .28) bar(b, f, a + .1, c - .1, y, y + .12, 0, .08, 0x687074);
    } else curtainWall(b, f, a, c, G + .5, L1 - .9, { cols: 3, rows: 2, glass, frame, lit: back ? .15 : .5, d: -.02, bar: .06, depth: .08 });
    bar(b, f, k * w - .28, k * w + .28, G + .12, L1 - .9, 0, .18, pale);
    curtainWall(b, f, k * w + .1, (k + 1) * w - .1, L1 + .25, L2 - 1.15, { cols: 3, rows: 2, glass, frame, lit: back ? .1 : .32, d: -.02, bar: .05, depth: .07, spandrel: .08 });
    bar(b, f, k * w - .1, k * w + .1, L1 + .25, L2 - 1.15, -.02, .3, white);
  }
  for (const [y0, y1, d, hex] of [[L1 - .9, L1 + .25, .24, white], [L2 - 1.15, L2 + .35, .34, white], [L2 + .35, L2 + .45, .4, pale]]) bar(b, f, -.1, l + .1, y0, y1, -.05, d, hex);
  if (!small) for (let k = 1; k < Math.round(l / 2.05); k++) { const u = k * l / Math.round(l / 2.05);
    panel(b, f, u - .012, u + .012, L2 - 1.1, L2 + .32, .346, 0x8d918e); panel(b, f, u - .012, u + .012, L1 - .86, L1 + .22, .246, 0x8d918e); }
  bar(b, f, .1, l - .1, L1 - .97, L1 - .9, .02, .2, 0xffe2b0, i > 0 && i < 7 && !small ? GLOW : 0);
  // A muted sea-blue line runs under the parapet.
  panel(b, f, 0, l, L2 - 1.05, L2 - .87, .35, 0x3f6a78);
});
cap(P, L2, 0x8b8c88);
// Terrace balustrade on the roof of the west wing.
handrail(b, [[-15.9, L2 + .45, 13.8], [-28.7, L2 + .45, 13.8], [-28.1, L2 + .45, -11.4], [-14, L2 + .45, -21.6]], { h: .75, step: 1.8, rails: 2 });
paving(b, -28, HX0, -9.5, 13.2, L2 + .06, { size: 1.8, hex: 0x928f86 });
for (const [x, z] of [[-24.8, 9.8], [-24.8, 2], [-20, 9.8]]) {
  addPolyFrustum(b, { cx: x, cz: z, y0: L2, y1: L2 + .75, r0: .5, r1: .55, sides: 10, hex: 0x7a6350 });
  addStrut(b, [x, L2, z], [x, L2 + 2.5, z], .035, frame);
  addPolyFrustum(b, { cx: x, cz: z, y0: L2 + 2.15, y1: L2 + 2.75, r0: 1.5, r1: .05, sides: 8, hex: 0xb9b19e, altHex: 0x5d8290, capTop: false, capBot: true });
}
for (const [x, z, w, d, h] of [[-19, -13.5, 2.4, 1.6, 1.5], [-15, -16.5, 2.4, 1.6, 1.5], [-8, -19.5, 3.2, 2, 1.9], [2, -17, 2, 2, 1.4]]) {
  addBox(b, x - w, x + w, L2, L2 + h, z - d, z + d, 0x9aa0a0);
  for (let y = L2 + .3; y < L2 + h - .2; y += .24) addBox(b, x - w - .03, x + w + .03, y, y + .1, z - d - .03, z + d + .03, 0x7f8686);
}

// Boarding hall: a swept white roof on raking steel, open to the south.
const R = (x, z) => { const t = (z - HZ0 + 2) / (HZ1 - HZ0 + 2), u = (x - .3) / 17.6; return G + 13.45 + 1.35 * Math.max(0, t) ** 1.7 + .75 * (1 - u * u) - .35 * u; };
const nx = 24, nz = 16, X0 = HX0 - 1.7, X1 = HX1 + 1.7, Z0 = HZ0 - 1.6, Z1 = HZ1 + .8;
const gx = i => X0 + (X1 - X0) * i / nx, gz = (j, x) => Z0 + (Z1 + 1.1 * (1 - ((x - .3) / 17.6) ** 2) - Z0) * j / nz;
const r = (i, j, d = 0) => { const x = gx(i), z = gz(j, x); return [x, R(x, z) + d, z]; };
for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
  const sky = i % 6 === 3 && j > 2 && j < 13;
  addQuad(b, r(i, j + 1, .42), r(i + 1, j + 1, .42), r(i + 1, j, .42), r(i, j, .42), sky ? jitter(b, 0x5f7f8d, .1) : jitter(b, white, .035));
  addQuad(b, r(i, j), r(i + 1, j), r(i + 1, j + 1), r(i, j + 1), i % 4 === 2 && j % 3 === 1 ? 0xffe9c4 : 0xa9aca8, i % 4 === 2 && j % 3 === 1 ? GLOW : 0);
}
for (let i = 0; i < nx; i++) { addQuad(b, r(i, nz), r(i + 1, nz), r(i + 1, nz, .42), r(i, nz, .42), pale); addQuad(b, r(i + 1, 0), r(i, 0), r(i, 0, .42), r(i + 1, 0, .42), pale); }
for (let j = 0; j < nz; j++) { addQuad(b, r(0, j), r(0, j + 1), r(0, j + 1, .42), r(0, j, .42), pale); addQuad(b, r(nx, j + 1), r(nx, j), r(nx, j, .42), r(nx, j + 1, .42), pale); }
for (let i = 0; i <= nx; i += 2) for (let j = 0; j < nz; j++) { const p = r(i, j, .44), q = r(i, j + 1, .44); addQuad(b, [q[0] - .05, q[1], q[2]], [q[0] + .05, q[1], q[2]], [p[0] + .05, p[1], p[2]], [p[0] - .05, p[1], p[2]], 0x9fa4a2); }
// Glazed side and rear walls following the roof, with steel columns.
for (const [p, q, n] of [[[HX0, HZ0], [HX0, HZ1 - 3], 10], [[HX1, HZ1 - 3], [HX1, HZ0], 10], [[HX1, HZ0], [HX0, HZ0], 11]]) {
  const { l, f } = edge(p, q);
  for (let k = 0; k < n; k++) {
    const a = k * l / n, c = (k + 1) * l / n, top = u => { const v = f(u, 0); return R(v[0], v[2]) - .02; }, lit = b.rng() < .4;
    panel(b, f, a, c, L2, L2 + 1.05, 0, white);
    addQuad(b, f(a, L2 + 1.05), f(c, L2 + 1.05), f(c, top(c)), f(a, top(a)), lit ? shade(HUE.glassPale, .9) : jitter(b, glass, .2), lit ? GLOW : 0);
    addQuad(b, f(c, L2, -.02), f(a, L2, -.02), f(a, top(a), -.02), f(c, top(c), -.02), 0x6a7b83);
    const m = [f(a, L2 + .1, .12), f(a, top(a) + .05, .32)]; addStrut(b, m[0], m[1], .12, white);
    bar(b, f, a, c, L2 + 2.45, L2 + 2.53, 0, .07, frame); bar(b, f, a, c, L2 + 1.02, L2 + 1.1, 0, .09, frame);
    bar(b, f, (a + c) / 2 - .03, (a + c) / 2 + .03, L2 + 1.05, Math.min(top(a), top(c)) - .02, 0, .07, frame);
  }
}
for (const x of [HX0 + .4, -7.8, .3, HX1 - .4]) for (const z of [HZ1 - 3, HZ1 - .9]) if (x < 0 || x > 16 || z < HZ1 - 2) addStrut(b, [x, L2, z - .6], [x, R(x, z + .4), z + .4], .2, white);
for (const z of [-6, 1, 8, 15]) for (const s of [HX0 + .1]) { const x1 = HX1 - .1; for (let k = 0; k < 8; k++) { const a = s + (x1 - s) * k / 8, c = s + (x1 - s) * (k + 1) / 8; addStrut(b, [a, R(a, z) - .16, z], [c, R(c, z) - .16, z], .15, pale); } }
addBox(b, HX0, HX1, L2, L2 + .1, HZ0, 17.4, 0x86857f);
addBox(b, .1, 15.9, L2, L2 + .1, 17.4, 22, 0x86857f);
handrail(b, [[-15.3, L2 + .1, 17.2], [0, L2 + .1, 17.2], [0, L2 + .1, 22], [2.2, L2 + .1, 22]], { h: 1.15, step: 1.5 });
handrail(b, [[14, L2 + .1, 22], [15.9, L2 + .1, 22], [15.9, L2 + .1, 17.8]], { h: 1.15, step: 1.5 });
addBox(b, 6.1, 9.9, L2 + .1, L2 + .16, -4, 21.5, 0xa58d3c);   // yellow warning edges of the island
addBox(b, 6.3, 9.7, L2 + .1, L2 + .18, -4, 21.3, 0x8f8e88);

// Gondola line: horizontal rope in the hall, then the first tower.
const rope = L2 + 4.15, cx = 8, half = 3.4, zb = 17.5, TZ = 29.3, TY = G + 18.4;
const ry = z => z < zb ? rope : rope + (z - zb) * (TY - rope) / (TZ - zb);
for (const s of BOTH) {
  const x = cx + s * half;
  addStrut(b, [x, rope, -3.5], [x, rope, zb], .035, 0x33383b);
  addStrut(b, [x, rope, zb], [x, TY, TZ], .035, 0x33383b);
  addStrut(b, [x, TY, TZ], [x, TY + .7, TZ + 3.1], .035, 0x33383b);
  addBox(b, x + s * .45 - .2, x + s * .45 + .2, rope + .35, rope + .75, -4.5, zb + 1, 0x6e7679, 0, { bottom: true });
  for (let z = -4; z < zb; z += .8) addBox(b, x - .02 + s * .12, x + .1 + s * .12, rope + .05, rope + .38, z, z + .36, 0x2f3437, 0, { bottom: true });
  for (const z of [-3, 5, 13]) addStrut(b, [x + s * .45, rope + .7, z], [x + s * .45, R(x, z), z], .09, frame);
}
addPolyFrustum(b, { cx, cz: -3.5, y0: rope - .16, y1: rope + .1, r0: half, r1: half, sides: 28, hex: 0xa88b3c, capBot: true });
addPolyFrustum(b, { cx, cz: -3.5, y0: L2, y1: rope + .6, r0: .7, r1: .5, sides: 10, hex: 0x71797c });
addBox(b, cx - 2.6, cx + 2.6, rope + .4, rope + .85, -6.5, -.6, 0x8d9699, 0, { bottom: true });

function cabin(x, z, y, hue) {
  const W = 1.02, D = 1.18, C = .34, top = y - 1.35;   // half sizes, chamfer, cabin roof
  const ring = (k, h) => [[-W + C, D], [W - C, D], [W, D - C], [W, -D + C], [W - C, -D], [-W + C, -D], [-W, -D + C], [-W, D - C]].map(([u, v]) => [x + u * k, h, z + v * k]);
  const y0 = top - 2.4, S = [[.82, y0, hue], [1, y0 + .35, hue], [1, y0 + .95, 0x41606e], [.95, y0 + 1.95, 0xd0d0ca], [.7, top, 0xd0d0ca]].map(([k, h, c]) => ({ r: ring(k, h), c }));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const n = (i + 1) % 8, lit = j === 2 && i % 2 === 0; addQuad(b, S[j].r[i], S[j].r[n], S[j + 1].r[n], S[j + 1].r[i], lit ? 0x7c96a0 : S[j].c, lit ? GLOW : 0); }
  for (let i = 1; i < 7; i++) { addTri(b, S[4].r[0], S[4].r[i], S[4].r[i + 1], 0xc6c7c2); addTri(b, S[0].r[0], S[0].r[i + 1], S[0].r[i], 0x4a4f52); }
  for (let i = 0; i < 8; i++) addStrut(b, S[2].r[i], S[3].r[i], .035, 0x2f383d);
  for (const s of BOTH) { addStrut(b, [x + s * (W + .05), y0 + 1.05, z - .9], [x + s * (W + .05), y0 + 1.05, z + .9], .03, 0x2f383d); addStrut(b, [x, y0 + .4, z + s * (D + .02)], [x, y0 + 1.9, z + s * (D * .97 + .02)], .025, 0x2f383d); }
  addStrut(b, [x, top - .05, z], [x, y - .55, z], .07, frame); addStrut(b, [x, y - .55, z], [x + .0, y, z], .05, frame);
  addBox(b, x - .1, x + .1, y - .12, y + .12, z - .3, z + .3, 0x3a4043, 0, { bottom: true });
}
let q = 0;
for (const s of BOTH) for (const z of s < 0 ? [1.5, 5.2, 14.5, 24.6] : [3, 8.6, 12.4, 20.2]) cabin(cx + s * half, z, ry(z), q++ % 4 === 2 ? 0xb9beba : red);

// First support tower: tapered steel tube, cross-arm, sheave trains, walkways.
addPolyFrustum(b, { cx, cz: TZ, y0: 0, y1: G + .5, r0: 1.7, r1: 1.7, sides: 12, hex: conc });
addPolyFrustum(b, { cx, cz: TZ, y0: G + .5, y1: G + .7, r0: 1.05, r1: 1.05, sides: 14, hex: frame });
for (let k = 0; k < 4; k++) addPolyFrustum(b, { cx, cz: TZ, y0: G + .7 + k * 4.35, y1: G + .7 + (k + 1) * 4.35, r0: .78 - k * .07, r1: .71 - k * .07, sides: 14, hex: white, capTop: k === 3 });
for (let k = 1; k < 4; k++) addPolyFrustum(b, { cx, cz: TZ, y0: G + .62 + k * 4.35, y1: G + .78 + k * 4.35, r0: .86 - k * .07, r1: .86 - k * .07, sides: 14, hex: pale, capBot: true });
addBox(b, cx - half - .7, cx + half + .7, TY - .95, TY - .4, TZ - .32, TZ + .32, white, 0, { bottom: true });
for (const s of BOTH) {
  const x = cx + s * half, tilt = z => TY + (z - TZ) * .33;
  addStrut(b, [x + s * .16, tilt(TZ - 2.2) - .28, TZ - 2.2], [x + s * .16, tilt(TZ + 2.2) - .28, TZ + 2.2], .1, frame);
  for (let k = 0; k < 8; k++) { const z = TZ - 2.05 + k * .585; for (let m = 0; m < 6; m++) { const a = m / 6 * 6.283, c = (m + 1) / 6 * 6.283, pt = (t, d) => [x + d, tilt(z) - .2 + Math.sin(t) * .21, z + Math.cos(t) * .21]; for (const d of [-.07, .07]) addTri(b, ...(d > 0 ? [[x + d, tilt(z) - .2, z], pt(c, d), pt(a, d)] : [[x + d, tilt(z) - .2, z], pt(a, d), pt(c, d)]), 0x2c3134); addQuad(b, pt(a, -.07), pt(a, .07), pt(c, .07), pt(c, -.07), 0x3a4043); } }
  const w0 = x + s * .42, w1 = x + s * .98;
  addQuad(b, [Math.min(w0, w1), tilt(TZ + 2.3) - .75, TZ + 2.3], [Math.max(w0, w1), tilt(TZ + 2.3) - .75, TZ + 2.3], [Math.max(w0, w1), tilt(TZ - 2.3) - .75, TZ - 2.3], [Math.min(w0, w1), tilt(TZ - 2.3) - .75, TZ - 2.3], 0x7d8587);
  handrail(b, [[w1, tilt(TZ - 2.3) - .75, TZ - 2.3], [w1, tilt(TZ + 2.3) - .75, TZ + 2.3]], { h: 1.1, step: 1.15, rails: 2, hex: 0xa88b3c });
  addStrut(b, [cx + s * .45, TY - .5, TZ], [cx + s * (half - .4), TY + 2.1, TZ], .1, white);
  addStrut(b, [cx + s * (half + .5), TY - .5, TZ], [cx + s * (half + .5), TY + 2.1, TZ], .1, white);
}
addBox(b, cx - half - .8, cx + half + .8, TY + 2.05, TY + 2.3, TZ - .12, TZ + .12, white, 0, { bottom: true });
for (const s of BOTH) addStrut(b, [cx - 1.02, G + .7, TZ + s * .24], [cx - .75, TY - .4, TZ + s * .24], .025, frame);
for (let y = G + 1; y < TY - .5; y += .5) { const x = cx - 1.02 + .27 * (y - G - .7) / (TY - G - 1.1); addStrut(b, [x, y, TZ - .24], [x, y, TZ + .24], .018, frame); }
addBox(b, cx - .12, cx + .12, TY + 2.3, TY + 2.5, TZ - .12, TZ + .12, 0xb04a35, GLOW);

// Entrance: canopy on slim posts, automatic doors, steps, paving and planting.
const ef = edges[5].f;
addBox(b, 2.4, 13.6, L1 - .75, L1 - .45, 22.3, 26.2, white, 0, { bottom: true });
addBox(b, 2.6, 13.4, L1 - .8, L1 - .75, 22.6, 25.9, 0xb6b8b3, 0, { bottom: true });
for (let i = 0; i < 5; i++) addBox(b, 3.8 + i * 2.1 - .25, 3.8 + i * 2.1 + .25, L1 - .84, L1 - .8, 24, 24.5, 0xffe9c4, GLOW, { bottom: true });
for (const x of [3, 8, 13]) addStrut(b, [x, G, 25.8], [x, L1 - .75, 25.8], .1, frame);
for (const c of [6.2, 10.2]) { bar(b, ef, c - 1.35, c + 1.35, G + .12, G + 2.95, .02, .2, frame); for (const s of BOTH) panel(b, ef, c + (s < 0 ? -1.22 : .04), c + (s < 0 ? -.04 : 1.22), G + .16, G + 2.6, .21, 0x8fa5ab, GLOW); }
paving(b, -.2, 16.2, 22.45, 26.4, G + .09, { size: 1.35, hex: 0x99968c });
addBox(b, -.2, 16.2, 0, G + .07, 22.4, 26.4, 0x85837c);
paving(b, -15.8, -.6, 17.8, 22.2, G + .05, { size: 1.5, hex: 0x99968c });
let seed = 3;
for (const [x, z, w] of [[-13.2, 19.4, 1.5], [-8.2, 19.4, 1.5], [-3.2, 19.4, 1.5], [-26, 16.2, 2], [-20, 16.2, 2]]) {
  addBox(b, x - w, x + w, G - .2, G + .5, z - .5, z + .5, 0x8a857a); addBox(b, x - w + .1, x + w - .1, G + .5, G + .54, z - .4, z + .4, 0x4d4334);
  for (let k = -1; k <= 1; k++) addBlob(b, { x: x + k * w * .55, y: G + .78, z, rx: w * .36, ry: .42, rz: .42, midHex: k ? 0x4d6240 : 0x5c6f45, jit: .3, seed: seed += 5 });
}
for (let i = 0; i < 6; i++) { const x = 1 + i * 2.8; addPolyFrustum(b, { cx: x, cz: 26.75, y0: 0, y1: G + .8, r0: .09, r1: .09, sides: 8, hex: 0x83888a }); }
await finishModel(b, id, { quantum: .002, skirt: { boxes: [[-28.7, -16.2, -11.5, 13.8], [-16.2, 16.6, -17.9, 17.5]], depth: 7, hex: 0xb7b4ad } });
