// 1913 Songjeong Station Market, Gwangju: the middle 78 m of the open market lane, with small
// old shops on both sides on their mapped plots. +X runs along the lane to the north-east.
// Published: an open lane of about 170 m, shops mostly over 40 years old that kept their own
// signs, opening years set in the paving, and a large clock at the main entrance.
// A published night photo shows open yellow letters on thin rails between poles, many bulb strings,
// striped shutters, awnings and small plaques in the paving. Fronts, storeys, trades, years,
// colours and the place of the clock are estimates.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1913, [.74, .58, .36]), id = 'gwangju-songjeong-market', G = 1.6;
const steel = 0x858b8c, dark = 0x3a3d3f, cream = 0xf0e8d2, wood = 0x7a5a3e, glass = 0x465c65;
// Ground every 9 m along the lane from x = -45: behind and before the north-west row, middle, both sides of the other row.
const ZS = [-13, -5, 0, 5, 14], DEM = [[1.24, 1.17, 1.03, .9, .7, .31, .07, .06, .07, .07, .07], [1.08, .93, .68, .37, .19, .02, 0, .03, .07, .07, .11], [.9, .67, .41, .15, .07, 0, -.03, .07, .07, .12, .17], [.61, .35, .06, -.06, .1, .08, .08, .17, .13, .14, -.01], [.13, -.36, -.61, -.47, -.16, .02, .14, .22, -.01, -.22, -.47]];
const ground = (x, z) => { const u = Math.min(9.999, Math.max(0, (x + 45) / 9)), i = Math.floor(u), a = u - i; let j = 0; while (j < 3 && z > ZS[j + 1]) j++; const c = Math.min(1, Math.max(0, (z - ZS[j]) / (ZS[j + 1] - ZS[j]))), r = k => DEM[k][i] * (1 - a) + DEM[k][i + 1] * a; return G + r(j) * (1 - c) + r(j + 1) * c; };
const coll = [], solid = (x0, x1, z0, z1, h) => coll.push([x0, x1, z0, z1, h - G].map(v => +v.toFixed(2)));

// Digits as strokes in a unit box, so a year can stand beside Korean letters.
const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEG = { a: [0, 1, 1, 1], b: [1, 1, 1, .5], c: [1, .5, 1, 0], d: [0, 0, 1, 0], e: [0, .5, 0, 0], f: [0, 1, 0, .5], g: [0, .5, 1, .5] };
function digits(f, text, u, y, size, d, hex, bucket = 0, wide = .5) {
  const t = size * .07, w = size * wide, adv = w + size * .26; let x = u - (adv * text.length - size * .26) / 2;
  for (const c of text) { for (const s of DIG[c]) { const [p, q, r, v] = SEG[s], o = c === '1' ? -w / 2 : 0; panel(b, f, x + o + p * w - t, x + o + r * w + t, y + Math.min(q, v) * size - t, y + Math.max(q, v) * size + t, d, hex, bucket); } x += adv; }
}
const lump = (f, u, d, y0, y1, r0, r1, hex, sides = 5, k = 0) => { const p = f(u, 0, d); addPolyFrustum(b, { cx: p[0], cz: p[2], y0, y1, r0, r1, sides, hex, bucket: k }); };
function sash(f, u, y, w, h, lit) { panel(b, f, u - w / 2 - .07, u + w / 2 + .07, y - .07, y + h + .07, .02, 0xb7b6ae); for (const s of [0, 1]) panel(b, f, u - w / 2 + s * w / 2 + .03, u + (s - 1) * w / 2 + w / 2 - .03 - (s ? 0 : 0), y, y + h, .035, lit ? 0xa38f66 : jitter(b, glass, .15), lit ? GLOW : 0); bar(b, f, u - w / 2 - .12, u + w / 2 + .12, y - .17, y - .07, 0, .13, 0x9a958a); }

