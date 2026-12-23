// Jeonju National Museum, main building (opened 1990). Published: two storeys
// over one basement, 8,030 sq m, after a Joseon government office. A tall
// gabled middle roof on four round granite columns stands between two long lower
// wings. Each wing has a tiled slope to the front and one to the back with a
// green flat strip between them; two flat-roofed blocks frame the forecourt and
// a flat green block closes the rear. Plan after the aerial picture on the
// mapped outline. Heights, window bays and materials are partly estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1990, [.68, .52, .3]), id = 'jeonju-national-museum';
const CX = 10.6, F = 4.9, HALF = 12.9, EAVE = F + 8.5, RY = F + 16.6, WE = F + 7.2, WR = F + 13;   // axis, floor, half length of the middle roof, eaves and ridges
const cream = 0xc9c5ba, stone = 0xb6b2a8, dark = 0x2f383c, glass = 0x3b4a50, tile = 0x3a434d, roll = 0x525d68, lime = 0xd3cfc4, green = 0x3d7f58, soil = 0x6f6a5c;
const mix = (p, q, t) => p + (q - p) * t, at3 = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const face = (hex, want, ...q) => { const e = q[1].map((v, i) => v - q[0][i]), g = q[2].map((v, i) => v - q[0][i]), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; if (c[0] * want[0] + c[1] * want[1] + c[2] * want[2] < 0) q.reverse(); (q.length > 3 ? addQuad : addTri)(b, ...q, hex); };

// Tiled slope between an eave line and a top line: concave, with raised cover tiles.
// lift raises the two eave ends the way hanok corners rise.
function tiles(e0, e1, t0, t1, { lift = [0, 0], sag = .1, seg = 3, pitch = 1.25, soffit = 2.6 } = {}) {
  const L = Math.hypot(e1[0] - e0[0], e1[2] - e0[2]), n = Math.max(2, Math.round(L / pitch)), w = .17 / L;
  const P = (u, v, up = 0) => { const p = at3(at3(e0, e1, u), at3(t0, t1, u), v), k = (1 - v) ** 2;
    p[1] += up - Math.sin(v * Math.PI) * sag * Math.abs(t0[1] - e0[1]) + k * (lift[0] * (1 - u) ** 5 + lift[1] * u ** 5); return p; };
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, m = (a + c) / 2, hex = jitter(b, roll, .1);
    for (let k = 0; k < seg; k++) { const v = k / seg, z = (k + 1) / seg;
      face(jitter(b, tile, .09), [0, 1, 0], P(a, v), P(c, v), P(c, z), P(a, z));
      for (const s of BOTH) face(hex, [0, 1, 0], P(m + s * w, v, .02), P(m, v, .2), P(m, z, .2), P(m + s * w, z, .02)); }
    const low = (p, d) => [p[0], p[1] - d, p[2]], o = [e0[0] - t0[0], 0, e0[2] - t0[2]], ol = Math.hypot(...o) || 1, inn = p => [p[0] - o[0] / ol * soffit, p[1] - .15, p[2] - o[2] / ol * soffit];
    face(i % 2 ? HUE.makse : 0x5a6067, o, low(P(a, 0), .42), low(P(c, 0), .42), P(c, 0, .05), P(a, 0, .05));
    face(cream, [0, -1, 0], low(P(a, 0), .42), low(P(c, 0), .42), inn(low(P(c, 0), .42)), inn(low(P(a, 0), .42))); }
  return P;
}
// White-jointed ridge along a line of points.
function ridge(pts, w = .5, h = .7) {
  for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2;
    const c = (v, s, y) => [v[0] + nx * s, v[1] + y, v[2] + nz * s];
    for (const s of BOTH) { face(lime, [nx * s, 0, nz * s], c(p, s, -.15), c(q, s, -.15), c(q, s, h * .72), c(p, s, h * .72)); face(roll, [nx * s, .3, nz * s], c(p, s * 1.15, h * .72), c(q, s * 1.15, h * .72), c(q, 0, h), c(p, 0, h)); } }
  for (const [p, q] of [[pts[0], pts[1]], [pts.at(-1), pts.at(-2)]]) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, d = [p[0] - q[0], 0, p[2] - q[2]].map(v => v / l), c = (s, y) => [p[0] - d[2] * s * w / 2, p[1] + y, p[2] + d[0] * s * w / 2]; face(lime, d, c(-1, -.15), c(1, -.15), c(1, h), c(-1, h)); }
}
const at = x => CX + x;
// Pale granite blocks with fine joints, and a small window behind a lattice.
const ashlar = (f, u0, u1, y0, y1, d = 0) => { const n = Math.round((u1 - u0) / 2.6), m = Math.round((y1 - y0) / .95), w = (u1 - u0) / n, h = (y1 - y0) / m; panel(b, f, u0, u1, y0, y1, d, 0x96938a);
  for (let j = 0; j < m; j++) { const o = j % 2 ? w / 2 : 0; for (let i = 0; i < n + (o ? 1 : 0); i++) panel(b, f, Math.max(u0, u0 + i * w - o) + .02, Math.min(u1, u0 + (i + 1) * w - o) - .02, y0 + j * h + .02, y0 + (j + 1) * h - .02, d + .015, jitter(b, cream, .045)); } };
