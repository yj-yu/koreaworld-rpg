// Lower station of the Duryunsan cable car, 88-45 Daeheungsa-gil, Haenam: a 1.6 km
// reversible line with 50-person cabins to Gogyebong. The plan is the mapped 662 m2
// outline, and an aerial view gives the roofs: three volumes of one height, a plain
// white roof over the west block, a white roof with a brown framed deck and a plant
// room over the hall, green glazed walls and a glazed prow whose corner points at
// the summit (-Z). The roofs look 6 to 7 m off in that view because it was taken at
// a slant; the feet of the walls stand on the mapped outline. Storeys, openings of
// the boarding bay, berths, stone and the cabin are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2003), id = 'cablecar-haenam-duryunsan';
const F = 1.75, F2 = 5.6, LT = 12.4, HT = 12.9;               // floor, boarding deck, tops of block and hall
const STONE = 0xa1988a, BASE = 0x79746b, WHITE = 0xc0c3c1, STEEL = 0x8b9398, DARK = 0x384147, BLUE = 0x2f5878, GLASS = 0x44626f, GREEN = 0x3c6457, PALE = 0x7d9489, ROOF = 0xc6c9ca;
const green = (g, u0, u1, y0, y1, cols, rows, lit = .25) => curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass: GREEN, frame: PALE, lit, d: .02, bar: .07, depth: .1 });
const rim = (g, y, h = .5) => { bar(b, g, -.05, g.l + .05, y - h, y, 0, .16, ROOF); addQuad(b, g(g.l, y - .3, -.25), g(0, y - .3, -.25), g(0, y, -.25), g(g.l, y, -.25), shade(ROOF, .75)); addQuad(b, g(0, y, 0), g(g.l, y, 0), g(g.l, y, -.25), g(0, y, -.25), ROOF); };
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const ring = p => p.map((v, i) => edge(v, p[(i + 1) % p.length]));
function cover(p, y, hex, down) { const v = p.map(q => new Vector2(q[0], q[1])); for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) { const t = [i, j, k].map(m => [p[m][0], y, p[m][1]]); const n = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]); addTri(b, ...((n > 0) !== !!down ? t : t.reverse()), hex); } }
function clad(g, u0, u1, y0, y1, hex, { w = 1.2, h = .6, d = 0, vary = .06 } = {}) {
  panel(b, g, u0, u1, y0, y1, d, shade(hex, .55)); const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .012, u0 + (i + 1) * a - .012, y0 + j * c + .012, y0 + (j + 1) * c - .012, d + .012, jitter(b, hex, vary));
}
const glaze = (g, u0, u1, y0, y1, cols, rows, lit = .45, d = .03) => { curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass: GLASS, frame: DARK, lit, d, bar: .06, depth: .12 }); bar(b, g, u0 - .08, u1 + .08, y0 - .12, y0 - .02, .02, .2, WHITE); };

// Plans, clockwise from above starting at the front left.
const BLOCK = [[-16.4, 8], [-3.5, 8], [-3.5, -11.6], [-15.5, -11.6]];
const HALL = [[-3.5, 9.6], [12.7, 9.6], [12.7, -8.6], [4.7, -15.2], [-2.7, -15.2], [-3.5, -11.6]];
const WING = [[12.7, 9.6], [18.3, 9.6], [18.6, 1.8], [12.7, 1.4]];
const inset = (p, d) => { const c = p.reduce((a, v) => [a[0] + v[0] / p.length, a[1] + v[1] / p.length], [0, 0]); return p.map(v => [v[0] + Math.sign(c[0] - v[0]) * d, v[1] + Math.sign(c[1] - v[1]) * d]); };
const solid = (p, y0, y1, hex) => { for (const g of ring(p)) panel(b, g, 0, g.l, y0, y1, 0, hex); cover(p, y1, hex); };

// Buried base: the ground drops about four metres to the front right.
for (const [p, skip] of [[BLOCK, [1]], [HALL, [5]], [WING, [3]]]) ring(p).forEach((g, i) => { if (!skip.includes(i)) clad(g, 0, g.l, -3, F, BASE, { w: 1.6, h: .8, d: .06, vary: .09 }); });

