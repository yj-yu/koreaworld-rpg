// Seomjin River Train Village, Gokseong: the tour train behind the old station.
// Documented: a steam excursion train and rail bikes leave from the old 1933
// Jeolla Line station, a registered heritage building that has its own model.
// Engine, coaches, platform shelter, gate and square are an estimated layout.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1933, [.62, .48, .28]), G = 1.5;
const iron = 0x2a2c2e, iron2 = 0x3b3e41, red = 0x7d2a22, brass = 0xa1803f, steel = 0x7e8285, timber = 0x5d4532, cream = 0xc9bd9f, maroon = 0x5e2a26, stone = 0x8f8a80, ballast = 0x77726a;
const T1 = -4.4, T2 = .3, R = G + .42;   // track centres and rail top

// Cylinder along x with optional end discs.
function tube(x0, x1, y, z, r0, r1, hex, { n = 18, caps = [0, 0], bucket = 0 } = {}) {
  const p = (x, r, i) => { const a = i / n * 2 * Math.PI; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { addQuad(b, p(x0, r0, i), p(x1, r1, i), p(x1, r1, i + 1), p(x0, r0, i + 1), hex, bucket);
    if (caps[0]) addTri(b, [x0, y, z], p(x0, r0, i), p(x0, r0, i + 1), caps[0], bucket); if (caps[1]) addTri(b, [x1, y, z], p(x1, r1, i + 1), p(x1, r1, i), caps[1], bucket); }
}
// Spoked wheel on one side of the frame; s is the outer side.
function wheel(x, z, r, s, { spokes = 10, hex = red, weight = false } = {}) {
  const n = spokes * 2, p = (q, i, d) => { const a = i / n * 2 * Math.PI; return [x + Math.cos(a) * q, R + r + Math.sin(a) * q, z + s * d]; }, face = (a, c, d, e, h) => s > 0 ? addQuad(b, a, c, d, e, h) : addQuad(b, e, d, c, a, h);
  for (let i = 0; i < n; i++) { face(p(r * .84, i, .07), p(r, i, .07), p(r, i + 1, .07), p(r * .84, i + 1, .07), 0x8a8c8c); face(p(0, i, .0), p(r * .84, i, .0), p(r * .84, i + 1, .0), p(0, i + 1, .0), 0x17181a); face(p(r * 1, i, -.05), p(r, i + 1, -.05), p(r, i + 1, .07), p(r, i, .07), 0x5c5e5f); }
  for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * Math.PI, w = .035, c = Math.cos(a), e = Math.sin(a), q = (l, k) => [x + c * l - e * k, R + r + e * l + c * k, z + s * .05]; face(q(.1, -w), q(r * .86, -w), q(r * .86, w), q(.1, w), hex); }
  for (let i = 0; i < 8; i++) { const q = (k, d) => { const a = k / 8 * 2 * Math.PI; return [x + Math.cos(a) * .15, R + r + Math.sin(a) * .15, z + s * d]; }; face([x, R + r, z + s * .12], q(i, .12), q(i + 1, .12), [x, R + r, z + s * .12], hex); }
  if (weight) for (let i = 0; i < 5; i++) face([x, R + r - .25 * r, z + s * .06], p(r * .84, n * .6 + i * n * .05, .06), p(r * .84, n * .6 + (i + 1) * n * .05, .06), [x, R + r - .25 * r, z + s * .06], shade(hex, .8));
}