const lattice = (f, u, y) => { panel(b, f, u - .55, u + .55, y, y + 1.6, .05, dark, b.rng() < .5 ? GLOW : 0); for (const k of [-.3, 0, .3]) panel(b, f, u + k - .035, u + k + .035, y, y + 1.6, .07, cream); for (const k of [.4, .8, 1.2]) panel(b, f, u - .55, u + .55, y + k - .03, y + k + .03, .072, cream); };
// Green flat roof with a pale rim over a plain block with window bands.
function block(x0, x1, z0, z1, y, { hex = green, rimH = .8, sides = 'front back left right', y1 = null, bay = 3.6, slim = false } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  addBox(b, x0, x1, 0, y, z0, z1, stone, 0, { top: false });
  addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
  for (const [a, c, d, e] of [[x0 - .15, x1 + .15, z1 - .35, z1 + .15], [x0 - .15, x1 + .15, z0 - .15, z0 + .35], [x0 - .15, x0 + .35, z0 + .35, z1 - .35], [x1 - .35, x1 + .15, z0 + .35, z1 - .35]]) addBox(b, a, c, y - .5, y + rimH, d, e, cream, 0, { bottom: true });
  for (const [k, d, l] of [['front', Z, X], ['back', Z, X], ['left', X, Z], ['right', X, Z]]) { if (!sides.includes(k)) continue;
    const f = wallFrame(k, d, cx, cz), n = Math.max(1, Math.round(2 * l / bay)), w = 2 * l / n, top = y - .7;
    bar(b, f, -l, l, 0, F + .35, 0, .12, 0x918b7e);
    for (let i = 0; i < n; i++) { const a = -l + i * w, on = b.rng() < .35; if (i % 4 === 3 && !slim) { panel(b, f, a + .3, a + w - .3, F + .7, top - .2, .05, jitter(b, cream, .05)); continue; }
      for (const [lo, hi] of top - F > 5.5 ? [[F + .9, F + 2.9], [F + 4.2, top - .3]] : [[F + .9, top - .3]]) { panel(b, f, a + .45, a + w - .45, lo, hi, .03, jitter(b, glass, .14), on ? GLOW : 0); panel(b, f, a + w / 2 - .05, a + w / 2 + .05, lo, hi, .06, cream); bar(b, f, a + .35, a + w - .35, lo - .14, lo, 0, .14, cream); } }
    for (let i = 0; i <= n; i++) bar(b, f, -l + i * w - .2, -l + i * w + .2, F + .3, y - .4, 0, .16, cream); }
}
// Verge of a gable: white band, tiles on top.
const verge = (P, u, s, vs) => { for (let i = 1; i < vs.length; i++) { const p = P(u, vs[i - 1], .1), q = P(u, vs[i], .1); for (const v of [p, q]) v[0] += s * .25;
  face(lime, [s, 0, 0], [p[0], p[1] - .75, p[2]], [q[0], q[1] - .75, q[2]], q, p); } ridge(vs.map(v => P(u, v, .08)), .62, .6); ridge(vs.map(v => { const p = P(u, v, .06); p[0] -= s * 1.5; return p; }), .34, .34); };

