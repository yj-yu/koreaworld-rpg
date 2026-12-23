// Jeju Haenyeo Museum, Hado-ri: the museum of the women divers.
// Plan, roof forms and roof colours follow the aerial view: a low main block
// under a paved roof terrace with white pergolas, a tall round drum with a green
// roof towards the sea, a second drum under a glass pyramid, and a square
// green-roofed wing to the west. Heights and facades are estimated.
// Pivot: middle of the main block, ground there y = G; +Z is the forecourt side.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2006, [.55, .46, .3]), id = 'jeju-haenyeo-museum', G = 4.5, F = G + 2.3, TAU = Math.PI * 2, mix = (a, c, t) => a + (c - a) * t;
const white = 0xc9c6bc, basalt = HUE.basaltLight, metal = 0x8a969b, dark = 0x3c464b, glass = 0x46606c, pale = 0x9fb0ad, wood = 0x7d5f43;
// Wall frame along the plan edge p -> q, outward on the left of travel.
const edge = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, z = (q[1] - p[1]) / L; return [(u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], L]; };
const blocks = (f, u0, u1, y0, y1, w = 1.5, h = .75, hex = basalt) => { const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)); panel(b, f, u0, u1, y0, y1, 0, shade(hex, .5)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) panel(b, f, mix(u0, u1, i / n) + .02, mix(u0, u1, (i + 1) / n) - .02, mix(y0, y1, j / m) + .02, mix(y0, y1, (j + 1) / m) - .02, .02, jitter(b, hex, .16)); };
const panes = (f, u0, u1, y0, y1, n, m, d, lit) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const on = b.rng() < lit; panel(b, f, mix(u0, u1, i / n), mix(u0, u1, (i + 1) / n), mix(y0, y1, j / m), mix(y0, y1, (j + 1) / m), d, jitter(b, on ? pale : glass, .12), on ? GLOW : 0); } for (let i = 0; i <= n; i++) { const u = mix(u0, u1, i / n); bar(b, f, u - .05, u + .05, y0, y1, d, d + .12, 0xb7bbb8); } for (let j = 0; j <= m; j++) { const y = mix(y0, y1, j / m); panel(b, f, u0, u1, y - .04, y + .04, d + .07, 0xb7bbb8); } };
// Main block: two rectangles under one terrace.
const H = F + 5.4, terrace = 0x7d6d64, green = 0x4c9a72, greenDark = 0x3a7a5b, front = wallFrame('front', 22.4), dim = 0x9c998f;
const flat = (x0, x1, z0, z1, y, hex) => addQuad(b, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], hex);
const facade = (p, q, y1, slits = true, foot = F + 1.2) => {
  const [f, L] = edge(p, q); blocks(f, 0, L, G - 2.6, foot, 3.4, 1.5); panel(b, f, 0, L, 0, G - 2.6, 0, shade(basalt, .7)); panel(b, f, 0, L, foot, y1 - .5, 0, white); bar(b, f, -.12, L + .12, y1 - .5, y1 + .45, -.3, .14, shade(white, 1.08));
  const n = Math.max(1, Math.round(L / 5)); if (slits) for (let k = 0; k < n; k++) { const c = (k + .5) * L / n; for (let y = foot + .7; y + 2.2 < y1 - .6; y += 3.4) { panel(b, f, c - 1.1, c + 1.1, y, y + 1.9, .015, dark); for (const s of BOTH) panel(b, f, c + s * .52 - .47, c + s * .52 + .47, y + .08, y + 1.82, .03, jitter(b, k % 3 ? glass : pale, .1), k % 3 ? 0 : GLOW); bar(b, f, c - 1.2, c + 1.2, y + 1.9, y + 2.05, 0, .3, metal); } }
  for (let k = 1; k < n; k++) panel(b, f, k * L / n - .03, k * L / n + .03, foot, y1 - .5, .012, dim);
};
for (const [p, q] of [[[-27, -14.5], [-27, 22.4]], [[27.5, 22.4], [27.5, 0]], [[8, -14.5], [-27, -14.5]], [[8, 0], [8, -14.5]], [[27.5, 0], [8, 0]]]) facade(p, q, H);
for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if (i < 6 || j > 1) flat(mix(-27, 27.5, i / 9), Math.min(27.5, mix(-27, 27.5, (i + 1) / 9)), [-14.5, -7, 0, 11.2][j], [-7, 0, 11.2, 22.4][j], H + .02, jitter(b, terrace, .06));
flat(5.9, 8, -14.5, 0, H + .01, terrace); flat(23.2, 27.4, 6, 22.2, H + .05, 0xaaa79f);

