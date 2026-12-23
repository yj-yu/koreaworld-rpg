// Jeollanam-do provincial office, Namak, Muan. Press reports give a 23-storey
// tower; the plan and the 105 m height come from the building record in
// public/korea at 34.8161 N, 126.4629 E: a 170 m front, two rear wings and a
// 62 m wide block at the back, taken here as the tower. The ground falls about
// 4 m to the south, so the base is deep and a broad stair climbs to the doors.
// Facade materials, storey heights, crown, stair and terrace are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addKoreanPine } from './lib/heritage-park-kit.mjs';

const b = startModel(2005, [.6, .54, .42]), id = 'civic-jeonnam-office';
const G = 5, P = G + 21, T = G + 95.5, TOP = G + 105;      // entrance floor, podium roof, tower roof, crown
const granite = 0xb3aea4, stone = 0x8f897f, alu = 0xb2b8ba, dark = 0x454d52, glass = 0x476270, blue = 0x3f6076, roofC = 0x83827c;

// A straight wall between two [x, z] points; it faces +Z when it runs towards +X.
const wall = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / l, ez = (q[1] - p[1]) / l;
  const f = (u, y, d = 0) => [p[0] + ex * u - ez * d, y, p[1] + ez * u + ex * d];
  f.L = l;
  return f;
};
const pane = (f, u0, u1, y0, y1, d, lit = .22, hex = glass) => { const on = b.rng() < lit; panel(b, f, u0, u1, y0, y1, d, on ? shade(hex === blue ? 0x5f7f8e : 0x6c838b, .9 + b.rng() * .2) : jitter(b, hex, .14), on ? GLOW : 0); };
const posts = (f, u0, u1, y0, y1, n, w, d1, hex, d0 = 0) => { for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; bar(b, f, u - w / 2, u + w / 2, y0, y1, d0, d1, hex); } };
const joints = (f, u0, u1, y0, y1, h, d) => { for (let y = y0 + h; y < y1 - .3; y += h) panel(b, f, u0, u1, y, y + .035, d, shade(granite, .6)); };

// Podium wing: glass between granite piers, one dark band per floor, deep base.
function wing(p, q, { top = P, bay = 7.2, floors = 5, lit = .2, base = 0 } = {}) {
  const f = wall(p, q), n = Math.max(1, Math.round(f.L / bay)), w = f.L / n, h = (top - 1.3 - G) / floors;
  panel(b, f, 0, f.L, base, G + .5, .02, stone); bar(b, f, 0, f.L, G + .3, G + .6, 0, .42, shade(stone, 1.12));
  for (let j = 0; j < floors; j++) {
    const y = G + j * h;
    for (let i = 0; i < n * 4; i++) pane(f, i * w / 4 + .03, (i + 1) * w / 4 - .03, y + (j ? .95 : .6), y + h - .1, .03, lit);
    if (j) bar(b, f, 0, f.L, y - .1, y + .95, 0, .16, alu);
    panel(b, f, 0, f.L, y + h * .72, y + h * .72 + .07, .05, dark);
  }
  panel(b, f, 0, f.L, G, top - 1.3, -.05, glass);       // one sheet behind the panes, kept at a distance
  posts(f, 0, f.L, G + .6, top - 1.3, n * 4, .1, .13, dark);
  posts(f, 0, f.L, base, top - 1.3, n, 1.15, .5, granite);
  bar(b, f, -.3, f.L + .3, top - 1.35, top + .55, -.5, .62, granite); bar(b, f, -.4, f.L + .4, top + .55, top + .75, -.6, .85, alu);
  for (let i = 1; i < n * 2; i++) panel(b, f, i * w / 2 - .02, i * w / 2 + .02, top - 1.3, top + .5, .63, shade(granite, .62));
  return f;
}
const flat = (x0, x1, z0, z1, y, hex = roofC) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);