// West block: stone slabs, a tall lobby window and two strips of offices under a
// plain white metal roof.
solid(inset(BLOCK, .1), F, LT - .5, shade(STONE, .5)); { const [f, , k, l] = ring(BLOCK), S = { w: 2.1, h: 1.05 };
  clad(f, 0, 1.6, F, LT, STONE, S); clad(f, 10.9, f.l, F, LT, STONE, S); clad(f, 1.6, 10.9, 8.1, 9.1, STONE, S); clad(f, 1.6, 10.9, 11.4, LT, STONE, S);
  for (const y of [5.75, 9.2]) glaze(f, 1.7, 10.8, y, y + 2.2, 8, 1, .5, -.02); curtainWall(b, f, 1.7, 10.8, F + .05, 4.6, { cols: 8, rows: 1, glass: GLASS, frame: DARK, lit: .75, d: -.02, bar: .07, depth: .12 }); clad(f, 1.6, 10.9, 4.65, 5.6, WHITE, { w: 2.3, h: 1 });
  for (let i = 0; i < 2; i++) { const u = 5.1 + i * 1.15; panel(b, f, u + .05, u + 1.1, F + .06, F + 2.35, .14, 0x748b94, GLOW); bar(b, f, u + (i ? .15 : .95), u + (i ? .2 : 1), F + .9, F + 1.6, .14, .22, 0xb9bcb8); } bar(b, f, 5, 7.5, F + 2.35, F + 2.5, .02, .2, DARK);
  clad(l, 0, l.l, F, LT, STONE, S); clad(k, 0, k.l, F, LT, STONE, S);
  for (const u of [2.4, 7.6, 12.8]) for (const y of [2.8, 6.4, 9.6]) glaze(l, u, u + 3.4, y, y + 1.6, 3, 1, .35); for (const u of [1.5, 7]) for (const y of [6.4, 9.6]) glaze(k, u, u + 3, y, y + 1.5, 3, 1, .3);
  bar(b, k, 5.2, 6.3, F, F + 2.2, .02, .1, DARK); panel(b, k, 5.3, 6.2, F + .04, F + 2.1, .11, 0x6c7477);
  for (const g of [f, k, l]) bar(b, g, -.25, g.l + .25, LT - .1, LT + .2, 0, .28, shade(ROOF, .9));
  const o = [[-16.7, 8.3], [-3.5, 8.3], [-3.5, -11.9], [-15.8, -11.9]], n = 8, m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, LT + .22 + t * 0, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < n; i++) { const [a, c, d, e] = [m(o[0], o[1], i / n), m(o[0], o[1], (i + 1) / n), m(o[3], o[2], (i + 1) / n), m(o[3], o[2], i / n)]; addQuad(b, a, c, d, e, jitter(b, ROOF, .02)); if (i) addStrut(b, a, e, .035, shade(ROOF, .8)); }
  bar(b, l, 15.4, 15.9, F, LT, .03, .3, STEEL); }

// East tower of the front: green glass in three storeys with a white roof.
solid(inset(WING, .1), F, LT - .3, shade(PALE, .5)); { const [f, r, k] = ring(WING);
  for (const g of [f, r, k]) { const n = g === r ? 6 : 5; panel(b, g, 0, g.l, F, F + .5, .01, WHITE); for (const [y0, y1] of [[F + .5, 4.9], [5.5, 8.5], [9.1, LT - .5]]) { green(g, .3, g.l - .3, y0, y1, n, 2, .35); panel(b, g, 0, g.l, y1, y1 + .6, .01, PALE); } for (const u of [0, g.l - .3]) bar(b, g, u, u + .3, F, LT - .4, 0, .16, WHITE); rim(g, LT); }
  bar(b, f, .7, 4.9, 4.95, 5.6, .02, .16, BLUE); signText(b, f, '전망 쉼터', 2.8, 5.07, .4, { d: .17, hex: 0xe6e4da, bucket: GLOW, gap: .25 }); cover(WING, LT - .28, ROOF); }