// Terrace pergolas: a double beam along the west side, a rafter row to the north.
const post = (x, z, y = H, t = H + 2.9) => addBox(b, x - .16, x + .16, y, t, z - .16, z + .16, 0xc3c0b6, 0), beam = (x0, x1, z0, z1, y = H + 2.6, h = .45) => addBox(b, x0, x1, y, y + h, z0, z1, 0xcfccc2, 0, { bottom: true });
for (const x of [-26.8, -23.7]) { beam(x - .2, x + .2, -12.5, 22.6); for (let i = 0; i < 6; i++) post(x, -12 + i * 6.8); }
for (let i = 0; i < 8; i++) beam(-26.8, -23.7, -12.2 + i * 4.9, -11.9 + i * 4.9, H + 2.7, .3);
for (const [x, z, s] of [[-20.9, -5.8, 2.7], [-21, 19.2, 2.6]]) { for (const k of BOTH) { beam(x - s, x + s, z + k * s - .15, z + k * s + .15); beam(x + k * s - .15, x + k * s + .15, z - s, z + s); post(x + s, z + k * s); } }
beam(-24.5, 8, -14.3, -13.95); for (let i = 0; i < 20; i++) { const x = -24.2 + i * 1.68; beam(x - .09, x + .09, -15.4, -13.1, H + 3.05, .22); } for (let i = 0; i < 4; i++) post(-24 + i * 10.5, -14.1);

// Plant room with a row of skylights between the drums.
{ const y = H + 2.5; addBox(b, -1.6, 11, H, y, -2, 7.2, shade(white, .92), 0); flat(-1.3, 10.7, -1.7, 6.9, y + .02, terrace); addBox(b, 1.2, 9, y, y + .7, 1, 4.6, 0xb4b8b5, 0); for (let i = 0; i < 5; i++) { flat(1.4 + i * 1.52, 2.7 + i * 1.52, 1.2, 4.4, y + .74, jitter(b, 0x8ea2a8, .12)); } panel(b, wallFrame('front', 7.2), 3, 6, H + .1, H + 2.1, .02, dark); }

