// Cheese Castle (Chijeu Kaeseul) of Imsil Cheese Theme Park, Seongsu-myeon, Imsil. The park's listed point
// falls on the west end of a mapped building of 58.5 by 19 m on a knoll, with a
// 7.5 by 4 m block standing on its roof; the model takes both as the castle and
// its tower. Sources say only: a castle in a European style, with a cheese
// restaurant and a museum of Imsil cheese, among buildings that recall
// Appenzell in Switzerland. Storeys, heights, roofs, round towers, windows and colours are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1967, [.62, .5, .3]), id = 'ranch-imsil-cheese';
const F = 7.3;               // ground floor; the pivot ground is y = 7
const cream = 0xcdbf9f, pale = 0xd6cfbd, stone = 0x9b9080, stoneD = 0x82786b, roof = 0x7c4736, ridge = 0x5c342a, timber = 0x5a3d2b, frame = 0xcfc9ba, glass = 0x415766, shutter = 0x4c5f4a;
const Z = 7.6, XA = -28, XE = 25.8, EV = F + 7.1, RG = F + 12.2;   // wall line, ends, eaves, ridge
const fF = wallFrame('front', Z), fB = wallFrame('back', Z), fL = wallFrame('left', -XA), fR = wallFrame('right', XE);

// Rough stone courses on a wall.
function ashlar(f, u0, u1, y0, y1, d = 0, w = 1.2, h = .56, hex = stone) {
  panel(b, f, u0, u1, y0, y1, d, shade(hex, .5)); const m = Math.max(1, Math.round((y1 - y0) / h)), c = (y1 - y0) / m, n = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / n;
  for (let j = 0; j < m; j++) { const o = j % 2 ? a / 2 : 0; for (let i = 0; i < n + (o ? 1 : 0); i++) { const p = Math.max(u0, u0 + i * a - o) + .015, q = Math.min(u1, u0 + (i + 1) * a - o) - .015; if (q - p > .08) panel(b, f, p, q, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .025, jitter(b, hex, .13)); } }
}
// Round-headed window with stone surround, bars, sill and, if wanted, shutters.
function win(f, u, y, w, h, { arch = true, lit = b.rng() < .42, shut = false, sur = true, d = 0, bars = 2 } = {}) {
  const r = w / 2, n = 6, hex = lit ? 0x8f9a92 : jitter(b, glass, .2), k = lit ? GLOW : 0, top = arch ? y + h - r : y + h;
  if (sur) bar(b, f, u - r - .13, u + r + .13, y - .16, y, d, d + .2, pale);
  panel(b, f, u - r, u + r, y, top, d + .02, hex, k);
  if (sur) for (const s of BOTH) panel(b, f, u + s * (r + .065) - .065, u + s * (r + .065) + .065, y, top, d + .06, pale);
  const p = (q, i, e) => { const t = i / n * Math.PI; return f(u + Math.cos(t) * q, top + Math.sin(t) * q, d + e); };
  if (arch) for (let i = 0; i < n; i++) { if (i % 2 === 0) addQuad(b, f(u, top, d + .02), p(r, i, .02), p(r, i + 1, .02), p(r, i + 2, .02), hex, k); if (sur) addQuad(b, p(r, i, .06), p(r + .14, i, .06), p(r + .14, i + 1, .06), p(r, i + 1, .06), pale); }
  else if (sur) bar(b, f, u - r - .13, u + r + .13, top, top + .16, d, d + .12, pale);
  for (let i = 1; i < bars; i++) panel(b, f, u - r + w * i / bars - .03, u - r + w * i / bars + .03, y, arch && bars === 2 ? y + h : top, d + .05, frame);
  for (const t of [.42, .8]) panel(b, f, u - r, u + r, y + (top - y) * t - .025, y + (top - y) * t + .025, d + .052, frame);
  if (shut) for (const s of BOTH) { const c = u + s * (r + .13 + w * .24); panel(b, f, c - w * .22, c + w * .22, y, top, d + .05, jitter(b, shutter, .06)); for (const t of [.12, .5, .88]) panel(b, f, c - w * .17, c + w * .17, y + (top - y) * t - .03, y + (top - y) * t + .03, d + .062, shade(shutter, .65)); }
}
// Slope of flat tiles, laid in courses that overhang one another.
function tiles(p0, p1, q1, q0, rows, cols) { // eave left, eave right, top right, top left
  const at = (u, v) => [0, 1, 2].map(j => (p0[j] + (p1[j] - p0[j]) * u) * (1 - v) + (q0[j] + (q1[j] - q0[j]) * u) * v), nrm = (() => { const a = p1.map((v, j) => v - p0[j]), c = q0.map((v, j) => v - p0[j]), n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], l = Math.hypot(...n); return n.map(v => v / l); })();
  const lift = (p, e) => p.map((v, j) => v + nrm[j] * e);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows, hex = jitter(b, roof, .13); addQuad(b, lift(at(u0, v0), .09), lift(at(u1, v0), .09), lift(at(u1, v1), .01), lift(at(u0, v1), .01), hex); addQuad(b, at(u0, v0), at(u1, v0), lift(at(u1, v0), .09), lift(at(u0, v0), .09), shade(roof, .45)); }
}
// Gabled block across the front: walls are drawn apart. dir +1 faces the front, -1 the back.
function crossGable(x, w, z0, z1, eave, top, dir) {
  const o = .45, a = x - w - o, c = x + w + o, e = eave - o * (top - eave) / w, zo = z1 + dir * .5, L = [[a, e, zo], [a, e, z0], [x, top, z0], [x, top, zo]], R = [[c, e, z0], [c, e, zo], [x, top, zo], [x, top, z0]];
  const n = Math.max(3, Math.round(Math.abs(zo - z0) / 1.5)); if (dir > 0) { tiles(L[1], L[0], L[3], L[2], 5, n); tiles(R[1], R[0], R[3], R[2], 5, n); } else { tiles(L[0], L[1], L[2], L[3], 5, n); tiles(R[0], R[1], R[2], R[3], 5, n); }
  for (const s of BOTH) { const q = x + s * (w + o), v = [[q, e - .28, zo], [x, top - .3, zo], [x, top + .1, zo], [q, e + .1, zo]]; addQuad(b, ...(s * dir < 0 ? v : v.reverse()), timber); addQuad(b, ...(s * dir > 0 ? [[q, e - .02, zo], [q, e - .02, z0], [x, top - .06, z0], [x, top - .06, zo]] : [[x, top - .06, zo], [x, top - .06, z0], [q, e - .02, z0], [q, e - .02, zo]]), shade(timber, .8)); }
  addBox(b, x - .12, x + .12, top - .05, top + .2, Math.min(z0, zo), Math.max(z0, zo), ridge);
}
// Timber framing on a gable triangle over a wall of half width w.
function framed(f, x, w, y0, top, d = 0) {
  addTri(b, f(x - w, y0, d), f(x + w, y0, d), f(x, top, d), cream); const at = u => y0 + (top - y0) * (1 - Math.abs(u) / w), t = .09;
  bar(b, f, x - w, x + w, y0 - .12, y0 + .14, d, d + .1, timber); bar(b, f, x - t, x + t, y0, top - .15, d, d + .08, timber); const h = y0 + (top - y0) * .5, e = w * .5; bar(b, f, x - e, x + e, h - t, h + t, d, d + .085, timber);
  for (const s of BOTH) { bar(b, f, x + s * e - t, x + s * e + t, y0, at(e), d, d + .08, timber); addStrut(b, f(x + s * w * .94, y0 + .1, d + .03), f(x + s * e, h, d + .03), .07, timber); addStrut(b, f(x + s * .1, y0 + .1, d + .03), f(x + s * e, h, d + .03), .07, timber); }
}

