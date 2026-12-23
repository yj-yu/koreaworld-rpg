// 1913 Songjeong Station Market, Gwangju: four old shops on the open market lane.
// Published: an open lane of about 170 m, shops mostly over 40 years old that kept their
// own signs, opening years set in the paving, and a large clock before the entrance.
// The four fronts, their trades, storeys, years and colours are estimates. Real ground is y = 1.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1913, [.74, .58, .36]), id = 'gwangju-songjeong-market', G = 1;
const X = 10.2, ZB = -4.9, ZF = 4.8, ZS = 7.7, F = G + .16, dark = 0x3a3d3f, steel = 0x858b8c, cream = 0xf0e8d2;
// Digits as strokes in a unit box, so the year can stand beside Korean letters.
const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEG = { a: [0, 1, 1, 1], b: [1, 1, 1, .5], c: [1, .5, 1, 0], d: [0, 0, 1, 0], e: [0, .5, 0, 0], f: [0, 1, 0, .5], g: [0, .5, 1, .5] };
function digits(f, text, u, y, size, d, hex, bucket = 0, wide = .5) {
  const t = size * .065, w = size * wide, adv = w + size * .24; let x = u - (adv * text.length - size * .24) / 2;
  for (const c of text) { for (const s of DIG[c]) { const [p, q, r, v] = SEG[s], o = c === '1' ? -w / 2 : 0; panel(b, f, x + o + p * w - t, x + o + r * w + t, y + Math.min(q, v) * size - t, y + Math.max(q, v) * size + t, d, hex, bucket); } x += adv; }
}
const text = (f, s, u, y, size, o) => signText(b, f, s, u, y, size, { gap: .16, ...o });
const box = (f, u, y, w, h, d0, d1, hex, k) => bar(b, f, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const drum = (f, u, d, y0, y1, r0, r1, hex, sides = 10, k = 0) => { const p = f(u, 0, d); addPolyFrustum(b, { cx: p[0], cz: p[2], y0, y1, r0, r1, sides, hex, bucket: k }); };

// The lane falls to the right: every part made after lot(i) is moved to the level of that plot.
const FALL = [.14, 0, -.16, -.44], done = b.buckets.map(() => 0); let level = 0;
const lot = i => { b.buckets.forEach((k, j) => { for (let p = done[j] + 1; p < k.pos.length; p += 3) k.pos[p] += level; done[j] = k.pos.length; }); level = i === undefined ? 0 : FALL[i]; };
// Base, lane-side paving in brick and granite, and the opening years.
[-X, -5.2, -.35, 4.85].forEach((x0, i, all) => { const x1 = all[i + 1] ?? X, y = -FALL[i]; lot(i);
  addBox(b, x0, x1, y, F - .02, ZB, ZF, 0x77726a); addBox(b, x0, x1, y, G - .02, ZF, ZS, 0x6c6862);
  paving(b, x0, x1, ZF, ZS - .3, G + .03, { size: .62, hex: 0x8d857a }); addBox(b, x0, x1, G - .1, G + .05, ZS - .3, ZS, 0xa39c90); });
const flat = (u, y, d = 0) => [u, G + .036 + d, 6.62 - y];

// Brick, tile and board skins for a wall frame.
function courses(f, u0, u1, y0, y1, w, h, hex, amt = .12, d = .012, gap = .018) {
  const n = Math.max(1, Math.round((y1 - y0) / h)), H = (y1 - y0) / n;
  for (let j = 0; j < n; j++) { const off = j % 2 ? w / 2 : 0; for (let u = u0 - off; u < u1 - .02; u += w) { const p = Math.max(u0, u), q = Math.min(u1, u + w); if (q - p > .05) panel(b, f, p + gap / 2, q - gap / 2, y0 + j * H + gap / 2, y0 + (j + 1) * H - gap / 2, d, jitter(b, hex, amt)); } }
}
function sash(f, u, y, w, h, { cols = 2, frame = 0xa9aaa4, lit = 0, sill = 0x9a958a, bars = false } = {}) {
  box(f, u, y, w, h, 0, .05, dark);
  for (let i = 0; i < cols; i++) { const p = u - w / 2 + i * w / cols, on = (lit >> i) & 1; panel(b, f, p + .05, p + w / cols - .05, y + .06, y + h - .06, .056, on ? 0xb39c6c : jitter(b, 0x415660, .16), on ? GLOW : 0); box(f, p + .03, y, .06, h, .04, .09, frame); }
  box(f, u + w / 2 - .03, y, .06, h, .04, .09, frame); for (const q of [y, y + h * .66, y + h - .06]) box(f, u, q, w, .055, .04, .088, frame);
  box(f, u, y - .1, w + .2, .1, 0, .16, sill);
  if (bars) for (let k = 1; k < 9; k++) box(f, u - w / 2 + k * w / 9, y - .02, .025, h + .04, .16, .185, 0x6b6e6c);
}
const sill = (f, u, y, w, hex = 0x6e5a42) => box(f, u, y, w, .07, -.02, .34, hex);

// Shell of one shop: side and rear walls, piers, recess with a lit back wall.
const shops = [
  { x0: -10.2, x1: -5.2, top: 7.55, hex: 0x86503c, wall: 0xa59f93 }, { x0: -5.2, x1: -.35, top: 4.9, hex: 0xa99f8c, wall: 0xb0a895 },
  { x0: -.35, x1: 4.85, top: 8.05, hex: 0x7d938c, wall: 0x9d9a90 }, { x0: 4.85, x1: 10.2, top: 6.9, hex: 0xa7a298, wall: 0x99958b },
];
const f = wallFrame('front', ZF), back = wallFrame('back', -ZB), L = wallFrame('left', X), R = wallFrame('right', X), HD = F + 2.85, DEEP = 1.7;
for (const s of shops) {
  lot(shops.indexOf(s)); const m = (s.x0 + s.x1) / 2, w = s.x1 - s.x0; Object.assign(s, { m, w });
  addBox(b, s.x0, s.x1, F - .1, HD, ZB, ZF - DEEP, shade(s.wall, .93)); addBox(b, s.x0, s.x1, HD, s.top, ZB, ZF, s.wall, 0, { bottom: true });
  for (const u of [s.x0 + .17, s.x1 - .17]) box(f, u, F - .1, .34, HD - F + .12, -DEEP, .02, s.hex);
  const bw = w - .34, inner = wallFrame('front', ZF - DEEP);
  panel(b, inner, m - bw / 2, m + bw / 2, F, HD, .01, 0xb7a688); for (const k of BOTH) box(inner, m + k * bw * .24, HD - .22, bw * .34, .07, .5, .62, 0xffecc4, GLOW);
  box(back, -m, F, .95, 2.05, 0, .05, 0x59656a); box(back, -m + .33, F + 1, .05, .16, .05, .09, steel); sash(back, -m + 1.45, F + 1.1, 1.1, 1, { bars: true }); box(back, -m - 1.5, F + 1.7, .85, .6, .05, .38, 0xb1b1aa); drum(back, -m - 1.5, .39, F + 1.75, F + 2.25, .2, .2, dark, 8);
  if (s.top > 6) sash(back, -m, 4.75, 2, 1.1, { lit: s.m > 0 && s.m < 5 ? 2 : 0 });
  const p = back(-s.x0 - .2, 0, .07); addStrut(b, [p[0], F, p[2]], [p[0], s.top, p[2]], .045, 0x8d8f8a);
}
for (const [g, s, t] of [[L, shops[0], 1], [R, shops[3], 0]]) { // gable ends: block coursing, grilles, pipes
  const c = t ? -1 : 1; lot(t ? 0 : 3); courses(g, t ? ZB : -ZF, t ? ZF : -ZB, F, F + .9, .8, .3, 0x8b867c, .1); sash(g, c * 1.4, F + 1.35, 1.2, .95, { bars: true }); sash(g, c * -1.9, 4.85, 1.7, 1.15, { lit: 1 }); sash(g, c * 2.6, 4.85, 1.2, 1.15);
  const q = g(c * -3.8, 0, .08); addStrut(b, [q[0], F, q[2]], [q[0], s.top, q[2]], .05, 0x8d8f8a); box(g, c * -.4, F + 2.7, .9, .62, .05, .4, 0xb4b4ac); box(g, t ? -.05 : .05, 4.02, 9.6, .14, 0, .06, 0x8f8a7e);
}

// Goods on a counter.
const tray = (g, u, y, w, d0, d1, hex, h = .1) => box(g, u, y, w, h, d0, d1, hex);
function lumps(g, u, y, w, d0, d1, cols, rows, r, h, hex, amt = .16) { for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const p = g(u - w / 2 + (i + .5) * w / cols, 0, d0 + (k + .5) * (d1 - d0) / rows); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y, y1: y + h, r0: r, r1: r * .55, sides: 6, hex: jitter(b, hex, amt) }); } }

