// Mokpo Marine Cable Car, north (Bukhang) station. The outline and the 14.5 m
// height are the building record in public/korea/m_-4_19.bin at 34.79942 N,
// 126.37005 E. Tourist records list shops on two floors; POMA lists a 10-seat
// gondola. Seen from above it is one long white slab roof over the gondola hall,
// green parking decks with cars on both sides, a dark roof on the south west wing
// and pale terraces below; the slab runs 5 degrees off the outer walls. Facade,
// openings, interior and the first support tower are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(323, [.62, .5, .32]), id = 'mokpo-cablecar-north', G = 1.5;
const white = 0xc9ccc8, pale = 0xb4b8b5, frame = 0x59636a, conc = 0x9d9b94, glass = 0x526b76, red = 0x8e3b33;
const TURN = .091, tc = Math.cos(TURN), ts = Math.sin(TURN);     // map outline turned into the frame of the hall
const P = [[-28.3, -11.6], [-28.9, 13.9], [-16.2, 13.9], [-16.2, 17.6], [-.2, 17.6], [-.2, 22.3], [16.2, 22.3], [16.7, -12.5], [18.2, -12.5], [18.2, -18], [-8.3, -25.8]].map(([x, z]) => [x * tc + z * ts, z * tc - x * ts]);
const L1 = G + 4.3, L2 = G + 8.5, HX0 = -13, HX1 = .6, HZ0 = -20.6, HZ1 = 10.8;   // floors and hall extents

const cap = (ring, y, hex) => { for (const t of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), [])) {
  const [p, q, r] = t.map(i => ring[i]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
  addTri(b, ...(up ? [p, q, r] : [p, r, q]).map(v => [v[0], y, v[1]]), hex); } };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { l, f: (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d] }; };
const edges = P.map((p, i) => edge(p, P[(i + 1) % P.length]));

