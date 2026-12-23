// Utjang (the upper market), Suncheon: a two storey market hall with a covered shop front.
// Published: a permanent market with a fair on the 5th and 10th days, known for its street of
// pork rice soup houses, selling seafood, food, clothes and earthenware; toilets on two floors.
// The hall, its seven bays, canopy, entrance arch and colours are estimates. Real ground is y = 1.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(510, [.74, .6, .4]), id = 'suncheon-utjang-market', G = 1, F = G + .15;
const X = 12.9, ZB = -7.4, ZF = 3.2, ZC = 6.6, ZS = 7.4, HD = F + 3.05, TOP = 7.9, N = 7, W = 2 * X / N, DEEP = 2;
const steel = 0x8f9695, dark = 0x3b4042, cream = 0xf0e8d2, wall = 0xb9b09d, brick = 0x8c5c46;
const f = wallFrame('front', ZF), back = wallFrame('back', -ZB), sideR = wallFrame('right', X), sideL = wallFrame('left', X);
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const drum = (g, u, d, y0, y1, r0, r1, hex, sides = 10, k = 0) => { const p = g(u, 0, d); addPolyFrustum(b, { cx: p[0], cz: p[2], y0, y1, r0, r1, sides, hex, bucket: k }); };
const both = (q, hex, k = 0, under = hex) => { addQuad(b, ...q, hex, k); addQuad(b, ...q.slice().reverse().map(v => [v[0], v[1] - .02, v[2]]), under, k); };
const text = (g, s, u, y, size, o) => signText(b, g, s, u, y, size, { gap: .2, hex: cream, ...o });

addBox(b, -X, X, 0, F - .02, ZB, ZF, 0x77726a); addBox(b, -X, X, 0, G - .02, ZF, ZS, 0x6c6862);
paving(b, -X, X, ZF, ZS - .25, G + .03, { size: 1.05, hex: 0x8c857b }); addBox(b, -X, X, G - .1, G + .06, ZS - .25, ZS, 0xa39c90);

function courses(g, u0, u1, y0, y1, w, h, hex, amt = .12, d = .012, gap = .018) {
  const n = Math.max(1, Math.round((y1 - y0) / h)), H = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0 - (j % 2 ? w / 2 : 0); u < u1 - .02; u += w) { const p = Math.max(u0, u), q = Math.min(u1, u + w); if (q - p > .05) panel(b, g, p + gap / 2, q - gap / 2, y0 + j * H + gap / 2, y0 + (j + 1) * H - gap / 2, d, jitter(b, hex, amt)); }
}
function sash(g, u, y, w, h, { cols = 3, lit = 0, frame = 0xb9b9b1 } = {}) {
  for (let i = 0; i < cols; i++) { const p = u - w / 2 + i * w / cols, on = (lit >> i) & 1; panel(b, g, p, p + w / cols, y, y + h, .03, on ? 0xb39c6c : jitter(b, 0x40555f, .15), on ? GLOW : 0); box(g, p, y, .06, h, .02, .09, frame); }
  box(g, u + w / 2, y, .06, h, .02, .09, frame); for (const q of [y, y + h * .68, y + h - .05]) box(g, u, q, w, .055, .02, .085, frame); box(g, u, y - .11, w + .22, .11, 0, .17, 0x9d978a);
}
// Goods.
function lumps(g, u, y, w, d0, d1, cols, rows, r, h, hex, amt = .16) { for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) drum(g, u - w / 2 + (i + .5) * w / cols, d0 + (k + .5) * (d1 - d0) / rows, y, y + h, r, r * .55, jitter(b, hex, amt), 6); }
function crate(g, u, y, w, d0, d1, hex, kind) { box(g, u, y, w, .2, d0, d1, hex); const [c, r, h] = { cabbage: [0x7f9058, .15, .2], radish: [0xc4c1a8, .1, .16], chilli: [0x8e3527, .09, .1], pear: [0xb89a55, .1, .15], tangerine: [0xb8722d, .095, .11], apple: [0x923b2c, .09, .13], potato: [0x9b7d53, .09, .11] }[kind]; const cols = Math.max(2, Math.floor(w / (r * 2.15))), rows = Math.max(1, Math.floor((d1 - d0) / (r * 2.15))); lumps(g, u, y + .17, w - .06, d0 + .03, d1 - .03, cols, rows, r, h, c, .13); }
function jar(g, u, d, s) { const y = G + .03; drum(g, u, d, y, y + .42 * s, .2 * s, .34 * s, 0x553526, 12); drum(g, u, d, y + .42 * s, y + .8 * s, .34 * s, .24 * s, 0x5f3c2a, 12); drum(g, u, d, y + .8 * s, y + .86 * s, .28 * s, .28 * s, 0x4a2e22, 12); drum(g, u, d, y + .86 * s, y + .98 * s, .27 * s, .06 * s, 0x5f3c2a, 12); }
function cauldron(g, u, d) { drum(g, u, d, G + .64, G + .93, .3, .42, 0x2f3234, 14); drum(g, u, d, G + .9, G + .97, .45, .43, 0x55595b, 14); drum(g, u, d, G + .95, G + .985, .38, .38, 0xc0b79f, 12); for (let i = 0; i < 4; i++) drum(g, u + Math.cos(i * 1.6) * .19, d + Math.sin(i * 1.6) * .19, G + .97, G + 1.03, .09, .05, jitter(b, 0x9b6a52, .12), 6); }