lot(0);
{ // 1. Rice soup house: brick front, sliding glass doors, two cauldrons on a stove.
  const s = shops[0], { m } = s, w = 4.32;
  courses(f, s.x0, s.x1, HD + .72, s.top - .02, .42, .15, 0x8a5340, .16, .014, .02); courses(f, s.x0, s.x0 + .34, F, HD + .7, .34, .15, 0x8a5340, .15, .034); courses(f, s.x1 - .34, s.x1, F, HD + .7, .34, .15, 0x8a5340, .15, .034);
  for (const u of [-1.18, 1.18]) { sash(f, m + u, 4.95, 1.7, 1.45, { lit: u > 0 ? 1 : 0, cols: 2, frame: 0x6f5a41 }); box(f, m + u, 6.42, 1.95, .16, 0, .06, 0xa49a88); }
  box(f, m, s.top - .06, s.w, .22, -.3, .1, 0x9b968b); box(f, m, 6.86, s.w, .1, 0, .06, 0x74402f);
  for (let i = 0; i < 4; i++) { const u = m - w / 2 + (i + .5) * w / 4; if (i === 1) continue; box(f, u, F, w / 4, .5, -.5, -.44, 0x5e4a36); panel(b, f, u - w / 8 + .06, u + w / 8 - .06, F + .56, F + 2.1, -.45, i === 2 ? 0x8b7a58 : 0x5d6e70, i === 2 ? GLOW : 0); for (const k of BOTH) box(f, u + k * (w / 8 - .035), F, .07, 2.2, -.5, -.41, 0x5e4a36); for (const y of [.5, 1.3, 2.12]) box(f, u, F + y, w / 4, .06, -.5, -.415, 0x5e4a36); }
  box(f, m, F + 2.2, w, .65, -.5, -.42, 0x6a5540); for (let i = 0; i < 4; i++) panel(b, f, m - w / 2 + i * w / 4 + .07, m - w / 2 + (i + 1) * w / 4 - .07, F + 2.27, F + 2.76, -.41, 0xa8905c, GLOW);
  tray(f, m + 1.25, G, 1.7, .18, .95, 0x8c8880, .66); courses(wallFrame('front', ZF + .95), m + .4, m + 2.1, G + .02, G + .66, .21, .21, 0xb0aca0, .06, .012);
  for (const u of [.85, 1.66]) { drum(f, m + u, .56, G + .64, G + .92, .3, .4, 0x2f3234, 14); drum(f, m + u, .56, G + .9, G + .93, .37, .37, 0xb7a98c, 14); drum(f, m + u, .56, G + .86, G + .96, .43, .41, 0x54585a, 14); }
  addStrut(b, f(m + .85, G + .93, .6), f(m + 1.12, G + 1.5, .3), .02, 0x8a6b48); drum(f, m + 1.66, .56, G + .95, G + 1.02, .38, .1, 0x86694a, 12);
  box(f, m, HD + .02, s.w - .3, .72, .02, .2, 0x3f3a33); text(f, '국밥', m - .55, HD + .12, .5, { d: .21, hex: cream, bucket: GLOW, gap: .5 }); drum(f, m + 1.35, .22, HD + .3, HD + .32, .01, .01, dark, 4);
  addQuad(b, f(m - 2.3, HD - .5, 1.25), f(m + 2.3, HD - .5, 1.25), f(m + 2.3, HD - .02, .04), f(m - 2.3, HD - .02, .04), 0x5e4538); addQuad(b, f(m - 2.3, HD - .04, .04), f(m + 2.3, HD - .04, .04), f(m + 2.3, HD - .53, 1.25), f(m - 2.3, HD - .53, 1.25), 0x44342b); for (const k of BOTH) addStrut(b, f(m + k * 2.2, HD - .52, 1.2), f(m + k * 2.2, HD - 1.1, .04), .025, dark);
}
lot(1);
{ // 2. Dried croaker shop: a low timber house with a tiled slope to the lane.
  const s = shops[1], { m } = s, w = 4.2, e = HD + .95;
  // Tiled pitch: front slope with rolls, rear slope, boarded front under the eave.
  const eave = 4.95, ridge = 7.35, zr = -.9, n = 16, wz = z => ZF + .75 - z * (ZF + .75 - zr);
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const u0 = s.x0 - .02 + i * (s.w + .04) / n, u1 = u0 + (s.w + .04) / n, um = (u0 + u1) / 2, z0 = k ? ZB - .3 : wz(0), pt = (u, y, z) => [u, y, z], q = [pt(u0, eave, z0), pt(u1, eave, z0), pt(u1, ridge, zr), pt(u0, ridge, zr)]; if (k) q.reverse(); addQuad(b, ...q, jitter(b, 0x43484d, .1)); addStrut(b, pt(um, eave + .05, z0), pt(um, ridge + .05, zr), .07, jitter(b, 0x565c61, .1)); if (!k) { const g = wallFrame('front', z0 + .03); panel(b, g, um - .06, um + .06, eave - .02, eave + .1, .01, 0x787c7c); } }
  box(wallFrame('front', zr + .18), m, ridge - .08, s.w + .1, .34, -.36, 0, 0x33383c); box(wallFrame('front', ZF + .74), m, eave - .16, s.w, .14, -.05, 0, 0x5a4330);
  addQuad(b, [s.x1, eave - .1, ZF + .7], [s.x0, eave - .1, ZF + .7], [s.x0, eave + .1, ZF], [s.x1, eave + .1, ZF], 0x5e4833, 0); for (let i = 0; i < 12; i++) addStrut(b, [s.x0 + .2 + i * .404, eave - .08, ZF + .68], [s.x0 + .2 + i * .404, eave + .06, ZF], .04, 0x745a3f);
  for (const k of BOTH) for (const [z0, z1] of [[ZF, zr], [ZB, zr]]) { const x = k > 0 ? s.x1 - .03 : s.x0 + .03, q = [[x, 4.9, z0], [x, 4.9, z1], [x, ridge - .05, z1], [x, eave + .05, z0]]; addQuad(b, ...q, 0xb0a895); addQuad(b, ...q.slice().reverse(), 0xb0a895); }
  for (let i = 0; i < 17; i++) panel(b, f, s.x0 + i * s.w / 17 + .01, s.x0 + (i + 1) * s.w / 17 - .01, HD + .02, eave + .1, .012, jitter(b, 0x785b40, .14));
  box(f, m, HD - .02, s.w, .16, 0, .09, 0x553f2c); box(f, m, HD + .2, 3.3, .72, .03, .14, 0x9a7a52); for (const k of BOTH) box(f, m + k * 1.68, HD + .15, .08, .82, .02, .17, 0x57402b); text(f, '영광굴비', m, HD + .32, .48, { d: .15, hex: 0x2b221b, gap: .26 }); for (const k of BOTH) box(f, m + k * 1.2, HD + 1.02, .3, .08, .12, .34, 0xffe8b8, GLOW);
  for (const u of [m - w / 2 + .1, m, m + w / 2 - .1]) box(f, u, F, .16, HD - F, -.1, .03, 0x5e4833);
  for (const [y, d] of [[2.45, -.35], [2.45, .12]]) addStrut(b, f(m - 2.05, F + y, d), f(m + 2.05, F + y, d), .025, 0x7a5f40);
  for (const [d, n] of [[-.35, 9], [.12, 8]]) for (let i = 0; i < n; i++) { const u = m - 1.85 + i * 3.7 / (n - 1), y = F + 2.45; panel(b, f, u - .015, u + .015, y - 1.12, y, d, 0xa28e58); for (let j = 0; j < 5; j++) { const h = y - .15 - j * .2, c = jitter(b, 0xb3985a, .14); for (const k of BOTH) addQuad(b, f(u, h - .03, d + .05), f(u + k * .19, h - .1, d + .02), f(u + k * .16, h + .03, d + .03), f(u, h + .06, d + .05), ...[c]); } }
  for (let i = 0; i < 3; i++) { const u = m - 1.4 + i * 1.4; tray(f, u, G, 1.3, .1, .85, 0x7f6546, .55); tray(f, u, G + .55, 1.34, .08, .9, 0xa18a64, .07); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const x = u - .52 + k * .21, d = .3 + r * .34, y = G + .65, c = jitter(b, i === 1 ? 0xa3a59c : 0xb79f62, .12); addQuad(b, f(x - .06, y, d + .13), f(x + .06, y, d + .13), f(x + .05, y + .05, d - .11), f(x - .05, y + .05, d - .11), c); addQuad(b, f(x - .02, y + .045, d - .1), f(x + .02, y + .045, d - .1), f(x + .06, y + .07, d - .17), f(x - .06, y + .07, d - .17), shade(c, .75)); } }
}
lot(2);
{ // 3. Bakery in a tiled two and a half storey house: display window, bread shelves.
  const s = shops[2], { m } = s, w = 4.5;
  courses(f, s.x0, s.x1, HD + .75, s.top - .4, .3, .3, 0x71857f, .1, .012, .014); for (const u of [s.x0 + .17, s.x1 - .17]) courses(f, u - .17, u + .17, F, HD + .75, .34, .3, 0x5f7a76, .1, .034);
  box(f, m, s.top - .42, s.w, .5, -.3, .14, 0xa8a598); for (let i = 0; i < 9; i++) box(f, m - 2.2 + i * .55, s.top - .3, .22, .24, .14, .17, 0x8a877c);
  sash(f, m, 5.05, 3.9, 1.55, { cols: 4, lit: 5, frame: 0xb7b6ac }); sill(f, m, 4.83, 4.2, 0x6c6f6c); for (let i = 0; i < 13; i++) box(f, m - 2 + i * .333, 4.9, .025, .42, .3, .325, 0x575b5a); box(f, m, 5.3, 4.1, .04, .29, .335, 0x575b5a);
  for (let i = 0; i < 4; i++) drum(f, m - 1.5 + i, .22, 4.9, 5.12, .1, .13, 0x8a5743, 7);
  box(f, m - .75, F, 2.9, .62, -.1, 0, 0x5d7470); for (const y of [.62, 2.4]) box(f, m - .75, F + y, 2.95, .07, -.12, .03, 0x3f4644); for (const u of [-2.2, -.75, .68]) box(f, m + u, F + .6, .07, 1.85, -.12, .03, 0x3f4644);
  for (const [y, k] of [[.72, 0], [1.22, 1], [1.72, 2]]) { box(f, m - .75, F + y, 2.75, .05, -.85, -.2, 0x9b7f58); lumps(f, m - .75, F + y + .05, 2.7, -.8, -.22, 9, 2, .13, .15, [0xa96f38, 0xc09150, 0x96602f][k]); }
  const door = m + 1.45; box(f, door, F, 1.25, 2.4, -.14, -.08, 0x3f4644); panel(b, f, door - .52, door + .52, F + .3, F + 2.28, -.07, 0x8d7c5a, GLOW); box(f, door - .4, F + .9, .05, .55, -.07, .0, 0xb29a5c); box(f, m, F + 2.47, w, .4, -.12, 0, 0x57504a);
  box(f, m, HD + .02, s.w - .5, .7, .02, .1, 0xd1c7ae); text(f, '쌀빵', m - .2, HD + .12, .52, { d: .12, hex: 0x74402f, gap: .6 });
  const n = 10, a0 = m - 2.35; for (let i = 0; i < n; i++) { const c = i % 2 ? 0xc3baa3 : 0x9b5743, u = a0 + i * .47; addQuad(b, f(u, HD - .52, 1.05), f(u + .47, HD - .52, 1.05), f(u + .47, HD, .06), f(u, HD, .06), c); addQuad(b, f(u + .01, HD - .72, 1.05), f(u + .46, HD - .72, 1.05), f(u + .47, HD - .52, 1.05), f(u, HD - .52, 1.05), c); } addQuad(b, f(a0, HD - .02, .06), f(a0 + 4.7, HD - .02, .06), f(a0 + 4.7, HD - .54, 1.05), f(a0, HD - .54, 1.05), 0x7a6a58);
  box(f, m - 1.7, G + .04, .9, .06, .5, 1, 0x7a5f42); for (const k of BOTH) box(f, m - 1.7 + k * .4, G + .04, .06, .42, .55, .95, 0x7a5f42); box(f, m - 1.7, G + .44, .96, .06, .48, 1.02, 0x93734e);
}
lot(3);
{ // 4. Bare concrete shop, opened up with a steel frame and a snack counter; roof terrace.
  const s = shops[3], { m } = s, w = 4.7;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const pw = s.w / 4, y = HD + .1 + j * .98; panel(b, f, s.x0 + i * pw + .012, s.x0 + (i + 1) * pw - .012, y, y + .96, .012, jitter(b, 0xa09c92, .07)); for (const [p, q] of [[.2, .2], [.2, .76], [.8, .2], [.8, .76]]) panel(b, f, s.x0 + (i + p) * pw - .025, s.x0 + (i + p) * pw + .025, y + q - .025, y + q + .025, .02, 0x66635c); }
  sash(f, m + .9, 5.1, 2.5, 1.35, { cols: 3, lit: 4, frame: 0x34393a }); box(f, m - 1.6, 5.05, 1.1, 1.5, .02, .12, 0x7d4636); text(f, '계란', m - 1.6, 5.9, .4, { d: .13, hex: cream, bucket: GLOW, gap: .1 }); text(f, '밥', m - 1.6, 5.2, .52, { d: .13, hex: cream, bucket: GLOW });
  box(f, m, HD - .06, s.w - .2, .28, -.05, .16, 0x34393a); box(f, m, F, w, .98, -.2, .06, 0x6f4a35); for (let i = 0; i < 15; i++) panel(b, f, m - w / 2 + i * w / 15 + .012, m - w / 2 + (i + 1) * w / 15 - .012, F + .04, F + .92, .072, jitter(b, 0x80583e, .14)); box(f, m, F + .98, w + .06, .07, -.5, .3, 0xa8875c);
  for (const [u, k] of [[-1.5, 0], [0, 1], [1.5, 2]]) { tray(f, m + u, F + 1.05, 1.2, -.45, .05, 0x8f9694, .07); lumps(f, m + u, F + 1.11, 1.16, -.44, .04, 5, 2, .11, .12, [0xc9ad5a, 0xa8622f, 0xc4b89a][k], .1); }
  const inn = wallFrame('front', ZF - DEEP); for (const y of [1.35, 1.95]) { box(inn, m, F + y, 4.2, .05, .02, .3, 0x7a5f42); for (let i = 0; i < 13; i++) drum(inn, m - 1.95 + i * .325, .17, F + y + .05, F + y + .2 + b.rng() * .15, .08, .07, jitter(b, [0x8f9a8c, 0xa98652, 0xb8b09b, 0x7c4e3b][i % 4], .1), 6); }
  for (const u of [-1.7, -.6, .5, 1.6]) { drum(f, m + u, .72, G + .03, G + .07, .19, .17, dark, 10); drum(f, m + u, .72, G + .07, G + .62, .03, .03, steel, 6); drum(f, m + u, .72, G + .62, G + .69, .19, .19, 0x9a7a52, 12); }
  for (const u of [-1.5, 0, 1.5]) { addStrut(b, f(m + u, HD - .06, -.2), f(m + u, HD - .42, -.2), .012, dark); drum(f, m + u, -.2, HD - .62, HD - .42, .19, .05, 0x3c4b48, 9); drum(f, m + u, -.2, HD - .66, HD - .62, .12, .12, 0xffe3a8, 8, GLOW); }
  for (const g of [f, wallFrame('back', -ZB)]) { const c = g === f ? m : -m; for (let i = 0; i <= 11; i++) box(g, c - 2.6 + i * .4727, s.top, .035, .95, -.12, -.085, 0x3f4545); for (const y of [.9, .48]) box(g, c, s.top + y, 5.25, .045, -.125, -.08, 0x3f4545); }
  for (const x of [s.x0 + 1, s.x1 - 1]) addPolyFrustum(b, { cx: x, cz: 3.2, y0: s.top, y1: s.top + .4, r0: .25, r1: .34, sides: 8, hex: 0x7f5a47 });
}
// Parapets, water tanks and roof hatch.
for (const s of [shops[0], shops[2]]) { lot(shops.indexOf(s)); for (const x of [s.x0 + .09, s.x1 - .09]) addBox(b, x - .09, x + .09, s.top, s.top + .2, ZB, ZF - .3, 0x928d82); addBox(b, s.m - 1.1, s.m + .9, s.top, s.top + 1.05, ZB + .4, ZB + 2.5, 0x9e9a8e); }
addPolyFrustum(b, { cx: 2.6, cz: .4, y0: 8.05, y1: 9.05, r0: .6, r1: .57, sides: 14, hex: 0x5d7c88 }); lot(0); addPolyFrustum(b, { cx: -8.8, cz: 1, y0: 7.55, y1: 8.4, r0: .5, r1: .47, sides: 12, hex: 0x9b8a54 });

