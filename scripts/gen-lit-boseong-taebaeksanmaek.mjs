// Taebaeksanmaek Literature Museum, Beolgyo (architect Kim Won, two storeys).
// The plan is the building record in public/korea at 34.8492 N, 127.3523 E.
// The north side is glass over both storeys without columns and looks at an
// 81 x 8 m stone mural on the retaining wall cut into the hill (Asia Today).
// Seen from above: white flat roofs, a tall glass tower with a glazed link and
// two low blocks at the west end, a paved court to the east. Front openings,
// storey heights, the tower height (from its shadow) and colours are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1948, [.62, .5, .34]), G = 4, F = G - .5, F2 = F + 4.3, T = F + 8.3, TW = F + 5.2;   // G: ground at the pivot
const conc = 0xa7a49c, dark = 0x77756f, steel = 0x4d5458, glass = 0x4c636c, wood = 0x7a573b;

// Cast concrete in shutter panels with tie holes; openings are left out.
function cast(f, u0, u1, y0, y1, holes = [], { w = 1.9, h = 1.25, hex = conc } = {}) {
  const cut = (a, c, step, ends) => { const s = new Set([a, c, ...ends.filter(v => v > a && v < c)]); const n = Math.max(1, Math.round((c - a) / step)); for (let i = 1; i < n; i++) { const v = a + i * (c - a) / n; if (![...s].some(q => Math.abs(q - v) < .5)) s.add(v); } return [...s].sort((p, q) => p - q); };
  const U = cut(u0, u1, w, holes.flatMap(q => [q[0], q[1]])), Y = cut(y0, y1, h, holes.flatMap(q => [q[2], q[3]]));
  panel(b, f, u0, u1, y0, y0 + .01, -.01, hex);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < Y.length; j++) {
    const m = (U[i] + U[i - 1]) / 2, n = (Y[j] + Y[j - 1]) / 2;
    if (holes.some(q => m > q[0] && m < q[1] && n > q[2] && n < q[3])) continue;
    panel(b, f, U[i - 1], U[i], Y[j - 1], Y[j], 0, jitter(b, hex, .06));
    if (Y[j] - Y[j - 1] > .9 && U[i] - U[i - 1] > 1.2) for (const s of BOTH) panel(b, f, m + s * .5 - .025, m + s * .5 + .025, n - .025, n + .025, .006, dark);
  }
  for (const u of U.slice(1, -1)) if (!holes.some(q => u > q[0] && u < q[1])) panel(b, f, u - .012, u + .012, y0, y1, .004, shade(hex, .72));
  for (const y of Y.slice(1, -1)) if (!holes.some(q => y > q[2] && y < q[3])) panel(b, f, u0, u1, y - .012, y + .012, .004, shade(hex, .72));
}
// Deep window: dark reveal, frame and glass.
function slot(f, u0, u1, y0, y1, { cols = 1, rows = 1, lit = .3, deep = .45 } = {}) {
  const r = shade(conc, .62);
  addQuad(b, f(u0, y0, 0), f(u0, y1, 0), f(u0, y1, -deep), f(u0, y0, -deep), r); addQuad(b, f(u1, y1, 0), f(u1, y0, 0), f(u1, y0, -deep), f(u1, y1, -deep), r);
  addQuad(b, f(u0, y1, 0), f(u1, y1, 0), f(u1, y1, -deep), f(u0, y1, -deep), shade(conc, .5)); addQuad(b, f(u1, y0, 0), f(u0, y0, 0), f(u0, y0, -deep), f(u1, y0, -deep), shade(conc, 1.08));
  curtainWall(b, f, u0, u1, y0, y1, { cols, rows, glass, frame: steel, lit, d: -deep, bar: .06, depth: .08 });
}
const cap = (x0, x1, z0, z1, y, hex = conc) => {   // parapet ring and roof
  addQuad(b, [x0, y - .55, z1], [x1, y - .55, z1], [x1, y - .55, z0], [x0, y - .55, z0], 0xc4c6c4);
  for (const [a, c, d, e] of [[x0 - .06, x1 + .06, z1 - .3, z1 + .06], [x0 - .06, x1 + .06, z0 - .06, z0 + .3], [x0 - .06, x0 + .3, z0, z1], [x1 - .3, x1 + .06, z0, z1]]) addBox(b, a, c, y - .56, y + .06, d, e, shade(hex, 1.1), 0, { bottom: true });
};