// Hall: rear block, upper floor, side walls with brick below, rear service doors.
const mid = 3, x = i => -X + (i + .5) * W;
addBox(b, -X, X, F - .1, HD, ZB, ZF - DEEP, 0xa89c86); addBox(b, -X, X, HD, TOP, ZB, ZF, wall, 0, { bottom: true });
for (let i = 0; i <= N; i++) { const u = Math.max(-X + .2, Math.min(X - .2, -X + i * W)); box(f, u, F - .1, .4, HD - F + .12, -DEEP, .03, brick); courses(f, u - .2, u + .2, F, HD, .4, .2, 0x94634c, .14, .045); }
for (const g of [sideL, sideR]) { const s = g === sideL ? 1 : -1, u0 = s > 0 ? ZB : -ZF, u1 = s > 0 ? ZF : -ZB; panel(b, g, u0, u1, F, HD, .006, 0xa89c86); courses(g, u0, u1, F, F + 1.2, .6, .2, 0x8c604b, .13); box(g, (u0 + u1) / 2, F + 1.2, u1 - u0, .1, 0, .06, 0x9d978a); for (const [z, l] of [[-5.2, 1], [-1.9, 0], [1.2, 4]]) { sash(g, s * z, 5.1, 2.1, 1.35, { lit: l }); if (z !== -1.9) sash(g, s * z, F + 1.55, 1.7, .95, { cols: 2 }); } box(g, s * -1.9, F, 1.2, 2.2, 0, .06, 0x4f6468); box(g, s * -1.9, F + 2.35, 1.7, .1, 0, .7, 0x7e8583); const p = g(s * 2.8, 0, .09); addStrut(b, [p[0], F, p[2]], [p[0], TOP, p[2]], .055, steel); box(g, s * -.2, 4.05, .95, .65, 0, .38, 0xb4b4ac); }
courses(back, -X, X, F, F + .8, 1.2, .4, 0x8b7a68, .1);
for (let i = 0; i < N; i++) { const u = x(i); if (i % 3 === 0) { box(back, u, F, 2.5, 2.5, 0, .05, 0x7f8789); for (let k = 1; k < 9; k++) box(back, u, F + k * .28, 2.5, .04, .05, .07, 0x656d70); } else { box(back, u - .8, F, .95, 2.1, 0, .06, 0x5b686b); sash(back, u + .7, F + 1.1, 1.2, 1, { cols: 2 }); } sash(back, u, 5.1, 2.4, 1.3, { lit: i % 4 === 1 ? 2 : 0 }); if (i % 2) box(back, u + .6, 4.05, .95, .62, 0, .4, 0xb4b4ac); }
for (const u of [-X + .4, -X + 2 * W, X - 2 * W, X - .4]) { const p = back(u, 0, .08); addStrut(b, [p[0], F, p[2]], [p[0], TOP, p[2]], .055, steel); }
// Upper front: tiled piers between ribbon windows and a painted band.
box(f, 0, TOP - .5, 2 * X, .62, -.3, .16, 0x9a9486); box(f, 0, 4.86, 2 * X, .12, 0, .1, 0x9a9486);
for (let i = 0; i <= N; i++) { const u = Math.max(-X + .25, Math.min(X - .25, -X + i * W)); box(f, u, 4.98, .5, TOP - 5.48, 0, .1, 0x8f7a63); courses(f, u - .25, u + .25, 4.98, TOP - .5, .5, .3, 0x94806a, .1, .112, .014); }
for (let i = 0; i < N; i++) if (i !== mid) { sash(f, x(i), 5.35, W - .85, 1.45, { cols: 4, lit: [2, 0, 9, 0, 4, 0, 3][i] }); for (let k = 0; k < 5; k++) panel(b, f, x(i) - W / 2 + .32 + k * (W - .64) / 5 + .01, x(i) - W / 2 + .32 + (k + 1) * (W - .64) / 5 - .01, 6.88, 7.34, .015, jitter(b, 0x5f7f7c, .08)); }
// Roof: parapet and a raised, ventilated monitor along the hall.
addBox(b, -X, X, TOP, TOP + .3, ZF - .25, ZF, 0x9a9486); for (const s of BOTH) addBox(b, s > 0 ? X - .25 : -X, s > 0 ? X : -X + .25, TOP, TOP + .3, ZB, ZF, 0x9a9486); addBox(b, -X, X, TOP, TOP + .3, ZB, ZB + .25, 0x9a9486);
{ const zc = -2.4, h = 1.6, L = 10.4, y0 = TOP + .75, y1 = TOP + 1.5; addBox(b, -L, L, TOP, y0, zc - h, zc + h, 0x9ba19d); for (const [s, side] of [[1, 'front'], [-1, 'back']]) { const g = wallFrame(side, s > 0 ? zc + h : -(zc - h)); for (let i = 0; i < 12; i++) panel(b, g, -L + .15 + i * 1.7, -L + 1.65 + i * 1.7, TOP + .12, y0 - .08, .02, i % 5 === 2 ? 0xa79568 : 0x495b62, i % 5 === 2 ? GLOW : 0);
    for (let i = 0; i < 24; i++) { const u0 = -L - .3 + i * (2 * L + .6) / 24, u1 = u0 + (2 * L + .6) / 24, q = s > 0 ? [[u0, y0, zc + h + .35], [u1, y0, zc + h + .35], [u1, y1, zc], [u0, y1, zc]] : [[u1, y0, zc - h - .35], [u0, y0, zc - h - .35], [u0, y1, zc], [u1, y1, zc]]; addQuad(b, ...q, jitter(b, 0x60777a, .05)); addStrut(b, [u0, y0 + .03, zc + s * (h + .35)], [u0, y1 + .03, zc], .035, 0x708689); } }
  for (const s of BOTH) { const q = [[s * L, y0, zc + h], [s * L, y0, zc - h], [s * L, y1 - .02, zc], [s * L, y1 - .02, zc]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x8c9491); } }
