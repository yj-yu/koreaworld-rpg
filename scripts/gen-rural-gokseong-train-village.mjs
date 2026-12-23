// Seomjin River Train Village, Gokseong: tracks, island platform and paved
// square behind the old 1933 station, which is a registered heritage building
// with its own model. The satellite picture gives the layout: a platform with
// three dark shelters between the station track and the garden track, sleepers
// running out into the square, and a small lawn court on the garden side. The
// engine, coach, rail bikes, shelter posts and all heights are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1933, [.62, .48, .28]), G = 1.5;
const iron = 0x2a2c2e, iron2 = 0x3b3e41, red = 0x7d2a22, brass = 0xa1803f, steel = 0x7e8285, timber = 0x5d4532, cream = 0xc9bd9f, coach = 0x2b3532, stone = 0x8f8a80, ballast = 0x77726a;
const T1 = -2.7, T2 = 9.3, R = G + .42;   // station track, garden track and rail top
// Parts drawn between shift(dx, dz) and shift(0, 0) move by that much.
let sx = 0, sz = 0; const shift = (x, z) => { sx = x; sz = z; };
{ const T = b.pushTri, Q = b.pushQuad, m = v => [v[0] + sx, v[1], v[2] + sz]; let inner = false; b.pushTri = (n, p, q, r, ...a) => inner ? T(n, p, q, r, ...a) : T(n, m(p), m(q), m(r), ...a); b.pushQuad = (n, p, q, r, t, ...a) => { inner = true; const ok = Q(n, m(p), m(q), m(r), m(t), ...a); inner = false; return ok; }; }
// Cylinder along x with optional end discs.
function tube(x0, x1, y, z, r0, r1, hex, { n = 12, caps = [0, 0], bucket = 0 } = {}) {
  const p = (x, r, i) => { const a = i / n * 2 * Math.PI; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { addQuad(b, p(x0, r0, i), p(x1, r1, i), p(x1, r1, i + 1), p(x0, r0, i + 1), hex, bucket);
    if (caps[0]) addTri(b, [x0, y, z], p(x0, r0, i), p(x0, r0, i + 1), caps[0], bucket); if (caps[1]) addTri(b, [x1, y, z], p(x1, r1, i + 1), p(x1, r1, i), caps[1], bucket); }
}
// Spoked wheel on one side of the frame; s is the outer side.
function wheel(x, z, r, s, { spokes = 8, hex = red, weight = false } = {}) {
  const n = Math.max(10, spokes + 4), p = (q, i, d) => { const a = i / n * 2 * Math.PI; return [x + Math.cos(a) * q, R + r + Math.sin(a) * q, z + s * d]; }, face = (a, c, d, e, h) => s > 0 ? addQuad(b, a, c, d, e, h) : addQuad(b, e, d, c, a, h);
  for (let i = 0; i < n; i++) { face(p(r * .84, i, .07), p(r, i, .07), p(r, i + 1, .07), p(r * .84, i + 1, .07), 0x8a8c8c); face(p(0, i, .0), p(r * .84, i, .0), p(r * .84, i + 1, .0), p(0, i + 1, .0), 0x17181a); face(p(r * 1, i, -.05), p(r, i + 1, -.05), p(r, i + 1, .07), p(r, i, .07), 0x5c5e5f); }
  for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * Math.PI, w = .035, c = Math.cos(a), e = Math.sin(a), q = (l, k) => [x + c * l - e * k, R + r + e * l + c * k, z + s * .05]; face(q(.1, -w), q(r * .86, -w), q(r * .86, w), q(.1, w), hex); }
  if (weight) for (let i = 0; i < 5; i++) face([x, R + r - .25 * r, z + s * .06], p(r * .84, n * .6 + i * n * .05, .06), p(r * .84, n * .6 + (i + 1) * n * .05, .06), [x, R + r - .25 * r, z + s * .06], shade(hex, .8));
}