// Opening years in the paving before every shop (estimated years, except the market's own).
for (const [u, y, i] of [[-7.7, '1959', 0], [-2.8, '1972', 1], [2.25, '1968', 2], [6.3, '1981', 3]]) { lot(i); panel(b, flat, u - .62, u + .62, -.26, .42, .004, 0x5a5650); digits(flat, y, u, -.1, .38, .012, 0xb39a5e); }

// The market clock: a round two-faced dial on a steel post, with the name below it.
lot(3);
{ const cx = 9.1, cz = 6.75, y = 5.35, r = .92;
  addPolyFrustum(b, { cx, cz, y0: G, y1: G + .3, r0: .46, r1: .4, sides: 12, hex: 0x8f887c }); addPolyFrustum(b, { cx, cz, y0: G + .3, y1: y - r + .05, r0: .13, r1: .1, sides: 10, hex: 0x2f3436 }); for (const h of [.3, 1.1]) addPolyFrustum(b, { cx, cz, y0: G + h, y1: G + h + .1, r0: .19, r1: .17, sides: 10, hex: 0x3f4648 });
  const n = 28, rim = (a, q, d) => [cx + Math.sin(a) * q, y + Math.cos(a) * q, cz + d];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = a + 6.2832 / n; addQuad(b, rim(a, r, -.17), rim(c, r, -.17), rim(c, r, .17), rim(a, r, .17), 0x2f3436); addQuad(b, rim(a, r, .17), rim(c, r, .17), rim(c, r, -.17), rim(a, r, -.17), 0x2f3436); for (const k of BOTH) { const q = [rim(c, r, k * .17), rim(a, r, k * .17), rim(a, r - .1, k * .19), rim(c, r - .1, k * .19)]; addQuad(b, ...(k > 0 ? q : q.reverse()), 0x3a4042); } }
  for (const side of ['front', 'back']) { const g = wallFrame(side, side === 'front' ? cz + .17 : -(cz - .17), side === 'front' ? cx : cx), P = (a, q, d) => g(Math.sin(a) * q, y + Math.cos(a) * q, d);
    for (let i = 0; i < n; i += 2) { const t = i / n * 6.2832, h = 6.2832 / n; addQuad(b, P(0, 0, 0), P(t + 2 * h, r - .08, 0), P(t + h, r - .08, 0), P(t, r - .08, 0), 0xe6dfcb, GLOW); }
    const hand = (a, q, w, d, hex) => { const o = (v, l) => { const p = [Math.sin(a) * l + Math.cos(a) * v, Math.cos(a) * l - Math.sin(a) * v]; return g(p[0], y + p[1], d); }; addQuad(b, o(-w, -.14), o(w, -.14), o(w * .6, q), o(-w * .6, q), hex); };
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, w = i % 3 ? .018 : .034, q0 = i % 3 ? .68 : .6, o = (v, l) => g(Math.sin(a) * l + Math.cos(a) * v, y + Math.cos(a) * l - Math.sin(a) * v, .012); addQuad(b, o(-w, q0), o(w, q0), o(w, .79), o(-w, .79), 0x26282a); }
    hand(5.28, .44, .045, .02, 0x26282a); hand(.9, .66, .03, .026, 0x26282a);
    // Name board on the post.
    bar(b, g, -.95, .95, 2.95, 4.05, -.2, .02, 0x2f3436); digits(g, '1913', 0, 3.55, .34, .035, 0xe3c98e, GLOW); text(g, '송정역시장', 0, 3.1, .29, { d: .035, hex: cream, bucket: GLOW, gap: .1, w: .13 });
  } }