for (const [u, z, c] of [[-10.6, 1.2, 0x5d7c88], [11.2, -5.2, 0x9b8a54]]) addPolyFrustum(b, { cx: u, cz: z, y0: TOP, y1: TOP + 1, r0: .6, r1: .56, sides: 12, hex: c });

// Shop bays behind the walk.
const trades = ['옹기', '국밥', '국밥', '', '국밥', '생선', '과일'], signs = [0x70503a, 0x8c4a38, 0x50633f, 0, 0x7a3f3a, 0x3e6276, 0x9a7134];
const inner = wallFrame('front', ZF - DEEP);
for (let i = 0; i < N; i++) if (i !== mid) {
  const u = x(i), w = W - .42, kind = trades[i];
  panel(b, inner, u - w / 2, u + w / 2, F, HD, .01, 0xb9aa8d); for (const k of BOTH) box(inner, u + k * w * .25, HD - .3, w * .34, .07, .6, .72, 0xffedc8, GLOW);
  box(f, u, HD - .06, W, .8, 0, .2, 0x4b4f4e); box(f, u, HD + .02, W - .24, .64, .18, .23, signs[i]); text(f, kind, u, HD + .12, .44, { d: .24, bucket: GLOW, gap: .6 });
  if (kind === '국밥') { // glazed dining room, stove with cauldrons, trays of sausage and pork
    const d = i === 2 ? 1 : -1; for (let k = 0; k < 4; k++) { const p = u - w / 2 + (k + .5) * w / 4; box(f, p, F, w / 4, .5, -.5, -.42, 0x64503c); panel(b, f, p - w / 8, p + w / 8, F + .5, F + 2.15, -.44, k === 1 + (d > 0 ? 1 : 0) ? 0x9c8557 : jitter(b, 0x596c70, .1), k === 1 + (d > 0 ? 1 : 0) ? GLOW : 0); for (const e of BOTH) box(f, p + e * (w / 8 - .03), F, .06, 2.2, -.44, -.38, 0x5a4632); box(f, p, F + 2.15, w / 4, .1, -.44, -.36, 0x5a4632); }
    box(f, u, F + 2.25, w, HD - F - 2.25, -.5, -.4, 0x9a8c74);
    const m = u + d * .55; box(f, m, G, 2.1, .66, .12, 1, 0x8b877f); courses(wallFrame('front', ZF + 1), m - 1.05, m + 1.05, G + .02, G + .66, .21, .21, 0xb3afa3, .06, .012); for (const k of BOTH) cauldron(f, m + k * .52, .56);
    const t = u - d * 1.1; box(f, t, G, .95, .85, .15, .95, 0x8f9694); box(f, t, G + .85, 1, .05, .1, 1, 0xa7adab); for (let k = 0; k < 4; k++) for (let e = 0; e < 3; e++) { const p = f(t - .33 + k * .22, G + .96, .27 + e * .24); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G + .9, y1: G + 1.02, r0: .1, r1: .07, sides: 6, hex: jitter(b, k < 2 ? 0x51352f : 0xb68a73, .1) }); }
  } else if (kind === '옹기') { for (const [a, d, s] of [[-1.35, .5, 1], [-.55, .4, 1.15], [.35, .5, .95], [1.15, .42, 1.1], [-.95, 1.15, .7], [-.15, 1.1, .62], [.75, 1.15, .75], [1.45, 1.1, .55]]) jar(f, u + a, d, s); for (const y of [.6, 1.25, 1.9]) { box(inner, u, F + y, w - .2, .06, .02, .45, 0x7a6046); for (let k = 0; k < 7; k++) { const r = .13 + (k * 7 % 3) * .025; drum(inner, u - 1.35 + k * .45, .24, F + y + .06, F + y + .24, r * .7, r, jitter(b, 0x6a4531, .16), 8); drum(inner, u - 1.35 + k * .45, .24, F + y + .24, F + y + .33, r, r * .6, jitter(b, 0x5f3c2a, .1), 8); } } }
  else if (kind === '생선') { for (let r = 0; r < 2; r++) { box(f, u, G, w - .1, .5 + r * .25, .55 - r * .6, 1.15 - r * .6, 0x86959a); box(f, u, G + .5 + r * .25, w - .06, .07, .53 - r * .6, 1.17 - r * .6, 0xb6c2c4); for (let k = 0; k < 11; k++) { const p = u - w / 2 + .22 + k * (w - .44) / 10, y = G + .6 + r * .25, d = .86 - r * .6, c = jitter(b, k < 4 ? 0x8b9798 : k < 8 ? 0x5d7079 : 0xa3705c, .1); addQuad(b, f(p - .02, y, d + .24), f(p + .02, y, d + .24), f(p + .07, y + .07, d + .06), f(p - .07, y + .07, d + .06), c); addQuad(b, f(p - .07, y + .07, d + .06), f(p + .07, y + .07, d + .06), f(p + .02, y + .05, d - .14), f(p - .02, y + .05, d - .14), shade(c, .9)); addQuad(b, f(p - .02, y + .05, d - .14), f(p + .02, y + .05, d - .14), f(p + .08, y + .05, d - .23), f(p - .08, y + .05, d - .23), shade(c, .7)); } } addStrut(b, f(u - 1.6, F + 2.3, .2), f(u + 1.6, F + 2.3, .2), .025, steel); for (let k = 0; k < 8; k++) { const p = u - 1.4 + k * .4, y = F + 2.28; both([f(p - .07, y - .62, .2), f(p + .07, y - .62, .2), f(p + .1, y - .2, .2), f(p - .1, y - .2, .2)], jitter(b, 0xa38b62, .12)); both([f(p - .1, y - .2, .2), f(p + .1, y - .2, .2), f(p + .02, y, .2), f(p - .02, y, .2)], 0x8e7852); } }
  else { const g = ['apple', 'tangerine', 'pear', 'tangerine', 'apple', 'pear']; for (let r = 0; r < 2; r++) { box(f, u, G, w - .1, .4 + r * .28, .5 - r * .55, 1.1 - r * .55, 0x6c5a44); for (let k = 0; k < 3; k++) crate(f, u - w / 3 + k * w / 3, G + .4 + r * .28, w / 3 - .07, .52 - r * .55, 1.08 - r * .55, 0x87704f, g[k + r * 3]); } for (const y of [1.3, 1.9]) { box(inner, u, F + y, w - .3, .05, .02, .4, 0x7a6046); for (let k = 0; k < 6; k++) box(inner, u - 1.2 + k * .48, F + y + .05, .42, .3, .05, .36, jitter(b, 0xa58a5f, .12)); } }
}
{ // Central entrance: a lit aisle with stall ends, and the arch of the market.
  panel(b, inner, -W / 2 + .2, W / 2 - .2, F, HD, .01, 0x4d4a43); box(inner, 0, F, 2.3, 2.6, 0, .05, 0x2f3130); panel(b, inner, -1.02, 1.02, F + .05, F + 2.5, .06, 0x8f7c58, GLOW); box(inner, 0, F, .08, 2.55, .05, .12, 0x6e7472); for (const y of [.95, 2.5]) box(inner, 0, F + y, 2.2, .07, .05, .12, 0x6e7472);
  for (const k of BOTH) { box(f, k * 1.42, F, .06, 2.1, -1.6, -.2, 0x7a6046); drum(f, k * 1.42, .32, G + .03, G + .5, .24, .3, 0x7f5a47, 9); for (let i = 0; i < 8; i++) { const a = i * 2.4, p = f(k * 1.42, 0, .32), h = G + .8 + (i % 3) * .13, r = .2 + (i % 3) * .08; both([[p[0], G + .48, p[2]], [p[0] + Math.cos(a) * r + .05, h - .1, p[2] + Math.sin(a) * r], [p[0] + Math.cos(a) * r * 1.5, h, p[2] + Math.sin(a) * r * 1.5], [p[0] + Math.cos(a) * r - .05, h - .08, p[2] + Math.sin(a) * r + .05]], jitter(b, 0x53633f, .12)); } }
  box(f, 0, HD - .06, W, .9, 0, .12, 0x4b4f4e); text(f, '국밥골목', 0, HD + .13, .52, { d: .135, bucket: GLOW, gap: .3 });
  // Portal: two tiled piers at the kerb, carrying a curved sign beam before the canopy.
  const gz = ZC + .15, front = wallFrame('front', gz + .32); for (const s of BOTH) { const c = s * 2.35; addBox(b, c - .36, c + .36, G - .1, 5.1, gz - .32, gz + .32, 0x7e5240); for (const [side, u, dist, m] of [['front', .36, .32, c], ['back', .36, .32, -c], ['left', .32, .36, 0], ['right', .32, .36, 0]]) { const g = side === 'front' ? wallFrame('front', gz + .32, c) : side === 'back' ? wallFrame('back', -(gz - .32), c) : wallFrame(side, .36, c, gz); courses(g, -u, u, G + .5, 5.05, .36, .18, 0x8f5d47, .15, .014); box(g, 0, G - .1, 2 * u + .08, .6, 0, .06, 0x918a7e); } addBox(b, c - .46, c + .46, 5.05, 5.25, gz - .42, gz + .42, 0xa49c8d); box(front, c, 3.6, .24, .55, .03, .2, 0xe9d3a0, GLOW); }
  const n = 14, Y = t => 6.05 + Math.sin(t * Math.PI) * .95, U = t => -3.1 + 6.2 * t;
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n; for (const [z, k] of [[gz + .3, 1], [gz - .3, -1]]) { const q = [[U(a), 5.25, z], [U(c), 5.25, z], [U(c), Y(c), z], [U(a), Y(a), z]]; addQuad(b, ...(k > 0 ? q : q.reverse()), 0x2f5450); } const roof = [[U(a), Y(a), gz + .5], [U(c), Y(c), gz + .5], [U(c), Y(c), gz - .5], [U(a), Y(a), gz - .5]]; both(roof, 0x9b7a48); addStrut(b, [U(a), Y(a), gz + .48], [U(c), Y(c), gz + .48], .07, 0xa8854f); }
  addBox(b, -3.15, 3.15, 5.2, 5.32, gz - .4, gz + .4, 0x9b7a48, 0, { bottom: true }); for (const s of BOTH) addBox(b, s * 3.1 - .06, s * 3.1 + .06, 5.25, 6.1, gz - .4, gz + .4, 0x9b7a48);
  const sg = wallFrame('front', gz + .3), sb = wallFrame('back', -(gz - .3)); text(sg, '순천 웃장', 0, 5.55, .92, { d: .04, bucket: GLOW, w: .13 }); text(sb, '웃장', 0, 5.6, .8, { d: .04, w: .13 });
  sash(f, 0, 5.35, W - .85, 1.45, { cols: 4, lit: 6 }); }