// Track through points [x, z]: ballast, sleepers, rails.
function track(pts) {
  const at = d => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d <= l || i === pts.length - 1) { const t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return (w, y, e = 0) => [p[0] + t[0] * (d + e) - t[1] * w, y, p[1] + t[1] * (d + e) + t[0] * w]; } d -= l; } };
  const len = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0), n = Math.round(len / 4), up = (a, c, d, e, h) => { const y = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); y > 0 ? addQuad(b, a, c, d, e, h) : addQuad(b, e, d, c, a, h); };
  for (let i = 0; i < n; i++) { const p = at(len * i / n + .001), q = at(len * (i + 1) / n); up(p(1.4, G + .2), q(1.4, G + .2), q(-1.4, G + .2), p(-1.4, G + .2), jitter(b, ballast, .1)); for (const s of BOTH) { up(p(s * 1.4, G + .2), q(s * 1.4, G + .2), q(s * 1.9, G - .1), p(s * 1.9, G - .1), shade(ballast, .85)); up(p(s * .7175 - .04, R), q(s * .7175 - .04, R), q(s * .7175 + .04, R), p(s * .7175 + .04, R), 0x9a9c9c); for (const w of [-.04, .04]) { const v = [p(s * .7175 + w, G + .2), q(s * .7175 + w, G + .2), q(s * .7175 + w, R), p(s * .7175 + w, R)]; addQuad(b, ...(w > 0 ? v : v.reverse()), 0x6d5a4a); } } }
  for (let d = .4; d < len; d += 1.25) { const f = at(d); up(f(-1.2, G + .26, -.12), f(1.2, G + .26, -.12), f(1.2, G + .26, .12), f(-1.2, G + .26, .12), jitter(b, 0x4b3c2f, .2)); }
}
track([[-60, T1], [-3, T1]]); track([[-42, -6.3], [-30, -7.8], [-5, -9.4]]); track([[-60, T2], [27, T2]]);
for (const [x, z] of [[-3.6, T1], [-5.6, -9.4]]) { addBox(b, x - .12, x + .12, G + .2, G + 1.15, z - 1.1, z + 1.1, 0x6a4c34); for (const s of BOTH) addBox(b, x - .16, x + .16, G + .85, G + 1.1, z + s * .75 - .2, z + s * .75 + .2, red); }
shift(-31.5, 0);
// Steam engine, front towards -x. Half width 1.35 m, 3.9 m above the rails.
{ const z = T1, B = R + 2.12, f = s => (u, y, d = 0) => s > 0 ? [u, y, z + d] : [-u, y, z - d];
  tube(-24.6, -19.6, B, z, .74, .74, iron, { n: 14 }); tube(-26.2, -24.6, B, z, .79, .79, 0x232527, { n: 10, caps: [0x303335, 0] });
  for (const x of [-26.2, -24.65, -23.2, -21.7, -20.2]) tube(x, x + .13, B, z, x > -24.6 ? .765 : .81, x > -24.6 ? .765 : .81, x > -24.6 ? brass : iron2, { n: 12 });
  tube(-26.34, -26.2, B, z, .4, .62, iron2, { n: 12, caps: [iron2, 0] }); tube(-26.42, -26.34, B, z, .1, .1, brass, { n: 8, caps: [brass, 0] });
  addStrut(b, [-26.38, B, z - .5], [-26.38, B, z + .5], .025, steel); for (const k of [-.3, 0, .3]) addBox(b, -26.36, -26.3, B + k - .03, B + k + .03, z + .28, z + .62, iron);
  addBox(b, -26.3, -25.8, B + .74, B + .86, z - .2, z + .2, iron2); tube(-26.4, -25.95, B + 1.08, z, .23, .23, iron2, { n: 10, caps: [0, iron2] }); tube(-26.44, -26.4, B + 1.08, z, .19, .19, 0xf2dfb4, { n: 10, caps: [0xf2dfb4, 0], bucket: GLOW });
  // Chimney, domes, safety valve, whistle, bell.
  for (const [x, prof, hex] of [[-25.4, [[.3, .7], [.25, .95], [.23, 1.5], [.31, 1.56], [.31, 1.68]], iron], [-23.4, [[.44, .66], [.42, 1.05], [.3, 1.24], [.06, 1.33]], iron2], [-21.6, [[.42, .66], [.4, 1.05], [.29, 1.22], [.06, 1.3]], brass], [-20.2, [[.13, .7], [.11, 1.1], [.02, 1.2]], brass]])
    for (let i = 1; i < prof.length; i++) addPolyFrustum(b, { cx: x, cz: z, y0: B + prof[i - 1][1], y1: B + prof[i][1], r0: prof[i - 1][0], r1: prof[i][0], sides: 10, hex, capTop: i === prof.length - 1 });
  addPolyFrustum(b, { cx: -25.4, cz: z, y0: B + 1.683, y1: B + 1.686, r0: .22, r1: .22, sides: 12, hex: 0x111213 });
  for (const s of BOTH) addStrut(b, [-22.5, B + .7, z + s * .18], [-22.5, B + 1.1, z + s * .18], .025, iron2); addPolyFrustum(b, { cx: -22.5, cz: z, y0: B + .82, y1: B + 1.06, r0: .15, r1: .07, sides: 10, hex: brass });
  // Firebox and cab.
  addBox(b, -19.7, -18.1, R + 1, B + .72, z - .82, z + .82, iron); addBox(b, -25.9, -16.6, R + 1.02, R + 1.24, z - .55, z + .55, iron2);
  for (const s of BOTH) { const F = f(s), U = (a, c) => s > 0 ? [a, c] : [-c, -a];
    addBox(b, -25.2, -18.2, R + 1.42, R + 1.47, z + s * .7, z + s * 1.32, iron2, 0, { bottom: true }); panel(b, F, ...U(-25.2, -18.2), R + 1.3, R + 1.47, 1.325, red);
    addStrut(b, [-25.6, B + .45, z + s * .73], [-18.3, B + .45, z + s * .8], .022, steel); for (let x = -25.2; x < -18.5; x += 1.6) addStrut(b, [x, B + .45, z + s * .74], [x, B + .43, z + s * .62], .02, steel);
    tube(-25, -22.7, B - .33, z + s * 1.02, .2, .2, iron2, { n: 10, caps: [iron2, iron2] }); addStrut(b, [-24.2, B - .12, z + s * 1], [-24.2, B + .7, z + s * .3], .03, brass);
    // Cab side with window, numberless plate, roof overhang.
    const c0 = -18.2, c1 = -16.4; bar(b, F, ...U(c0, c1), R + .95, R + 2.1, 1.2, 1.36, iron); bar(b, F, ...U(c0, c0 + .3), R + 2.1, R + 3, 1.24, 1.36, iron); bar(b, F, ...U(c0 + 1.1, c0 + 1.35), R + 2.1, R + 3, 1.24, 1.36, iron); bar(b, F, ...U(c0, c1), R + 3, R + 3.12, 1.24, 1.36, iron);
    panel(b, F, ...U(c0 + .3, c0 + 1.1), R + 2.1, R + 3, 1.28, 0x8a917f, GLOW); bar(b, F, ...U(c0 + .25, c0 + 1.15), R + 2.05, R + 2.11, 1.36, 1.44, timber); panel(b, F, ...U(c0, c1), R + 1.98, R + 2.02, 1.366, brass); panel(b, F, ...U(c0, c1), R + 1.02, R + 1.06, 1.366, brass);
    for (let k = 0; k < 3; k++) addBox(b, -16.35, -15.95, R + .35 + k * .3, R + .39 + k * .3, z + s * 1.05, z + s * 1.36, iron2, 0, { bottom: true });
    // Cylinder block, rods, wheels.
    addBox(b, -25.7, -24.5, R + .4, R + 1.12, z + s * .75, z + s * 1.3, iron); tube(-25.76, -24.44, R + .72, z + s * 1.08, .31, .31, iron2, { n: 10, caps: [steel, steel] }); tube(-25.7, -24.5, R + 1.12, z + s * 1.02, .17, .17, iron, { n: 10, caps: [iron2, iron2] });
    for (const x of [-23, -21.35, -19.7]) wheel(x, z + s * .8, .68, s, { weight: true }); wheel(-24.9 + .85, z + s * .7, .34, s, { spokes: 8 }); wheel(-17.6, z + s * .8, .42, s, { spokes: 8 });
    addBox(b, -23.05, -19.65, R + .4, R + .52, z + s * .93, z + s * .98, 0x9a9d9d, 0, { bottom: true }); addStrut(b, [-24.45, R + .72, z + s * 1.08], [-23.5, R + .72, z + s * 1.08], .035, 0xa9abab); addStrut(b, [-23.5, R + .72, z + s * 1.06], [-21.35, R + .46, z + s * 1.04], .05, 0x9a9d9d);
    for (const x of [-23, -21.35, -19.7]) addBox(b, x - .1, x + .1, R + .36, R + .56, z + s * .96, z + s * 1.09, 0x85898a, 0, { bottom: true }); addStrut(b, [-24.45, R + 1.12, z + s * 1.02], [-22.6, R + 1.05, z + s * 1.04], .025, steel); addStrut(b, [-22.6, R + 1.05, z + s * 1.04], [-21.4, R + .55, z + s * 1.1], .025, steel);
    addStrut(b, [-26.55, R + .62, z + s * .72], [-26.9, R + .62, z + s * .72], .11, iron2); tube(-27, -26.88, R + .62, z + s * .72, .2, .2, iron2, { n: 10, caps: [steel, 0] });
    addBox(b, -26.5, -26.3, R + 1.32, R + 1.6, z + s * 1 - .13, z + s * 1 + .13, iron2); panel(b, wallFrame('left', 26.51, 0, z + s), -.09, .09, R + 1.36, R + 1.56, 0, 0xf2dfb4, GLOW); }
  addBox(b, -26.55, -26.35, R + .35, R + .95, z - 1.25, z + 1.25, red, 0, { bottom: true }); addBox(b, -26.4, -25, R + .95, R + 1.05, z - 1.2, z + 1.2, iron2, 0, { bottom: true }); addBox(b, -26.75, -26.5, R + .5, R + .72, z - .1, z + .1, 0x8a8c8c, 0, { bottom: true });
  for (let i = -4; i <= 4; i++) addStrut(b, [-26.5, R + .4, z + i * .24], [-26.95, R + .08, z + i * .13], .03, iron2);   // pilot
  const N = 6; for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, c = a + 2 / N, y = v => R + 3.42 - v * v * .34; addQuad(b, [-18.45, y(c), z + c * 1.5], [-18.45 + 2.5, y(c), z + c * 1.5], [-15.95, y(a), z + a * 1.5], [-18.45, y(a), z + a * 1.5], iron2); addQuad(b, [-18.45, y(a) - .06, z + a * 1.5], [-15.95, y(a) - .06, z + a * 1.5], [-15.95, y(c) - .06, z + c * 1.5], [-18.45, y(c) - .06, z + c * 1.5], 0x57524a);
    addTri(b, [-18.18, R + 3.06, z], [-18.18, y(a) - .05, z + a * 1.36], [-18.18, y(c) - .05, z + c * 1.36], iron); addQuad(b, [-18.45, y(a) - .06, z + a * 1.5], [-18.45, y(c) - .06, z + c * 1.5], [-18.45, y(c), z + c * 1.5], [-18.45, y(a), z + a * 1.5], iron); }
  addBox(b, -18.2, -18.1, R + 1, R + 3.1, z - 1.3, z + 1.3, iron); for (const s of BOTH) panel(b, wallFrame('left', 18.21, 0, z), s * .98 - .22, s * .98 + .22, R + 2.45, R + 2.9, .01, 0x8a917f, GLOW); addBox(b, -18.2, -16.2, R + .85, R + .98, z - 1.25, z + 1.25, iron2);
  // Tender with coal.
  addBox(b, -15.8, -11.9, R + .8, R + 1, z - 1.2, z + 1.2, iron2, 0, { bottom: true }); addBox(b, -15.7, -12, R + 1, R + 2.35, z - 1.3, z + 1.3, iron);
  for (const s of BOTH) { const F = f(s), U = (a, c) => s > 0 ? [a, c] : [-c, -a]; bar(b, F, ...U(-15.7, -13.2), R + 2.35, R + 2.7, 1.2, 1.32, iron); for (const y of [1.08, 2.24]) panel(b, F, ...U(-15.7, -12), R + y, R + y + .05, 1.305, brass); for (let x = -15.4; x < -12; x += .62) for (const y of [1.95]) panel(b, F, ...U(x - .02, x + .02), R + y, R + y + .04, 1.306, iron2); for (const x of [-15, -14, -12.7]) wheel(x, z + s * .8, .42, s, { spokes: 6, hex: iron2 }); addBox(b, -15.4, -12.3, R + .5, R + .78, z + s * .95, z + s * 1.05, iron2, 0, { bottom: true }); }
  for (let i = 0; i < 9; i++) addBlob(b, { x: -15.2 + (i % 5) * .5, y: R + 2.42, z: z + (i > 4 ? .5 : -.5) + (b.rng() - .5) * .3, rx: .48, ry: .34, rz: .5, midHex: 0x1f2021, jit: .22, sub: 0, seed: 40 + i });
  addPolyFrustum(b, { cx: -12.6, cz: z, y0: R + 2.35, y1: R + 2.5, r0: .3, r1: .3, sides: 12, hex: iron2 });
}
// Two coaches with rounded roofs, open end platforms and lit windows.
for (const [x0, x1] of [[-11.2, 5.2], [6, 22.4]]) {
  const z = T1, y0 = R + .95, y1 = R + 3.05, H = 1.4, cx = (x0 + x1) / 2, L = (x1 - x0) / 2 - .9;
  addBox(b, x0, x1, R + .72, y0, z - H + .06, z + H - .06, iron2, 0, { bottom: true });
  for (const s of ['front', 'back']) { const f = wallFrame(s, H, cx, z), n = 6, w = 2 * L / n;
    panel(b, f, -L, L, y0, y0 + .85, 0, coach); panel(b, f, -L, L, y1 - .3, y1, 0, coach); panel(b, f, -L, L, y0 + .85, y1 - .3, -.05, 0x1d2422);
    for (let k = 0; k <= n; k++) bar(b, f, Math.max(-L, -L + k * w - .17), Math.min(L, -L + k * w + .17), y0 + .85, y1 - .3, -.05, 0, coach);
    for (let k = 0; k < n; k++) { const a = -L + k * w + .17, c = a + w - .34; panel(b, f, a + .05, c - .05, y0 + .9, y1 - .35, -.04, b.rng() < .75 ? 0x9c9a83 : 0x5f6c6e, GLOW); bar(b, f, a, c, y0 + 1.42, y0 + 1.47, -.04, 0, cream); bar(b, f, a - .04, c + .04, y0 + .8, y0 + .86, 0, .05, cream); }
    panel(b, f, -L, L, y0 + .62, y0 + .7, .006, cream); panel(b, f, -L, L, y1 - .14, y1 - .08, .006, cream); 
    if (s === 'front') signText(b, f, '섬진강 기차마을', 0, y0 + .17, .33, { d: .012, hex: cream, gap: .22 }); }
  for (const s of ['left', 'right']) { const f = wallFrame(s, L, cx, z); panel(b, f, -H, H, y0, y1, 0, coach); panel(b, f, -.42, .42, y0, y0 + 1.95, .02, 0x4a2f25); panel(b, f, -.3, .3, y0 + 1.05, y0 + 1.75, .03, 0x9c9a83, GLOW); for (const k of BOTH) panel(b, f, k * .92 - .25, k * .92 + .25, y0 + .95, y0 + 1.7, .02, 0x5f6c6e);
    for (const k of BOTH) { addStrut(b, f(k * 1.3, y0, .82), f(k * 1.3, y1, .82), .035, iron2); addStrut(b, f(k * 1.3, y0 + .95, .82), f(k * .5, y0 + .95, .82), .025, iron2); for (let q = 0; q < 2; q++) addStrut(b, f(k * (.5 + q * .2), y0, .82), f(k * (.5 + q * .2), y0 + .95, .82), .016, iron2); for (let q = 0; q < 2; q++) bar(b, f, k * 1.12 - .2, k * 1.12 + .2, R + .3 + q * .28, R + .34 + q * .28, .3, .75, iron2); } }
  const N = 8, pr = i => { const a = Math.PI * i / N; return [Math.cos(a) * 1.52, y1 - .02 + Math.sin(a) ** .8 * .58]; };
  for (let i = 0; i < N; i++) { const [p, q] = pr(i), [r, s] = pr(i + 1); addQuad(b, [x0 - .05, q, z + p], [x1 + .05, q, z + p], [x1 + .05, s, z + r], [x0 - .05, s, z + r], jitter(b, 0x5a5c5b, .05)); for (const [x, k] of [[x0 - .05, -1], [x1 + .05, 1]]) k > 0 ? addTri(b, [x, y1 - .02, z], [x, q, z + p], [x, s, z + r], coach) : addTri(b, [x, y1 - .02, z], [x, s, z + r], [x, q, z + p], coach); }
  addQuad(b, [x0 - .05, y1 - .03, z - 1.5], [x1 + .05, y1 - .03, z - 1.5], [x1 + .05, y1 - .03, z + 1.5], [x0 - .05, y1 - .03, z + 1.5], 0x6a655c);
  for (let i = 0; i < 5; i++) { const x = x0 + 2.2 + i * 3; addPolyFrustum(b, { cx: x, cz: z, y0: y1 + .5, y1: y1 + .78, r0: .13, r1: .2, sides: 8, hex: iron2 }); }
  for (const c of [x0 + 2.6, x1 - 2.6]) for (const s of BOTH) { for (const d of [-.8, .8]) wheel(c + d, z + s * .78, .42, s, { spokes: 0, hex: iron2 }); addBox(b, c - 1.3, c + 1.3, R + .42, R + .62, z + s * .95, z + s * 1.05, iron2, 0, { bottom: true }); }
  for (const s of BOTH) addBox(b, cx - 1.8, cx + 1.8, R + .28, R + .7, z + s * .9 - .2, z + s * .9 + .2, iron, 0, { bottom: true });
}
shift(0, 0);
// Rail bikes on the garden track.
for (const [x, c] of [[16.5, 0x8c4a32]]) { const z = T2, y = R + .3;
  for (const s of BOTH) for (const d of [-.75, .75]) wheel(x + d, z + s * .72, .2, s, { spokes: 4, hex: steel });
  addBox(b, x - 1.15, x + 1.15, y, y + .09, z - .62, z + .62, 0x50555a, 0, { bottom: true });
  for (const d of [-.55, .5]) for (const s of BOTH) { addBox(b, x + d - .2, x + d + .22, y + .4, y + .5, z + s * .33 - .24, z + s * .33 + .24, c, 0, { bottom: true }); addBox(b, x + d + .2, x + d + .28, y + .46, y + 1.02, z + s * .33 - .24, z + s * .33 + .24, c); addStrut(b, [x + d, y + .05, z + s * .33], [x + d, y + .42, z + s * .33], .04, steel); addStrut(b, [x + d - .5, y + .05, z + s * .33], [x + d - .42, y + .75, z + s * .33], .022, steel); }
  for (const d of [-1.1, 1.1]) for (const s of BOTH) addStrut(b, [x + d, y, z + s * .6], [x + d, y + 1.75, z + s * .6], .025, 0xb5b2a8); addBox(b, x - 1.2, x + 1.2, y + 1.75, y + 1.8, z - .7, z + .7, shade(c, 1.2), 0, { bottom: true });
}