// Middle hall roof: gabled, deep to the front, ridge ends turned up.
const RZ = -2.4, FE = 19, BE = -16.6, gz = [];
{
  const fr = tiles([at(-HALF), EAVE, FE], [at(HALF), EAVE, FE], [at(-HALF), RY, RZ], [at(HALF), RY, RZ], { lift: [.55, .55], sag: .15, seg: 6, pitch: 1.05, soffit: 3 });
  const bk = tiles([at(HALF), EAVE + 1.2, BE], [at(-HALF), EAVE + 1.2, BE], [at(HALF), RY, RZ], [at(-HALF), RY, RZ], { lift: [.4, .4], sag: .13, seg: 3, pitch: 1.5 });
  ridge([-1.02, -.75, -.4, 0, .4, .75, 1.02].map(t => [at(t * HALF), RY + .55 * Math.abs(t) ** 3, RZ]), .85, 1.1);
  for (const s of BOTH) { addPolyFrustum(b, { cx: at(s * HALF), cz: RZ, y0: RY + 1.4, y1: RY + 2.3, r0: .42, r1: .16, sides: 6, hex: 0x2f353b });
    verge(fr, s > 0 ? 1 : 0, s, [1, .8, .6, .4, .2, 0]); verge(bk, s > 0 ? 0 : 1, s, [1, .66, .33, 0]);
    // Gable wall between the slopes, plastered in panels.
    const pts = [0, .25, .5, .75, 1].map(v => fr(.5, v, -.4)).concat([.7, .35, 0].map(v => bk(.5, v, -.4))), x = at(s * (HALF - 1.2));
    for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; face(jitter(b, cream, .05), [s, 0, 0], [x, F, p[2]], [x, F, q[2]], [x, q[1], q[2]], [x, p[1], p[2]]); }
    addBox(b, x - .1, x + .1, WR + 1, WR + 1.4, -5.5, 2, 0x6d4b38); for (const z of [RZ]) addBox(b, x - .1, x + .1, WR - 1, z === RZ ? RY - 1 : RY - 4.2, z - .2, z + .2, 0x6d4b38); }
}
// Wings: front slope, green strip, back slope, all with white ridges.
for (const s of BOTH) {
  const a = 13, c = 43, mid = s * 28, hw = 15, l = at(mid) - hw, r = at(mid) + hw, z1 = 14.2, zr = 1, zb = -5.4, zq = -12.4;
  const P = tiles([l, WE, z1], [r, WE, z1], [l, WR, zr], [r, WR, zr], { sag: .13, seg: 3, pitch: 1.25, soffit: 1.8 }), Q = tiles([r, WE + 1.6, zq], [l, WE + 1.6, zq], [r, WR - .3, zb], [l, WR - .3, zb], { sag: .1, seg: 2, pitch: 1.7, soffit: 1.2 });
  addQuad(b, [l, WR - .7, zr], [r, WR - .7, zr], [r, WR - .7, zb], [l, WR - .7, zb], green);
  ridge([[l, WR, zr], [r, WR, zr]], .7, .75); ridge([[l, WR - .3, zb], [r, WR - .3, zb]], .55, .6);
  const e = s > 0 ? r : l; verge(P, s > 0 ? 1 : 0, s, [1, .66, .33, 0]); verge(Q, s > 0 ? 0 : 1, s, [1, .5, 0]);
  // Wing body and its outer end wall, up into the gable.
  const x0 = l + (s > 0 ? 0 : .8), x1 = r - (s > 0 ? .8 : 0), X = (x1 - x0) / 2, m = (x0 + x1) / 2, xe = s > 0 ? x1 : x0;
  addBox(b, x0, x1, 0, WE + .2, zq + 1.4, 12.6, stone, 0, { top: false });
  const pts = [[12.6, WE + .1], [8, WE + 1.9], [zr, WR - .6], [zb, WR - .9], [zq + 1.4, WE + 2]]; for (let i = 1; i < pts.length; i++) face(jitter(b, cream, .05), [s, 0, 0], [xe + s * .02, F + 4, pts[i - 1][0]], [xe + s * .02, F + 4, pts[i][0]], [xe + s * .02, pts[i][1], pts[i][0]], [xe + s * .02, pts[i - 1][1], pts[i - 1][0]]);
  for (const [k, d, u, n, cz] of [['front', 6.7 + 5.8 + .1, X, 8, 0], ['back', -zq - 1.4, X, 8, 0], [s > 0 ? 'right' : 'left', X, 11.7, 6, .9]]) { const f = wallFrame(k, d, m, cz), w = 2 * u / n;
    bar(b, f, -u, u, 0, F + .5, 0, .14, 0x918b7e);
    if (k === 'front') { ashlar(f, -u, u, F + .5, WE + .1); for (let i = 1; i < n; i += 2) lattice(f, -u + i * w, F + .9); bar(b, f, -u, u, WE - .6, WE + .15, 0, .5, cream); continue; }
    for (let i = 0; i < n; i++) for (const [lo, hi] of [[F + 1, F + 3], [F + 4.2, F + 6.3]]) { if (k !== 'front' && i % 2) continue; const q = -u + i * w; panel(b, f, q + .5, q + w - .5, lo, hi, .04, jitter(b, glass, .14), b.rng() < .35 ? GLOW : 0); panel(b, f, q + w / 2 - .05, q + w / 2 + .05, lo, hi, .06, cream); bar(b, f, q + .4, q + w - .4, lo - .15, lo, 0, .16, cream); }
    for (let i = 0; i <= n; i++) bar(b, f, -u + i * w - .22, -u + i * w + .22, F + .4, WE + .1, 0, .2, cream); bar(b, f, -u, u, F + 3.4, F + 3.8, 0, .24, cream); }
}
// Flat strips before the wings, the two forecourt blocks and the rear blocks.
block(at(14), at(43), 12.7, 19.4, F + 4.4, { sides: 'right left' }); block(at(-43), at(-14), 12.7, 19.4, F + 4.4, { sides: 'left right' });
block(29, 46.4, 19.4, 43.2, F + 4.6, { hex: 0xa9aeae, sides: 'front left right' }); block(46.4, 54, 31, 43.2, F + 4.1, { hex: 0xa9aeae, sides: 'front back right' });
block(-25, -8, 19.4, 43.2, F + 4.6, { sides: 'front left right' }); block(-29.2, -25, 36, 43.2, F + 4.1, { sides: 'front back left' });
block(-3.6, 26.4, -32, BE + 1, F + 7.4, { bay: 5 }); block(29, 42.4, -27.6, -11, F + 3.6, { hex: 0x7f9a88, bay: 5 });
for (const [x, z, y] of [[35, 26, F + 4.6], [41, 37, F + 4.6], [-19, 27, F + 4.6], [8, -26, F + 7.4], [18, -22, F + 7.4]]) { addBox(b, x - 1.1, x + 1.1, y, y + 1.2, z - .8, z + .8, 0xb4b7b5); panel(b, wallFrame('front', .8, x, z), -.9, .9, y + .25, y + .95, .02, 0x71787a); }