// String lights over the shop fronts, crates, a menu stool and potted shrubs.
lot();
for (let i = 0; i < 4; i++) { const x0 = -10 + i * 4.55, x1 = x0 + 4.55, y = t => 5.0 - Math.sin(t * Math.PI) * .32; for (let k = 0; k < 6; k++) { const p = [x0 + (x1 - x0) * k / 6, y(k / 6), 7.1], q = [x0 + (x1 - x0) * (k + 1) / 6, y((k + 1) / 6), 7.1]; addStrut(b, p, q, .012, dark); if (k) addPolyFrustum(b, { cx: p[0], cz: 7.1, y0: p[1] - .2, y1: p[1] - .02, r0: .07, r1: .03, sides: 6, hex: 0xffdfa0, bucket: GLOW, capBot: true }); } }
for (const [x, y] of [[-10, .14], [-5.45, .14], [-.9, 0], [3.65, -.16], [8.2, -.44]]) { const G = 1 + y; addStrut(b, [x, G, 7.1], [x, 5.05, 7.1], .04, 0x454b4c); addPolyFrustum(b, { cx: x, cz: 7.1, y0: G, y1: G + .16, r0: .12, r1: .1, sides: 8, hex: 0x454b4c }); }
for (const [x, z, c, i] of [[-9.6, 5.35, 0x7f5a47, 0], [-.75, 5.4, 0x6a6d6a, 1], [4.5, 5.4, 0x7f5a47, 2]]) { lot(i); addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .42, r0: .2, r1: .28, sides: 10, hex: c }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .1 + (i % 3) * .07, h = G + .75 + (i % 4) * .13; addQuad(b, [x, G + .4, z], [x + Math.cos(a) * q * 2 + .05, h - .12, z + Math.sin(a) * q * 2], [x + Math.cos(a) * q * 2.6, h, z + Math.sin(a) * q * 2.6], [x + Math.cos(a) * q * 2 - .06, h - .08, z + Math.sin(a) * q * 2 + .06], jitter(b, 0x566647, .15)); addQuad(b, [x + Math.cos(a) * q * 2 - .06, h - .08, z + Math.sin(a) * q * 2 + .06], [x + Math.cos(a) * q * 2.6, h, z + Math.sin(a) * q * 2.6], [x + Math.cos(a) * q * 2 + .05, h - .12, z + Math.sin(a) * q * 2], [x, G + .4, z], jitter(b, 0x4c5b40, .15)); } }
lot();
await finishModel(b, id, { indoors: 9 });