// Body and walls. The stone base shows where the ground falls to the east.
addBox(b, XA + .05, XE - .05, 0, EV, -Z + .05, Z - .05, shade(cream, .6));
for (const [f, a, c, front] of [[fF, XA, XE, 1], [fB, -XE, -XA, 0], [fL, -Z, Z, 0], [fR, -Z, Z, 0]]) {
  ashlar(f, a, c, front ? 2.4 : 1.2, F + .7, .06, front ? 1.45 : 1.9, front ? .62 : .78); panel(b, f, a, c, 0, front ? 2.4 : 1.2, .05, stoneD);
  bar(b, f, a, c, F + .7, F + .86, 0, .16, pale); panel(b, f, a, c, F + .86, EV, 0, cream); bar(b, f, a, c, F + 3.62, F + 3.8, 0, .12, pale); bar(b, f, a, c, EV - .3, EV, 0, .3, pale);
}
const bays = [-25.4, -22.4, -19.4, -6.2, -3, 0, 3, 6, 9, 12, 15, 18, 21], P = 12.3;  // tower axis at x = -P
for (const x of bays) { win(fF, x, F + 1.1, 1.3, 2.2); win(fF, x, F + 4.15, 1.2, 1.9, { arch: false, shut: true }); }
for (const x of [-4.6, -1.5, 1.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, -20.9, -23.9]) { bar(b, fF, x - .28, x + .28, F + .86, EV - .3, 0, .18, shade(pale, .97)); }
for (let i = 0; i < 12; i++) { const u = -23.4 + i * 4.3; win(fB, u, F + 1.2, 1.2, 2, { arch: false }); win(fB, u, F + 4.2, 1.2, 1.8, { arch: false, shut: false }); }
for (const f of [fL, fR]) { for (const u of [-3.4, 0, 3.4]) { win(f, u, F + 1.1, 1.3, 2.2); win(f, u, F + 4.15, 1.2, 1.9, { arch: false, shut: true }); } framed(f, 0, Z, EV, RG - .15); win(f, -1.05, EV + 1.2, .95, 1.5, { arch: false, sur: false, d: .02 }); win(f, 1.05, EV + 1.2, .95, 1.5, { arch: false, sur: false, d: .02 }); }
// Main roof with verge boards, chimneys and dormers.
{ const o = .7, zo = Z + o, e = EV - o * (RG - EV) / Z, a = XA - .6, c = XE + .6; tiles([a, e, zo], [c, e, zo], [c, RG, 0], [a, RG, 0], 10, 21); tiles([c, e, -zo], [a, e, -zo], [a, RG, 0], [c, RG, 0], 8, 14);
  addBox(b, a, c, RG - .05, RG + .22, -.17, .17, ridge); for (const s of BOTH) { addQuad(b, ...(v => s > 0 ? v : v.reverse())([[a, e - .05, s * Z], [c, e - .05, s * Z], [c, e - .05, s * zo], [a, e - .05, s * zo]].reverse()), shade(timber, .8)); const f = wallFrame(s > 0 ? 'front' : 'back', zo); bar(b, f, s > 0 ? a : -c, s > 0 ? c : -a, e - .2, e + .06, -.06, .1, timber); }
  for (const [x, s] of [[a, -1], [c, 1]]) for (const k of BOTH) { const v = [[x, e - .25, k * zo], [x, RG - .3, 0], [x, RG + .1, 0], [x, e + .1, k * zo]]; addQuad(b, ...(s * k > 0 ? v : v.reverse()), timber); }
  for (const x of [4.5, 10.5, 16.5, 22]) { const zf = 6.5, y0 = EV + .7, t = EV + 3.2, f = wallFrame('front', zf); crossGable(x, .95, 2.4, zf, y0 + 1.55, t, 1); panel(b, f, x - .95, x + .95, y0 - .3, y0 + 1.6, 0, cream); addTri(b, f(x - .95, y0 + 1.55, 0), f(x + .95, y0 + 1.55, 0), f(x, t - .1, 0), cream); win(f, x, y0 + .15, .95, 1.35, { arch: false, d: 0 }); for (const s of BOTH) addQuad(b, ...(v => s > 0 ? v : v.reverse())([[x + s * .95, y0 - .3, zf], [x + s * .95, y0 - .3, 3], [x + s * .95, y0 + 1.6, 3], [x + s * .95, y0 + 1.6, zf]]), shade(cream, .9)); }
  for (const x of [-22, 7.5, 19.5]) { addBox(b, x - .55, x + .55, RG - 3.5, RG + 1.2, -2.6, -1.7, 0x8a5a48); addBox(b, x - .68, x + .68, RG + 1.2, RG + 1.4, -2.75, -1.55, stone); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * .27, cz: -2.15, y0: RG + 1.4, y1: RG + 1.85, r0: .17, r1: .14, sides: 8, hex: roof }); } }