// Two shop floors: glazed bays between piers, white panel bands above.
edges.forEach(({ l, f }, i) => {
  const small = l < 2, back = i === 0 || i > 6, n = Math.max(1, Math.round(l / 4.1)), w = l / n;
  panel(b, f, 0, l, 0, G + .5, 0, conc);
  bar(b, f, -.05, l + .05, 0, G + .12, 0, .16, 0x85837c);
  if (small) panel(b, f, 0, l, G + .5, L2, 0, white);
  else for (let k = 0; k < n; k++) {
    const a = k * w + .28, c = (k + 1) * w - .28;
    if (back && (k * 7 + i) % 3 === 1) {   // plant room louvres and service doors
      panel(b, f, a, c, G + .12, L1 - .9, 0, 0x7d8386);
      for (let y = G + .7; y < L1 - 1.1; y += .46) bar(b, f, a + .1, c - .1, y, y + .18, 0, .08, 0x687074);
    } else curtainWall(b, f, a, c, G + .5, L1 - .9, { cols: back ? 2 : 3, rows: back ? 1 : 2, glass, frame, lit: back ? .15 : .5, d: -.02, bar: .06, depth: .08 });
    bar(b, f, k * w - .28, k * w + .28, G + .12, L1 - .9, 0, .18, pale);
    curtainWall(b, f, k * w + .1, (k + 1) * w - .1, L1 + .25, L2 - 1.15, { cols: back ? 2 : 3, rows: back ? 1 : 2, glass, frame, lit: back ? .1 : .32, d: -.02, bar: .05, depth: .07, spandrel: .08 });
    bar(b, f, k * w - .1, k * w + .1, L1 + .25, L2 - 1.15, -.02, .3, white);
  }
  for (const [y0, y1, d, hex] of [[L1 - .9, L1 + .25, .24, white], [L2 - 1.15, L2 + .35, .34, white], [L2 + .35, L2 + .45, .4, pale]]) bar(b, f, -.1, l + .1, y0, y1, -.05, d, hex);
  if (!small) for (let k = 1; k < Math.round(l / 2.05); k++) { const u = k * l / Math.round(l / 2.05);
    panel(b, f, u - .012, u + .012, L2 - 1.1, L2 + .32, .346, 0x8d918e); panel(b, f, u - .012, u + .012, L1 - .86, L1 + .22, .246, 0x8d918e); }
  bar(b, f, .1, l - .1, L1 - .97, L1 - .9, .02, .2, 0xffe2b0, i > 0 && i < 7 && !small ? GLOW : 0);
  // A muted sea-blue line runs under the parapet.
  panel(b, f, 0, l, L2 - 1.05, L2 - .87, .35, 0x3f6a78);
});
cap(P, L2, 0x78957f);
// Dark roof of the south west wing, and the open boarding apron below the hall.
{ const e = edges[1].f, l = edges[1].l; for (const [u0, u1, d0, d1, y, c] of [[.25, l + .6, -14.6, -.2, L2 + .9, 0x454d55]]) { bar(b, e, u0, u1, L2, y, d0, d1, pale); addQuad(b, e(u0 + .35, y + .01, d1 - .35), e(u1 - .35, y + .01, d1 - .35), e(u1 - .35, y + .01, d0 + .35), e(u0 + .35, y + .01, d0 + .35), c); bar(b, e, u0 + 1.4, u0 + 3.6, y, y + 1.1, d0 + 2, d0 + 4, 0x8c9292); bar(b, e, u0 + 5.4, u0 + 7.2, y, y + .8, d0 + 2.4, d0 + 3.8, 0x8c9292); } }
addBox(b, HX0 - .2, HX1 + .4, L2, L2 + .1, HZ1, 17.2, 0x5b6165);
// Parked cars and bay lines on the green decks, plain saloon and van shapes.
const deckY = L2 + .02, line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * .06, (q[0] - p[0]) / l * .06]; const v = [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]].map(([x, z]) => [x, deckY, z]); addQuad(b, ...v, 0xb9bdb4); };
const car = (x, z, a, hue, van = 0) => { const c = Math.cos(a), t = Math.sin(a), q = (u, y, v) => [x + u * c + v * t, L2 + y, z - u * t + v * c];
  const ring = (y, hw, z0, z1) => [q(-hw, y, z1), q(hw, y, z1), q(hw, y, z0), q(-hw, y, z0)];
  const S = van ? [[.3, .9, -2.3, 2.3], [1, .92, -2.32, 2.32], [1.85, .8, -2.2, 1.3], [1.9, .8, -2.2, 1.3]] : [[.28, .86, -2.25, 2.25], [.86, .9, -2.27, 2.27], [1.4, .68, -1.5, .75], [1.44, .68, -1.5, .75]];
  for (let k = 0; k < 2; k++) { const lo = ring(...S[k]), hi = ring(...S[k + 1]); for (let m = 0; m < 4; m++) addQuad(b, lo[m], lo[(m + 1) % 4], hi[(m + 1) % 4], hi[m], k ? 0x2b343a : hue); }
  addQuad(b, ...ring(S[1][0], .9, S[1][2], S[1][3]), hue); addQuad(b, ...ring(...S[3]), hue);
  for (const [u, v] of [[-.8, 1.4], [.8, 1.4], [-.8, -1.4], [.8, -1.4]]) addPolyFrustum(b, { cx: q(u, 0, v)[0], cz: q(u, 0, v)[2], y0: L2 + .01, y1: L2 + .42, r0: .3, r1: .3, sides: 5, hex: 0x24282a, capTop: false }); };
for (let k = 0; k <= 10; k++) { const z = -13 + k * 2.55; line([10.9, z], [15.4 + (z + 13) * .09, z]); }
for (const [k, h, v] of [[0, 0xb9bcba, 0], [1, 0x5d7488, 1], [3, 0x8e9396, 0], [6, 0x70332c, 0], [7, 0xb9bcba, 1]]) car(13.2 + k * .22, -11.75 + k * 2.55, Math.PI / 2, h, v);
{ const p = P[10], q = P[0], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-d[1], d[0]], at = (u, v) => [p[0] + d[0] * u - n[0] * v, p[1] + d[1] * u - n[1] * v]; void n;
  const sgn = (at(10, 3)[0] + 13) ** 2 + (at(10, 3)[1]) ** 2 < (at(10, -3)[0] + 13) ** 2 + (at(10, -3)[1]) ** 2 ? 1 : -1;
  for (let k = 0; k < 7; k++) line(at(7.6 + k * 2.6, .6 * sgn), at(7.6 + k * 2.6, 5.2 * sgn)); for (const [k, h, v] of [[0, 0x8a9a92, 0], [2, 0xb9bcba, 0], [3, 0x55595c, 1], [5, 0x6d7478, 0]]) { const [x, z] = at(8.9 + k * 2.6, 2.9 * sgn); car(x, z, Math.atan2(n[0], n[1]), h, v); } }