// Drums. rings: [y, reach]; glass: [y0, y1] glazed bands.
const drum = (cx, cz, R, T, { n = 30, rings = [], glazed = [], y0 = 0, slots = null }) => {
  const P = (k, y, r) => { const a = k / n * TAU; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  const band = (k, y0, y1, r0, r1, hex, bucket = 0) => addQuad(b, P(k + 1, y0, r0), P(k, y0, r0), P(k, y1, r1), P(k + 1, y1, r1), hex, bucket);
  for (let k = 0; k < n; k++) {
    let y = y0; for (const [g0, g1] of glazed) { band(k, y, g0, R, R, k % 2 ? white : shade(white, .97)); band(k, g0, g1, R - .12, R - .12, jitter(b, k % 4 ? glass : pale, .12), k % 4 ? 0 : GLOW); addStrut(b, P(k, g0, R), P(k, g1, R), .05, 0xb7bbb8, 0); y = g1; }
    band(k, y, T, R, R, k % 2 ? white : shade(white, .97));
    for (const [y, d, h] of rings) { band(k, y, y + h, R + d, R + d, 0xd4d1c8); addQuad(b, P(k, y + h, R + d), P(k, y + h, R - .2), P(k + 1, y + h, R - .2), P(k + 1, y + h, R + d), 0xc6c3b9); addQuad(b, P(k, y, R - .2), P(k, y, R + d), P(k + 1, y, R + d), P(k + 1, y, R - .2), 0x96938a); }
    addQuad(b, P(k + 1, T, R), P(k, T, R), P(k, T, R - .4), P(k + 1, T, R - .4), 0xc6c3b9); band(k, T, T - .35, R - .4, R - .4, greenDark);
    addTri(b, P(k + 1, T - .35, R - .4), P(k, T - .35, R - .4), [cx, T - .25, cz], jitter(b, green, .025));
    if (slots && slots(k)) { const [a, c] = [y0 + 1.2, T - 2.2]; addQuad(b, P(k + .7, a, R + .015), P(k + .3, a, R + .015), P(k + .3, c, R + .015), P(k + .7, c, R + .015), glass); }
  }
};
// Sea drum: three white ring ledges, glazed lookout under the top one.
const T = G + 15, sx = 19, sz = -2.2;
drum(sx, sz, 9.3, T, { rings: [[G + 7.7, .45, .4], [T - 5, .45, .35], [T - 1.7, .55, .4]], glazed: [[T - 4.6, T - 1.75]], slots: k => k > 14 && k < 30 && k % 3 === 0 });
for (let j = 0; j < 3; j++) for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * TAU, r = 9.36; if (sz + Math.sin(a) * r > 1 && sx + Math.cos(a) * r < 27) continue; const q = (o, y) => { const e = (k + .5 + o) / 24 * TAU; return [sx + Math.cos(e) * r, y, sz + Math.sin(e) * r]; }, y = G - 2 + j * 1.85; addQuad(b, q(.48, y), q(-.48, y), q(-.48, y + 1.8), q(.48, y + 1.8), jitter(b, basalt, .16)); }
// Exhibition drum with the glass pyramid.
{ const cx = -11.2, cz = 8.3, Y = G + 11.8, r = 6.9, a0 = -.62; drum(cx, cz, 9.6, Y, { y0: H, rings: [[Y - .55, .25, .55]] });
  const c = [0, 1, 2, 3].map(i => [cx + Math.cos(a0 + i * TAU / 4) * r, cz + Math.sin(a0 + i * TAU / 4) * r]), top = [cx, Y + 3.3, cz], y = Y - .3;
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], A = [p[0], y + .35, p[1]], C = [q[0], y + .35, q[1]], v = (s, t) => [0, 1, 2].map(j => mix(mix(A[j], C[j], s), top[j], t)); addQuad(b, C.map((v, j) => j === 1 ? y : v), A.map((v, j) => j === 1 ? y : v), A, C, 0xcfd2cf);
    for (let t = 0; t < 4; t++) { const m = 4 - t; for (let s = 0; s < m; s++) { const e = (k, l) => v(l >= 4 ? 0 : k / (4 - l), l / 4), hex = jitter(b, i % 2 ? 0x7d98a2 : 0x9fb2b8, .07); addTri(b, e(s + 1, t), e(s, t), e(s, t + 1), hex, (s + t) % 2 ? 0 : GLOW); if (s < m - 1) addTri(b, e(s + 1, t), e(s, t + 1), e(s + 1, t + 1), hex, 0); } }
    addStrut(b, A, top, .09, 0xd6d8d5, 0); for (const s of [1, 2, 3]) addStrut(b, v(s / 4, 0), top, .045, 0xd6d8d5, 0); }
}
// West wing: square, green roof with a raised kerb, a link to the main block.
{ const x0 = -50.3, x1 = -30.4, z0 = -8, z1 = 12.4, Y = G + 11.6; for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]]) facade(p, q, Y, true, G + 1.4);
  flat(x0, x1, z0, z1, Y + .02, green); for (const [a, c, d, e] of [[-46.4, -34.6, -5.6, -5.3], [-46.4, -34.6, 9.2, 9.5], [-46.7, -46.4, -5.6, 9.5], [-34.6, -34.3, -5.6, 9.5]]) addBox(b, a, c, Y, Y + .4, d, e, greenDark, 0); flat(-46.4, -34.6, -5.3, 9.2, Y + .06, shade(green, .93));
  addBox(b, -30.4, -27, 0, H - .4, -10.5, -6.6, white, 0); addBox(b, -31, -27.6, H - .4, H + 1.9, -10, -7.2, 0xc3c0b6, 0);
  addBox(b, -51, -37, 0, G + .9, 19, 25, shade(white, .85), 0); const y = G + .9; addQuad(b, [-51.3, y, 25.3], [-36.7, y, 25.3], [-36.7, y + 1, 22], [-51.3, y + 1, 22], 0xb9c3c6); addQuad(b, [-36.7, y, 18.7], [-51.3, y, 18.7], [-51.3, y + 1, 22], [-36.7, y + 1, 22], 0x8fa5b0); for (const s of BOTH) { const x = -44 + s * 7, v = [[x, y, 25], [x, y, 19], [x, y + .95, 22]]; addTri(b, ...(s > 0 ? v : v.reverse()), white); } for (let i = 0; i < 4; i++) panel(b, wallFrame('front', 25), -49.6 + i * 3.3, -47.4 + i * 3.3, G - 1.2, G + .5, .02, glass); }