// Entrance house below the tower, stepping forward under a framed gable.
{ const x = -P, w = 4.3, zf = 9.6, f = wallFrame('front', zf), y1 = EV + .4, t = F + 11.2; addBox(b, x - w + .05, x + w - .05, 0, y1, Z - 1, zf - .05, shade(cream, .6));
  ashlar(f, x - w, x + w, 2.4, F + 3.9, .03, 1.1, .54); panel(b, f, x - w, x + w, 0, 2.4, .05, stoneD); panel(b, f, x - w, x + w, F + 3.9, y1, 0, cream); bar(b, f, x - w - .1, x + w + .1, F + 3.85, F + 4.05, 0, .2, pale);
  for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', w, x, 8.6); ashlar(g, -1, 1, 2.4, F + 3.9, .03, 1, .54); panel(b, g, -1, 1, F + 3.9, y1, 0, cream); }
  // Arched doorway, recessed, with timber leaves.
  const r = 1.5, hy = F + 2.15, n = 12, p = (q, i, e) => { const a = i / n * Math.PI; return f(x + Math.cos(a) * q, hy + Math.sin(a) * q, e); };
  panel(b, f, x - r, x + r, F, hy, .06, 0x5f4632); for (let i = 0; i < n; i += 2) addQuad(b, f(x, hy, .06), p(r, i, .06), p(r, i + 1, .06), p(r, i + 2, .06), 0xb79e6e, GLOW);
  for (let i = 0; i < n; i++) { const c = jitter(b, 0xb3a68f, .1); addQuad(b, p(r, i, .3), p(r + .45, i, .3), p(r + .45, i + 1, .3), p(r, i + 1, .3), c); addQuad(b, p(r, i + 1, .06), p(r, i, .06), p(r, i, .3), p(r, i + 1, .3), shade(c, .7)); addQuad(b, p(r + .45, i, .06), p(r + .45, i + 1, .06), p(r + .45, i + 1, .3), p(r + .45, i, .3), c); }
  for (const s of BOTH) for (let k = 0; k < 4; k++) bar(b, f, x + s * (r + .225) - .225, x + s * (r + .225) + .225, F + k * .54 + .01, F + (k + 1) * .54 - .01, .06, .3, jitter(b, 0xb3a68f, .1));
  for (let k = 0; k < 6; k++) panel(b, f, x - r + k * .5 + .02, x - r + (k + 1) * .5 - .02, F + .06, hy - .06, .08, jitter(b, 0x6f4c33, .12)); for (const s of BOTH) { panel(b, f, x + s * .72 - .36, x + s * .72 + .36, F + 1.05, F + 1.85, .1, 0xa9b0a4, GLOW); bar(b, f, x + s * .16 - .03, x + s * .16 + .03, F + .85, F + 1.35, .1, .18, 0xb79a5a); } bar(b, f, x - r, x + r, hy - .07, hy + .07, .06, .16, timber);
  for (let i = 1; i < 6; i++) { const a = p(.3, i * 2, .09), c = p(r, i * 2, .09); addStrut(b, a, c, .035, timber); }
  for (const s of BOTH) { win(f, x + s * 3.1, F + 1.1, .85, 2, { d: .03 }); const u = x + s * 2.35; bar(b, f, u - .1, u + .1, F + 2.6, F + 2.72, .03, .4, timber); addBox(b, u - .13, u + .13, F + 2.2, F + 2.6, zf + .24, zf + .5, 0xffdfa8, GLOW); }
  bar(b, f, x - 2.9, x + 2.9, F + 4.2, F + 5.3, .02, .16, 0x4a3324); bar(b, f, x - 3, x + 3, F + 5.28, F + 5.4, .02, .24, timber); signText(b, f, '치즈캐슬', x, F + 4.38, .74, { d: .175, bucket: GLOW, gap: .5, hex: 0xf0dfa9 });
  for (const s of [-1.6, 0, 1.6]) win(f, x + s, F + 5.75, .95, 1.35, { arch: false });
  framed(f, x, w, y1, t - .1); win(f, x - .75, y1 + .45, .75, 1.2, { arch: false, sur: false, d: .02 }); win(f, x + .75, y1 + .45, .75, 1.2, { arch: false, sur: false, d: .02 }); crossGable(x, w, 0, zf, y1, t, 1); }