// Main block. The upper hall projects 3.4 m over a glazed ground floor.
const X0 = -12, X1 = 12.2, Z0 = -16.1, Z1 = 6.2, ZG = 2.8, CX = .1, U = 12.1;
const S = wallFrame('front', Z1, CX), SG = wallFrame('front', ZG, CX), N = wallFrame('back', -Z0, CX);
stoneBase(b, X0 - .1, X1 + .1, 0, F, Z0, Z1 + .1, { course: .5, block: 1.3, hex: 0x857f75 });
cast(S, -U, U, F2 - .5, T, [[-9.6, -8.7, F2 + .3, T - .7], [-7.9, -7, F2 + .3, T - .7], [6.6, 10.6, F2 + .5, F2 + 2.7]]);
slot(S, -9.6, -8.7, F2 + .3, T - .7, { rows: 3 }); slot(S, -7.9, -7, F2 + .3, T - .7, { rows: 3 }); slot(S, 6.6, 10.6, F2 + .5, F2 + 2.7, { cols: 3, lit: .5 });
addQuad(b, [X0, F2 - .5, ZG - .1], [X1, F2 - .5, ZG - .1], [X1, F2 - .5, Z1], [X0, F2 - .5, Z1], 0x86837b);
for (let i = 0; i < 8; i++) for (const z of [3.7, 5.2]) addBox(b, -10.5 + i * 3 - .16, -10.5 + i * 3 + .16, F2 - .54, F2 - .5, z - .16, z + .16, 0xffe6bd, GLOW, { bottom: true, top: false });
curtainWall(b, SG, -U, U, F + .1, F2 - .5, { cols: 14, rows: 2, glass, frame: steel, lit: .5, bar: .07, depth: .12 });
for (let i = 1; i < 14; i += 2) { const u = -U + i * 2 * U / 14; panel(b, SG, u + .12, u + 1.55, F + .5, F + 1.75, -.0 + .02, jitter(b, [0x6a4636, 0x5a5f52, 0x7a6a50][i % 3], .1)); }   // exhibition boards behind the glass
bar(b, S, -4.9, 4.9, F2 + 1.05, F2 + 2.35, 0, .05, shade(conc, .8)); signText(b, S, '태백산맥문학관', 0, F2 + 1.27, .88, { d: .09, hex: 0x33302b, gap: .4 });