// Track: ballast bed, sleepers, rails.
for (const z of [T1, T2]) {
  const x0 = -27.6, x1 = 27.6;
  for (const s of BOTH) { const q = [[x0, G + .2, z + s * 1.45], [x1, G + .2, z + s * 1.45], [x1, G - .1, z + s * 1.95], [x0, G - .1, z + s * 1.95]]; if (s > 0) q.reverse(); addQuad(b, ...q, shade(ballast, .85)); }
  for (let i = 0; i < 22; i++) { const a = x0 + i * 2.5; addQuad(b, [a, G + .2, z + 1.45], [a + 2.51, G + .2, z + 1.45], [a + 2.51, G + .2, z - 1.45], [a, G + .2, z - 1.45], jitter(b, ballast, .12)); }
  for (let i = 0; i < 58; i++) { const x = x0 + .4 + i * .955; addBox(b, x - .11, x + .11, G + .2, G + .27, z - 1.2, z + 1.2, jitter(b, 0x4b3c2f, .2)); }
  for (const s of BOTH) { addBox(b, x0, x1, G + .27, R, z + s * .7175 - .035, z + s * .7175 + .035, 0x6d5a4a); addQuad(b, [x0, R + .003, z + s * .7175 + .025], [x1, R + .003, z + s * .7175 + .025], [x1, R + .003, z + s * .7175 - .025], [x0, R + .003, z + s * .7175 - .025], 0xa4a6a6); }
  for (const x of [x0, x1]) { const k = Math.sign(x), q = [[x, G - .1, z + 1.95], [x, G - .1, z - 1.95], [x, G + .2, z - 1.45], [x, G + .2, z + 1.45]]; if (k < 0) q.reverse(); addQuad(b, ...q, shade(ballast, .8)); if (z === T2) { addBox(b, x - k * .5 - .12, x - k * .5 + .12, G + .2, G + 1.15, z - 1.1, z + 1.1, 0x6a4c34); for (const s of BOTH) addBox(b, x - k * .5 - .14, x - k * .5 + .14, G + .85, G + 1.1, z + s * .75 - .2, z + s * .75 + .2, red); } }
}