// Square clock tower on the mapped roof block, with battlements and a tiled spire.
{ const x = -P, z = -2.4, hx = 3.75, hz = 2.6, y0 = RG - 3.6, T = F + 16.2; addBox(b, x - hx, x + hx, y0, T, z - hz, z + hz, cream);
  for (const [s, d, h] of [['front', hz, hx], ['back', hz, hx], ['left', hx, hz], ['right', hx, hz]]) { const f = wallFrame(s, d, x, z); for (const k of BOTH) for (let i = 0; i < 11; i++) { const w = i % 2 ? .42 : .62; panel(b, f, k > 0 ? h - w : -h, k > 0 ? h : -h + w, y0 + i * .63 + .01, y0 + (i + 1) * .63 - .01, .03, jitter(b, stone, .12)); }
    for (const u of h > 3 ? [-1.8, 0, 1.8] : [-.9, .9]) win(f, u, T - 2.25, .9, 1.7, { lit: true });
    bar(b, f, -h - .25, h + .25, T, T + .3, -.2, .3, pale); for (let u = -h; u < h; u += .5) bar(b, f, u + .1, u + .36, T - .28, T, 0, .24, stone); const n = Math.round(h * 2 / 1.5), a = 2 * (h + .28) / (2 * n - 1); for (let i = 0; i < n; i++) { const u = -h - .28 + i * 2 * a; bar(b, f, u, u + a, T + .3, T + 1.05, -.05, .3, pale); panel(b, wallFrame(s, d - .05, x, z), u, u + a, T + .3, T + 1.05, 0, pale); } }
  addBox(b, x - hx, x + hx, T, T + .28, z - hz, z + hz, 0x7d776c);
  const c = wallFrame('front', hz, x, z), q = (r, i, e) => { const a = i / 24 * 2 * Math.PI; return c(Math.cos(a) * r, T - 3.35 + Math.sin(a) * r, e); }; for (let i = 0; i < 24; i++) { addQuad(b, q(.88, i, .16), q(1.06, i, .16), q(1.06, i + 1, .16), q(.88, i + 1, .16), timber); addQuad(b, q(1.06, i, 0), q(1.06, i + 1, 0), q(1.06, i + 1, .16), q(1.06, i, .16), timber); if (i % 2 === 0) addQuad(b, c(0, T - 3.35, .1), q(.88, i, .1), q(.88, i + 1, .1), q(.88, i + 2, .1), 0xe9dfc4, GLOW); if (i % 2 === 0) addQuad(b, q(.68, i - .15, .115), q(.82, i - .15, .115), q(.82, i + .15, .115), q(.68, i + .15, .115), timber); }
  addStrut(b, c(0, T - 3.35, .14), c(-.36, T - 3, .14), .035, 0x2e2621); addStrut(b, c(0, T - 3.35, .14), c(.25, T - 2.72, .14), .028, 0x2e2621);
  const s = 2.05, A = [x, T + 5.3, z], B = [[x - s, T + 1.1, z + s], [x + s, T + 1.1, z + s], [x + s, T + 1.1, z - s], [x - s, T + 1.1, z - s]]; addBox(b, x - s + .25, x + s - .25, T + .28, T + 1.15, z - s + .25, z + s - .25, cream); for (let i = 0; i < 4; i++) { const p = B[i], r = B[(i + 1) % 4]; for (let j = 0; j < 6; j++) { const m = (v, t, e) => v.map((k, n) => k + (A[n] - k) * t + (n === 1 ? e : 0)), t0 = j / 6, t1 = (j + 1) / 6; addQuad(b, m(p, t0, .06), m(r, t0, .06), m(r, t1, 0), m(p, t1, 0), jitter(b, roof, .13)); addQuad(b, m(p, t0, -.02), m(r, t0, -.02), m(r, t0, .06), m(p, t0, .06), shade(roof, .45)); } }
  addPolyFrustum(b, { cx: x, cz: z, y0: T + 5.1, y1: T + 6.3, r0: .06, r1: .03, sides: 6, hex: 0xb79a5a }); addPolyFrustum(b, { cx: x, cz: z, y0: T + 5.35, y1: T + 5.6, r0: .16, r1: .1, sides: 8, hex: 0xb79a5a }); }

