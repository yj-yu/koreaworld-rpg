// Japanese style farm house (1927) and grain store (1930) at Wolho-ri, Hampyeong: a square two storey house of tarred weatherboards
// under a hipped roof, and a boarded store with a rusty sheet roof, ridge ventilator and a lean-to porch along the yard.
//   node scripts/regional-landmarks/heritage/works/hampyeong-wolho-ri-house.mjs
import { finishSite, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, groundGrid, range } from './parts-site.mjs';
import { brickStack } from './parts-masonry.mjs';
import { gableRoof, post, sheetRoof } from './parts-roofs.mjs';
import { strut } from './parts-steel.mjs';
import { leaf, sash, uprightBoards, weatherboards } from './parts-timber.mjs';

// The mapped outline of 11.6 x 8.5 m is the store with its porch. The yard (+z) lies to the south-east, the house on its left.
const id = 'hampyeong-wolho-ri-house', lat = 34.986494, lon = 126.580718, ry = .871, { PI, abs } = Math;
const k = new Kit({ seed: 79118, rough: .9, emissive: [.85, .68, .38] }), g = groundGrid(lat, lon, ry, [-24, 12, -14, 14], 4);
const POST = '#6e6153', FRAME = '#4a3e34', STONE = '#918b80', RUST = { hex: '#a8623c', worn: '#7d5a45', under: '#4d4034' };

