// Taebaeksanmaek Literature Museum, Beolgyo (architect Kim Won, two storeys).
// The plan is the building record in public/korea at 34.8492 N, 127.3523 E.
// The north side is glass over both storeys without columns and looks at an
// 81 x 8 m stone mural on the retaining wall cut into the hill (Asia Today).
// Front openings, storey heights, the stair tower and all colours are estimated.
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
  addQuad(b, [x0, y - .55, z1], [x1, y - .55, z1], [x1, y - .55, z0], [x0, y - .55, z0], 0x77756e);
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
for (const [x, z, w, d, h] of [[-7, -9, 1.6, 1, 1.1], [-3, -9, 1.6, 1, 1.1]]) { addBox(b, x - w, x + w, T - .55, T + h - .5, z - d, z + d, 0x8d9290); for (let y = T - .3; y < T + h - .7; y += .22) addBox(b, x - w - .03, x + w + .03, y, y + .09, z - d - .03, z + d + .03, 0x6f7473); }
for (let i = 0; i < 3; i++) { addBox(b, 1 + i * 3, 3 + i * 3, T - .55, T - .1, -11, -7, 0x8d9290); addQuad(b, [1.1 + i * 3, T - .08, -7.1], [2.9 + i * 3, T - .08, -7.1], [2.9 + i * 3, T - .08, -10.9], [1.1 + i * 3, T - .08, -10.9], 0x7f97a0, GLOW); }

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

// Glass stair tower beside the main block.
{ const x0 = 12.35, x1 = 16.05, z0 = -8.8, z1 = -5.1, t = F + 12.6, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = (x1 - x0) / 2;
  addBox(b, x0, x1, 0, F + .5, z0, z1, dark);
  for (const s of ['front', 'back', 'right', 'left']) { const f = wallFrame(s, h, cx, cz), y0 = s === 'front' ? TW - .5 : s === 'left' ? T - .5 : F + .5, n = Math.max(3, Math.round((t - y0) / 1.55));
    curtainWall(b, f, -h, h, y0, t, { cols: 3, rows: n, glass: 0x5d7a84, frame: 0x7f888b, lit: .5, bar: .055, depth: .06 }); for (const k of BOTH) bar(b, f, k * h - .09, k * h + .09, y0, t, 0, .1, steel); }
  addBox(b, x0 - .12, x1 + .12, t, t + .22, z0 - .12, z1 + .12, 0x8a9092, 0, { bottom: true }); addBox(b, cx - .6, cx + .6, t + .22, t + .5, cz - .6, cz + .6, 0x9aa0a1); }

// Forecourt terrace, wall and steps down to the road side.
const D = F - .06, ZT = 13;
stoneBase(b, X0, 22, 0, D - .03, Z1 + .1, ZT, { course: .42, block: 1, hex: 0x8d867a });
paving(b, X0 + .1, 21.9, Z1 + .3, ZT - .1, D, { size: 1.35, hex: 0x9b958a, bed: false });
steps(b, { u: 15.5, w: 5.2, edge: ZT + .06, y0: 1.2, y1: D, n: 13, tread: .33, hex: 0x969086, base: 0 });
handrail(b, [[X0 + .2, D, 7], [X0 + .2, D, ZT - .15], [8.7, D, ZT - .15]], { h: 1.05, step: 1.8, hex: steel }); handrail(b, [[18.5, D, ZT - .15], [21.8, D, ZT - .15], [21.8, D, Z1 + .6]], { h: 1.05, step: 1.8, hex: steel });
for (const x of [13, 18]) handrail(b, [[x, D, ZT + .1], [x, 1.35, ZT + 4.3]], { h: .95, step: 2.2, rails: 2, hex: steel });
for (const [x, s] of [[-7.6, 3], [-1.6, 9], [4.4, 15]]) { addBox(b, x - 2, x + 2, D, D + .48, 10.6, 12, 0x8a857a); addBox(b, x - 1.85, x + 1.85, D + .48, D + .53, 10.75, 11.85, 0x463d30); for (let k = 0; k < 4; k++) addBlob(b, { x: x - 1.35 + k * .9, y: D + .8, z: 11.3, rx: .58, ry: .42, rz: .5, midHex: k % 2 ? 0x46573a : 0x54613f, jit: .3, seed: s + k * 5 });
  for (let k = 0; k < 3; k++) addBox(b, x - 1.6, x + 1.6, D + .4, D + .46, 9.3 + k * .17, 9.44 + k * .17, wood, 0, { bottom: true }); for (const q of BOTH) addBox(b, x + q * 1.3 - .05, x + q * 1.3 + .05, D, D + .4, 9.32, 9.78, steel); }
{ // Name stone beside the steps.
  addBox(b, 8.9, 12.3, D, D + 1.25, 12.5, 12.9, 0x5b5852); const f = wallFrame('front', 12.9); signText(b, f, '태백산맥', 10.6, D + .62, .4, { hex: 0xd3cdbf, gap: .3 }); signText(b, f, '문학관', 10.6, D + .16, .3, { hex: 0xd3cdbf, gap: .3 }); }