// Round corner towers with conical roofs.
function turret(x, z, r, y1, tip, faces) {
  const n = 16, a = r * Math.cos(Math.PI / n); for (let j = 0; j < 7; j++) addPolyFrustum(b, { cx: x, cz: z, y0: j * (F + .7) / 7 + (j ? .03 : 0), y1: (j + 1) * (F + .7) / 7, r0: r + .24 - j * .025, r1: r + .22 - j * .025, sides: n, hex: j % 2 ? stoneD : 0x938979, altHex: j % 2 ? 0x958b7b : 0x7f7569, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: F + .7, y1, r0: r, r1: r, sides: n, hex: cream, capTop: false });
  for (const [y, h, e] of [[F + .7, .16, .16], [F + 3.62, .18, .12], [F + 7, .2, .14], [y1 - .3, .3, .24]]) { addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h, r0: r + e, r1: r + e, sides: n, hex: pale }); }
  for (const k of faces) { const t = k / n * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t), f = (u, y, d = 0) => [x + s * (a + d) + c * u, y, z + c * (a + d) - s * u]; win(f, 0, F + 1.1, .72, 2.1); win(f, 0, F + 4.15, .72, 1.9); win(f, 0, F + 7.7, .72, 1.5, { lit: k % 2 === 0 }); if (x > 0) win(f, 0, F - 2.7, .7, 1.7, { sur: false }); }
  const R = r + .55, m = 8; for (let j = 0; j < m; j++) { const at = (i, t, e) => { const q = i / n * 2 * Math.PI + Math.PI / n, w = R * (1 - t) ** 1.08 + e; return [x + Math.sin(q) * w, y1 + (tip - y1) * t, z + Math.cos(q) * w]; }; for (let i = 0; i < n; i++) { const t0 = j / m, t1 = (j + 1) / m, h = jitter(b, roof, .13); addQuad(b, at(i, t0, .05), at(i + 1, t0, .05), at(i + 1, t1, 0), at(i, t1, 0), h); if (j) addQuad(b, at(i, t0, 0), at(i + 1, t0, 0), at(i + 1, t0, .05), at(i, t0, .05), shade(roof, .45)); } }
  addPolyFrustum(b, { cx: x, cz: z, y0: y1 - .12, y1: y1 + .02, r0: R + .02, r1: R + .05, sides: n, hex: timber, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: tip - .15, y1: tip + .9, r0: .05, r1: .025, sides: 6, hex: 0xb79a5a }); addPolyFrustum(b, { cx: x, cz: z, y0: tip - .05, y1: tip + .18, r0: .15, r1: .08, sides: 8, hex: 0xb79a5a });
}
turret(XA + .35, 6.9, 2.7, F + 9.6, F + 15.2, [-4, -2, 0, 2]); turret(XE - .35, 6.9, 2.7, F + 9.6, F + 15.2, [-2, 0, 2, 4]); turret(XE - .35, -6.9, 2.3, F + 9, F + 13.8, [4, 6, 8]);