// Portico: four square columns, deep glazed recess, sign under the eave.
const U = HALF - 1.2, WZ = 11.6, wall = wallFrame('front', WZ, CX);
addBox(b, at(-U), at(U), 0, F, BE + 1, 21.4, 0x9f988a); paving(b, at(-U), at(U), WZ, 21.3, F + .015, { size: 2.3, hex: 0xaaa396 });
ashlar(wall, -U, U, F, F + 4.6); panel(b, wall, -U, U, F + 4.6, EAVE + .9, 0, cream); addBox(b, at(-U), at(U), F, EAVE + 1, BE + 1, BE + 1.3, stone);
// Long band of dark windows, pale beam, and an open dark strip under the eave.
for (let i = 0; i < 9; i++) { const w = 2 * U / 9, a = -U + i * w, e = i % 3 ? 0 : .5, g = i % 3 === 2 ? .5 : 0;
  panel(b, wall, a + e + .05, a + w - g - .05, F + 4.7, F + 6.3, .04, jitter(b, dark, .12), i % 3 === 1 ? GLOW : 0); panel(b, wall, a, a + w, F + 7.5, EAVE - .4, .04, 0x24292c); bar(b, wall, a - .05, a + .05, F + 7.5, EAVE - .4, .04, .12, 0x59626a); }