// Canopy over the walk: steel posts, curved ribs and clear sheets, broken by the portal.
const K = 6, cy = t => 5.12 - t * t * .46, cz = t => ZF + .1 + t * (ZC - ZF);
for (const s of BOTH) { const x0 = 2.75, x1 = X; for (let j = 0; j < K; j++) for (let i = 0; i < 6; i++) { const a = s * (x0 + i * (x1 - x0) / 6), c = s * (x0 + (i + 1) * (x1 - x0) / 6), [p, q] = s > 0 ? [a, c] : [c, a], lit = false; both([[p, cy((j + 1) / K), cz((j + 1) / K)], [q, cy((j + 1) / K), cz((j + 1) / K)], [q, cy(j / K), cz(j / K)], [p, cy(j / K), cz(j / K)]], jitter(b, j % 2 ? 0x8fa5a6 : 0x9aaeae, .04), 0, 0xa9b7b5); }
  for (let i = 0; i <= 6; i++) { const u = s * (x0 + i * (x1 - x0) / 6 - (i === 6 ? .06 : 0)); for (let j = 0; j < K; j += 2) addStrut(b, [u, cy(j / K) + .02, cz(j / K)], [u, cy((j + 2) / K) + .02, cz((j + 2) / K)], .045, steel); if (i % 2 === 0) { addPolyFrustum(b, { cx: u, cz: ZC - .2, y0: G + .03, y1: G + .3, r0: .16, r1: .14, sides: 8, hex: 0x6d7473 }); addPolyFrustum(b, { cx: u, cz: ZC - .2, y0: G + .3, y1: 4.66, r0: .08, r1: .07, sides: 8, hex: steel }); addStrut(b, [u, 3.9, ZC - .2], [u, 4.62, ZC - 1.1], .04, steel); addStrut(b, [u, 4.6, ZC - .2], [u, 4.6, ZF + .2], .045, steel); } }
  addStrut(b, [s * x0, 4.66, ZC - .06], [s * x1, 4.66, ZC - .06], .09, 0x6d7473); box(wallFrame('front', ZC), s * (x0 + x1) / 2, 4.26, x1 - x0, .44, -.04, .05, s > 0 ? 0x7a3f3a : 0x2f5450);
  text(wallFrame('front', ZC), s > 0 ? '돼지국밥 순대국밥' : '오일장 농산물 해산물', s * (x0 + x1) / 2, 4.34, .28, { d: .065, bucket: GLOW, gap: .3, w: .13 });
  for (let i = 0; i < 3; i++) { const u = s * (4.4 + i * 3.35), z = ZF + 1.7; addStrut(b, [u, 4.98, z], [u, 3.75, z], .014, dark); addPolyFrustum(b, { cx: u, cz: z, y0: 3.5, y1: 3.75, r0: .3, r1: .08, sides: 9, hex: 0x4a5a58 }); addPolyFrustum(b, { cx: u, cz: z, y0: 3.46, y1: 3.5, r0: .22, r1: .22, sides: 9, hex: 0xffe3a8, bucket: GLOW, capBot: true }); } }