// Restaurant terrace: stone wall, balustrade, parasols, steps and the park's name.
const TA = -22, TE = 21, TZ = 15.6; addBox(b, TA, TE, 0, F - .03, 7, TZ, shade(stone, .55)); paving(b, TA + .05, TE - .05, 9.7, TZ - .4, F, { size: 1.75, hex: 0xa3937a, bed: false }); addQuad(b, [TA, F - .006, 9.72], [TE, F - .006, 9.72], [TE, F - .006, Z], [TA, F - .006, Z], 0x978872);
{ const f = wallFrame('front', TZ), S0 = -P - 3.6, S1 = -P + 3.6; ashlar(f, TA, S0, 2, F - .2, .02, 1.4, .6); ashlar(f, S1, TE, 1, F - .2, .02, 1.4, .6); for (const s of BOTH) { const g = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? TE : -TA); ashlar(g, s > 0 ? -TZ : 7, s > 0 ? -7 : TZ, 1, F - .2, .02, 1.5, .7); }
  addBox(b, TA - .05, TE + .05, F - .2, F + .012, TZ - .4, TZ + .08, pale);
  // Balusters between piers.
  const run = (g, u0, u1) => { const n = Math.max(1, Math.round((u1 - u0) / 3.4)), a = (u1 - u0) / n; for (let i = 0; i < n; i++) { const p = u0 + i * a; bar(b, g, p + .2, p + a - .2, F + .86, F + 1, -.34, -.08, pale); bar(b, g, p + .2, p + a - .2, F + .02, F + .14, -.34, -.08, pale); const m = 6; for (let k = 0; k < m; k++) { const u = p + .42 + k * (a - .84) / (m - 1), q = g(u, F, -.21); addPolyFrustum(b, { cx: q[0], cz: q[2], y0: F + .13, y1: F + .87, r0: .09, r1: .06, sides: 4, hex: 0xc6bfae, capTop: false }); } } for (let i = 0; i <= n; i++) { const q = g(u0 + i * a, F, -.21); addBox(b, q[0] - .22, q[0] + .22, F, F + 1.12, q[2] - .22, q[2] + .22, stone); addBox(b, q[0] - .28, q[0] + .28, F + 1.12, F + 1.22, q[2] - .28, q[2] + .28, pale); } };
  run(f, TA + .2, S0); run(f, S1, TE - .2); run(wallFrame('right', TE), -TZ + .2, -10.2); run(wallFrame('left', -TA), 10.2, TZ - .2);
  for (let k = 0; k < 11; k++) addBox(b, S0 + .1, S1 - .1, 1.5, F - (k + 1) * .17, TZ + k * .34, TZ + (k + 1) * .34, shade(0xa3988a, k % 2 ? 1.05 : .94));
  for (const s of [S0, S1]) { addBox(b, s - .25, s + .25, 1.5, F - .9, TZ, TZ + 3.9, stone); addBox(b, s - .3, s + .3, F - .9, F - .8, TZ, TZ + 3.95, pale); for (const z of [TZ + 3.65]) addPolyFrustum(b, { cx: s, cz: z, y0: F - .8, y1: F - .1, r0: .22, r1: .4, sides: 10, hex: pale }); addBlob(b, { x: s, y: F + .12, z: TZ + 3.65, rx: .42, ry: .36, rz: .42, midHex: 0x46523a, jit: .25, seed: 4 }); }
  signText(b, f, '임실치즈테마파크', 5.5, F - 1.9, 1.05, { d: .1, hex: 0xe9dcb4, gap: .3 }); }
