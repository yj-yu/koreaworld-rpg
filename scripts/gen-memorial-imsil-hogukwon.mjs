// Imsil National Cemetery (Imsil Hogukwon): the Memorial Gate and the Memorial
// Tower behind it, laid out on what an aerial view shows: a wide tiled gate with a
// lower wing at each end, a pale paved axis over dry lawn, and a fan-shaped stone
// court with clipped hedges on its two front sides, the tower at the back and a
// relief wall to each side. Published: the shaft is 26 m high with flying figures
// at its front and group reliefs on both sides; the gate has multi-cluster (dapo)
// brackets. Shaft section, wing walls, gate bays and all heights but the shaft are
// estimated; the reliefs are plain stand-ins, not copies of the real carvings.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, brackets, column, finishModel, jitter, paintedBeam, panel, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1953), id = 'memorial-imsil-hogukwon', G = 5, granite = 0xaaa59b, pale = 0xb9b4a9, dark = 0x6d6a65, bronze = 0x54503f;
const mix = (a, c, t) => a + (c - a) * t;
const T = G - 1.85;                                    // gate floor; the ground falls to the road in front
const path = v => G + .27 - v * .117, court = v => G + 2.4 - (v + 8) * .09; // both follow the slope
// Axis of light slabs from the gate to the court, on a buried bed.
{ const n = 9, v0 = 16.5, v1 = -5, d = (v0 - v1) / n; for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const z = v0 - j * d, y = z - d, x = -4 + i * 2; addQuad(b, [x + .02, path(z), z], [x + 1.98, path(z), z], [x + 1.98, path(y + .04), y + .04], [x + .02, path(y + .04), y + .04], jitter(b, 0xbab5a8, .05)); }
  for (const s of BOTH) { const q = [[s * 4, path(v0), v0], [s * 4, path(v1), v1], [s * 4, path(v1) - 1.6, v1], [s * 4, path(v0) - 1.6, v0]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x8f8a80); } }
steps(b, { u: 0, w: 8, edge: -8, y0: path(-5.2), y1: court(-8), n: 8, tread: .36, hex: granite, base: path(-5) - 1 });
// The court: a fan of slabs with retaining sides.
const O = [[-4.3, -8], [4.3, -8], [14.3, -14.6], [14.3, -17.8], [8.4, -22.2], [-8.4, -22.2], [-14.3, -17.8], [-14.3, -14.6]];
{ const half = z => z > -14.6 ? mix(4.3, 14.3, (-8 - z) / 6.6) : z > -17.8 ? 14.3 : mix(14.3, 8.4, (-17.8 - z) / 4.4), Z = [-8, -10.2, -12.4, -14.6, -16.2, -17.8, -20, -22.2];
  for (let j = 1; j < Z.length; j++) for (let i = 0; i < 8; i++) { const a = Z[j - 1], c = Z[j], p = half(a), q = half(c), u = k => -1 + k / 4; addQuad(b, [p * u(i), court(a), a], [p * u(i + 1), court(a), a], [q * u(i + 1), court(c), c], [q * u(i), court(c), c], jitter(b, 0xbdb8ac, .06)); }
  for (let i = 0; i < 8; i++) { const p = O[i], q = O[(i + 1) % 8], y = v => court(v), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    addQuad(b, [q[0], y(q[1]), q[1]], [p[0], y(p[1]), p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]], 0x918c81);
    const nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, wall = (e0, e1, h, hex, low = -.3, n = 1) => { for (let k = 0; k < n; k++) { const P = [0, 1].map(m => [0, 1].map(o => { const t = (k + m) / n; return [mix(p[0], q[0], t) + nx * (o ? e1 : e0), mix(p[1], q[1], t) + nz * (o ? e1 : e0)]; })), c = n > 1 ? jitter(b, hex, .12) : hex, V = (m, o, d) => [P[m][o][0], y(P[m][o][1]) + d, P[m][o][1]];
      for (const [o, r] of [[0, 1], [1, 0]]) { const s = [V(0, o, low), V(1, o, low), V(1, o, h), V(0, o, h)]; addQuad(b, ...(r ? s.reverse() : s), shade(c, .85)); }
      const tp = [V(0, 0, h), V(1, 0, h), V(1, 1, h), V(0, 1, h)]; addQuad(b, ...tp, shade(c, 1.12)); for (const m of [0, 1]) if (n === 1 || k === (m ? n - 1 : 0)) { const s = [V(m, 0, low), V(m, 1, low), V(m, 1, h), V(m, 0, h)]; addQuad(b, ...(m ? s.reverse() : s), shade(c, .8)); } } };
    if (i === 1 || i === 7) wall(.35, 1.75, .95, 0x3d4a30, -1.6, 5);      // hedges
    if (i >= 3 && i <= 5) { wall(-.45, .05, 1.15, 0x9a958a); wall(-.55, .15, 1.3, pale, 1.13); } } }