bar(b, wall, -U, U, F + 6.4, F + 7.5, 0, 3.2, cream);
// Glazed entrance in the middle bay, blind doors and lattice windows beside it.
for (let i = 0; i < 6; i++) { const a = -3 + i; panel(b, wall, a + .04, a + .96, F + .05, F + 1.9, .06, i % 5 ? 0x5f7d86 : 0x42565e, i % 2 ? GLOW : 0); bar(b, wall, a - .05, a + .05, F, F + 2, .05, .2, 0x5a4a38); } bar(b, wall, -3.1, 3.1, F + 1.9, F + 2.15, .05, .35, 0x3a3029);
for (const s of BOTH) { bar(b, wall, s * 4.75 - .75, s * 4.75 + .75, F + .05, F + 2, .02, .1, 0x9b968b); for (const u of [7.2, 9.2]) lattice(wall, s * u, F + .3); addBox(b, at(s * (U + .1)), at(s * (U - .5)), F, EAVE + .6, WZ - .5, 12.6, cream); }
for (const x of [-10, -3.5, 3.5, 10]) { const z = 17.4, y1 = EAVE - 1.5; addPolyFrustum(b, { cx: at(x), cz: z, y0: F, y1: F + .3, r0: 1.05, r1: 1.05, sides: 12, hex: stone });
  addPolyFrustum(b, { cx: at(x), cz: z, y0: F + .3, y1: EAVE - .6, r0: .85, r1: .78, sides: 14, hex: cream, capTop: false });
  for (const [h, w, d] of [[0, 1.5, .28], [.4, 1.9, .3], [0, .28, 1.4]]) addBox(b, at(x) - w, at(x) + w, y1 + h, y1 + h + .4, z - d, z + d, cream, 0, { bottom: true });
  addBox(b, at(x) - 1.1, at(x) + 1.1, 0, F + .35, 20.4, 22, stone); face(0x3b4144, [0, 1, .6], [at(x) - .85, F + .42, 21.9], [at(x) + .85, F + .42, 21.9], [at(x) + .85, F + .75, 20.9], [at(x) - .85, F + .75, 20.9]); addBox(b, at(x) - .95, at(x) + .95, F + .3, F + .4, 20.8, 22, stone); }
// Deep pale eave band in two steps under the tiles.
addBox(b, at(-HALF + .3), at(HALF - .3), EAVE - .75, EAVE - .15, 15.8, 18.5, cream, 0, { bottom: true }); addBox(b, at(-HALF), at(HALF), EAVE - .5, EAVE + .12, 17.6, 18.8, 0xd4d0c6, 0, { bottom: true });
{ const f = wallFrame('front', 18, CX); bar(b, f, -2.95, 2.95, EAVE - 2.15, EAVE - .7, 0, .3, 0x3a2a22); signText(b, f, '국립전주박물관', 0, EAVE - 1.8, .72, { d: .32, hex: 0xe9e4d6 }); }
for (const x of [-6.9, 0, 6.9]) addBox(b, at(x) - .3, at(x) + .3, EAVE - .8, EAVE - .7, 14.2, 14.8, 0xe9d7a8, GLOW, { bottom: true });