for (const [x, c] of [[2, 0x9c4636], [7.4, 0xc2a35a], [13.6, 0x9c4636], [-20, 0xc2a35a]]) { const z = 12.7; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + 2.75, r0: .045, r1: .035, sides: 6, hex: timber }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, e = (i + 1) / 8 * 2 * Math.PI, p = t => [x + Math.sin(t) * 1.45, F + 2.2, z + Math.cos(t) * 1.45], h = i % 2 ? c : 0xd3c8ad; addTri(b, p(a), p(e), [x, F + 2.8, z], h); addTri(b, p(e), p(a), [x, F + 2.72, z], shade(h, .6)); const lo = v => [v[0], v[1] - .2, v[2]]; addQuad(b, lo(p(a)), lo(p(e)), p(e), p(a), h); }
  addPolyFrustum(b, { cx: x, cz: z, y0: F + .7, y1: F + .76, r0: .55, r1: .55, sides: 12, hex: 0x8a6a4c }); for (const s of BOTH) { addBox(b, x + s * .95 - .2, x + s * .95 + .2, F + .42, F + .47, z - .2, z + .2, 0x7a5a40); addBox(b, x + s * 1.15 - .025, x + s * 1.15 + .025, F, F + .85, z - .2, z + .2, 0x7a5a40); addBox(b, x + s * .77 - .02, x + s * .77 + .02, F, F + .42, z - .18, z + .18, 0x7a5a40); } }
