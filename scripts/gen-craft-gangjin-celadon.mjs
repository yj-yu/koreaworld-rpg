// Goryeo Celadon Museum, Gangjin (opened 1997, exhibition rooms on two floors).
// The 45.5 m by 37 m outline, bearing and 13.5 m height follow the mapped
// building. No published elevation was found: the two-tier tiled roofs, the
// stone and tile walls, the porch and the vases are an estimated design.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, bar, column, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(918), id = 'craft-gangjin-celadon';
const X = 22.75, Z = 18.5, zc = -4.2, F = 2.7;            // mapped half extents, centre, floor (ground y = 1.5, rising behind)
const stone = 0xb3aa98, pale = 0xc6beac, glaze = 0x86988b, dark = 0x3b4144;
const mix = (a, c, t) => a + (c - a) * t;
stoneBase(b, -X + .3, X - .3, 0, F, zc - Z + .3, zc + Z - .3, { course: .62, block: 1.9, cap: .2 });
paving(b, -X + .4, X - .4, zc + Z - 5.4, zc + Z - .4, F + .015, { size: 1.5, bed: false });

// Stone facing slabs with open joints, leaving out the window ranges.
function slabs(f, u0, u1, y0, y1, holes = [], { w = 1.5, h = .75, d = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), dx = (u1 - u0) / n, dy = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, d - .02, shade(stone, .55));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = u0 + i * dx, y = y0 + j * dy;
    if (holes.some(([p, q, r, s]) => a + dx * .5 > p && a + dx * .5 < q && y + dy * .5 > r && y + dy * .5 < s)) continue;
    panel(b, f, a + .012, a + dx - .012, y + .012, y + dy - .012, d, jitter(b, stone, .06));
  }
}
// Window with stone surround, mullions and a deep sill.
function win(f, u, y, w, h, cols = 2, lit = .5) {
  curtainWall(b, f, u - w / 2, u + w / 2, y, y + h, { cols, rows: 2, lit, d: .02, frame: dark, bar: .07, depth: .07 });
  for (const s of BOTH) bar(b, f, u + s * (w / 2 + .1) - .1, u + s * (w / 2 + .1) + .1, y - .1, y + h + .12, 0, .17, pale);
  bar(b, f, u - w / 2 - .3, u + w / 2 + .3, y - .2, y, 0, .26, pale); bar(b, f, u - w / 2 - .2, u + w / 2 + .2, y + h, y + h + .2, 0, .2, pale);
}
// Band of glazed tiles in two celadon tones with a sunk lozenge.
function band(f, u0, u1, y, h) {
  const n = Math.round((u1 - u0) / (h * 1.02)), w = (u1 - u0) / n;
  panel(b, f, u0, u1, y, y + h, .012, 0x646c66);
  for (let i = 0; i < n; i++) { const a = u0 + i * w, c = a + w / 2, m = y + h / 2; panel(b, f, a + .02, a + w - .02, y + .02, y + h - .02, .03, jitter(b, glaze, .14)); if (i % 2) addQuad(b, f(c, m - h * .3, .036), f(c + w * .3, m, .036), f(c, m + h * .3, .036), f(c - w * .3, m, .036), 0xa9b0a2); }
}
// Ground floor: walls set back under the eaves, a deep porch along the front.
const wx = X - 1.3, T1 = 6.6, zf = zc + Z - 5, zb = zc - Z + 1.3, side = wallFrame('right', wx), left = wallFrame('left', wx), back = wallFrame('back', -zb), front = wallFrame('front', zf);
addBox(b, -wx + .1, wx - .1, F, T1, zb + .1, zf - .1, 0x6f6a60);
slabs(front, -wx, -6, F, T1); slabs(front, 6, wx, F, T1); slabs(back, -wx, wx, F, T1, [], { w: 2.6, h: 1.3 });
for (const f of [side, left]) { const s = f === side ? -1 : 1, lo = s < 0 ? -zf : zb, hi = s < 0 ? -zb : zf; slabs(f, lo, hi, F, T1, [], { w: 2, h: .9 }); band(f, lo, hi, F + 3.55, .5); for (let i = 0; i < 5; i++) win(f, mix(lo, hi, (i + .5) / 5), F + 1, 2.6, 2.1, 2, .45); }
for (const s of BOTH) { band(front, s > 0 ? 6.2 : -wx, s > 0 ? wx : -6.2, F + 3.55, .5); for (const u of [9.4, 14.2, 19]) win(front, s * u, F + .8, 2.9, 2.4, 3, .6); }
for (let i = 0; i < 7; i++) if (i !== 1) win(back, mix(-wx, wx, (i + .5) / 7), F + 2, 2.6, 1.3, 2, .3);
bar(b, back, -15.9, -14.1, F, F + 2.3, 0, .12, dark); for (const u of [-15.42, -14.58]) panel(b, back, u - .39, u + .39, F + .05, F + 2.2, .13, 0x7c8486);
steps(b, { u: 15, w: 2.4, edge: zc - Z + .3, y0: F - .5, y1: F, n: 2, dir: 'z-', base: 0 });
// Entrance hall: glazed screen with two pairs of doors.
curtainWall(b, front, -6, 6, F, T1, { cols: 8, rows: 3, lit: .7, d: -.1, frame: dark, bar: .08, depth: .12 });
for (const s of BOTH) for (const k of [0, 1]) { const u = s * 1.55 + (k - .5) * 1.12; bar(b, front, u - .54, u + .54, F, F + 2.5, .03, .1, dark); panel(b, front, u - .44, u + .44, F + .12, F + 2.38, .11, 0x93a29f, GLOW); const h = u + (k ? -.34 : .34); addStrut(b, front(h, F + .85, .17), front(h, F + 1.55, .17), .025, 0xaeb3b4); }
bar(b, front, -3.2, 3.2, F + 2.62, F + 2.86, .02, .5, 0x4a5053);
// Porch columns, beams and lit soffit.
const zp = zc + Z - 1.15, fp = wallFrame('front', zp);
for (let i = 0; i < 10; i++) { const u = -20.9 + i * 41.8 / 9; column(b, u, zp, F, T1 - .35, .36, { hex: pale, foot: HUE.graniteDark, sides: 12, footH: .35 }); for (const [w, h] of [[.62, .16], [.9, .16]]) addBox(b, u - w, u + w, T1 - .55 + (w > .7 ? .16 : 0), T1 - .39 + (w > .7 ? .16 : 0), zp - .42, zp + .42, shade(pale, .93), 0, { bottom: true }); }
bar(b, fp, -X + 1.2, X - 1.2, T1 - .2, T1 + .28, -.2, .3, pale); addBox(b, -X + 1.2, X - 1.2, T1 - .2, T1 + .28, zp - .3, zp - .2, pale, 0, { bottom: true });
addBox(b, -X + .9, X - .9, T1 + .25, T1 + .3, zf, zp + .2, 0x8e8674, 0, { bottom: true });
for (let i = 0; i < 9; i++) { const u = -20.9 + (i + .5) * 41.8 / 9; addBox(b, u - .55, u + .55, T1 + .19, T1 + .26, zf + 1.6, zf + 1.85, 0xe9d9b0, GLOW, { bottom: true }); addBox(b, u - 2.32 - .12, u - 2.32 + .12, T1 - .1, T1 + .25, zf, zp, shade(pale, .85), 0, { bottom: true }); }
// Pent roof all round the ground floor, laid with cover-tile rolls.
const run = 3.6, e0 = T1 + .25, e1 = T1 + 1.55;
for (const [f, U, D] of [['front', X, Z], ['back', X, Z], ['left', Z, X], ['right', Z, X]]) {
  const w = f === 'left' || f === 'right', q = (u, t, up = 0) => { const d = D - run * t, y = mix(e0, e1, t ** 1.12) + up + (t < .01 ? .3 * Math.max(0, Math.abs(u) / U - .75) ** 2 * 16 : 0), l = Math.max(-(U - run * t), Math.min(U - run * t, u)); return f === 'front' ? [l, y, zc + d] : f === 'back' ? [-l, y, zc - d] : f === 'right' ? [d, y, zc - l] : [-d, y, zc + l]; };
  const n = Math.round(2 * U / .8), p = 2 * U / n;
  for (let i = 0; i < n; i++) {
    const a = -U + i * p, c = a + p, m = a + p / 2, top = Math.min(1, (U - Math.abs(m)) / run);
    for (let k = 0; k < 2; k++) addQuad(b, q(a, k / 2), q(c, k / 2), q(c, (k + 1) / 2), q(a, (k + 1) / 2), jitter(b, HUE.tile, .1));
    if (top > .12) { const r = .11, L = [[-r, 0], [-r * .5, r], [r * .5, r], [r, 0]], hex = jitter(b, HUE.roll, .1); for (let j = 0; j < 3; j++) addQuad(b, q(m + L[j][0], 0, L[j][1]), q(m + L[j + 1][0], 0, L[j + 1][1]), q(m + L[j + 1][0], top, L[j + 1][1]), q(m + L[j][0], top, L[j][1]), hex); addQuad(b, q(m + r, 0, 0), q(m + r * .5, 0, r), q(m - r * .5, 0, r), q(m - r, 0, 0), HUE.makse); }
    addQuad(b, q(a, 0, -.24), q(c, 0, -.24), q(c, 0), q(a, 0), 0x8a8474);
  }
  const g = i => q(-U + i * 2 * U / 8, 0, -.24), h = i => { const v = q(-U + i * 2 * U / 8, 1.45 / run, 0); return [v[0], e0 - .1, v[2]]; };
  for (let i = 0; i < 8; i++) addQuad(b, g(i + 1), g(i), h(i), h(i + 1), 0x9a9382);
  const cor = [q(U, 0, .1), q(U, .5, .12), q(U, 1, .12)]; for (let i = 0; i < 2; i++) addStrut(b, cor[i], cor[i + 1], .2, HUE.ridge);
}
// Flat roof behind it, with a parapet and plant.
addBox(b, -X + run, X - run, T1, e1 + .22, zc - Z + run, zc + Z - run, 0x7f7d77);
for (const s of BOTH) { addBox(b, s * (X - run) - .16, s * (X - run) + .16, e1 - .1, e1 + .3, zc - Z + run, zc + Z - run, pale); addBox(b, -X + run, X - run, e1 - .1, e1 + .3, zc + s * (Z - run) - .16, zc + s * (Z - run) + .16, pale); }
// Upper hall with corner piers and a window band under a hipped-gable roof.
const ux = 15.2, uz = 9.6, G = e1 + .2, H = 11.55, uc = zc + 1.2;
addBox(b, -ux + .1, ux - .1, G - .1, H, uc - uz + .1, uc + uz - .1, 0x6f6a60);
for (const [f, U, D, n] of [['front', ux, uz, 9], ['back', ux, uz, 9], ['left', uz, ux, 5], ['right', uz, ux, 5]]) {
  const w = wallFrame(f, D, 0, uc), p = 2 * U / n;
  panel(b, w, -U, U, G - .1, H + .4, 0, stone); bar(b, w, -U, U, G - .1, G + .12, 0, .12, pale);
  for (let i = 0; i < n; i++) { const u = -U + (i + .5) * p; if (f === 'front' && Math.abs(i - 4) < 2) continue; curtainWall(b, w, u - p * .36, u + p * .36, G + .15, H - .55, { cols: 2, rows: 1, lit: .5, d: .02, frame: dark, bar: .07, depth: .07 }); }
  for (let i = 0; i <= n; i++) if (!(f === 'front' && Math.abs(i - 4.5) < 1)) bar(b, w, -U + i * p - .2, -U + i * p + .2, G, H - .3, 0, .24, pale);
  bar(b, w, -U - .24, U + .24, H - .4, H + .1, 0, .34, pale); band(turnOut(w, .34), -U, U, H - .33, .36);
}
function turnOut(f, k) { return (u, y, d = 0) => f(u, y, d + k); }
// Name board on the upper storey.
{ const w = wallFrame('front', uz, 0, uc); bar(b, w, -4.85, 4.85, G + .3, H - .75, 0, .3, 0x3d4a44); signText(b, w, '고려청자박물관', 0, G + .66, 1.05, { d: .315, hex: 0xe5dfcc, bucket: GLOW, gap: .3, w: .115 }); }
tiledRoof(b, { X: 17.6, Z: 12, eave: 11.6, ridge: 14.2, gx: 11.6, zg: 5.2, cz: uc, lift: .5, sag: .24, pitch: .8, seg: 3, rollR: .11, ridgeH: .55, ridgeW: .44, gable: 0x8f8a7c, rafters: { step: 1.4, r: .11, hex: 0xa59e8d, tip: 0xc9c1ae, inset: 2.4, flying: false } });
// Front steps, handrails and a ramp.
steps(b, { u: 0, w: 11, edge: zc + Z - .3, y0: 1.75, y1: F, n: 5, tread: .34, base: 0 });
for (const u of [-1.9, 1.9]) handrail(b, [[u, F, zc + Z - .5], [u, 1.8, zc + Z + 1.35]], { h: .9, step: 1.2, rails: 2, hex: 0x969a9a });
for (const s of BOTH) handrail(b, [[s * 6.2, F, zc + Z - .55], [s * (X - .7), F, zc + Z - .55]], { h: .95, step: 1.9, rails: 3, hex: 0x7d8283 });
// A pair of plain celadon jars (generic maebyeong profile) beside the steps.
for (const s of BOTH) {
  const x = s * 7.6, z = zc + Z + 1.1, prof = [[0, .42], [.35, .47], [.9, .62], [1.4, .84], [1.75, .9], [2.02, .78], [2.2, .46], [2.27, .22], [2.38, .21], [2.46, .31]];
  addBox(b, x - .85, x + .85, 0, 2.2, z - .85, z + .85, HUE.graniteDark); addBox(b, x - .7, x + .7, 2.2, 2.42, z - .7, z + .7, HUE.granite);
  for (let k = 1; k < prof.length; k++) for (let i = 0; i < 18; i++) { const p = (n, j) => { const a = n / 18 * 2 * Math.PI; return [x + Math.sin(a) * prof[j][1], 2.42 + prof[j][0], z + Math.cos(a) * prof[j][1]]; }; addQuad(b, p(i, k - 1), p(i + 1, k - 1), p(i + 1, k), p(i, k), shade(k === 4 || k === 1 ? 0x93a597 : 0x819688, k % 2 ? 1 : 1.04)); }
}
// Low name stone on the forecourt.
{ const w = wallFrame('front', zc + Z + 1.75, 0, 0); addBox(b, 11.2, 17.2, 0, 2.75, zc + Z + .95, zc + Z + 1.75, 0x8f897d); addBox(b, 11, 17.4, 0, 1.95, zc + Z + .85, zc + Z + 1.85, HUE.graniteDark); signText(b, w, '고려청자박물관', 14.2, 2.1, .5, { d: .015, hex: 0x2c332f, gap: .24, w: .12 }); }
await finishModel(b, id, { fine: .9 });