// Terrace under the tower: an oval step and a square one.
const tz = -19.3, L1 = court(tz) + .3, L2 = L1 + .55;
{ const n = 28, P = i => { const a = i / n * 2 * Math.PI; return [Math.sin(a) * 8.9, tz + .9 + Math.cos(a) * 3.3]; }; for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1); addQuad(b, [p[0], L1 - 1, p[1]], [q[0], L1 - 1, q[1]], [q[0], L1, q[1]], [p[0], L1, p[1]], 0x8d887e); addTri(b, [0, L1, tz + .9], [p[0], L1, p[1]], [q[0], L1, q[1]], jitter(b, 0x9d988d, .03)); } }
addBox(b, -8.3, 8.3, L1 - .5, L2, tz - 1.6, tz + 2.2, granite); steps(b, { u: 0, w: 5, edge: tz + 2.2, y0: L1, y1: L2, n: 2, tread: .34, hex: granite, base: L1 - .1, cheek: false });
// Shaft: two tall leaves with a recessed spine between them, 26 m from the terrace to the crown.
const H = 26, y0 = L2, sec = (y, k) => { const t = (y - y0) / H; return { x0: mix(.5, .28, t), x1: mix(2.45, 1.25, t ** .85), z: mix(1.55, .8, t) * k }; };
const cut = t => y0 + H * t, N = 10;
for (const s of BOTH) for (let i = 0; i < N; i++) {
  const lo = i / N, hi = (i + 1) / N, slope = i === N - 1, a = sec(cut(lo), 1), c = sec(cut(hi), 1), ya = cut(lo) + .02, yc = cut(hi), col = jitter(b, i < 1 ? 0x9b968c : 0xbab5aa, .045);
  const P = (q, x, z, y) => [s * (x ? q.x1 : q.x0), y, tz + z * q.z], yi = slope ? yc : yc, yo = slope ? yc - 1.7 : yc; // the leaves lean to a cut top, higher inside
  const A = [P(a, 0, 1, ya), P(a, 1, 1, ya), P(a, 1, -1, ya), P(a, 0, -1, ya)], C = [P(c, 0, 1, yi), P(c, 1, 1, yo), P(c, 1, -1, yo), P(c, 0, -1, yi)];
  for (let k = 0; k < 4; k++) { const m = (k + 1) % 4, q = [A[k], A[m], C[m], C[k]]; addQuad(b, ...(s > 0 ? q : q.reverse()), shade(col, [1, .97, .95, .8][k])); }
  if (slope) addQuad(b, ...(s > 0 ? [C[0], C[1], C[2], C[3]] : [C[3], C[2], C[1], C[0]]), pale);
  if (i) { const e = .012; for (const f of [1, -1]) { const q = [P(a, 0, f, ya - .03), P(a, 1, f, ya - .03), P(a, 1, f, ya), P(a, 0, f, ya)].map(v => [v[0], v[1], v[2] + f * e]); addQuad(b, ...((s > 0) === (f > 0) ? q : q.reverse()), 0x7e7a72); } }
}
for (let i = 0; i < 6; i++) { const a = sec(cut(i / 6 * .94), 1), c = sec(cut((i + 1) / 6 * .94), 1), ya = cut(i / 6 * .94), yc = cut((i + 1) / 6 * .94); for (const f of [1, -1]) { const q = [[-a.x0 - .02, ya, tz + f * a.z * .62], [a.x0 + .02, ya, tz + f * a.z * .62], [c.x0 + .02, yc, tz + f * c.z * .62], [-c.x0 - .02, yc, tz + f * c.z * .62]]; addQuad(b, ...(f > 0 ? q : q.reverse()), jitter(b, dark, .05)); } }
{ const y = cut(.94), c = sec(y, 1); addQuad(b, [-c.x0, y, tz + c.z * .62], [c.x0, y, tz + c.z * .62], [c.x0, y, tz - c.z * .62], [-c.x0, y, tz - c.z * .62], dark); }
addBox(b, -3.1, 3.1, L2, L2 + .85, tz - 2.2, tz + 2.2, 0x928d83); addBox(b, -2.75, 2.75, L2 + .85, L2 + 1.1, tz - 1.9, tz + 1.9, pale);
// Name in dark metal letters down the spine, on a dark slab that bridges the two leaves.
{ const f = (u, v, d) => [u, v, tz + 1.5 + d], y = L2 + 5.3; addBox(b, -.95, .95, y, y + 6.1, tz + .9, tz + 1.5, 0x4a4947); for (const k of BOTH) panel(b, f, k * .84 - .02, k * .84 + .02, y + .12, y + 5.98, .006, 0x9b8f6d); [...'현충탑'].forEach((c, i) => signText(b, f, c, 0, y + 4.25 - i * 1.9, 1.45, { d: .03, hex: 0xd3c69b, w: .12 })); }
// Wings: low walls either side with a flying figure in relief on the front, a group on the flanks.
const figure = (f, u, y, h, col, fly = 0, arm = 1) => { // a robed figure in a few planes, raised from the slab
  const p = (a, c, d) => f(u + (a * Math.cos(fly) - c * Math.sin(fly)) * h, y + (a * Math.sin(fly) + c * Math.cos(fly)) * h, d);
  const poly = (v, d, hex) => { const m = v.map(q => p(q[0], q[1], d)), area = v.reduce((a, q, i) => { const n = v[(i + 1) % v.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0); if (area < 0) m.reverse(); for (let i = 1; i < m.length - 1; i++) addTri(b, m[0], m[i], m[i + 1], hex); };
  const c = jitter(b, col, .07);
  poly([[-.17, 0], [.19, 0], [.11, .5], [-.1, .5]], .07, shade(c, .92)); poly([[-.04, .02], [.05, .02], [.05, .5], [-.01, .5]], .1, shade(c, 1.12)); // skirt and fold
  poly([[-.12, .48], [.12, .48], [.14, .76], [-.14, .76]], .11, c); poly([[-.055, .79], [0, .765], [.055, .79], [.062, .87], [0, .93], [-.062, .87]], .13, shade(c, 1.1));
  poly([[arm * .12, .7], [arm * .16, .76], [arm * .36, .93], [arm * .32, .86]], .13, shade(c, 1.05)); poly([[arm * -.12, .74], [arm * -.15, .66], [arm * -.27, .5], [arm * -.23, .5]], .13, shade(c, .95));
  if (fly) for (const [o, w] of [[.0, .05], [.09, .035]]) poly([[-.1 - o, .72], [-.3 - o, .5], [-.38 - o, .12], [-.52 - o, -.08], [-.5 - o + w, .1], [-.26 - o + w, .48]], .05, shade(c, .85)); }; // ribbons
for (const s of BOTH) { const x0 = 3.6, x1 = 8.1, h = 3.4, z = tz - .2, y = L2; const [a, c] = s > 0 ? [x0, x1] : [-x1, -x0];
  addBox(b, a, c, y, y + .35, z - .85, z + .85, 0x8f8a80); addBox(b, a + .12, c - .12, y + .35, y + h, z - .55, z + .55, granite); addBox(b, a, c, y + h, y + h + .28, z - .72, z + .72, pale);
  const f = (u, v, d) => [(a + c) / 2 + u, v, z + .55 + d]; panel(b, f, -1.95, 1.95, y + .55, y + h - .2, .01, 0x7f7a70);
  figure(f, s * .35, y + .95, 2.05, 0xb5afa3, s * -.62, -s); for (const [u, v, w] of [[-1.5, .7, .9], [.6, .62, 1.1], [-.4, 2.75, .8]]) for (let k = 0; k < 3; k++) panel(b, f, s * u - w / 2 + k * .16, s * u + w / 2 - k * .1, y + v + k * .1, y + v + .07 + k * .1, .03, 0xa29c90); // cloud bands
  const g = s > 0 ? (u, v, d) => [c - .12 + d, v, z - u] : (u, v, d) => [a + .12 - d, v, z + u]; for (let i = 0; i < 2; i++) figure(g, -.26 + i * .5, y + .4, 2.5 - i * .3, 0xa8a297, 0, i ? 1 : -1); }
// Relief walls to left and right of the tower: a group of three on each, turned towards the axis.
for (const s of BOTH) { const cx = s * 10.7, cz = -16.9, y = court(cz) - .1, a = -s * .6, c = Math.cos(a), n = Math.sin(a), f = (u, v, d = 0) => [cx + u * c + d * n, v, cz - u * n + d * c], back = (u, v, d = 0) => f(-u, v, -.8 - d);
  for (const [w, d, v0, v1, hex] of [[2, .3, -.5, .4, 0x8f8a80], [1.85, 0, .4, 2.9, granite], [1.98, .14, 2.9, 3.12, pale]]) { bar(b, f, -w, w, y + v0, y + v1, -.8 - d, d, hex); panel(b, back, -w, w, y + v0, y + v1, d, hex); }
  panel(b, f, -1.7, 1.7, y + .55, y + 2.75, .01, 0x7f7a70); [[-1.05, 1.75, s], [.02, 2.05, -s], [1.05, 1.7, -s]].forEach(([u, h, arm]) => figure(f, u, y + .56, h, 0xb0aa9e, 0, arm)); for (let k = 0; k < 3; k++) panel(b, f, -1.65 + k * .1, 1.65 - k * .2, y + .56 + k * .07, y + .6 + k * .07, .03 + k * .01, 0x98927f); }
// Offering table, incense burner and the lights at the foot of the shaft.
addBox(b, -1.3, 1.3, L2, L2 + .8, tz + 2.3, tz + 2.95, 0x8d887e); addBox(b, -1.45, 1.45, L2 + .8, L2 + .95, tz + 2.2, tz + 3.05, pale);
{ const z = tz + 5, y = court(z); addBox(b, -.55, .55, y - .2, y + .55, z - .55, z + .55, 0x8d887e); addPolyFrustum(b, { cx: 0, cz: z, y0: y + .55, y1: y + 1.15, r0: .3, r1: .48, sides: 10, hex: bronze }); addPolyFrustum(b, { cx: 0, cz: z, y0: y + 1.15, y1: y + 1.25, r0: .54, r1: .54, sides: 10, hex: shade(bronze, 1.2) }); }
for (const k of BOTH) { const y = court(-16); addBox(b, k * 5.6 - .2, k * 5.6 + .2, y - .1, y + .3, -13.4, -13, 0xcfc6a8, GLOW); }
// Memorial Gate: three bays under a hipped-gable roof, one lower bay at each end.
{ const cz = 20.7, Y = T, X = 5.7, Z = 2.8, Ht = 4.5, XW = 11.2, ZW = 2.4, HW = 3.3, xs = [-X, -2, 2, X];
  stoneBase(b, -XW - 1.1, XW + 1.1, G - 5, Y, cz - Z - 1.3, cz + Z + 1.3, { course: .7, block: 2.6, hex: 0x99948a });
  steps(b, { u: 0, w: 10.5, edge: cz + Z + 1.36, y0: G - 4.15, y1: Y, n: 10, tread: .33, hex: granite, base: 0 });
  for (const x of xs) for (const z of [-Z, 0, Z]) column(b, x, cz + z, Y, Y + Ht, .25, { sides: 8 });
  for (const s of ['front', 'back']) { const f = wallFrame(s, Z, 0, cz); paintedBeam(b, f, X + .2, Y + Ht - .62, .5, { bays: 3 }); bar(b, f, -X - .3, X + .3, Y + Ht - .1, Y + Ht + .12, -.2, .24, HUE.redDark); brackets(b, f, X, Y + Ht + .12, .95, { sets: 6, levels: 2, reach: .34, size: .24 });
    // End bays: boarded above a plastered sill, with a lattice band.
    const g = wallFrame(s, ZW, 0, cz); for (const k of BOTH) { const [u0, u1] = k > 0 ? [X + .25, XW] : [-XW, -X - .25]; panel(b, g, u0, u1, Y, Y + HW, 0, 0xcfc6b2); bar(b, g, u0, u1, Y, Y + .55, -.02, .08, 0x8d8579); bar(b, g, u0, u1, Y + HW - .4, Y + HW, -.05, .16, HUE.green); bar(b, g, u0, u1, Y + HW, Y + HW + .45, -.05, .3, HUE.redDark);
      const n = 7, w = (u1 - u0 - 1) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + .5 + i * w, u0 + .5 + (i + 1) * w - .03, Y + .75, Y + HW - .55, .03, jitter(b, 0x74392a, .09)); for (const v of [1, 2.3]) bar(b, g, u0 + .5, u1 - .5, Y + v, Y + v + .13, .03, .09, 0x4c241c); for (const u of [u0, u1 - .36]) bar(b, g, u, u + .36, Y, Y + HW, .0, .2, HUE.red); } }
  for (const s of ['left', 'right']) { const f = wallFrame(s, XW, 0, cz); panel(b, f, -ZW, ZW, Y, Y + HW + .4, 0, 0xcfc6b2); bar(b, f, -ZW, ZW, Y, Y + .55, -.02, .08, 0x8d8579); for (const u of [-ZW, -.17, ZW - .34]) bar(b, f, u, u + .34, Y, Y + HW, .0, .12, HUE.red); bar(b, f, -ZW, ZW, Y + HW - .4, Y + HW, -.05, .16, HUE.green);
    const h = wallFrame(s, X, 0, cz); panel(b, h, -Z, Z, Y + HW, Y + Ht, 0, 0xcfc6b2); paintedBeam(b, h, Z, Y + Ht - .62, .5, { bays: 2 }); bar(b, h, -Z, Z, Y + Ht - .1, Y + Ht + .12, -.2, .24, HUE.redDark); brackets(b, h, Z, Y + Ht + .12, .95, { sets: 3, levels: 2, reach: .34, size: .24 }); const g = (u, v, d) => h(-u, v, -.02 - d); panel(b, g, -Z, Z, Y, Y + Ht - .62, 0, 0xbdb39f); }
  // Side bays closed by leaves on the middle line, the centre leaves stand open.
  for (const d of [1, -1]) { const f = (u, v, e) => [d * u, v, cz + d * e]; for (const i of [0, 2]) { const u0 = xs[i] + .24, u1 = xs[i + 1] - .24; for (let k = 0; k < 5; k++) { const w = (u1 - u0) / 5; panel(b, f, u0 + k * w, u0 + (k + 1) * w - .02, Y + .12, Y + 3.1, .05, jitter(b, 0x74392a, .09)); } for (const v of [.7, 2.2]) bar(b, f, u0, u1, Y + v, Y + v + .14, .05, .11, 0x4c241c); }
    bar(b, f, -X, X, Y + 3.1, Y + 3.3, -.02, .12, HUE.redDark); for (let u = -X + .5; u < X; u += .6) panel(b, f, u - .04, u + .04, Y + 3.3, Y + Ht - .5, .03, HUE.red); }
  for (const k of BOTH) addBox(b, k * 1.74 - .05, k * 1.74 + .05, Y + .08, Y + 3.06, cz - 1.7, cz - .1, 0x74392a);
  const f = wallFrame('front', Z, 0, cz); bar(b, f, -1.85, 1.85, Y + Ht - .5, Y + Ht + .66, 1.05, 1.2, 0x2d2b2a); signText(b, f, '현충문', 0, Y + Ht - .31, .78, { d: 1.22, hex: 0xe0d3ae, w: .11 }); for (const [a, c, e, g] of [[-1.85, 1.85, -.5, -.42], [-1.85, 1.85, .58, .66]]) panel(b, f, a, c, Y + Ht + e, Y + Ht + g, 1.212, 0x7c3527);
  tiledRoof(b, { X: 8.2, Z: 5.2, eave: Y + Ht + 1.12, ridge: Y + Ht + 4.5, gx: 5.5, zg: 2.1, cx: 0, cz, pitch: 1.2, seg: 3, rollR: .13, lift: .65, ridgeH: .55, rafters: { step: 1.2, r: .085, flying: false, inset: 1.8 } });
  for (const k of BOTH) tiledRoof(b, { X: 3.9, Z: 4.3, eave: Y + HW + .55, ridge: Y + HW + 2.95, gx: 2.3, zg: 1.6, cx: k * 9.4, cz, pitch: 1.2, seg: 2, rollR: .12, lift: .45, ridgeH: .45 }); }
await finishModel(b, id, { fine: .8, quantum: .002 });