for (const s of ['left', 'right']) {
  const w = s === 'left', f = wallFrame(s, w ? 12 : 12.2, 0, (Z0 + Z1) / 2), L = (Z1 - Z0) / 2, h = w ? [[-6.4, -5.5, F2 + .2, T - .8], [-3.6, -2.7, F + 1, T - .8], [.4, 5.4, F2 + .6, F2 + 1.5], [.4, 2.4, F + .5, F + 2.7]] : [];
  cast(f, -L, L, F2 - .5, T, h.filter(q => q[2] > F2 - .6).concat(w ? [[-3.6, -2.7, F2 - .5, T - .8]] : []));
  cast(f, w ? -L : -(ZG - (Z0 + Z1) / 2), w ? ZG - (Z0 + Z1) / 2 : L, F, F2 - .5, w ? [[-3.6, -2.7, F + 1, F2 - .5], [.4, 2.4, F + .5, F + 2.7]] : []);
  h.forEach(q => slot(f, q[0], q[1], q[2], q[3], { cols: q[1] - q[0] > 3 ? 4 : 1, rows: q[3] - q[2] > 5 ? 5 : q[3] - q[2] > 2.5 ? 3 : 1 }));
}
// North side: glass over both storeys, no columns, facing the mural.
curtainWall(b, N, -U + .5, U - .5, F + .2, T - .7, { cols: 13, rows: 5, glass: 0x506a72, frame: 0x8a9296, lit: .55, bar: .05, depth: .07 });
for (const s of BOTH) bar(b, N, s * U - .5 * (s > 0), s * U + .5 * (s < 0), F, T, -.3, .25, conc);
bar(b, N, -U, U, T - .7, T, -.3, .3, conc); bar(b, N, -U + .5, U - .5, F2 - .35, F2 - .05, 0, .09, 0x6d7375);
cap(X0, X1, Z0, Z1, T);
for (const [x, z] of [[-4, -13.4], [10.2, -4]]) addBox(b, x - .5, x + .5, T - .55, T - .05, z - .4, z + .4, 0x8d9290);

// Lower east wing with the lobby and shop.
const W0 = 12.2, W1 = 26, ZW = -5.2, SW = wallFrame('front', Z1), E = wallFrame('right', W1, 0, (ZW + Z1) / 2), NW = wallFrame('back', -ZW);
stoneBase(b, W0, W1 + .1, 0, F, ZW - .1, Z1 + .1, { course: .5, block: 1.3, hex: 0x857f75 });
cast(SW, W0, W1, F, TW, [[12.6, 19, F, F + 3.4], [20.2, 25.2, F + .5, F + 3.4]]); slot(SW, 20.2, 25.2, F + .5, F + 3.4, { cols: 4, rows: 2, lit: .6 });
cast(E, -5.7, 5.7, F, TW, [[-4.4, -3.5, F + .6, TW - .8], [-2.4, -1.5, F + .6, TW - .8], [-.4, .5, F + .6, TW - .8], [1.6, 2.5, F + .6, TW - .8]]); for (const u of [-4.4, -2.4, -.4, 1.6]) slot(E, u, u + .9, F + .6, TW - .8, { rows: 3 });
cast(NW, -W1, -W0 - 3.9, F, TW, [[-24.8, -18, F + 1, TW - 1]]); slot(NW, -24.8, -18, F + 1, TW - 1, { cols: 5, rows: 2 });
cap(W0, W1, ZW, Z1, TW);
// Entrance porch: concrete frame, glazed doors.
const P = wallFrame('front', 8.5), PT = F + 3.7;
for (const [a, c] of [[11.7, 12.3], [18.8, 19.4]]) { addBox(b, a, c, 0, PT, 6.2, 8.5, conc); for (const y of [F + 1.2, F + 2.4]) panel(b, P, a, c, y - .012, y + .012, .005, dark); }
addBox(b, 11.7, 19.4, PT - .55, PT, 6.2, 8.75, shade(conc, 1.06), 0, { bottom: true }); addBox(b, 11.7, 19.4, 0, F, 6.2, 8.5, 0x7d7a72);
curtainWall(b, wallFrame('front', 7.5), 12.3, 18.8, F, PT - .55, { cols: 6, rows: 1, glass, frame: steel, lit: .85, bar: .07, depth: .1 });
bar(b, wallFrame('front', 7.5), 12.3, 18.8, F + 2.45, F + 2.6, 0, .13, steel); for (const u of [14.3, 15.45, 15.65, 16.8]) bar(b, wallFrame('front', 7.5), u - .02, u + .02, F + .8, F + 1.8, .1, .17, 0xb4b7b6);

steps(b, { u: 15.55, w: 6.2, edge: 8.52, y0: G - 1.75, y1: F, n: 7, tread: .32, hex: 0x969086, base: 0 });