// Fair-day pitches along the kerb: low tables, baskets and stools, with gaps to walk through.
const kerb = wallFrame('front', 5.75);
for (const [u, set] of [[-10.6, ['cabbage', 'radish', 'chilli']], [-5.2, ['potato', 'chilli', 'cabbage']], [6.1, ['radish', 'cabbage', 'potato']], [10.4, ['pear', 'tangerine', 'apple']]]) {
  box(kerb, u, G + .03, 2.7, .3, 0, 1.15, 0x6b5c49); box(kerb, u, G + .33, 2.8, .05, -.04, 1.2, 0x5d7480);
  set.forEach((k, i) => { crate(kerb, u - .9 + i * .9, G + .38, .82, .62, 1.14, [0x4f6d62, 0x8a4a3a, 0x4d6882][i], k); crate(kerb, u - .9 + i * .9, G + .38, .82, .02, .54, [0x4d6882, 0x4f6d62, 0x8a4a3a][i], set[(i + 1) % 3]); });
  drum(kerb, u + .6, -.45, G + .03, G + .38, .15, .19, 0x93473a, 9); drum(kerb, u - 1.75, .5, G + .03, G + .4, .22, .27, 0xa89a78, 9); drum(kerb, u - 1.75, .5, G + .4, G + .5, .22, .04, jitter(b, 0x8e6a42, .1), 9); }
await finishModel(b, id, { indoors: 9, fine: 1 });