// Hall: glazed front with the name, green glass on the free sides.
const top = () => HT - .5;
{ const [f, r, d, kb, m] = ring(HALL);
  panel(b, f, 0, f.l, F, F2, -.12, 0x4e4b46); curtainWall(b, f, .5, 15.7, F + .05, F2 - .35, { cols: 12, rows: 1, glass: GLASS, frame: DARK, lit: .7, d: -.08, bar: .07, depth: .13 }); bar(b, f, 0, f.l, F2 - .3, F2 + .25, -.1, .14, WHITE);
  green(f, 0, f.l, F2 + .25, 7.4, 14, 1, .5); panel(b, f, 0, f.l, 7.4, 9.1, 0, WHITE); green(f, 0, f.l, 9.1, HT - .5, 14, 2, .45); for (const y of [7.4, 9.1]) bar(b, f, 0, f.l, y - .05, y + .05, 0, .14, DARK);
  signText(b, f, '두륜산 케이블카', f.l / 2, 7.68, 1.12, { d: .05, hex: 0x24506f, bucket: GLOW, w: .13, gap: .2 }); for (const u of [0, f.l - .35]) bar(b, f, u, u + .35, F, HT - .5, 0, .24, WHITE);
  // East side behind the tower, then the two faces of the prow: glass below the deck and above the berths.
  green(r, 8.2, r.l, F + .4, F2 - .3, 7, 2); panel(b, r, 8.1, r.l, F, F + .4, .01, WHITE); green(r, 8.2, 14.6, F2 + .1, HT - .5, 5, 4); panel(b, r, 0, 8.2, LT - .4, HT - .3, 0, PALE);
  for (const [g, n] of [[d, 7], [kb, 5], [m, 3]]) { panel(b, g, 0, g.l, F, F + .4, .01, WHITE); green(g, 0, g.l, F + .4, F2 - .3, n, 2); } green(m, 0, m.l, F2 + .1, HT - .5, 3, 4);
  green(d, 0, 3.4, F2 + .1, HT - .5, 2, 4); green(r, 14.6, r.l, F2 + .1, HT - .5, 3, 4);
  bar(b, kb, 1, 3.4, F + .1, 4.4, .1, .16, DARK); for (let i = 0; i < 9; i++) panel(b, kb, 1.1, 3.3, F + .15 + i * .28, F + .4 + i * .28, .17 + (i % 2) * .01, 0x858d90);
  for (const g of [f, r, d, kb, m]) rim(g, HT, .7); const w = edge([-3.5, -11.6], [-3.5, 9.6]); panel(b, w, 0, w.l, LT, HT, 0, ROOF); { const g = edge([-3.5, 8], [-3.5, 9.6]); clad(g, 0, g.l, F, HT - .5, WHITE, { w: 1.6, h: 1.4 }); } }

// Boarding deck, inner end wall with doors, side piers.
const DECK = [[-3.4, -5], [12.6, -5], [12.6, -8.6], [4.7, -15.1], [-2.7, -15.1], [-3.4, -11.6]]; cover(DECK, F2, 0x8a8983);
ring(HALL).slice(2, 5).forEach(g => bar(b, g, 0, g.l, F2 - .3, F2 + .02, -.1, .16, STEEL));
const wz = -5.2; { const n = 10, w = 16 / n, f = wallFrame('back', -wz); for (let i = 0; i < n; i++) { const u = -12.6 + i * w; addQuad(b, f(u, F2, 0), f(u + w, F2, 0), f(u + w, top(-(u + w)), 0), f(u, top(-u), 0), 0xa6a49a); }
  for (const x of [-.1, 6.6]) { panel(b, f, -x - 1.1, -x + 1.1, F2 + .03, F2 + 2.4, .03, 0x7d929a, GLOW); bar(b, f, -x - 1.2, -x + 1.2, F2 + 2.4, F2 + 2.6, .02, .14, BLUE); bar(b, f, -x - .04, -x + .04, F2, F2 + 2.4, .03, .1, DARK); } }