for (const x of [-11, 1.4, 20.8]) { addPolyFrustum(b, { cx: x, cz: 12.2, y0: D, y1: D + 3.6, r0: .07, r1: .05, sides: 6, hex: steel }); addBox(b, x - .16, x + .16, D + 3.6, D + 3.95, 12.04, 12.36, 0xffe6bd, GLOW); addBox(b, x - .2, x + .2, D + 3.95, D + 4.02, 12, 12.4, steel); }

// Mural of natural stones on the retaining wall: 81 x 8 m, behind the glass.
// The pattern is a generic band of ridges, not a copy of the artwork.
{ const x0 = -40.2, x1 = 40.8, zf = -22.6, y0 = 5, y1 = 13, n = 108, m = 12, H = 8 / m;
  addBox(b, x0 - .4, x1 + .4, 2, y1 + .35, zf - 1, zf - .12, 0x8c8980); addBox(b, x0 - .5, x1 + .5, y1 + .35, y1 + .55, zf - 1.1, zf + .1, 0x9d9a91, 0, { bottom: true });
  for (let i = 0; i <= 27; i++) addBox(b, x0 + i * 3 - .15, x0 + i * 3 + .15, 5, y1 + .3, zf - 1.22, zf - .98, 0x7f7c73);
  const pt = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) pt.push([x0 + (i + (i && i < n ? (b.rng() - .5) * .6 + (j % 2) * .3 : 0)) * 81 / n, y0 + (j + (j && j < m ? (b.rng() - .5) * .5 : 0)) * H, zf + b.rng() * .07]);
  const ridge = (x, k) => [2.6, 4.4, 6.2][k] + Math.sin(x * [.17, .11, .083][k] + k * 2) * 1.1 + Math.sin(x * [.43, .31, .27][k] + k) * .55, tone = [0x4c4b47, 0x6b5a4b, 0x8f8169, 0xaaa390];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i].map(q => pt[q]), x = x0 + (i + .5) * 81 / n, y = (j + .5) * H, k = y < ridge(x, 0) ? 0 : y < ridge(x, 1) ? 1 : y < ridge(x, 2) ? 2 : 3; addQuad(b, ...p, jitter(b, Math.abs(y - ridge(x, 1)) < .3 ? 0xbcb6a8 : tone[k], .26)); }
  for (const [x, y] of [[-31, 5.1], [-19, 5.9], [-7, 6.8], [7, 7.3], [19, 6.9], [31, 6.4]]) { addBox(b, x - .22, x + .22, y - 1.2, y + .32, zf + 1.1, zf + 1.5, steel); addQuad(b, [x - .19, y + .33, zf + 1.47], [x + .19, y + .33, zf + 1.47], [x + .19, y + .33, zf + 1.13], [x - .19, y + .33, zf + 1.13], 0xffe6bd, GLOW); } }
await finishModel(b, 'lit-boseong-taebaeksanmaek', { quantum: .002, fine: 1 });