// ---- store: 11.56 x 6.64 m, one storey -----------------------------------------------------------------------------------------------
const SX = 5.6, B = -4.05, F = 2.45, MID = (B + F) / 2, HALF = (F - B) / 2, SE = 3.75, SR = 6.0, fall = (SR - SE) / HALF;
k.box(-SX - .15, SX + .15, -3.5, .28, B - .15, F + .15, STONE);
const front = k.at(0, F), open = [-4.5, -.9, .28, 2.75], red = [1.5, 3.3, .28, 2.7];
uprightBoards(front, -SX, SX, .28, () => SE + .1, { holes: [open, red], width: .28 });
leaf(front.at(0, 0, 0), red[0], (red[0] + red[1]) / 2, red[2], red[3], '#a85a44'); leaf(front, (red[0] + red[1]) / 2 + .02, red[1], red[2], red[3], '#a85a44');
for (const [a, c, , t] of [open, red]) { for (const x of [a, c]) front.box(x - .09, x + .09, .28, t, -.05, .12, FRAME, { skip: 'nb' }); front.box(a - .2, c + .2, t, t + .2, -.05, .13, FRAME, { skip: 'n' }); }
{ // the open bay: dark interior with sacks and tools
  const [a, c, y, t] = open, D = -2.6; front.poly([[a, y, D], [c, y, D], [c, t, D], [a, t, D]], '#241f1a'); front.poly([[a, y + .01, 0], [c, y + .01, 0], [c, y + .01, D], [a, y + .01, D]], '#5b5146'); front.poly([[a, t, D], [c, t, D], [c, t, 0], [a, t, 0]], '#1b1713');
  for (const [x, s] of [[a, 1], [c, -1]]) { const w = [[x, y, 0], [x, y, D], [x, t, D], [x, t, 0]]; front.poly(s < 0 ? w.reverse() : w.reverse().reverse(), '#2d2720'); }
  range(5, i => front.cyl(a + .5 + i * .42, D + .5, y, y + .75 - (i % 2) * .2, .22, .15, 7, ['#b9ad93', '#a89a7c', '#8d8f8b'][i % 3], { cap: true })); front.box(c - 1.1, c - .3, y, y + .9, D + .3, D + 1.1, '#6d5a41');
}
uprightBoards(k.at(0, B, PI), -SX, SX, .28, () => SE + .1, { width: .34, strips: false });
for (const s of [1, -1]) { // gables: boards, a shuttered loft window, pale barge boards
  const q = k.at(s * SX, MID, s * PI / 2), hole = [-.6, .6, 2.3, 3.4]; uprightBoards(q, -HALF, HALF, .28, z => SR - abs(z) * fall - .1, { width: .3, holes: s < 0 ? [hole] : [] });
  if (s < 0) { sash(q, ...hole, { leaves: 2, grid: [2, 2], bar: '#6d6154' }); leaf(q, .7, 1.3, 2.25, 3.45, '#3f362e'); }
  q.box(-HALF, HALF, SE - .1, SE + .06, 0, .06, FRAME, { skip: 'nb' });
}
for (const [x, z] of [[-SX, F], [SX, F], [-SX, B], [SX, B]]) k.box(x - .1, x + .1, .28, SE, z - .1, z + .1, FRAME);
gableRoof(k, -SX - .55, SX + .55, { yr: SR + .08, ye: SE - .5 * fall + .08, zf: F + .5, zb: -B + .5, zr: MID, cap: '#8d5237', wave: .3, rows: 3, wear: .55, ...RUST });
for (const s of [1, -1]) for (const [z0, y0] of [[F + .5, SE - .5 * fall], [B - .5, SE - .5 * fall]]) k.beam([s * (SX + .5), SR, MID], [s * (SX + .5), y0, z0], .06, .22, '#b3a792', { ends: 'q' });
{ // ventilator on the ridge
  const x = -2.7; k.box(x - .75, x + .75, SR - .5, SR + .75, MID - .42, MID + .42, '#94503b'); range(3, i => k.box(x - .78, x + .78, SR + .2 + i * .16, SR + .26 + i * .16, MID - .46, MID + .46, '#6f3c2e', { skip: '' }));
  gableRoof(k.at(x, MID, 0), -1.0, 1.0, { yr: SR + 1.05, ye: SR + .74, zf: .72, zb: .72, wave: .3, rows: 1, ...RUST, cap: '#7b4432' });
}
// porch: five posts, a lean-to roof that starts below the upper wall
const PZ = 4.15, PY = 2.55, PT = 3.12;
sheetRoof(k, [[-SX - .5, PY, PZ + .35], [SX + .5, PY, PZ + .35], [SX + .5, PT, F + .02], [-SX - .5, PT, F + .02]], { wave: .3, rows: 2, wear: .6, ...RUST, hex: '#9a5a3a' });
for (const x of [-5.5, -2.9, .3, 2.9, 5.5]) { post(k, x, PZ, g(x, PZ) - .3, PY - .02, .085, POST, .05); k.box(x - .16, x + .16, g(x, PZ) - 1.5, g(x, PZ) + .14, PZ - .16, PZ + .16, STONE); k.beam([x, PY - .04, PZ + .25], [x, PT - .12, F], .09, .11, POST, { ends: 'both' }); }
k.beam([-SX - .4, PY - .1, PZ], [SX + .4, PY - .1, PZ], .13, .15, POST, { ends: 'both' }); k.box(-SX, SX, -2, .1, F, PZ + .15, '#a39b8d');
{ const a = .05, z = F + .32; for (const s of [-.24, .24]) strut(k, [a + s, .1, z + .55], [a + s, 2.75, z - .1], .07, '#8a7350'); range(7, i => k.box(a - .24, a + .24, .42 + i * .33, .47 + i * .33, z + .46 - i * .081, z + .52 - i * .081, '#8a7350', { skip: '' })); } // ladder
brickStack(k, 4.4, 3.2, .1, { nx: 4, ny: 4, nz: 2, tones: ['#8d8a83', '#9b978e', '#77736c'], size: [.38, .18, .18] });