// Steam engine, front towards -x. Half width 1.35 m, 3.9 m above the rails.
{ const z = T1, B = R + 2.12, f = s => (u, y, d = 0) => s > 0 ? [u, y, z + d] : [-u, y, z - d];
  tube(-24.6, -19.6, B, z, .74, .74, iron, { n: 22 }); tube(-26.2, -24.6, B, z, .79, .79, 0x232527, { n: 22, caps: [0x303335, 0] });
  for (const x of [-26.2, -24.65, -23.2, -21.7, -20.2]) tube(x, x + .13, B, z, x > -24.6 ? .765 : .81, x > -24.6 ? .765 : .81, x > -24.6 ? brass : iron2, { n: 22 });
  tube(-26.34, -26.2, B, z, .4, .62, iron2, { n: 16, caps: [iron2, 0] }); tube(-26.42, -26.34, B, z, .1, .1, brass, { n: 8, caps: [brass, 0] });
  addStrut(b, [-26.38, B, z - .5], [-26.38, B, z + .5], .025, steel); for (const k of [-.3, 0, .3]) addBox(b, -26.36, -26.3, B + k - .03, B + k + .03, z + .28, z + .62, iron);
  addBox(b, -26.3, -25.8, B + .74, B + .86, z - .2, z + .2, iron2); tube(-26.4, -25.95, B + 1.08, z, .23, .23, iron2, { n: 14, caps: [0, iron2] }); tube(-26.44, -26.4, B + 1.08, z, .19, .19, 0xf2dfb4, { n: 14, caps: [0xf2dfb4, 0], bucket: GLOW });
  // Chimney, domes, safety valve, whistle, bell.
  for (const [x, prof, hex] of [[-25.4, [[.3, .7], [.25, .95], [.23, 1.5], [.31, 1.56], [.31, 1.68]], iron], [-23.4, [[.44, .66], [.42, 1.05], [.3, 1.24], [.06, 1.33]], iron2], [-21.6, [[.42, .66], [.4, 1.05], [.29, 1.22], [.06, 1.3]], brass], [-20.2, [[.13, .7], [.11, 1.1], [.02, 1.2]], brass]])
    for (let i = 1; i < prof.length; i++) addPolyFrustum(b, { cx: x, cz: z, y0: B + prof[i - 1][1], y1: B + prof[i][1], r0: prof[i - 1][0], r1: prof[i][0], sides: 16, hex, capTop: i === prof.length - 1 });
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
    addBox(b, -25.7, -24.5, R + .4, R + 1.12, z + s * .75, z + s * 1.3, iron); tube(-25.76, -24.44, R + .72, z + s * 1.08, .31, .31, iron2, { n: 14, caps: [steel, steel] }); tube(-25.7, -24.5, R + 1.12, z + s * 1.02, .17, .17, iron, { n: 10, caps: [iron2, iron2] });
    for (const x of [-23, -21.35, -19.7]) wheel(x, z + s * .8, .68, s, { weight: true }); wheel(-24.9 + .85, z + s * .7, .34, s, { spokes: 8 }); wheel(-17.6, z + s * .8, .42, s, { spokes: 8 });
    addBox(b, -23.05, -19.65, R + .4, R + .52, z + s * .93, z + s * .98, 0x9a9d9d, 0, { bottom: true }); addStrut(b, [-24.45, R + .72, z + s * 1.08], [-23.5, R + .72, z + s * 1.08], .035, 0xa9abab); addStrut(b, [-23.5, R + .72, z + s * 1.06], [-21.35, R + .46, z + s * 1.04], .05, 0x9a9d9d);
    for (const x of [-23, -21.35, -19.7]) addBox(b, x - .1, x + .1, R + .36, R + .56, z + s * .96, z + s * 1.09, 0x85898a, 0, { bottom: true }); addStrut(b, [-24.45, R + 1.12, z + s * 1.02], [-22.6, R + 1.05, z + s * 1.04], .025, steel); addStrut(b, [-22.6, R + 1.05, z + s * 1.04], [-21.4, R + .55, z + s * 1.1], .025, steel);
    addStrut(b, [-26.55, R + .62, z + s * .72], [-26.9, R + .62, z + s * .72], .11, iron2); tube(-27, -26.88, R + .62, z + s * .72, .2, .2, iron2, { n: 10, caps: [steel, 0] });
    addBox(b, -26.5, -26.3, R + 1.32, R + 1.6, z + s * 1 - .13, z + s * 1 + .13, iron2); panel(b, wallFrame('left', 26.51, 0, z + s), -.09, .09, R + 1.36, R + 1.56, 0, 0xf2dfb4, GLOW); }
  addBox(b, -26.55, -26.35, R + .35, R + .95, z - 1.25, z + 1.25, red, 0, { bottom: true }); addBox(b, -26.4, -25, R + .95, R + 1.05, z - 1.2, z + 1.2, iron2, 0, { bottom: true }); addBox(b, -26.75, -26.5, R + .5, R + .72, z - .1, z + .1, 0x8a8c8c, 0, { bottom: true });
  for (let i = -4; i <= 4; i++) addStrut(b, [-26.5, R + .4, z + i * .24], [-26.95, R + .08, z + i * .13], .03, iron2);   // pilot
  const N = 9; for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, c = a + 2 / N, y = v => R + 3.42 - v * v * .34; addQuad(b, [-18.45, y(c), z + c * 1.5], [-18.45 + 2.5, y(c), z + c * 1.5], [-15.95, y(a), z + a * 1.5], [-18.45, y(a), z + a * 1.5], iron2); addQuad(b, [-18.45, y(a) - .06, z + a * 1.5], [-15.95, y(a) - .06, z + a * 1.5], [-15.95, y(c) - .06, z + c * 1.5], [-18.45, y(c) - .06, z + c * 1.5], 0x57524a);
    addTri(b, [-18.18, R + 3.06, z], [-18.18, y(a) - .05, z + a * 1.36], [-18.18, y(c) - .05, z + c * 1.36], iron); addQuad(b, [-18.45, y(a) - .06, z + a * 1.5], [-18.45, y(c) - .06, z + c * 1.5], [-18.45, y(c), z + c * 1.5], [-18.45, y(a), z + a * 1.5], iron); }
  addBox(b, -18.2, -18.1, R + 1, R + 3.1, z - 1.3, z + 1.3, iron); for (const s of BOTH) panel(b, wallFrame('left', 18.21, 0, z), s * .98 - .22, s * .98 + .22, R + 2.45, R + 2.9, .01, 0x8a917f, GLOW); addBox(b, -18.2, -16.2, R + .85, R + .98, z - 1.25, z + 1.25, iron2);
  // Tender with coal.
  addBox(b, -15.8, -11.9, R + .8, R + 1, z - 1.2, z + 1.2, iron2, 0, { bottom: true }); addBox(b, -15.7, -12, R + 1, R + 2.35, z - 1.3, z + 1.3, iron);
  for (const s of BOTH) { const F = f(s), U = (a, c) => s > 0 ? [a, c] : [-c, -a]; bar(b, F, ...U(-15.7, -13.2), R + 2.35, R + 2.7, 1.2, 1.32, iron); for (const y of [1.08, 2.24]) panel(b, F, ...U(-15.7, -12), R + y, R + y + .05, 1.305, brass); for (let x = -15.4; x < -12; x += .62) for (const y of [1.35, 1.95]) panel(b, F, ...U(x - .02, x + .02), R + y, R + y + .04, 1.306, iron2); for (const x of [-15, -14, -12.7]) wheel(x, z + s * .8, .42, s, { spokes: 6, hex: iron2 }); addBox(b, -15.4, -12.3, R + .5, R + .78, z + s * .95, z + s * 1.05, iron2, 0, { bottom: true }); }
  for (let i = 0; i < 9; i++) addBlob(b, { x: -15.2 + (i % 5) * .5, y: R + 2.42, z: z + (i > 4 ? .5 : -.5) + (b.rng() - .5) * .3, rx: .48, ry: .34, rz: .5, midHex: 0x1f2021, jit: .22, sub: 0, seed: 40 + i });
  addPolyFrustum(b, { cx: -12.6, cz: z, y0: R + 2.35, y1: R + 2.5, r0: .3, r1: .3, sides: 12, hex: iron2 });
}
// Two coaches with rounded roofs, open end platforms and lit windows.
for (const [x0, x1] of [[-11.2, 5.2], [6, 22.4]]) {
  const z = T1, y0 = R + .95, y1 = R + 3.05, H = 1.4, cx = (x0 + x1) / 2, L = (x1 - x0) / 2 - .9;
  addBox(b, x0, x1, R + .72, y0, z - H + .06, z + H - .06, iron2, 0, { bottom: true });
  for (const s of ['front', 'back']) { const f = wallFrame(s, H, cx, z), n = 9, w = 2 * L / n;
    panel(b, f, -L, L, y0, y0 + .85, 0, maroon); panel(b, f, -L, L, y1 - .3, y1, 0, maroon); panel(b, f, -L, L, y0 + .85, y1 - .3, -.05, 0x33211d);
    for (let k = 0; k <= n; k++) bar(b, f, Math.max(-L, -L + k * w - .17), Math.min(L, -L + k * w + .17), y0 + .85, y1 - .3, -.05, 0, maroon);
    for (let k = 0; k < n; k++) { const a = -L + k * w + .17, c = a + w - .34; panel(b, f, a + .05, c - .05, y0 + .9, y1 - .35, -.04, b.rng() < .75 ? 0x9c9a83 : 0x5f6c6e, GLOW); bar(b, f, a, c, y0 + 1.42, y0 + 1.47, -.04, 0, cream); bar(b, f, a - .04, c + .04, y0 + .8, y0 + .86, 0, .05, cream); }
    panel(b, f, -L, L, y0 + .62, y0 + .7, .006, cream); panel(b, f, -L, L, y1 - .14, y1 - .08, .006, cream); for (let k = 1; k < n * 2; k++) panel(b, f, -L + k * w / 2 - .008, -L + k * w / 2 + .008, y0 + .04, y0 + .6, .005, shade(maroon, .6));
    if (s === 'front') signText(b, f, '섬진강 기차마을', 0, y0 + .17, .33, { d: .012, hex: cream, gap: .22 }); }
  for (const s of ['left', 'right']) { const f = wallFrame(s, L, cx, z); panel(b, f, -H, H, y0, y1, 0, maroon); panel(b, f, -.42, .42, y0, y0 + 1.95, .02, 0x4a2f25); panel(b, f, -.3, .3, y0 + 1.05, y0 + 1.75, .03, 0x9c9a83, GLOW); for (const k of BOTH) panel(b, f, k * .92 - .25, k * .92 + .25, y0 + .95, y0 + 1.7, .02, 0x5f6c6e);
    for (const k of BOTH) { addStrut(b, f(k * 1.3, y0, .82), f(k * 1.3, y1, .82), .035, iron2); addStrut(b, f(k * 1.3, y0 + .95, .82), f(k * .5, y0 + .95, .82), .025, iron2); for (let q = 0; q < 4; q++) addStrut(b, f(k * (.5 + q * .2), y0, .82), f(k * (.5 + q * .2), y0 + .95, .82), .016, iron2); for (let q = 0; q < 2; q++) bar(b, f, k * 1.12 - .2, k * 1.12 + .2, R + .3 + q * .28, R + .34 + q * .28, .3, .75, iron2); } }
  const N = 12, pr = i => { const a = Math.PI * i / N; return [Math.cos(a) * 1.52, y1 - .02 + Math.sin(a) ** .8 * .58]; };
  for (let i = 0; i < N; i++) { const [p, q] = pr(i), [r, s] = pr(i + 1); addQuad(b, [x0 - .05, q, z + p], [x1 + .05, q, z + p], [x1 + .05, s, z + r], [x0 - .05, s, z + r], jitter(b, 0x5a5c5b, .05)); for (const [x, k] of [[x0 - .05, -1], [x1 + .05, 1]]) k > 0 ? addTri(b, [x, y1 - .02, z], [x, q, z + p], [x, s, z + r], maroon) : addTri(b, [x, y1 - .02, z], [x, s, z + r], [x, q, z + p], maroon); }
  addQuad(b, [x0 - .05, y1 - .03, z - 1.5], [x1 + .05, y1 - .03, z - 1.5], [x1 + .05, y1 - .03, z + 1.5], [x0 - .05, y1 - .03, z + 1.5], 0x6a655c);
  for (let i = 0; i < 5; i++) { const x = x0 + 2.2 + i * 3; addPolyFrustum(b, { cx: x, cz: z, y0: y1 + .5, y1: y1 + .78, r0: .13, r1: .2, sides: 8, hex: iron2 }); }
  for (const c of [x0 + 2.6, x1 - 2.6]) for (const s of BOTH) { for (const d of [-.8, .8]) wheel(c + d, z + s * .78, .42, s, { spokes: 6, hex: iron2 }); addBox(b, c - 1.3, c + 1.3, R + .42, R + .62, z + s * .95, z + s * 1.05, iron2, 0, { bottom: true }); }
  for (const s of BOTH) addBox(b, cx - 1.8, cx + 1.8, R + .28, R + .7, z + s * .9 - .2, z + s * .9 + .2, iron, 0, { bottom: true });
}
// Rail bikes on the loop track.
for (const [x, c] of [[-14, 0x8c4a32], [-9.6, 0x3e5f6b], [-5.2, 0x8a7434]]) { const z = T2, y = R + .3;
  for (const s of BOTH) for (const d of [-.75, .75]) wheel(x + d, z + s * .72, .2, s, { spokes: 6, hex: steel });
  addBox(b, x - 1.15, x + 1.15, y, y + .09, z - .62, z + .62, 0x50555a, 0, { bottom: true });
  for (const d of [-.55, .5]) for (const s of BOTH) { addBox(b, x + d - .2, x + d + .22, y + .4, y + .5, z + s * .33 - .24, z + s * .33 + .24, c, 0, { bottom: true }); addBox(b, x + d + .2, x + d + .28, y + .46, y + 1.02, z + s * .33 - .24, z + s * .33 + .24, c); addStrut(b, [x + d, y + .05, z + s * .33], [x + d, y + .42, z + s * .33], .04, steel); addStrut(b, [x + d - .5, y + .05, z + s * .33], [x + d - .42, y + .75, z + s * .33], .022, steel); }
  for (const d of [-1.1, 1.1]) for (const s of BOTH) addStrut(b, [x + d, y, z + s * .6], [x + d, y + 1.75, z + s * .6], .025, 0xb5b2a8); addBox(b, x - 1.2, x + 1.2, y + 1.75, y + 1.8, z - .7, z + .7, shade(c, 1.2), 0, { bottom: true });
}