// What stands before a shop, between its front and the lane (1 m deep).
const goods = {
  soup(f, m, w, g) { bar(b, f, m - 1.05, m + 1.05, g - .3, g + .68, .1, .95, 0x8f8b84); for (const s of BOTH) { lump(f, m + s * .5, .52, g + .66, g + .96, .3, .4, 0x2f3234, 10); lump(f, m + s * .5, .52, g + .96, g + .98, .35, .35, 0xb7a98c, 10); } },
  fish(f, m, w, g) { bar(b, f, m - w / 2, m + w / 2, g - .3, g + .6, .1, .95, 0x7d8d92); addQuad(b, f(m - w / 2, g + .64, .93), f(m + w / 2, g + .64, .93), f(m + w / 2, g + .88, .12), f(m - w / 2, g + .88, .12), 0xb4c1c4); for (let k = 0; k < 7; k++) { const u = m - w / 2 + (k + .5) * w / 7; addQuad(b, f(u - .05, g + .7, .85), f(u + .05, g + .7, .85), f(u + .09, g + .86, .3), f(u - .09, g + .86, .3), jitter(b, k % 3 ? 0xa58a5f : 0x6f7f86, .12)); } addStrut(b, f(m - w / 2, g + 2.25, .25), f(m + w / 2, g + 2.25, .25), .02, steel); for (let k = 0; k < 6; k++) { const u = m - w / 2 + (k + .5) * w / 6; addQuad(b, f(u - .09, g + 1.65, .25), f(u + .09, g + 1.65, .25), f(u + .05, g + 2.24, .25), f(u - .05, g + 2.24, .25), jitter(b, 0xa38b62, .14)); } },
  bread(f, m, w, g) { bar(b, f, m - w / 2, m + w / 2, g - .3, g + .85, .05, .75, wood); for (let k = 0; k < 8; k++) lump(f, m - w / 2 + (k + .5) * w / 8, .28 + (k % 2) * .26, g + .85, g + 1.02, .17, .1, jitter(b, 0xb07a40, .14)); bar(b, f, m - w / 2, m + w / 2, g + 1.3, g + 1.35, .1, .5, wood); },
  greens(f, m, w, g) { for (const [y, d0, d1] of [[.35, .5, 1], [.62, .05, .5]]) { bar(b, f, m - w / 2, m + w / 2, g - .3, g + y, d0, d1, 0x86704f); for (let k = 0; k < 6; k++) lump(f, m - w / 2 + (k + .5) * w / 6, (d0 + d1) / 2, g + y, g + y + .25, w / 14, w / 30, jitter(b, [0x7f9455, 0x923b2c, 0xb89a55, 0xb8722d, 0xb8b496][(k + (y > .5 ? 2 : 0)) % 5], .12)); } },
  sacks(f, m, w, g) { for (let k = 0; k < 6; k++) { const u = m - w / 2 + (k + .5) * w / 6, d = .35 + (k % 2) * .3; lump(f, u, d, g, g + .5, .24, .28, jitter(b, 0xb5a98b, .08), 7); lump(f, u, d, g + .5, g + .62, .24, .06, jitter(b, [0x8b3a28, 0xc2b27e, 0x6d5136][k % 3], .1), 7); } },
  cloth(f, m, w, g) { const n = 11; addStrut(b, f(m - w / 2, g + 1.55, .5), f(m + w / 2, g + 1.55, .5), .025, steel); for (const s of BOTH) addStrut(b, f(m + s * w / 2, g, .5), f(m + s * w / 2, g + 1.55, .5), .025, steel); for (let k = 0; k < n; k++) { const u = m - w / 2 + (k + .1) * w / n; addQuad(b, f(u, g + .45 + b.rng() * .25, .72), f(u + w / n * .8, g + .5, .72), f(u + w / n * .8, g + 1.48, .56), f(u, g + 1.48, .56), jitter(b, [0x3c4350, 0x7a3a34, 0x74505a, 0x8a7f6c, 0x40565e][k % 5], .15)); } },
  plants(f, m, w, g) { for (let k = 0; k < 4; k++) { const u = m - w / 2 + (k + .5) * w / 4; lump(f, u, .4, g, g + .36, .17, .24, 0x7f5a47, 7); lump(f, u, .4, g + .34, g + .95, .3, .08, jitter(b, 0x4f6b41, .15), 7); } },
};