// A wedge of holed cheese as an ornament beside the steps.
{ const x = -6.7, z = 12.6, y = F + .35, h = 1.35, A = [x - 1.35, z + .1], B = [x + 1.15, z + .95], C = [x + 1.15, z - .85], yel = 0xc99f3f; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: y, r0: 1.75, r1: 1.65, sides: 14, hex: stone }); const v = (p, e) => [p[0], y + e, p[1]];
  addQuad(b, v(A, 0), v(B, 0), v(B, h), v(A, h), yel); addQuad(b, v(B, 0), v(C, 0), v(C, h), v(B, h), 0xb4672f); addQuad(b, v(C, 0), v(A, 0), v(A, h), v(C, h), yel); addTri(b, v(A, h), v(B, h), v(C, h), 0xd6b257);
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; for (const [u, t, r] of [[1, .55, .16], [1.55, .95, .2], [1.75, .4, .13], [2.2, .72, .19], [2.4, .25, .1]]) for (let i = 0; i < 10; i += 2) { const q = k => { const a = k / 10 * 2 * Math.PI; return [A[0] + ux * (u + Math.cos(a) * r) - uz * .012, y + t + Math.sin(a) * r, A[1] + uz * (u + Math.cos(a) * r) + ux * .012]; }, o = [A[0] + ux * u - uz * .012, y + t, A[1] + uz * u + ux * .012]; addQuad(b, o, q(i), q(i + 1), q(i + 2), 0x7d5c1f); } }
let seed = 21; for (const x of [4.6, 10.2, 15.4]) { addBox(b, x - 1.3, x + 1.3, F, F + .4, 8.1, 8.9, 0x7a5a40); for (let k = 0; k < 3; k++) addBlob(b, { x: x - .8 + k * .8, y: F + .58, z: 8.5, rx: .5, ry: .32, rz: .36, midHex: k % 2 ? 0x46523a : 0x5a573b, jit: .3, seed: seed += 7 }); }
await finishModel(b, id, { fine: 1, quantum: .001 });