// 1. Podium along the mapped outline.
const X0 = -87, X1 = 83.3, ZF = 19.2, ZB = -22.6, HX0 = -22, HX1 = 28, C = (HX0 + HX1) / 2;
wing([X0, ZF], [HX0, ZF]); wing([HX1, ZF], [X1, ZF]);
wing([X1, ZF], [X1, ZB]); wing([X1, ZB], [32, ZB]);
wing([-28.4, ZB], [-55.2, ZB]); wing([-55.2, ZB], [-55.2, -45.6]); wing([-55.2, -45.6], [-93.1, -45.6]); wing([-93.1, -45.6], [-93.1, -.4]);
flat(-93.1, X1, ZB, 14.8, P); flat(X0, X1, 14.8, ZF, P); flat(-93.1, -55.2, -45.6, ZB, P);
const WT = G + 10.5;                                       // low west block
wing([-113.3, 14.8], [X0, 14.8], { top: WT, floors: 2 }); wing([-113.3, -.4], [-113.3, 14.8], { top: WT, floors: 2 }); wing([-93.1, -.4], [-113.3, -.4], { top: WT, floors: 2 });
{ const f = wall([X0, 14.8], [X0, ZF]); panel(b, f, 0, f.L, 0, P, 0, granite); const g = wall([-93.1, -.4], [X0, -.4]); panel(b, wall([-93.1, 14.8], [X0, 14.8]), 0, 6.1, WT, P, 0, granite); panel(b, wall([-93.1, -.4], [-93.1, 14.8]), 0, 15.2, WT, P, 0, granite);  bar(b, g, 0, 6.1, P - .8, P + .75, -.3, .5, granite); bar(b, wall([-93.1, 14.8], [X0, 14.8]), 0, 6.1, P - .8, P + .75, -.3, .5, granite); bar(b, f, 0, f.L, P - .8, P + .75, -.3, .5, granite); bar(b, wall([-93.1, -.4], [-93.1, 14.8]), -.4, 15.6, P - .8, P + .75, -.3, .5, granite); }
flat(-113.3, X0, -.4, 14.8, WT); 