// name, goods, sign colour, sign style (0 lit box, 1 painted board, 2 hanging cloth), opening year
const T = { soup: ['국밥', 0x3f3a33], fish: ['건어물', 0x3e5f74], bread: ['식빵', 0x6b4a34], greens: ['과일', 0x4f6b45], sacks: ['방앗간', 0x7d5a35], cloth: ['의상실', 0x74455a], plants: ['꽃집', 0x486656] };
const SHOPS = [
  // side, x0, x1, depth, storeys, wall kind, wall colour, roof, goods, sign style, year
  [-1, -39, -31, 6, 1, 'plaster', 0xb3aa97, 'blue', 'greens', 1, '1964'], [-1, -31, -22.8, 6, 1, 'brick', 0x86503c, 'blue', 'sacks', 0, '1958'],
  [-1, -19.4, -14, 7.4, 2, 'tile', 0xa9aea6, 'flat', 'soup', 0, '1969'], [-1, -14, -9, 7.4, 2, 'plaster', 0x7d938c, 'green', 'cloth', 1, '1972'], [-1, -7.8, -1.5, 6.7, 2, 'brick', 0x7f4b3a, 'green', 'bread', 1, '1975'],
  [-1, -.3, 5.4, 8, 2, 'wood', 0x8a6a4b, 'flat', 'fish', 1, '1961'], [-1, 5.4, 11, 8, 2, 'plaster', 0xbab09b, 'flat', 'greens', 0, '1980'], [-1, 12.3, 20.2, 6.9, 2, 'tile', 0x9ea5a5, 'green', 'soup', 1, '1955'],
  [-1, 21.3, 29.3, 6.5, 1, 'brick', 0x8a5a45, 'green', 'sacks', 1, '1948'], [-1, 30, 38, 8, 2, 'plaster', 0xa69c89, 'green', 'plants', 0, '1983'],
  [1, -39.5, -32, 11, 1, 'wood', 0x7a5c42, 'blue', 'bread', 1, '1967'], [1, -25.8, -18.4, 12, 2, 'tile', 0xa7a79f, 'flat', 'fish', 0, '1959'],
  [1, -13.8, -7.5, 8, 2, 'brick', 0x84503f, 'tin', 'cloth', 0, '1970'], [1, -7.5, -1, 8, 1, 'plaster', 0x9aa79a, 'tin', 'soup', 1, '1951'], [1, -.3, 7, 11, 2, 'plaster', 0xb5a58d, 'green', 'sacks', 0, '1978'],
  [1, 10.4, 17, 10, 2, 'wood', 0x85674b, 'green', 'greens', 1, '1963'], [1, 21.5, 28, 11, 2, 'tile', 0xa0a69e, 'tin', 'bread', 0, '1974'], [1, 30.5, 39, 6, 1, 'brick', 0x7c4c3c, 'tin', 'fish', 1, '1960'],
];
SHOPS.forEach(([side, x0, x1, dep, st, kind, hex, roof, what, style, year], i) => {
  const w = x1 - x0, m = w / 2, Z = side < 0 ? -4.9 : 4.7, f = (u, y, d = 0) => side < 0 ? [x0 + u, y, Z + d] : [x1 - u, y, Z - d], gz = side < 0 ? -4.4 : 4.2;
  const g = Math.max(ground(x0 + .5, gz), ground(x1 - .5, gz)) + .06, HD = g + 2.75, top = g + (st === 2 ? 6.2 + (i % 3) * .3 : 4.1 + (i % 2) * .25), zb = side < 0 ? Z - dep : Z + dep, R = 1.3, [name, sg] = T[what];
  const back = (u, y, d = 0) => side < 0 ? [x1 - u, y, zb - d] : [x0 + u, y, zb + d], sideF = k => (u, y, d = 0) => (k ? side < 0 : side > 0) ? [x1 + d, y, Math.max(Z, zb) - u] : [x0 - d, y, Math.min(Z, zb) + u];
  solid(x0, x1, Math.min(Z, zb), Math.max(Z, zb), top + .3);
  // Shell: sides, back, upper front, open ground floor with a lit back wall.
  for (const k of [0, 1]) panel(b, sideF(k), 0, dep, 0, top, 0, shade(hex, .86)); panel(b, back, 0, w, 0, top, 0, 0x9b958a);
  panel(b, back, 1, 1.95, g - .2, g + 2, .03, 0x59656a); panel(b, back, m + .4, m + 1.7, g + 1.1, g + 2, .03, glass); bar(b, back, m - 1.4, m - .6, g + 2.4, g + 2.95, 0, .35, 0xb1b1aa); if (st === 2) for (const u of [w * .28, w * .72]) sash(back, u, g + 4.1, 1.4, 1, 0);
  panel(b, f, 0, w, 0, g, 0, 0x77726a); panel(b, f, 0, w, HD, top, 0, hex); for (const u of [0, w - .3]) bar(b, f, u, u + .3, g - .2, HD, -.3, .04, shade(hex, .95));
  panel(b, f, .3, w - .3, g, HD, -R, 0xb09f80, i % 3 ? GLOW : 0); addQuad(b, f(.3, g, 0), f(w - .3, g, 0), f(w - .3, g, -R), f(.3, g, -R), 0x6d6862); addQuad(b, f(.3, HD, -R), f(w - .3, HD, -R), f(w - .3, HD, 0), f(.3, HD, 0), 0x8f8878); panel(b, (y, h, d) => f(.3 + d, h, -y), 0, R, g, HD, 0, 0x8f8471); panel(b, (y, h, d) => f(w - .3 - d, h, -R + y), 0, R, g, HD, 0, 0x8f8471);
  for (const y of [.9, 1.5, 2.05]) { panel(b, f, .5, w * .62, g + y - .02, g + y + .05, -R + .26, wood); for (let k = 0; k < 4; k++) { const u = .6 + k * (w * .62 - .6) / 4; panel(b, f, u, u + (w * .62 - .6) / 5, g + y + .05, g + y + .22 + b.rng() * .2, -R + .25, jitter(b, [0xa8543a, 0xc9b98f, 0x5e7a55, 0xb98439, 0x5e7488][(k + i) % 5], .15)); } }
  // Half of the front has glazed doors in a timber or steel frame.
  if (i % 5 === 2) { panel(b, f, w * .6, w - .3, g, HD, -.06, 0x868c8c); for (let y = .2; y < 2.6; y += .3) panel(b, f, w * .6, w - .3, g + y, g + y + .04, -.05, 0x666c6d); [0x35609a, 0xb8932f, 0xa33f33].forEach((c, k) => panel(b, f, w * .6, w - .3, g + 1.25 + k * .11, g + 1.33 + k * .11, -.045, c)); } else { const u0 = w * .6, u1 = w - .3, c = kind === 'wood' || kind === 'brick' ? 0x5e4a36 : 0x8b9192, n = 3; for (let k = 0; k < n; k++) { const a = u0 + k * (u1 - u0) / n, e = a + (u1 - u0) / n; panel(b, f, a, e, g, g + .5, -.1, shade(c, .85)); panel(b, f, a + .05, e - .05, g + .5, g + 2.2, -.1, k === 1 ? 0x9a8558 : 0x5d6e70, k === 1 ? GLOW : 0); panel(b, f, a - .04, a + .04, g, HD, -.05, c); } panel(b, f, u0, u1, g + 2.2, g + 2.32, -.045, c); panel(b, f, u0, u1, g + 2.32, HD, -.08, 0x6a5540); }
  // Wall skin.
  const y0 = HD + .75; if (kind === 'brick') for (let y = y0, r = 0; y < top - .2; y += .42, r++) for (let k = 0; k < 4; k++) { const u = (k + (r % 2) * .5) * w / 4 + .1; panel(b, f, u, Math.min(w, u + w / 9), y, y + .13, .012, jitter(b, hex, .2)); }
  if (kind === 'wood') for (let k = 0; k <= 9; k++) panel(b, f, k * (w - .08) / 9, k * (w - .08) / 9 + .08, y0, top, .03, shade(hex, .8));
  if (kind === 'tile') for (let y = y0; y < top; y += .45) panel(b, f, 0, w, y, y + .03, .012, shade(hex, .75));
  if (kind === 'plaster') bar(b, f, 0, w, y0 + .12, y0 + .26, 0, .08, shade(hex, 1.15));
  if (st === 2) for (const u of [w * .27, w * .73]) sash(f, u, g + 4.15, w * .3, 1.2, (i + (u > m)) % 4 === 0);
  // Roof.
  const Q = (u, y, v) => { const p = f(u, y, 0); return [p[0], y, Z + (zb - Z) * v]; }, up = (q, h) => addQuad(b, ...(side < 0 ? q : q), h);
  if (roof === 'tin' || roof === 'blue') { const c = roof === 'blue' ? [0x7395b8, 0x6b8fb6, 0x8fa9bf][i % 3] : [0x54595b, 0x6f7678, 0x5b5650][i % 3], H = 1.15, e = .25; for (let k = 0; k < 4; k++) { const u = -.1 + k * (w + .2) / 4, r = u + (w + .2) / 4; up([Q(u, top - .05, -e / dep), Q(r, top - .05, -e / dep), Q(r, top + H, .5), Q(u, top + H, .5)], jitter(b, c, .08)); up([Q(u, top + H, .5), Q(r, top + H, .5), Q(r, top - .05, 1 + e / dep), Q(u, top - .05, 1 + e / dep)], jitter(b, c, .08)); }
    addTri(b, Q(0, top, 1), Q(0, top, 0), Q(0, top + H, .5), shade(hex, .86)); addTri(b, Q(w, top, 0), Q(w, top, 1), Q(w, top + H, .5), shade(hex, .86)); }
  else { const c = roof === 'green' ? [0x44795a, 0x5a8a5c, 0x3f7f63][i % 3] : 0x85827a; up([Q(0, top, 0), Q(w, top, 0), Q(w, top, 1), Q(0, top, 1)], c); const zz = [Math.min(Z, zb), Math.max(Z, zb)], P = shade(hex, 1.05); addBox(b, x0, x1, top - .02, top + .42, side < 0 ? zz[1] - .15 : zz[0] - .05, side < 0 ? zz[1] + .05 : zz[0] + .15, P); addBox(b, x0, x1, top - .02, top + .42, side < 0 ? zz[0] : zz[1] - .15, side < 0 ? zz[0] + .15 : zz[1], P); addBox(b, x0, x0 + .15, top - .02, top + .42, zz[0], zz[1], P); addBox(b, x1 - .15, x1, top - .02, top + .42, zz[0], zz[1], P);
    const p = Q(w * .3, 0, .65); if (i % 2) addPolyFrustum(b, { cx: p[0], cz: p[2], y0: top, y1: top + 1.3, r0: .65, r1: .6, sides: 9, hex: [0x57718a, 0xa08a52][i % 4 >> 1] }); else addBox(b, p[0] - .9, p[0] + .9, top, top + 1.5, p[2] - .9, p[2] + .9, 0xa39d92); }
  // Sign, awning, projecting box, goods.
  const ink = style === 1 && kind !== 'wood' ? 0x3a342c : cream, sh = style === 1 && kind !== 'wood' ? 0xc6b896 : sg;
  bar(b, f, .15, w - .15, HD + .02, HD + .72, .02, .18, sh, style ? 0 : GLOW); signText(b, f, name, m - .7, HD + .13, .48, { d: .195, hex: ink, bucket: style ? 0 : GLOW, gap: .35 }); if (i % 3 === 0) digits(f, year, w - 1.15, HD + .24, .26, .195, ink, style ? 0 : GLOW);
  if (i % 3 !== 1) { const c = [0x5e4538, 0x3f6458, 0x465b75][i % 3], n = 6; for (let k = 0; k < n; k++) { const a = .2 + k * (w - .4) / n, e = a + (w - .4) / n, h = k % 2 && i % 2 ? 0xb9b19c : c; addQuad(b, f(a, HD - .5, 1.15), f(e, HD - .5, 1.15), f(e, HD - .02, .05), f(a, HD - .02, .05), h); panel(b, f, a, e, HD - .68, HD - .5, 1.15, shade(h, .85)); } addQuad(b, f(.2, HD - .04, .05), f(w - .2, HD - .04, .05), f(w - .2, HD - .52, 1.15), f(.2, HD - .52, 1.15), shade(c, .6)); }
  { const u = i % 2 ? w - .35 : .35, y = HD + .95; bar(b, f, u - .05, u + .05, y, y + .8, .1, .75, sg); const s = k => (v, h, d) => f(u + (k ? .06 + d : -.06 - d), h, k ? .75 - v : .1 + v); for (const k of [0, 1]) panel(b, s(k), .05, .6, y + .06, y + .74, 0, shade(sg, 1.5), GLOW); }
  const gw = w * .5; goods[what](f, .35 + gw / 2, gw - .3, g); { const p = [f(.3, 0, 0), f(.3 + gw, 0, 1)]; solid(Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0]), Math.min(p[0][2], p[1][2]), Math.max(p[0][2], p[1][2]), g + .9); }
  // Opening year in the paving before the door.
  { const p = f(w * .78, 0, .62), y = ground(p[0], p[2]) + .07; addBox(b, p[0] - .55, p[0] + .55, y - .3, y, p[2] - .3, p[2] + .3, 0x6f6a62); digits((u, v, d) => side < 0 ? [p[0] + u, y + d, p[2] + .14 - v] : [p[0] - u, y + d, p[2] - .14 + v], year, 0, 0, .28, .012, 0xc8b27a); }
});
// Bulb strings zigzag across the lane, as in the photo.
for (let k = 0; k < 13; k++) { const x = -36 + k * 6, y = G + 5.2 + (k % 3) * .15, n = 5, P = t => [x + (k % 2 ? 1 : -1) * (t - .5) * 4, y - Math.sin(Math.PI * t) * .8, -4.7 + 9.2 * t]; for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), lo = v => [v[0], v[1] - .035, v[2]]; addQuad(b, lo(p), lo(q), q, p, dark); if (i) addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1] - .26, y1: p[1] - .04, r0: .1, r1: .05, sides: 4, hex: 0xffe2a6, bucket: GLOW, capBot: true }); } }
// Open yellow letters on two thin rails between utility poles at both mouths; a large clock beside the south-west one.
for (const s of BOTH) {
  const x = s * 40.4, g = ground(x, 0), f = (u, y, d = 0) => [x + s * d, g + y, -s * u];
  for (const z of [-4.5, 4.3]) { addPolyFrustum(b, { cx: x, cz: z, y0: g - .9, y1: g + 7.4, r0: .15, r1: .1, sides: 7, hex: 0x8b8f8e }); solid(x - .2, x + .2, z - .2, z + .2, g + 7.4); }
  for (const y of [4.95, 6.02]) addStrut(b, [x, g + y, -4.5], [x, g + y, 4.3], .035, 0x5d6264);
  { signText(b, f, '송정역시장', 0, 5.02, .98, { d: .05, hex: 0xe6d24e, bucket: GLOW, gap: .22, w: .15 }); digits(f, '1913', 0, 6.12, .62, .05, 0xe6d24e, GLOW, .5); }
}
{ const x = -42.2, z = -4.6, g = ground(x, z); addBox(b, x - .35, x + .35, 0, g + .5, z - .35, z + .35, 0x77726a); addBox(b, x - .16, x + .16, g + .5, g + 3.6, z - .16, z + .16, dark); solid(x - .4, x + .4, z - .4, z + .4, g + 5.6);
  for (const s of BOTH) { const P = (r, k, d = 0) => [x + s * (.2 + d), g + 4.6 + Math.sin(k) * r, z - s * Math.cos(k) * r], n = 20; for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n, c = 2 * Math.PI * (k + 1) / n; addTri(b, P(0, 0, .01), P(.86, a, .01), P(.86, c, .01), 0xd9d2bf, GLOW); addQuad(b, P(.84, a, .03), P(1.05, a, .03), P(1.05, c, .03), P(.84, c, .03), 0x3d3631); if (s > 0) addQuad(b, P(1.05, a, .03), [x - .23, ...P(1.05, a).slice(1)], [x - .23, ...P(1.05, c).slice(1)], P(1.05, c, .03), 0x3d3631); }
    for (let k = 0; k < 12; k++) { const a = Math.PI * k / 6, w = .035; addQuad(b, P(.66, a - w, .03), P(.8, a - w, .03), P(.8, a + w, .03), P(.66, a + w, .03), dark); } for (const [a, l, w] of [[2.5, .45, .1], [.62, .68, .06]]) addTri(b, P(.05, a - 1.57, .04), P(l, a, .04), P(.05, a + 1.57, .04), dark); } }
if (process.env.COLL) (await import('node:fs')).writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .002, fine: 1, indoors: 12 });