for (const [x, z] of [[-2.9, -11.2], [-2.3, -14.8], [12.3, -8.3], [4.5, -14.8], [-3.1, -7.6]]) addPolyFrustum(b, { cx: x, cz: z, y0: F2, y1: top(Math.max(-3.4, x)) + .05, r0: .24, r1: .24, sides: 12, hex: WHITE, capTop: false });
 handrail(b, [[-3.3, F2, -5.4], [-3.3, F2, -11.6], [-2.6, F2, -15], [-1.9, F2, -15.1]], { step: 1.3, r: .026, hex: STEEL }); handrail(b, [[1.7, F2, -15.1], [4.6, F2, -15.1], [4.9, F2, -14.9]], { step: 1.3, r: .026, hex: STEEL });

// Flat roof: white sheet, the brown deck in its pale frame, a plant room, a grey lane
// along the west block and the lining of the boarding bay below.
{ const y = HT - .3; cover(HALL, y, ROOF); cover(DECK, HT - .5, 0xa9aaa4, true); addQuad(b, [-3.3, y + .02, 9.3], [-1.6, y + .02, 9.3], [-1.6, y + .02, -14.6], [-3.3, y + .02, -11.8], 0x777a7b);
  slab(-.1, 11.1, y, y + .35, -8.4, 1.4, ROOF); for (const [a, c] of [[-8, -3.6], [-3.3, 1]]) { const n = 9; for (let i = 0; i < n; i++) addQuad(b, [.3 + i * 10.4 / n, y + .37, c], [.3 + (i + 1) * 10.4 / n - .05, y + .37, c], [.3 + (i + 1) * 10.4 / n - .05, y + .37, a], [.3 + i * 10.4 / n, y + .37, a], jitter(b, 0x857a67, .07)); }
  addBox(b, 3.3, 8, y, y + 1.7, 3.6, 8, 0xc2b8a6); slab(3.1, 8.2, y + 1.7, y + 1.85, 3.4, 8.2, ROOF); bar(b, wallFrame('back', -3.6), -6, -5, y + .1, y + 1.6, .02, .06, DARK); for (const x of [9.8, 11.4]) { slab(x - .6, x + .6, y, y + .8, 5, 6.2, 0xa3a6a3); for (let i = 0; i < 3; i++) slab(x - .5, x + .5, y + .15 + i * .2, y + .22 + i * .2, 6.2, 6.23, DARK); } }

// Track-rope saddles, ropes and the docked fifty-person cabin.
const RY = 11.45, CX = 3.25, TR = 3.35, slope = .33, rope = z => z > -13 ? RY : RY + (-13 - z) * slope;
for (const z of [-7.2, -13.2]) slab(-3, z < -9 ? 6.4 : 11, RY + .4, RY + .8, z - .2, z + .2, DARK);
for (const s of BOTH) { const x = CX + s * TR; slab(x - .5, x + .5, RY + .06, RY + .42, -13.8, -6.8, STEEL);
  for (const e of BOTH) { addStrut(b, [x + e * .3, RY, -6.8], [x + e * .3, RY, -13], .036, 0x2b2e30); addStrut(b, [x + e * .3, RY, -13], [x + e * .3, rope(-31), -31], .036, 0x2b2e30); }
  addStrut(b, [x, RY - .35, -13], [x, rope(-31) - .35, -31], .024, 0x2b2e30); for (const e of BOTH) addBox(b, x + e * 1.52 - .08, x + e * 1.52 + .08, F2, F2 + .16, -11.4, -5.6, 0xb0893c); }
{ const x = CX - TR, z = -9.2, y = F2 + .12, S = 20, W = 1.32, D = 2.15, lay = [[0, .84, 0x24506f], [.18, .97, 0x24506f], [.55, 1, 0xc3c7c6], [1.02, 1, GLASS], [2.12, .97, 0xc3c7c6], [2.45, .9, 0xb0b5b5], [2.62, .7, 0]];
  const pt = (i, k, e = 0) => { const a = (i + .5) / S * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), r = 1 / (Math.abs(c) ** 5 + Math.abs(n) ** 5) ** .2 * lay[k][1]; return [x + c * r * (W + e), y + lay[k][0], z + n * r * (D + e)]; };
  for (let k = 0; k < 6; k++) for (let i = 0; i < S; i++) { const lit = k === 3 && i % 3 === 1; addQuad(b, pt(i + 1, k), pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), k === 3 ? lit ? 0x748b94 : jitter(b, GLASS, .15) : lay[k][2], lit ? GLOW : 0); if (k === 3 && i % 2) addStrut(b, pt(i, 3, .01), pt(i, 4, .01), .035, DARK); }
  for (const k of [3, 4]) for (let i = 0; i < S; i++) addStrut(b, pt(i, k, .01), pt(i + 1, k, .01), .03, DARK); slab(x - .9, x + .9, y + 2.55, y + 2.68, z - 1.45, z + 1.45, 0x9ea3a3); addBox(b, x - .8, x + .8, y - .1, y + .02, z - 1.6, z + 1.6, DARK);
  for (const s of BOTH) { addStrut(b, [x, y + 2.6, z + s * .85], [x, RY - .8, z], .085, STEEL); for (const e of BOTH) addStrut(b, [x + W + .03, y + .1, z + s * .5 + e * .02], [x + W + .03, y + 2.1, z + s * .5 + e * .02], .02, DARK); }
  slab(x - .22, x + .22, RY - .92, RY - .62, z - 1.9, z + 1.9, STEEL); for (const e of BOTH) for (let i = 0; i < 6; i++) { const w = z - 1.7 + i * .68; slab(x + e * .3 - .05, x + e * .3 + .05, RY - .02, RY + .24, w - .14, w + .14, DARK); addStrut(b, [x, RY - .68, w], [x + e * .3, RY + .1, w], .035, STEEL); } }