// Old platform with a timber shelter on the station side.
const PY = G + .92, P0 = -11, P1 = -6.15;
addBox(b, -26, 26, 0, PY - .06, P0, P1, 0x78736a); addBox(b, -26.05, 26.05, PY - .16, PY, P1 - .5, P1 + .08, 0x9a958b, 0, { bottom: true });
{ const f = wallFrame('front', P1); for (let i = 0; i < 40; i++) for (let j = 0; j < 2; j++) panel(b, f, -26 + i * 1.3 + .02, -24.7 + i * 1.3 - .02, G + .02 + j * .38, G + .37 + j * .38, .008, jitter(b, stone, .13)); }
paving(b, -26, 26, P0, P1 - .5, PY - .02, { size: 1.6, hex: 0x8b867c, bed: false }); addBox(b, -26, 26, PY, PY + .012, P1 - .85, P1 - .6, 0xa58c45);
for (const s of BOTH) for (let i = 0; i < 4; i++) addBox(b, s * (26 + i * .35), s * (26.35 + i * .35), 0, PY - .18 * (i + 1), -9.8, -7.2, shade(stone, i % 2 ? 1 : .92));
{ const z = -8.7, X = 11, E = PY + 3, K = PY + 4.1;
  for (let i = 0; i <= 5; i++) { const x = -10.4 + i * 4.16; for (const s of BOTH) { addBox(b, x - .1, x + .1, PY, E, z + s * 1.15 - .1, z + s * 1.15 + .1, timber); addBox(b, x - .16, x + .16, PY, PY + .3, z + s * 1.15 - .16, z + s * 1.15 + .16, stone); for (const k of BOTH) if (Math.abs(x + k * .8) < X) addStrut(b, [x, E - .75, z + s * 1.15], [x + k * .75, E - .05, z + s * 1.15], .045, timber); addStrut(b, [x, E - .7, z + s * 1.15], [x, E - .02, z + s * 1.85], .045, timber); }
    addBox(b, x - .08, x + .08, E - .12, E + .06, z - 1.95, z + 1.95, timber, 0, { bottom: true }); addStrut(b, [x, E, z], [x, K - .08, z], .06, timber); for (const s of BOTH) addStrut(b, [x, E, z + s * 1.9], [x, K - .1, z], .06, timber); }
  for (const s of BOTH) { addBox(b, -X, X, E - .1, E + .06, z + s * 1.15 - .07, z + s * 1.15 + .07, timber, 0, { bottom: true });
    for (let i = 0; i < 22; i++) for (let j = 0; j < 5; j++) { const a = -X + i, y = t => K - (K - E + .12) * t, q = [[a, y(j / 5) + (j ? .025 : 0), z + s * 2.15 * j / 5], [a + 1, y(j / 5) + (j ? .025 : 0), z + s * 2.15 * j / 5], [a + 1, y((j + 1) / 5) + .05, z + s * 2.15 * (j + 1) / 5], [a, y((j + 1) / 5) + .05, z + s * 2.15 * (j + 1) / 5]]; if (s > 0) q.reverse(); addQuad(b, ...q, jitter(b, 0x55595c, .13)); }
    const q = [[-X, K - .06, z], [X, K - .06, z], [X, E - .14, z + s * 2.15], [-X, E - .14, z + s * 2.15]]; if (s < 0) q.reverse(); addQuad(b, ...q, 0x7a604a); addBox(b, -X - .02, X + .02, E - .2, E - .02, z + s * 2.15 - .03, z + s * 2.15 + .03, 0x4c382a, 0, { bottom: true });
    for (const k of BOTH) { const p = [[k * X, E - .05, z + s * 2.1], [k * X, K - .02, z], [k * X, E - .05, z]]; if (s * k > 0) p.reverse(); addTri(b, ...p, cream); } }
  addBox(b, -X - .05, X + .05, K - .04, K + .1, z - .14, z + .14, 0x3c4043);
  for (const x of [-6.2, 2.1]) { for (const y of [.42]) for (let k = 0; k < 3; k++) addBox(b, x - 1.3, x + 1.3, PY + y, PY + y + .05, z - .3 + k * .2, z - .14 + k * .2, 0x7c5b40, 0, { bottom: true }); addBox(b, x - 1.3, x + 1.3, PY + .6, PY + .95, z - .4, z - .35, 0x7c5b40, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * 1.1 - .05, x + s * 1.1 + .05, PY, PY + .6, z - .36, z + .28, iron2); }
  for (const x of [-8.3, 0, 8.3]) { addStrut(b, [x, E + .3, z], [x, E - .35, z], .02, iron); addPolyFrustum(b, { cx: x, cz: z, y0: E - .5, y1: E - .32, r0: .3, r1: .06, sides: 10, hex: 0x4e6258 }); addPolyFrustum(b, { cx: x, cz: z, y0: E - .62, y1: E - .5, r0: .08, r1: .1, sides: 8, hex: 0xffe3b0, bucket: GLOW, capBot: true }); }
}
// Station name board, both faces.
for (const x of [16.5]) { for (const s of BOTH) addBox(b, x + s * 1.25 - .07, x + s * 1.25 + .07, PY, PY + 2.3, -9.97, -9.83, 0x9b988f); addBox(b, x - 1.4, x + 1.4, PY + 1.1, PY + 2.15, -9.95, -9.85, 0xb8b4a8, 0, { bottom: true }); for (const s of ['front', 'back']) { const f = wallFrame(s, .06, x, -9.9); bar(b, f, -1.4, 1.4, PY + 1.1, PY + 1.32, 0, .02, 0x34506a); signText(b, f, '곡 성', 0, PY + 1.45, .52, { d: .02, hex: 0x26282a, gap: .3 }); } }
// Semaphore signal at the end of the platform.
{ const x = -24, z = -10.2; addPolyFrustum(b, { cx: x, cz: z, y0: PY, y1: PY + 5.6, r0: .13, r1: .08, sides: 8, hex: 0xa9a69c }); addPolyFrustum(b, { cx: x, cz: z, y0: PY + 5.6, y1: PY + 5.95, r0: .13, r1: .02, sides: 8, hex: red }); addBox(b, x - .1, x + .1, PY + 4.95, PY + 5.25, z + .12, z + 1.6, red, 0, { bottom: true }); addBox(b, x - .11, x + .11, PY + 4.94, PY + 5.26, z + 1.2, z + 1.35, cream, 0, { bottom: true }); for (let y = .5; y < 5; y += .45) addStrut(b, [x + .2, PY + y, z - .16], [x + .2, PY + y, z + .16], .016, iron2); for (const s of BOTH) addStrut(b, [x + .2, PY + .1, z + s * .16], [x + .2, PY + 5, z + s * .16], .02, iron2); addBox(b, x - .12, x + .12, PY + 4.7, PY + 4.95, z - .35, z - .1, iron2); panel(b, wallFrame('left', 24.121, 0, z - .22), -.08, .08, PY + 4.75, PY + 4.9, 0, 0xc06a48, GLOW); }