// 2. Entrance hall: full-height glass set back behind six round columns.
const hall = wall([HX0, ZF], [HX1, ZF]), W = HX1 - HX0;
curtainWall(b, hall, .6, W - .6, G + 4.6, P + 1.4, { cols: 20, rows: 6, glass: blue, frame: alu, lit: .3, d: -4.2, bar: .1, depth: .2 });
curtainWall(b, hall, .6, W - .6, G + .1, G + 4.6, { cols: 20, rows: 1, glass, frame: dark, lit: .7, d: -4.2, bar: .1, depth: .14 });
for (const [p, q] of [[[HX0, ZF + .5], [HX0, ZF - 4.2]], [[HX1, ZF - 4.2], [HX1, ZF + .5]]]) { const f = wall(p, q); panel(b, f, 0, f.L, G, P + 2, .6, granite); joints(f, 0, f.L, G, P, 2.1, .62); }
for (const s of BOTH) { const u = s < 0 ? .3 : W - .3; bar(b, hall, u - 1.1, u + 1.1, 0, P + 1.4, -4.2, .9, granite); joints(hall, u - 1.1, u + 1.1, G, P, 2.1, .92); }
for (let i = 1; i < 6; i++) { const x = HX0 + W * i / 6; addPolyFrustum(b, { cx: x, cz: ZF - .4, y0: G, y1: P + 1.4, r0: .72, r1: .72, sides: 12, hex: granite, capTop: false }); addPolyFrustum(b, { cx: x, cz: ZF - .4, y0: G, y1: G + .7, r0: .92, r1: .88, sides: 12, hex: stone }); addPolyFrustum(b, { cx: x, cz: ZF - .4, y0: P + .7, y1: P + 1.4, r0: .74, r1: 1.05, sides: 12, hex: alu, capTop: false }); }
bar(b, hall, -.9, W + .9, P + 1.4, P + 4.2, -5, 1.6, granite); bar(b, hall, -1.1, W + 1.1, P + 4.2, P + 4.5, -5.2, 1.95, alu);
for (let i = 1; i < 16; i++) panel(b, hall, i * W / 16 - .025, i * W / 16 + .025, P + 1.42, P + 4.18, 1.61, shade(granite, .62));
addQuad(b, [HX0, P + 4.5, ZF + 1.9], [HX1, P + 4.5, ZF + 1.9], [HX1, P + 4.5, ZF - 5.2], [HX0, P + 4.5, ZF - 5.2], roofC);
addQuad(b, [HX1 + .9, P + 1.4, ZF - 5], [HX0 - .9, P + 1.4, ZF - 5], [HX0 - .9, P + 4.5, ZF - 5], [HX1 + .9, P + 4.5, ZF - 5], granite);
for (let i = 0; i < 6; i++) { const u = W * (i + .5) / 6; addQuad(b, hall(u - .5, P + 1.38, -1.6), hall(u + .5, P + 1.38, -1.6), hall(u + .5, P + 1.38, -2.4), hall(u - .5, P + 1.38, -2.4), 0xffe6bd, GLOW); }
// Name and a blank emblem disc on the lintel, then doors and their glass canopy.
{ const f = wall([C, ZF + 1.62], [C + 1, ZF + 1.62]), y = P + 2.8; for (const [R, d, hex] of [[1.05, .1, alu], [.8, .14, 0x4d7466]]) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, c = (i + 1) / 20 * 6.2832; addTri(b, f(0, y, d), f(Math.cos(a) * R, y + Math.sin(a) * R, d), f(Math.cos(c) * R, y + Math.sin(c) * R, d), hex); addQuad(b, f(Math.cos(a) * R, y + Math.sin(a) * R, 0), f(Math.cos(c) * R, y + Math.sin(c) * R, 0), f(Math.cos(c) * R, y + Math.sin(c) * R, d), f(Math.cos(a) * R, y + Math.sin(a) * R, d), hex); } }
signText(b, wall([C, ZF + 1.62], [C + 1, ZF + 1.62]), '전라남도청', 9.5, P + 2, 1.6, { d: .05, hex: 0x3b4347 });
bar(b, hall, W / 2 - 9, W / 2 + 9, G + 3.6, G + 4, -4.1, 4.6, alu);
panel(b, wall([C - 9, ZF + 4.6], [C + 9, ZF + 4.6]), .2, 17.8, G + 3.72, G + 3.78, .02, 0xffe6bd, GLOW);
for (const s of BOTH) for (const z of [ZF + 4, ZF + 1.6]) addPolyFrustum(b, { cx: C + s * 8.2, cz: z, y0: G, y1: G + 3.6, r0: .16, r1: .16, sides: 10, hex: alu, capTop: false });
for (let i = -3; i < 3; i++) { const u = W / 2 + i * 2.2; panel(b, hall, u + .1, u + 2.1, G + .08, G + 2.75, -4, i === -1 || !i ? 0x9aa69f : 0x5f7982, i === -1 || !i ? GLOW : 0); bar(b, hall, u - .08, u + .08, G, G + 2.9, -4.1, -3.88, dark); bar(b, hall, u + .95, u + 1.02, G + .9, G + 1.7, -4, -3.9, alu); }
bar(b, hall, W / 2 - 6.7, W / 2 + 6.7, G + 2.75, G + 3.05, -4.1, -3.86, dark);
// Hall roof light between the lintel and the tower.
for (let i = 0; i < 10; i++) { const x = HX0 + 3 + i * 4.4, z0 = -15, z1 = 11; for (const s of BOTH) { const q = [[x + 2.2 + s * 2.2, P + .5, z1], [x + 2.2 + s * 2.2, P + .5, z0], [x + 2.2, P + 1.9, z0], [x + 2.2, P + 1.9, z1]]; if (s < 0) q.reverse(); addQuad(b, ...q, jitter(b, glass, .1)); } addTri(b, [x, P + .5, z1], [x + 4.4, P + .5, z1], [x + 2.2, P + 1.9, z1], alu); }