// Island platform with three slate-dark shelters.
const PY = G + .75, P0 = -.7, P1 = 7.1, PX = -60;
addBox(b, PX, 0, 0, PY - .04, P0, P1, 0x78736a); paving(b, PX, 0, P0, P1, PY, { size: 2.6, hex: 0x958f83, bed: false });
for (const [z, s] of [[P0, -1], [P1, 1]]) { addBox(b, PX, 0, PY - .16, PY + .015, z - .06, z + s * -.45 + .06 * -s, 0xa39e93, 0, { bottom: true }); addQuad(b, [PX, PY + .022, z - s * .75 + .13], [0, PY + .022, z - s * .75 + .13], [0, PY + .022, z - s * .75 - .13], [PX, PY + .022, z - s * .75 - .13], 0xb09448);
  const f = wallFrame(s > 0 ? 'front' : 'back', s > 0 ? P1 : -P0); for (let i = 0; i < 30; i++) { const a = s > 0 ? PX + i * 2 : i * 2; panel(b, f, a + .02, a + 1.98, G + .02, PY - .18, .008, jitter(b, stone, .13)); } }
for (let i = 0; i < 4; i++) addBox(b, i * .4, (i + 1) * .4, 0, PY - .15 * (i + 1), P0 + 1, P1 - 1, shade(stone, i % 2 ? 1 : .92));
for (const [c, X] of [[-6.2, 7], [-23.2, 7.2], [-45.8, 7.2]]) { const z = 3.4, Z = 3.9, E = PY + 2.9, K = PY + 4.55;
  for (const u of [-5.2, 0, 5.2]) { const x = c + u; for (const s of BOTH) { addBox(b, x - .1, x + .1, PY, E, z + s * 2.2 - .1, z + s * 2.2 + .1, timber); addBox(b, x - .17, x + .17, PY, PY + .3, z + s * 2.2 - .17, z + s * 2.2 + .17, stone); addStrut(b, [x, E - .8, z + s * 2.2], [x, E - .1, z + s * 3.1], .05, timber); for (const k of BOTH) addStrut(b, [x, E - .7, z + s * 2.2], [x + k * .7, E - .05, z + s * 2.2], .045, timber); addStrut(b, [x, E, z + s * 3.6], [x, K - .16, z], .07, timber); } addBox(b, x - .08, x + .08, E - .1, E + .08, z - 3.6, z + 3.6, timber, 0, { bottom: true }); addStrut(b, [x, E, z], [x, K - .1, z], .06, timber); }
  for (const s of BOTH) { addBox(b, c - X, c + X, E - .1, E + .08, z + s * 2.2 - .07, z + s * 2.2 + .07, timber, 0, { bottom: true });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const a = c - X + i * 2 * X / 9, e = a + 2 * X / 9, y = t => K - (K - E + .14) * t, q = [[a, y(j / 3) + (j ? .04 : 0), z + s * Z * j / 3], [e, y(j / 3) + (j ? .04 : 0), z + s * Z * j / 3], [e, y((j + 1) / 3) + .06, z + s * Z * (j + 1) / 3], [a, y((j + 1) / 3) + .06, z + s * Z * (j + 1) / 3]]; if (s > 0) q.reverse(); addQuad(b, ...q, jitter(b, 0x41474d, .12)); }
    const q = [[c - X, K - .1, z], [c + X, K - .1, z], [c + X, E - .16, z + s * Z], [c - X, E - .16, z + s * Z]]; if (s < 0) q.reverse(); addQuad(b, ...q, 0x7a604a); addBox(b, c - X - .02, c + X + .02, E - .24, E - .04, z + s * Z - .04, z + s * Z + .04, 0x4c382a, 0, { bottom: true });
    for (const k of BOTH) { const p = [[c + k * X, E - .1, z + s * Z * .97], [c + k * X, K - .03, z], [c + k * X, E - .1, z]]; if (s * k > 0) p.reverse(); addTri(b, ...p, 0x8a7a62); } }
  addBox(b, c - X - .05, c + X + .05, K - .04, K + .1, z - .16, z + .16, 0x343a40);
  for (const x of [c]) { for (let k = 0; k < 3; k++) addBox(b, x - 1.3, x + 1.3, PY + .42, PY + .47, z - .3 + k * .2, z - .14 + k * .2, 0x7c5b40, 0, { bottom: true }); addBox(b, x - 1.3, x + 1.3, PY + .6, PY + .95, z - .4, z - .35, 0x7c5b40, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 1.1 - .05, x + s * 1.1 + .05, PY, PY + .6, z - .36, z + .28, iron2); }
  for (const x of [c - 3.6, c + 3.6]) { addStrut(b, [x, E + .1, z], [x, E - .3, z], .02, iron); addPolyFrustum(b, { cx: x, cz: z, y0: E - .45, y1: E - .28, r0: .3, r1: .06, sides: 8, hex: 0x4e6258 }); addPolyFrustum(b, { cx: x, cz: z, y0: E - .56, y1: E - .45, r0: .08, r1: .1, sides: 6, hex: 0xffe3b0, bucket: GLOW, capBot: true }); } }