// Square in front of the train: slabs, fence, gate, rose beds, lamps.
const Z0 = 2.6, Z1 = 15;
addBox(b, -24, 24, 0, G + .05, Z0, Z1, 0x7a756b); paving(b, -23.95, 23.95, Z0 + .05, Z1 - .05, G + .07, { size: 2, hex: 0x958c7e, bed: false });
for (let i = 0; i < 26; i++) { const x = -23 + i * 1.84; for (const z of [Z0 + .35]) { addBox(b, x - .06, x + .06, G, G + 1.02, z - .05, z + .05, 0x8c8371); } } for (const y of [.42, .82]) addBox(b, -23.1, 23.1, G + y, G + y + .09, Z0 + .32, Z0 + .38, 0x978d79, 0, { bottom: true });
{ // Name gate: brick piers, riveted steel truss and lettering on both faces.
  const z = 13.8, W = 5, y0 = G + 3.9, y1 = G + 5.1;
  for (const s of BOTH) { addBox(b, s * W - .55, s * W + .55, 0, G + 4.6, z - .55, z + .55, 0x5d463c); for (const side of ['front', 'back', 'right', 'left']) { const f = wallFrame(side, .55, s * W, z); for (let j = 0; j < 18; j++) { const y = G + .55 + j * .22; for (let k = 0; k < 2; k++) panel(b, f, -.54 + k * .54 + .01, -.54 + (k + 1) * .54 - .01, y + .01, y + .2, .008, jitter(b, 0x6f4a3c, .16)); } }
    addBox(b, s * W - .65, s * W + .65, 0, G + .5, z - .65, z + .65, stone); addBox(b, s * W - .68, s * W + .68, G + 4.55, G + 4.75, z - .68, z + .68, stone, 0, { bottom: true }); addPolyFrustum(b, { cx: s * W, cz: z, y0: G + 4.75, y1: G + 4.95, r0: .2, r1: .12, sides: 8, hex: iron2 }); addPolyFrustum(b, { cx: s * W, cz: z, y0: G + 4.95, y1: G + 5.4, r0: .17, r1: .24, sides: 8, hex: 0xffe3b0, bucket: GLOW }); addPolyFrustum(b, { cx: s * W, cz: z, y0: G + 5.4, y1: G + 5.62, r0: .3, r1: .03, sides: 8, hex: iron2 }); }
  const arch = x => .75 * (1 - (x / W) ** 2);
  for (let i = 0; i < 12; i++) { const a = -W + .5 + i * (2 * W - 1) / 12, c = a + (2 * W - 1) / 12; for (const s of BOTH) { addStrut(b, [a, y0, z + s * .22], [c, y0, z + s * .22], .05, iron2); addStrut(b, [a, y1 + arch(a), z + s * .22], [c, y1 + arch(c), z + s * .22], .055, iron2); addStrut(b, [a, i % 2 ? y0 : y1 + arch(a), z + s * .22], [c, i % 2 ? y1 + arch(c) : y0, z + s * .22], .03, iron2); } }
  addBox(b, -3.95, 3.95, y0 + .16, y0 + 1.16, z - .3, z + .3, 0x33463f, 0, { bottom: true }); for (const s of ['front', 'back']) { const f = wallFrame(s, .3, 0, z); signText(b, f, '섬진강 기차마을', 0, y0 + .33, .66, { hex: 0xe9dfc4, bucket: GLOW, gap: .3 }); for (const [u0, u1, v0, v1] of [[-3.95, 3.95, .16, .22], [-3.95, 3.95, 1.1, 1.16]]) bar(b, f, u0, u1, y0 + v0, y0 + v1, 0, .04, brass); }
}
for (const s of BOTH) handrail(b, [[s * 5.7, G + .05, 13.8], [s * 23.6, G + .05, 13.8]], { h: .95, step: 2.2, rails: 2, hex: iron2 });
let seed = 5;
for (const [x, z] of [[-17, 8.6], [-9.2, 8.6], [9.2, 8.6], [17, 8.6]]) { addBox(b, x - 2.6, x + 2.6, G, G + .42, z - 1.3, z + 1.3, stone); addBox(b, x - 2.4, x + 2.4, G + .42, G + .46, z - 1.1, z + 1.1, 0x4a3c2e);
  for (let k = 0; k < 9; k++) addBlob(b, { x: x - 2 + (k % 5) * 1, y: G + .72, z: z + (k > 4 ? .5 : -.5), rx: .36, ry: .32, rz: .34, sub: 0, midHex: [0x57503a, 0x4c5239, 0x5e4c3c][k % 3], jit: .4, seed: seed += 3 });   // roses in winter
  for (const q of [-1, 1]) for (const e of BOTH) addStrut(b, [x + e * 2.2, G + .4, z + q * .9], [x + e * 2.2, G + 2.4, z + q * .9], .035, 0xa39f92); for (const e of BOTH) { let p; for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6, v = [x + e * 2.2, G + 2.4 + Math.sin(a) * .7, z + Math.cos(a) * .9]; if (p) addStrut(b, p, v, .035, 0xa39f92); p = v; } } }
for (const x of [-21.5, -13, 13, 21.5]) { addPolyFrustum(b, { cx: x, cz: 11.4, y0: G, y1: G + .5, r0: .16, r1: .1, sides: 8, hex: iron2 }); addPolyFrustum(b, { cx: x, cz: 11.4, y0: G + .5, y1: G + 3.5, r0: .06, r1: .045, sides: 8, hex: iron2 }); addPolyFrustum(b, { cx: x, cz: 11.4, y0: G + 3.5, y1: G + 3.95, r0: .13, r1: .2, sides: 6, hex: 0xffe3b0, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: 11.4, y0: G + 3.95, y1: G + 4.15, r0: .26, r1: .03, sides: 6, hex: iron2 }); }
for (const x of [-3.5, 3.5]) { for (let k = 0; k < 3; k++) addBox(b, x - .95, x + .95, G + .45, G + .5, 5 + k * .18, 5.15 + k * .18, 0x7c5b40, 0, { bottom: true }); for (const s of BOTH) addBox(b, x + s * .75 - .04, x + s * .75 + .04, G, G + .45, 5.02, 5.5, iron2); }
await finishModel(b, 'rural-gokseong-train-village', { quantum: .001, fine: 1 });