// 3. Tower, 23 storeys: granite shoulders and a bowed glass front.
const A = -28.3, B = 32, TF = -20.5, TB = -50.8, N = 18, FL = (T - P) / N, SH = 9.5;
const front = wall([A, TF], [B, TF]), back = wall([B, TB], [A, TB]), right = wall([B, TF], [B, TB]), left = wall([A, TB], [A, TF]), TW = B - A, TD = TF - TB;
for (const [u0, u1] of [[0, SH], [TW - SH, TW]]) {
  panel(b, front, u0, u1, P, TOP - 3.4, 0, granite); joints(front, u0, u1, P, TOP - 3.6, FL, .012);
  for (let j = 0; j < N; j++) for (let k = 0; k < 2; k++) { const u = u0 + (u0 ? .55 : -.55) + SH * (k + .5) / 2; pane(front, u - 1.5, u + 1.5, P + j * FL + .95, P + j * FL + 3.15, .03, .16); panel(b, front, u - .04, u + .04, P + j * FL + .95, P + j * FL + 3.15, .05, dark); bar(b, front, u - 1.6, u + 1.6, P + j * FL + .82, P + j * FL + .95, 0, .16, alu); }
  bar(b, front, u0 + (u0 ? 0 : SH - .9), u0 + (u0 ? .9 : SH), P, TOP - 3.4, 0, 1.1, granite);
}
const arc = [], M = 16; for (let i = 0; i <= M; i++) { const t = i / M; arc.push([A + SH + (TW - 2 * SH) * t, TF + .4 + 5.2 * (1 - (2 * t - 1) ** 2)]); }
for (let i = 0; i < M; i++) {
  const f = wall(arc[i], arc[i + 1]);
  for (let j = 0; j < N + 1; j++) { const y = P + j * FL; for (const k of [0, 1]) pane(f, k * f.L / 2 + .03, (k + 1) * f.L / 2 - .03, y + .95, y + FL - .08, .02, .15, blue); panel(b, f, 0, f.L, y, y + .95, .05, jitter(b, 0x6d7f88, .05)); addQuad(b, f(0, y + .95, .05), f(f.L, y + .95, .05), f(f.L, y + .95, 0), f(0, y + .95, 0), alu); }
  panel(b, f, 0, f.L, P, T + FL, -.05, blue);
  if (i % 2 === 0) bar(b, f, -.09, .09, P, T + FL, 0, .42, alu); else panel(b, f, -.05, .05, P, T + FL, .07, alu);
}
for (const [f, l, n] of [[right, TD, 8], [left, TD, 8], [back, TW, 14]]) {
  const lo = G;
  panel(b, f, 0, l, 0, TOP - 3.4, 0, granite);
  for (let y = P; y < TOP - 4; y += FL) { bar(b, f, 1.6, l - 1.6, y - .06, y + .5, 0, .2, alu); }
  const a = 2, w = (l - 4) / n;
  for (let y = lo + .02, j = 0; y < T - 1; y += FL, j++) for (let i = 0; i < n; i++) pane(f, a + i * w + .28, a + (i + 1) * w - .28, y + 1.05, y + 3.2, .02, .12);
  posts(f, a, l - a, lo, TOP - 3.4, n / 2, .56, .36, granite);
}
// Crown: observation floor, tall frame and a thin oversailing roof.
flat(A, B, TB, TF, T + FL, roofC); addQuad(b, ...[[A + SH, TF], [B - SH, TF]].map(([x, z]) => [x, T + FL, z]), [arc[M / 2 + 4][0], T + FL, arc[M / 2 + 4][1]], [arc[M / 2 - 4][0], T + FL, arc[M / 2 - 4][1]], roofC);
const ZR = TF + 7.4;
for (let i = 0; i < M; i++) { const [p, q] = [arc[i], arc[i + 1]], y = TOP - 1.1, o = 1.7;
  for (const [h, flip] of [[TOP - .35, 0], [y, 1]]) { const v = [[p[0], h, p[1] + o], [q[0], h, q[1] + o], [q[0], h, TB - .8], [p[0], h, TB - .8]]; addQuad(b, ...(flip ? v.reverse() : v), flip ? 0xc3c1b8 : alu); }
  addQuad(b, [p[0], y, p[1] + o], [q[0], y, q[1] + o], [q[0], TOP - .35, q[1] + o], [p[0], TOP - .35, p[1] + o], alu);
  if (i % 2) addBox(b, (p[0] + q[0]) / 2 - .4, (p[0] + q[0]) / 2 + .4, y - .06, y, p[1] - 1.4, p[1] - .6, 0xffe6bd, GLOW, { bottom: true });
  const f = wall(p, q); pane(f, .06, f.L - .06, T + FL + .9, TOP - 1.1, -1.2, .55, blue); bar(b, f, -.07, .07, T + FL, TOP - 1.1, -1.25, -1.05, alu); panel(b, f, 0, f.L, T + FL, T + FL + .9, -1.18, 0x7c888d); }