// Name boards: the village on the square end of the first shelter, the station on the platform.
{ const f = wallFrame('right', 7.06, -6.2, 3.4), y = PY + 2.55; bar(b, f, -2.75, 2.75, y, y + .95, 0, .1, 0x33463f); signText(b, f, '섬진강 기차마을', 0, y + .2, .56, { d: .115, hex: 0xe9dfc4, bucket: GLOW, gap: .2 }); bar(b, f, -2.75, 2.75, y, y + .06, .1, .13, brass); bar(b, f, -2.75, 2.75, y + .89, y + .95, .1, .13, brass); }
{ const x = -34.5; for (const s of BOTH) addBox(b, x + s * 1.25 - .07, x + s * 1.25 + .07, PY, PY + 2.3, 3.3, 3.44, 0x9b988f); addBox(b, x - 1.4, x + 1.4, PY + 1.1, PY + 2.15, 3.32, 3.42, 0xb8b4a8, 0, { bottom: true }); for (const s of ['front', 'back']) { const f = wallFrame(s, .06, x, 3.37); bar(b, f, -1.4, 1.4, PY + 1.1, PY + 1.32, 0, .02, 0x34506a); signText(b, f, '곡 성', 0, PY + 1.45, .52, { d: .02, hex: 0x26282a, gap: .3 }); } }
for (const x of [-58, -36.4, -15, 0]) for (const z of [x ? 6 : 6.2]) { addPolyFrustum(b, { cx: x, cz: z, y0: PY - .3, y1: PY + 3.2, r0: .09, r1: .05, sides: 6, hex: iron2 }); addPolyFrustum(b, { cx: x, cz: z, y0: PY + 3.2, y1: PY + 3.6, r0: .13, r1: .2, sides: 6, hex: 0xffe3b0, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: PY + 3.6, y1: PY + 3.8, r0: .26, r1: .03, sides: 6, hex: iron2 }); }
// Paved square behind the station; sleepers of the old sidings run out into it.
const slab = (x0, x1, z0, z1, hex, size = 2.4) => { addBox(b, x0, x1, 0, G + .03, z0, z1, 0x7a756b); paving(b, x0, x1, z0, z1, G + .05, { size, hex, bed: false }); };
slab(1.8, 27, -13.5, 6.9, 0xa89e8e); slab(-2.6, 1.8, -13.5, -.7, 0xa89e8e);
for (const [z, x0] of [[-9.4, 14], [-4.6, 12], [-.6, 16]]) { for (let x = x0; x < 27; x += .9) addQuad(b, [x - .11, G + .062, z + 1.1], [x + .11, G + .062, z + 1.1], [x + .11, G + .062, z - 1.1], [x - .11, G + .062, z - 1.1], jitter(b, 0x5b4c3e, .15)); for (const s of BOTH) addQuad(b, [x0 - 1, G + .07, z + s * .7175 + .035], [27, G + .07, z + s * .7175 + .035], [27, G + .07, z + s * .7175 - .035], [x0 - 1, G + .07, z + s * .7175 - .035], 0x8e8f8e); }
handrail(b, [[1.8, G + .05, 6.7], [27, G + .05, 6.7]], { h: .95, step: 2.6, rails: 2, hex: 0x5d5347, r: .035 });
for (const [x, z] of [[8, 4.6], [16, 4.6]]) { addBox(b, x - 1.7, x + 1.7, G, G + .45, z - .8, z + .8, stone); addBox(b, x - 1.5, x + 1.5, G + .45, G + .48, z - .6, z + .6, 0x4a3c2e); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.1 + k * .75, y: G + .72, z, rx: .4, ry: .34, rz: .4, sub: 0, midHex: k % 2 ? 0x57503a : 0x4c5239, jit: .3, seed: 9 + k }); }
// Lawn court on the garden side: clay paths and a square lawn turned 45 degrees.
{ const O = [11.5, 20.6], sq = (r, y, h) => { const p = [[0, r], [r, 0], [0, -r], [-r, 0]].map(([x, z]) => [O[0] + x, y, O[1] + z]); addQuad(b, p[0], p[1], p[2], p[3], h); return p; };
  const e = sq(9.6, G + .05, 0xa79f92), i = sq(6.2, G + .16, 0x6f6a48); for (const [p, y0] of [[e, 0], [i, G]]) for (let k = 0; k < 4; k++) { const a = p[k], c = p[(k + 1) % 4]; addQuad(b, [a[0], y0, a[2]], [c[0], y0, c[2]], c, a, 0x8a8378); }
  for (const [x0, x1, z0, z1] of [[-6, 26, 11.6, 15]]) { addQuad(b, [x0, G + .03, z1], [x1, G + .03, z1], [x1, G + .03, z0], [x0, G + .03, z0], 0xa9805f); addQuad(b, [x0, 0, z1], [x1, 0, z1], [x1, G + .03, z1], [x0, G + .03, z1], 0x8a6a50); addQuad(b, [x1, 0, z0], [x0, 0, z0], [x0, G + .03, z0], [x1, G + .03, z0], 0x8a6a50); }
  addPolyFrustum(b, { cx: O[0], cz: O[1], y0: G, y1: G + .7, r0: 1.5, r1: 1.3, sides: 8, hex: stone }); addPolyFrustum(b, { cx: O[0], cz: O[1], y0: G + .7, y1: G + 2.3, r0: .55, r1: .4, sides: 6, hex: 0x9d978b });
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .4; addBlob(b, { x: O[0] + Math.cos(a) * 3, y: G + .45, z: O[1] + Math.sin(a) * 3, rx: .6, ry: .42, rz: .6, sub: 0, midHex: k % 2 ? 0x4c5239 : 0x5a5539, jit: .3, seed: 30 + k }); } }
await finishModel(b, 'rural-gokseong-train-village', { quantum: .002, fine: .8 });