// Glass tower at the west end, its glazed link and two low blocks before it.
const block = (x0, x1, z0, z1, y1, sides) => {
  addBox(b, x0 + .05, x1 - .05, 0, F, z0 + .05, z1 - .05, 0x857f75);
  for (const s of ['front', 'back', 'right', 'left']) { const z = s === 'front' || s === 'back', h = z ? (x1 - x0) / 2 : (z1 - z0) / 2, f = wallFrame(s, z ? (z1 - z0) / 2 : (x1 - x0) / 2, (x0 + x1) / 2, (z0 + z1) / 2);
    const o = sides[s]; if (o === 0) continue;
    cast(f, -h, h, F, y1, o ? [o] : []); if (o) slot(f, ...o, { cols: Math.max(1, Math.round((o[1] - o[0]) / 1.3)), rows: 1, lit: .5 }); }
  cap(x0, x1, z0, z1, y1);
};
{ const x0 = -22.9, x1 = -17.3, z0 = -15.5, z1 = -4.2, t = G + 18, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  addBox(b, x0, x1, 0, F + .7, z0, z1, conc);
  for (const s of ['front', 'back', 'right', 'left']) { const z = s === 'front' || s === 'back', h = z ? (x1 - x0) / 2 : (z1 - z0) / 2, f = wallFrame(s, z ? (z1 - z0) / 2 : (x1 - x0) / 2, cx, cz);
    curtainWall(b, f, -h, h, F + .7, t, { cols: z ? 3 : 5, rows: 9, glass: 0x7d9a9a, frame: 0x9aa3a3, lit: .55, bar: .07, depth: .08 }); for (const k of BOTH) bar(b, f, k * h - .13, k * h + .13, F + .7, t + .1, 0, .14, 0xb9bcb8); bar(b, f, -h, h, t - .3, t + .1, 0, .14, 0xb9bcb8); }
  // Glass roof on a light frame.
  addQuad(b, [x0, t, z1], [x1, t, z1], [x1, t, z0], [x0, t, z0], 0x9fb8b2, GLOW);
  for (let i = 1; i < 6; i++) addBox(b, x0, x1, t, t + .08, z0 + i * (z1 - z0) / 6 - .05, z0 + i * (z1 - z0) / 6 + .05, 0xc6cac6); addBox(b, cx - .05, cx + .05, t, t + .08, z0, z1, 0xc6cac6);
  // Glazed link to the main block.
  const l0 = x1, l1 = X0, lt = F + 5.2, m = (l0 + l1) / 2, w = (l1 - l0) / 2; addBox(b, l0, l1, 0, F + .2, -13.4, -4.6, conc);
  curtainWall(b, wallFrame('front', 4.4, m, -9), -w, w, F + .2, lt, { cols: 4, rows: 3, glass, frame: steel, lit: .5 }); curtainWall(b, wallFrame('back', 4.4, m, -9), -w, w, F + .2, lt, { cols: 4, rows: 3, glass, frame: steel, lit: .5 });
  addQuad(b, [l0, lt, -4.6], [l1, lt, -4.6], [l1, lt, -13.4], [l0, lt, -13.4], 0x92aca8); for (let i = 0; i <= 4; i++) addBox(b, l0, l1, lt, lt + .08, -13.4 + i * 2.16, -13.24 + i * 2.16, 0xc6cac6);
  block(-22.9, -14.6, -4.2, .8, F + 4.4, { back: 0, left: [-1.4, 1.4, F + 1, F + 3] });
  block(-22.9, -14.6, 1.1, 6, F + 3.3, { front: [-3, 2.6, F + .7, F + 2.6], left: [-1.4, 1.4, F + .8, F + 2.4] }); }