// Forecourt: two broad flights with a landing, granite planters either side.
const L = F - 2.1; steps(b, { u: CX, w: 25, edge: 21.4, y0: L, y1: F, n: 12, tread: .38, hex: 0xaaa396, cheek: false, base: 0 });
addBox(b, -8, 29, 0, L, 21.4, 37.5, 0x9a9488); paving(b, -6, 27, 26, 37.4, L + .015, { size: 2.7, hex: 0xb1aa9c });
// Clipped shrubs up the middle of the steps.
for (let i = 0; i < 7; i++) addBlob(b, { x: CX, y: [F - .2, F - 1, L + .3, L + .3, L + .3, L + .2, L - .9][i], z: 22.4 + i * 2.7, rx: 1, ry: .75, rz: 1.1, sub: 1, jit: .15, hex: i % 2 ? 0x4d6033 : 0x566838, seed: 20 + i });
steps(b, { u: CX, w: 24, edge: 37.5, y0: L - 2.1, y1: L, n: 12, tread: .4, hex: 0xaaa396, cheek: false, base: 0 });
for (const s of BOTH) {
  for (const [x0, x1, z0, z1, h] of [[12.9, 18, 21.5, 27, F + .5], [12.4, 18, 33.6, 43.6, L + .55]]) { const p = at(s * x0), q = at(s * x1), lo = Math.min(p, q), hi = Math.max(p, q); addBox(b, lo, hi, 0, h, z0, z1, stone); addBox(b, lo + .3, hi - .3, h, h + .04, z0 + .3, z1 - .3, soil);
    for (let i = 0; i < 2; i++) addBlob(b, { x: lo + 1.5 + (i % 2) * (hi - lo - 2.4), y: h + .35, z: z0 + (z1 - z0) * (.3 + i * .4), rx: 1.9, ry: .9, rz: 1.5, sub: 1, jit: .2, hex: i % 2 ? 0x47582f : 0x5a5a35, seed: 50 + i + Math.round(lo) }); }
  handrail(b, [[at(s * 4.2), F, 21.5], [at(s * 4.2), L + .1, 25.9]], { h: .9, step: 2.2, rails: 2 }); handrail(b, [[at(s * 4.2), L, 37.6], [at(s * 4.2), L - 2, 42.2]], { h: .9, step: 2.2, rails: 2 });
  for (const z of [28, 36.6]) { const x = at(s * 12.8); addBox(b, x - .1, x + .1, L, L + 3.2, z - .1, z + .1, 0x4b5051); addBox(b, x - .2, x + .2, L + 3.2, L + 3.7, z - .2, z + .2, 0xe8dcb4, GLOW); addBox(b, x - .28, x + .28, L + 3.7, L + 3.8, z - .28, z + .28, 0x4b5051, 0, { bottom: true }); }
}
// Planted banks take up the fall of the ground before the forecourt blocks.
for (const [x0, x1] of [[-29.4, -8], [29, 54.2]]) { const z0 = 43.3, z1 = 48.6, y0 = F - .3, y1 = .7, n = 3;
  for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), c = mix(x0, x1, (i + 1) / n); face(jitter(b, 0x6a6a47, .06), [0, 1, 0], [a, y0, z0], [c, y0, z0], [c, y1, z1], [a, y1, z1]); addBlob(b, { x: (a + c) / 2, y: 3, z: 45.4, rx: 1.7, ry: 1, rz: 1.2, sub: 1, jit: .2, hex: i % 2 ? 0x46562e : 0x55592f, seed: 80 + i + Math.round(x0) }); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) face(0x8f897d, [s, 0, 0], [x, 0, z0], [x, y0, z0], [x, y1, z1], [x, 0, z1]);
  addBox(b, x0, x1, 0, 1.2, z1, z1 + .4, stone); }
await finishModel(b, id, { quantum: .002, fine: 1.2 });