for (const s of BOTH) { const x0 = s < 0 ? A - .5 : B - SH, x1 = s < 0 ? A + SH : B + .5; addBox(b, x0, x1, TOP - 3.4, TOP, TB - .8, TF + .9, granite, 0, { bottom: true }); const f = wall([x0, TF + .9], [x1, TF + .9]); panel(b, f, 1, x1 - x0 - 1, TOP - 2.6, TOP - .9, .02, dark); for (let y = TOP - 2.5; y < TOP - 1; y += .32) panel(b, f, 1, x1 - x0 - 1, y, y + .13, .04, alu); }
addBox(b, A + SH, B - SH, T + FL, TOP - .36, TB, TB + 14, 0x9ba1a2);
for (let y = T + FL + .6; y < TOP - 1.4; y += .55) panel(b, back, SH, TW - SH, y, y + .28, .03, 0x6e787c);

// 4. Terrace and stair to the lower forecourt.
const TZ = ZF + 12, LOW = G - 3.4;
addBox(b, HX0 - 12, HX1 + 12, 0, G - .02, ZF, TZ, stone); paving(b, HX0 - 12, HX1 + 12, ZF + .4, TZ, G + .02, { size: 2.2, hex: 0xa29b8f, bed: false });
steps(b, { u: C, w: 44, edge: TZ, y0: LOW, y1: G, n: 20, tread: .34, hex: 0xa29b8f, base: 0 });
for (const s of BOTH) { const x = C + s * 22.9, o = C + s * 36.8, m0 = Math.min(x, o), m1 = Math.max(x, o); addBox(b, m0, m1, 0, G + .9, TZ - .3, TZ + .2, granite); addBox(b, m0 - .1, m1 + .1, G + .9, G + 1.05, TZ - .42, TZ + .32, shade(granite, 1.1)); addBox(b, m0, m1, 0, LOW + .5, TZ + .2, TZ + 6.6, shade(stone, .95)); addBox(b, m0 + .3, m1 - .3, LOW + .5, LOW + .56, TZ + .4, TZ + 6.3, 0x4c5a38);
  for (let k = 0; k < 2; k++) addKoreanPine(b, { x: C + s * (26.8 + k * 6.5), y: LOW + .5, z: TZ + 3.6, scale: 1.15 - k * .15, seed: 31 + k * 7 + s });
  for (const u of [7.5]) handrail(b, [[C + s * u, G, TZ], [C + s * u, LOW + .1, TZ + 6.6]], { h: .95, step: 2.2, rails: 2 });
  for (let k = 0; k < 3; k++) { const fx = C + s * (24.5 + k * 2.2); addPolyFrustum(b, { cx: fx, cz: ZF + 9, y0: G, y1: G + 11 - Math.abs(k - 1), r0: .1, r1: .05, sides: 8, hex: alu }); addPolyFrustum(b, { cx: fx, cz: ZF + 9, y0: G, y1: G + .35, r0: .4, r1: .4, sides: 8, hex: stone }); }
  addBox(b, C + s * 16 - 2.2, C + s * 16 + 2.2, G, G + .5, ZF + 7, ZF + 8.4, granite); addBox(b, C + s * 16 - 2, C + s * 16 + 2, G + .5, G + .54, ZF + 7.2, ZF + 8.2, 0x54633f); }
// Roof plant.
for (const [x, z, w, d, h] of [[-72, -30, 6, 4, 3], [-70, 4, 8, 4, 2.6], [58, 0, 9, 5, 2.6], [70, -14, 3, 3, 3.4], [-45, -6, 4, 3, 2.2]]) { addBox(b, x - w, x + w, P, P + h, z - d, z + d, 0x9a9f9f); const f = wall([x - w, z + d], [x + w, z + d]); for (let y = P + .4; y < P + h - .3; y += .45) panel(b, f, .3, 2 * w - .3, y, y + .22, .03, 0x737c80); }
await finishModel(b, id, { quantum: .004, fine: 1.65 });