// ---- house: 7.4 x 7.6 m, two storeys, 1927 ------------------------------------------------------------------------------------------------
const h = k.at(-14.4, -1.2, 0, .1), HX = 3.7, HZ = 3.8, G = .42, U = 3.35, T = 6.05;
h.box(-HX - .12, HX + .12, -3.6, G, -HZ - .12, HZ + .12, STONE);
const sides = [ // angle, half width, distance, openings of the two storeys
  { a: 0, w: HX, d: HZ, sashes: [[-3.2, .9, 1.35, 2.7, { leaves: 4, grid: [3, 4], lit: true }], [-2.9, -1.9, 3.95, 5.35, { leaves: 1, grid: [3, 5] }]], shut: [[-1.6, .2, 3.9, 5.4]], door: [1.9, 2.95] },
  { a: PI / 2, w: HZ, d: HX, sashes: [[-3.0, 1.2, 1.3, 2.65, { leaves: 4, grid: [3, 4], lit: true }], [-2.5, -1.0, 4.0, 5.35, { leaves: 2, grid: [2, 4] }], [1.2, 2.0, 4.0, 5.2, { leaves: 1, grid: [2, 4] }]], shut: [[2.0, 3.1, 1.3, 2.7]] },
  { a: PI, w: HX, d: HZ, sashes: [[-2.2, .4, 1.3, 2.6, { leaves: 2, grid: [3, 3] }], [-1.2, .6, 4.0, 5.2, { leaves: 2, grid: [2, 3] }]], shut: [] },
  { a: -PI / 2, w: HZ, d: HX, sashes: [[-1.6, 1.6, 4.0, 5.3, { leaves: 3, grid: [2, 4] }]], shut: [[-2.9, -1.2, 1.2, 2.7]] },
];
for (const { a, w, d, sashes, shut, door } of sides) {
  const q = h.at(0, 0, a).at(0, d), holes = [...sashes, ...shut].map(o => o.slice(0, 4)); if (door) holes.push([...door, G, 2.55]);
  weatherboards(q, -w, w, G, U - .1, { holes }); weatherboards(q, -w, w, U + .08, T, { holes }); q.box(-w, w, U - .12, U + .1, 0, .09, FRAME, { skip: 'n' });
  for (const [x0, x1, y0, y1, o] of sashes) sash(q, x0, x1, y0, y1, o);
  for (const [x0, x1, y0, y1] of shut) { q.box(x0 - .08, x1 + .08, y0 - .1, y0, 0, .16, FRAME, { skip: 'n' }); leaf(q, x0, x1, y0, y1, '#4b4037', { n: 6, z: .09 }); q.box(x0 - .08, x1 + .08, y1, y1 + .1, 0, .18, FRAME, { skip: 'n' }); }
  if (door) { const [x0, x1] = door; leaf(q, x0, x1, G, 2.5, '#6a4b3d', { n: 5 }); for (const x of [x0 - .06, x1 + .06]) q.box(x - .06, x + .06, G, 2.6, 0, .14, FRAME, { skip: 'nb' }); // door under a small tin canopy, stone step
    sheetRoof(q, [[x0 - 1.2, 2.72, .85], [x1 + .35, 2.72, .85], [x1 + .35, 3.0, .04], [x0 - 1.2, 3.0, .04]], { hex: '#8a8276', worn: '#6d5f50', wave: .3, rows: 1 }); q.box(x0 - .2, x1 + .3, -2, G - .16, .1, .95, '#a49d90'); }
}
for (const x of [-HX, HX]) for (const z of [-HZ, HZ]) h.box(x - .1, x + .1, G, T, z - .1, z + .1, FRAME);
{ // hipped roof of green sheet, red caps on hips and ridge, two pointed finials, boarded eaves
  const X = HX + .95, Z = HZ + .95, y = T - .08, R = T + 1.62, r = 1.0, o = { hex: '#4f8a68', worn: '#6f8f74', under: '#8d7355', wave: .3, rows: 1, wear: .2, thick: .1 }, C = '#a5402f';
  sheetRoof(h, [[-X, y, Z], [X, y, Z], [r, R, 0], [-r, R, 0]], o); sheetRoof(h, [[X, y, -Z], [-X, y, -Z], [-r, R, 0], [r, R, 0]], o);
  for (const s of [1, -1]) { sheetRoof(h, [[s * X, y, s * Z], [s * X, y, -s * Z], [s * r, R, 0], [s * r, R, 0]], o); for (const z of [-Z, Z]) strut(h, [s * X, y + .03, z], [s * r, R + .04, 0], .13, C); h.cyl(s * r, 0, R - .05, R + .3, .16, .12, 6, C); h.cyl(s * r, 0, R + .3, R + .72, .13, 0, 6, C); }
  h.beam([-r, R + .05, 0], [r, R + .05, 0], .2, .16, C, { ends: 'both' });
  for (const [a, w, d] of [[0, X, Z], [PI / 2, Z, X], [PI, X, Z], [-PI / 2, Z, X]]) h.at(0, 0, a).box(-w, w, y - .16, y - .02, d - .04, d + .02, '#a08763', { skip: 'n' });
}