// South front: glazed lobby in the middle, gallery wall with slots, basalt foot.
blocks(front, -27, -4.6, G - 2.6, F + 1.2, 2.8, 1.5); panel(b, front, -27, -4.6, 0, G - 2.6, 0, shade(basalt, .7)); panel(b, front, -27, -4.6, F + 1.2, H - .5, 0, white); blocks(front, 8.6, 27.5, F - 2, F + 2.4, 2.1, 1.1); panel(b, front, 8.6, 27.5, F + 2.4, H - .5, 0, white);
bar(b, front, -27.1, 27.6, H - 1.1, H + .55, -.35, .22, shade(white, 1.08)); for (let i = 0; i < 9; i++) { const u = -25.4 + i * 2.3; panel(b, front, u - .4, u + .4, F + 1.8, H - 1.5, .012, dark); panel(b, front, u - .3, u + .3, F + 1.9, H - 1.6, .03, i % 3 ? glass : pale, i % 3 ? 0 : GLOW); }
panes(front, -4.6, 8.6, F, H - 1.1, 9, 3, -.5, .4); for (const u of [-4.6, 8.6]) { const q = [front(u, F, 0), front(u, F, -.5), front(u, H - 1.1, -.5), front(u, H - 1.1, 0)]; addQuad(b, ...(u < 0 ? q : q.reverse()), 0xa9a69c); }
panes(front, 10, 26, F + 2.7, H - 1.5, 9, 1, .02, .4); signText(b, front, '제주해녀박물관', 2, H - .78, 1.0, { d: .24, hex: 0x3a4448, bucket: 0 });
addBox(b, -2.2, 6.2, F + 3, F + 3.3, 21.9, 26.4, 0x9ba3a5, 0, { bottom: true }); for (const x of [-1.7, 5.7]) addPolyFrustum(b, { cx: x, cz: 25.8, y0: F, y1: F + 3, r0: .13, r1: .13, sides: 8, hex: 0x6f787c });
for (const u of [.6, 3.4]) { panel(b, front, u - 1, u + 1, F, F + 2.5, -.34, dark); for (const s of BOTH) { panel(b, front, u + s * .49 - .43, u + s * .49 + .43, F + .08, F + 2.4, -.32, jitter(b, 0x6b838a, .05)); bar(b, front, u + s * .12 - .02, u + s * .12 + .02, F + .8, F + 1.6, -.32, -.24, 0xc0c2be); } }

// Forecourt: paving, steps, a stone wind shelter as divers use.
addBox(b, -21.5, 23.5, 0, F - .02, 22.3, 33, shade(basalt, .8), 0); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) addQuad(b, ...[[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => [-21.5 + (i + u) * 5 - (u ? .04 : 0), F, 22.4 + (j + v) * 3.53 - (v ? .04 : 0)]), jitter(b, i === 4 || i === 5 ? 0xa8a499 : 0x8f8c84, .07));
{ const f = wallFrame('left', 21.5); blocks((u, y, d) => f(u, y, d), 22.4, 33, F - 3, F - .1, 1.6, .72); blocks((u, y, d) => [u, y, 33 + (d || 0)], -21.5, 23.5, F - 1.6, F - .1, 1.8, .75); }
for (let i = 0; i < 5; i++) addBox(b, -4, 8, F - 2, F - (i + 1) * .24, 33 + i * .38, 33 + (i + 1) * .38, shade(HUE.granite, i % 2 ? 1.05 : .93), 0);
for (let k = 0; k < 13; k++) for (let j = 0; j < 2; j++) { const a = .5 + (k + j * .5) * (TAU - 1.3) / 13, r = 2.7, c = Math.cos(a), s = Math.sin(a), y = F + j * .55, w = .36, h = .6, q = (u, d, e) => [-15.5 + c * (r + d) - s * u, y + e, 28.4 + s * (r + d) + c * u], H1 = jitter(b, HUE.basalt, .25); const v = [[-w, -.3], [w, -.3], [w, .3], [-w, .3]]; for (let i = 0; i < 4; i++) { const [p, o] = [v[i], v[(i + 1) % 4]]; addQuad(b, q(o[0], o[1], 0), q(p[0], p[1], 0), q(p[0] * .9, p[1] * .85, h), q(o[0] * .9, o[1] * .85, h), H1); } addQuad(b, ...v.map(p => q(p[0] * .9, p[1] * .85, h)), shade(HUE.basalt, 1.2)); }
addPolyFrustum(b, { cx: -15.5, cz: 28.4, y0: F, y1: F + .16, r0: .7, r1: .6, sides: 8, hex: 0x2e2c2a });
await finishModel(b, id, { quantum: .002, fine: 1 });