// Front terrace on the slope, entrance steps, canopy, queue rails and benches.
addBox(b, -16.4, 18.3, -3, F - .06, 9.55, 13.2, BASE); addBox(b, -16.4, -3.5, -3, F - .06, 7.95, 9.6, BASE); paving(b, -16.4, 18.3, 9.6, 13.2, F - .02, { size: 1.2, hex: 0x948f85 }); paving(b, -16.4, -3.5, 8.05, 9.6, F - .02, { size: 1.2, hex: 0x948f85, bed: false });
slab(-14.9, -4.8, 4.45, 4.72, 8, 11.6, WHITE); slab(-14.95, -4.75, 4.36, 4.8, 11.6, 11.7, BLUE); for (const x of [-14.3, -5.4]) addPolyFrustum(b, { cx: x, cz: 11, y0: F - .05, y1: 4.46, r0: .13, r1: .13, sides: 10, hex: STEEL, capTop: false }); for (let i = 0; i < 4; i++) slab(-13.5 + i * 2.3, -13.1 + i * 2.3, 4.41, 4.45, 10, 10.4, 0xe8dcc0, GLOW);
steps(b, { u: -9.8, w: 8.4, edge: 13.2, y0: .15, y1: F - .02, n: 9, base: -3, hex: 0x99948a });
handrail(b, [[-5.3, F, 13.05], [18.15, F, 13.05], [18.15, F, 9.8]], { step: 1.5, r: .026, hex: STEEL }); handrail(b, [[-16.25, F, 8.2], [-16.25, F, 13.05], [-14.3, F, 13.05]], { step: 1.5, r: .026, hex: STEEL });
{ const f = wallFrame('front', 13.2); clad(f, -5.4, 18.3, -3, F - .06, BASE, { w: 1.6, h: .8, d: .01, vary: .09 }); clad(f, -16.4, -14.2, -3, F - .06, BASE, { w: 1.6, h: .8, d: .01 }); }
for (const x of [0, 4.6, 9.2, 15]) { slab(x - 1, x + 1, F + .4, F + .48, 12.2, 12.65, 0x7d5a3c); for (const s of BOTH) addBox(b, x + s * .7 - .06, x + s * .7 + .06, F - .02, F + .4, 12.25, 12.6, DARK); }
for (const x of [-1, .8, 2.6]) handrail(b, [[x, F, 10], [x, F, 11.6]], { step: 1.6, rails: 2, r: .022, h: 1 });
await finishModel(b, id, { fine: .8 });