// White stair house with a glazed pergola on the south end of the east deck.
{ const x0 = 3.4, x1 = 10.4, z0 = 11, z1 = 15.6, h = L2 + 3.3; addBox(b, x0, x1, L2, h, z0, z1, white); addBox(b, x0 - .3, x1 + .3, h, h + .3, z0 - .3, z1 + .3, 0xcfd1cc);
  const f = edge([x0, z1], [x1, z1]).f; for (let k = 0; k < 4; k++) panel(b, f, .3 + k * 1.65, 1.8 + k * 1.65, L2 + .15, L2 + 2.6, .02, k % 2 ? glass : 0x8f866a, k % 2 ? 0 : GLOW);
  for (const x of [x0 + .1, (x0 + x1) / 2, x1 - .1]) addStrut(b, [x, L2, 20], [x, h - .3, 20], .08, white); for (let k = 0; k <= 6; k++) addBox(b, x0 + k * 1.14 - .06, x0 + k * 1.14 + .06, h - .3, h - .08, z1, 20.3, white, 0, { bottom: true }); for (const z of [17, 18.5, 20.1]) addBox(b, x0, x1, h - .42, h - .3, z - .06, z + .06, pale, 0, { bottom: true }); }
// Plant row on the north edge of the east deck.
for (const [x, z, w, d, h] of [[4, -21.2, 1.4, 1, 1.5], [7.3, -20.3, 1.4, 1, 1.5], [10.6, -19.4, 1.4, 1, 1.7], [13.6, -18, 1.2, 1, 1.4]]) { addBox(b, x - w, x + w, L2, L2 + h, z - d, z + d, 0x9aa0a0); for (let y = L2 + .3; y < L2 + h - .2; y += .3) addBox(b, x - w - .03, x + w + .03, y, y + .1, z - d - .03, z + d + .03, 0x7f8686); }