// Paved court on the east side, laid on the sloping ground (heights sampled from the terrain).
{ const xs = [12.6, 20, 28, 36, 43], zs = [-19.8, -15.6, -11.4, -7.2], y = [[3, 2.7, 2.3, 2, 1.7], [2.2, 1.9, 1.5, 1.2, .9], [1.3, 1, .7, .4, .1], [.7, .3, -.1, -.5, -.8]], at = (i, j) => [xs[i], G + y[j][i] + .1, zs[j]], mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1), n = 4;
    for (let k = 0; k < n; k++) { const e = k / n, g = (k + 1) / n; addQuad(b, mix(D, C, e), mix(D, C, g), mix(A, B, g), mix(A, B, e), jitter(b, i === 1 && k < 2 || i === 2 && k > 1 || i === 3 && k < 1 ? 0x6b625c : 0x917767, .05)); } }
  const rim = [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1], [4, 0]].map(q => at(...q)); for (let k = 1; k < rim.length; k++) { const p = rim[k - 1], q = rim[k]; addQuad(b, [p[0], p[1] - 1, p[2]], [q[0], q[1] - 1, q[2]], q, p, 0x8f8a80); } }
{ // Name stone beside the court.
  const y = G - .55; addBox(b, 27.2, 31.4, y - 1.5, y + 1.5, -6.6, -6.1, 0x5b5852); const f = wallFrame('front', -6.1); signText(b, f, '태백산맥', 29.3, y + .78, .5, { hex: 0xd3cdbf, gap: .3 }); signText(b, f, '문학관', 29.3, y + .2, .38, { hex: 0xd3cdbf, gap: .3 }); }

// Mural of natural stones on the retaining wall: 81 x 8 m, behind the glass.
// The pattern is a generic band of ridges, not a copy of the artwork.
{ const x0 = -40.2, x1 = 40.8, zf = -20.5, y0 = 5, y1 = 13, n = 108, m = 12, H = 8 / m;
  addBox(b, x0 - .4, x1 + .4, 2, y1 + .35, zf - 1, zf - .12, 0x8c8980); addBox(b, x0 - .5, x1 + .5, y1 + .35, y1 + .55, zf - 1.1, zf + .1, 0x9d9a91, 0, { bottom: true });
  for (let i = 0; i <= 27; i++) addBox(b, x0 + i * 3 - .15, x0 + i * 3 + .15, 5, y1 + .3, zf - 1.22, zf - .98, 0x7f7c73);
  const pt = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) pt.push([x0 + (i + (i && i < n ? (b.rng() - .5) * .6 + (j % 2) * .3 : 0)) * 81 / n, y0 + (j + (j && j < m ? (b.rng() - .5) * .5 : 0)) * H, zf + b.rng() * .07]);
  const ridge = (x, k) => [2.6, 4.4, 6.2][k] + Math.sin(x * [.17, .11, .083][k] + k * 2) * 1.1 + Math.sin(x * [.43, .31, .27][k] + k) * .55, tone = [0x4c4b47, 0x6b5a4b, 0x8f8169, 0xaaa390];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i].map(q => pt[q]), x = x0 + (i + .5) * 81 / n, y = (j + .5) * H, k = y < ridge(x, 0) ? 0 : y < ridge(x, 1) ? 1 : y < ridge(x, 2) ? 2 : 3; addQuad(b, ...p, jitter(b, Math.abs(y - ridge(x, 1)) < .3 ? 0xbcb6a8 : tone[k], .26)); }
  for (const [x, y] of [[-31, 5.1], [-19, 5.9], [-7, 6.8], [7, 7.3], [19, 6.9], [31, 6.4]]) { addBox(b, x - .22, x + .22, y - 1.2, y + .32, zf + 1.1, zf + 1.5, steel); addQuad(b, [x - .19, y + .33, zf + 1.47], [x + .19, y + .33, zf + 1.47], [x + .19, y + .33, zf + 1.13], [x - .19, y + .33, zf + 1.13], 0xffe6bd, GLOW); } }
await finishModel(b, 'lit-boseong-taebaeksanmaek', { quantum: .002, fine: 1 });