// ---- cart shed between the two, block walls behind ---------------------------------------------------------------------------------------------
{
  const q = k.at(-8.35, .4), y = -.1; const top = 2.75, low = 2.3; for (const s of [-1, 1]) q.box(s * 2.05 - .1, s * 2.05 + .1, -2.5, low, -2.7, 2.5, '#a9a396'); q.box(-2.1, 2.1, -2.5, low, -2.8, -2.6, '#a09a8d');
  sheetRoof(q, [[-2.45, low, 3.0], [2.45, low, 3.0], [2.45, top, -3.0], [-2.45, top, -3.0]], { hex: '#8c8a80', worn: '#8a6a52', wave: .32, rows: 2 }); q.box(-2.3, 2.3, low - .42, low - .02, 2.82, 2.9, '#cfc3a6', { skip: '' });
  q.box(-1.95, 1.95, -2.4, y + .06, -2.6, 2.8, '#8b8478', { skip: 'b' }); q.box(-1.0, 1.0, .55, 1.0, -1.8, 1.4, '#3f6f8c', { skip: '' }); q.box(-.9, .9, .4, .56, -1.7, 1.3, '#4d4a45', { skip: '' }); // trailer under cover
  for (const s of [-1, 1]) q.at(s * 1.08, 0, PI / 2 * s, .42).poly(range(10, i => [.4 * Math.cos(i / 5 * PI), .4 * Math.sin(i / 5 * PI), .03]), '#262422');
  strut(q, [-2.3, -.4, 2.86], [-2.3, low, 2.86], .14, POST); strut(q, [2.3, -.4, 2.86], [2.3, low, 2.86], .14, POST);
}
{ // rear annex with a white gable, joined to the house
  const q = k.at(-14.6, -7.6), w = 3.3, d = 2.0; q.box(-w, w, -3, 2.35, -d, d, '#bdb7aa', { skip: 'bt' });
  for (const s of [1, -1]) { const t = [[s * w, 2.35, d], [s * w, 2.35, -d], [s * w, 3.45, 0]]; q.poly(s > 0 ? t : t.reverse(), '#e4e2da'); sash(q.at(s * w, 0, s * PI / 2), -.4, .4, 2.3, 2.85, { leaves: 1, grid: [2, 2] }); }
  sash(q.at(0, -d, PI), -2.4, -.8, 1.1, 2.0, { leaves: 2, grid: [2, 2] }); sash(q.at(0, -d, PI), .7, 1.6, .3, 2.1, { leaves: 1, grid: [2, 4], panel: .3 });
  gableRoof(q, -w - .4, w + .4, { yr: 3.6, ye: 2.35, zf: d + .5, zb: d + .5, hex: '#7b7e7d', worn: '#5c5f5e', wave: .4, rows: 2 });
  for (const [x0, x1, z, a] of [[-8.6, 4.4, -11.2, 0]]) range(9, i => { const l = (x1 - x0) / 9, x = x0 + i * l, y = g(x, z) - .05; k.box(x - 9, x - 9 + l - .02, y - 2, y + 1.75, z - .1, z + .1, i % 3 ? '#b4aea2' : '#a59e92'); k.box(x - 9, x - 9 + l, y + 1.75, y + 1.85, z - .16, z + .16, '#8f897d'); });
}

const at = (x0, x1, z0, z1, top) => ({ pts: rect(x0, x1, z0, z1), h: top });
await finishSite(k.b, {
  id, name: '함평 월호리 일본식 가옥과 창고', en: 'Japanese Style House and Store of Wolho-ri, Hampyeong', gu: '함평', enGu: 'Hampyeong', lat, lon, ry, town: false, near: 1300,
  footprint: [[-19.6, -11.6], [-4, -11.6], [-4, -5], [6.4, -5], [6.4, 5], [-19.6, 5]],
  coll: [at(-SX, SX, B, F, 5), at(-18.1, -10.7, -5, 2.6, T + 1), at(-10.5, -10.3, -2.4, 2.9, 2.3), at(-6.4, -6.2, -2.4, 2.9, 2.3), at(-10.4, -6.3, -2.4, 1.6, 1), at(-17.9, -11.3, -9.6, -5.6, 3), at(-17.6, -4.6, -11.35, -11.05, 1.7)],
  notes: `Documented (${KHS}79|0001180000000|36): house of 1927 with two storeys and 112.2 m2, store of 1930 with one storey and 76.8 m2, built in the Japanese manner for a landlord near the Jungcheonpo landing on the Yeongsan river. `
    + 'The store stands on the mapped outline of 11.6 x 8.5 m, which equals its 76.8 m2 and the porch. The house has no outline: its 56 m2 a floor are set left of the store as in the official photographs. Which long side faces the yard is an estimate. Estimated from the photographs: heights, boards, windows, green hipped roof with red caps, rusty store roof with ventilator, cart shed, rear annex and wall. Sides that no photograph shows are assumed.',
});