// Gondola hall: one long flat white slab over glazed walls, open to the south.
const RT = G + 14, RB = RT - .95, R = () => RB, X0 = -14, X1 = 1.5, Z0 = -25.6, Z1 = 11.8;
const slab = [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0 - .9]];
cap(slab, RT, 0xc6c8c6); for (let k = 0; k < 4; k++) { const e = edge(slab[k], slab[(k + 1) % 4]); panel(b, e.f, 0, e.l, RB, RT, 0, k ? white : 0xc6c8c6); panel(b, e.f, 0, e.l, RB - .001, RB + .1, .01, 0x8d918e); }
for (const t of ShapeUtils.triangulateShape(slab.map(p => new Vector2(...p)), [])) { const [p, q, r] = t.map(k => slab[k]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0; addTri(b, ...(up ? [p, r, q] : [p, q, r]).map(v => [v[0], RB, v[1]]), 0x9b9e9a); }
for (let z = Z0 + 3; z < Z1 - 1; z += 3.1) addBox(b, X0 + .1, X1 - .1, RT, RT + .035, z - .05, z + .05, 0xabaeac);
for (const [x, z] of [[-9.5, -15], [-3, -15], [-6.2, 4]]) { addBox(b, x - .5, x + .5, RT, RT + .5, z - .5, z + .5, 0x9aa0a0); }
for (let k = 0; k < 5; k++) for (const x of [-10.6, -2]) addBox(b, x - .25, x + .25, RB - .05, RB - .01, -17 + k * 6, -14.4 + k * 6, 0xffe9c4, GLOW, { bottom: true });
for (const [p, q, n] of [[[HX0, HZ0], [HX0, HZ1 - 2], 9], [[HX1, HZ1 - 2], [HX1, HZ0], 9], [[HX1, HZ0], [HX0, HZ0], 4]]) {
  const { l, f } = edge(p, q);
  for (let k = 0; k < n; k++) {
    const a = k * l / n, c = (k + 1) * l / n, lit = b.rng() < .35;
    panel(b, f, a, c, L2, L2 + 1.05, 0, white); addQuad(b, f(a, L2 + 1.05), f(c, L2 + 1.05), f(c, RB), f(a, RB), lit ? shade(HUE.glassPale, .9) : jitter(b, glass, .2), lit ? GLOW : 0);
    addQuad(b, f(c, L2, -.02), f(a, L2, -.02), f(a, RB, -.02), f(c, RB, -.02), 0x6a7b83);
    bar(b, f, a - .14, a + .14, L2, RB, 0, .3, white); bar(b, f, a, c, L2 + 2.75, L2 + 2.83, 0, .07, frame); bar(b, f, (a + c) / 2 - .03, (a + c) / 2 + .03, L2 + 1.05, RB, 0, .07, frame);
  }
}
for (const x of [HX0 + .3, HX1 - .3]) for (const z of [HZ1 - 1.6, HZ1]) addBox(b, x - .22, x + .22, L2, RB, z - .22, z + .22, white, 0);
addBox(b, HX0, HX1, L2, L2 + .1, HZ0, HZ1, 0x86857f);
{ const f = (u, y, d = 0) => [(X0 + X1) / 2 + u, y, Z1 + d]; signText(b, f, '목포해상케이블카', 0, RB + .16, .62, { d: .05, hex: 0x2c5470, bucket: 0 }); }
const C = -6.3;
for (const x of [[HX0 + .1, C - 5.3], [C + 5.2, HX1]]) handrail(b, [[x[0], L2 + .1, 17], [x[1], L2 + .1, 17]], { h: 1.1, step: 1.5 });
addBox(b, C - 1.9, C + 1.9, L2 + .1, L2 + .16, -8, 13, 0xa58d3c);   // yellow warning edges of the island
addBox(b, C - 1.7, C + 1.7, L2 + .1, L2 + .18, -8, 12.8, 0x8f8e88);

// Gondola line: horizontal rope in the hall, then the first tower.
const rope = L2 + 4.15, cx = C, half = 3.4, zb = 12.5, TZ = 29.3, TY = G + 18.4;
const ry = z => z < zb ? rope : rope + (z - zb) * (TY - rope) / (TZ - zb);
for (const s of BOTH) {
  const x = cx + s * half;
  addStrut(b, [x, rope, -7.5], [x, rope, zb], .035, 0x33383b);
  addStrut(b, [x, rope, zb], [x, TY, TZ], .035, 0x33383b);
  addStrut(b, [x, TY, TZ], [x, TY + .7, TZ + 3.1], .035, 0x33383b);
  addBox(b, x + s * .45 - .2, x + s * .45 + .2, rope + .35, rope + .75, -8.5, zb + 1, 0x6e7679, 0, { bottom: true });
  for (let z = -8; z < zb; z += .8) addBox(b, x - .02 + s * .12, x + .1 + s * .12, rope + .05, rope + .38, z, z + .36, 0x2f3437, 0, { bottom: true });
  for (const z of [-7, 1, 9]) addStrut(b, [x + s * .45, rope + .7, z], [x + s * .45, RB, z], .09, frame);
}
addPolyFrustum(b, { cx, cz: -7.5, y0: rope - .16, y1: rope + .1, r0: half, r1: half, sides: 28, hex: 0xa88b3c, capBot: true });
addPolyFrustum(b, { cx, cz: -7.5, y0: L2, y1: rope + .6, r0: .7, r1: .5, sides: 10, hex: 0x71797c });
addBox(b, cx - 2.6, cx + 2.6, rope + .4, rope + .85, -10.5, -4.6, 0x8d9699, 0, { bottom: true });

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
for (const s of BOTH) for (const z of s < 0 ? [-4, 1.2, 9.4, 21.6] : [-2, 5.6, 16.2]) cabin(cx + s * half, z, ry(z), q++ % 4 === 2 ? 0xb9beba : red);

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

// Entrance on the south west wing under a canopy, with pale terraces stepping down
// to the car park side, and a plain back door on the east front.
{ const { f, l } = edges[1], m = l / 2;
  bar(b, f, m - 4.6, m + 4.6, L1 - .75, L1 - .45, 0, 3.6, white); for (const u of [m - 4.2, m + 4.2]) addStrut(b, f(u, G, 3.3), f(u, L1 - .75, 3.3), .1, frame);
  for (const c of [m - 2, m + 2]) { bar(b, f, c - 1.35, c + 1.35, G + .12, G + 2.95, .02, .2, frame); for (const s of BOTH) panel(b, f, c + (s < 0 ? -1.22 : .04), c + (s < 0 ? -.04 : 1.22), G + .16, G + 2.6, .21, 0x8fa5ab, GLOW); }
  for (let k = 0; k < 4; k++) bar(b, f, -.5 - k * .5, l + 1 + k * .5, 0, G + .1 - k * .28, k ? 3.9 + (k - 1) * 1.5 : 0, 3.9 + k * 1.5, k % 2 ? 0xa08b80 : 0xa9a69c); }
{ const { f, l } = edges[5]; bar(b, f, .4, l - .4, 0, G + .08, 0, 3.4, 0x99968c); bar(b, f, 5.6, 9, G + .12, G + 2.8, .02, .2, frame); for (const s of BOTH) panel(b, f, 7.3 + (s < 0 ? -1.5 : .06), 7.3 + (s < 0 ? -.06 : 1.5), G + .16, G + 2.55, .21, 0x8fa5ab, GLOW); bar(b, f, 4.8, 9.8, L1 - .8, L1 - .55, 0, 1.9, white); }
await finishModel(b, id, { quantum: .002, skirt: { boxes: [[-27.4, -14.8, -8.6, 15.2], [-14.6, 15.4, -18, 17.2]], depth: 7, hex: 0xb7b4ad } });
