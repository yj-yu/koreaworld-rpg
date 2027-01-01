// Jangcheon Church (1924), the oldest of three churches in a row: rubble walls in two storeys, a square tower in the middle of the
// front, twin flights of steps up to the doors on both sides of it, green gabled hoods, a yard held by large boulders.
//   node scripts/regional-landmarks/heritage/stations/yeosu-jangcheon-church.mjs
import { tube } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { belt, block as body, box, disc, pointed, rubble, surround } from '../churches-east/parts-walls.mjs';
import { glaze, leaves, louvres } from '../churches-east/parts-openings.mjs';
import { cross, gable, slope } from '../churches-east/parts-roofs.mjs';
import { boulders, clipped, flight, pot, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { fanUnit } from '../industry/parts-cladding.mjs';
import { gabledHall, lights } from './parts-church.mjs';
import { block, publish, range } from './parts-site.mjs';

const G = .4, root = new Kit({ seed: 115, rough: .95 }), k = root.at(0, 0, 0, G), { PI } = Math;
const X = 4.4, Z0 = -6.6, Z1 = 5, UP = 2.7, EAVE = 5.1, RIDGE = 7.5, P = (RIDGE - EAVE) / X, T = { w: 1.62, z: 6.85, h: 8.75 };
const DARK = ['#6f675a', '#7c7466', '#625b50', '#8a8172', '#746a5b', '#80735f'], PALE = ['#a3937a', '#93846d', '#b0a086', '#867963', '#9c8b70'], BED = '#4f493f', GREEN = '#2f5348', WHITE = '#e4e3dc', CEMENT = '#96928a';

terrace(root, [[-6.6, -8], [-6.6, 13.4], [6.3, 13.4], [6.3, -8]], G, { deep: 3, top: '#a39782', side: '#7a7264', rim: '#ada18b' });
for (const [z, u, h, size] of [[13.55, 0, .8, 1.1], [13.3, .5, .72, 1.25]]) boulders(root, [[-6.8 + u, z, -.3], [6.6 + u * .4, z, -.3]], { h, size, tones: ['#94765a', '#a58667', '#806650', '#b0957a'] });
boulders(root, [[6.5, 13.2, -.2], [6.5, 6, -.1]], { h: .7, size: .85, tones: ['#94765a', '#a58667', '#806650'] });
// ---- walls: pale stones below, darker ones above, tall narrow windows upstairs -----------------------------------------------------------
const L = (Z1 - Z0) / 2, US = [-4.75, -2.9, -1.05, .8, 2.65, 4.5], TALL = US.map(u => box(u, UP + .45, .62, 1.6)), LOW = US.slice(1).map(u => box(u, .7, .75, 1.25)), DOOR = box(US[0] + .1, .02, .95, 2.05), flip = H => H.map(h => h.map(([u, y]) => [-u, y]).reverse());
const EN = [-2.95, 2.95].map(u => box(u, UP, 1.42, 1.95)), REAR = [-2.2, 0, 2.2].map(u => box(u, UP + .45, .7, 1.5));
const skin = (f, Q, H, s) => {
  const w = 'sn'.includes(s) ? X : L; rubble(f, box(0, 0, 2 * w, UP - .22), H, { tones: PALE, h: .36, w: .62, d: .06, y0: 0 });
  rubble(f, 'sn'.includes(s) ? [[-w, UP], [w, UP], [w, EAVE], [0, RIDGE - .05], [-w, EAVE]] : box(0, UP, 2 * w, EAVE - UP), H, { tones: DARK, h: .38, w: .6, d: .07, y0: UP }); f.box(-w - .06, w + .06, UP - .2, UP - .02, 0, .09, '#8b7e69', { skip: 'n' });
};
const F = gabledHall(k, { X, z0: Z0, z1: Z1, eave: EAVE, ridge: RIDGE, hex: BED, t: .38, holes: { s: EN, n: REAR, e: [...TALL, ...LOW, DOOR], w: flip([...TALL, ...LOW, DOOR]) }, skin });
for (const [s, on] of [['e', 0], ['w', 1], ['n', 2]]) {
  const f = F[s], up = s === 'n' ? REAR : s === 'e' ? TALL : flip(TALL); up.forEach((h, i) => { glaze(f, h, { frame: '#4c4a44', glass: i % 3 === on ? '#9c8c68' : '#23282b', nv: 2, nh: 3, d: .3, lit: i % 3 === on, bar: .05 }); const u = (h[0][0] + h[1][0]) / 2; f.box(u - .5, u + .5, UP + .33, UP + .45, -.05, .1, CEMENT, { skip: 'n' }); f.box(u - .5, u + .5, h[2][1], h[2][1] + .2, 0, .08, '#8a8069', { skip: 'n' }); });
  if (s === 'n') continue; const q = s === 'e' ? 1 : -1;
  for (const h of s === 'e' ? LOW : flip(LOW)) { glaze(f, h, { frame: '#5a564d', glass: '#2a3033', nv: 2, nh: 2, d: .28 }); const u = (h[0][0] + h[1][0]) / 2; f.box(u - .55, u + .55, 1.95, 2.13, 0, .09, '#a4957c', { skip: 'n' }); }
  leaves(f, q * (US[0] + .1), .02, .95, 2.05, { d: .25, n: 1, hex: '#56676f', panels: [[.05, .45, 'panel'], [.5, .94, 'panel']] });
  for (const u of [-5.6, .0]) { const v = q * u; f.box(v - .06, v + .06, .1, EAVE - .35, .09, .2, '#c9ccca', { skip: 'nb' }); f.beam([v, EAVE - .35, .15], [v, EAVE - .02, .5], .11, .11, '#c9ccca', { ends: '' }); }
}
fanUnit(k, X + .4, 4.4, { w: .8, h: .75 }); for (const [x, z, s] of [[5.6, 3.2, 1.1], [5.5, 2.4, .8], [5.7, 1.6, .9]]) pot(k, x, z, 0, s, '#6d3a2e');
// ---- roof with open rafters under the verge, green hoods over the two doors ----------------------------------------------------------------------
const O = .42, ROOF = { hex: '#55625c', seam: '#48544f', pitch: .5, rise: .035, t: .12, soffit: '#6d6a5c', fascia: GREEN, cross: 3 };
gable(k, { X: X + O, z0: Z0 - .4, z1: Z1 + .5, eave: EAVE + .16 - P * O, ridge: RIDGE + .16, ...ROOF }); for (const s of [-1, 1]) for (const z of [Z1 + .52, Z0 - .42]) k.beam([0, RIDGE, z], [s * (X + O), EAVE - P * O, z], .06, .24, GREEN);
for (const x of [-2.95, 2.95]) {
  const s = k.at(x, 0), y = 5, W = 1.15, zf = Z1 + 1.15; leaves(k.at(x, Z1), 0, UP, 1.42, 1.95, { d: .2, n: 2, hex: '#5d5566', panels: [[.06, .46, 'panel'], [.54, .94, 'panel']] });
  for (const m of [-1, 1]) { const A = [m * W, y, zf], B = [m * W, y, Z1], C = [0, y + .72, Z1], D = [0, y + .72, zf]; slope(s, m > 0 ? [A, B, C, D] : [B, A, D, C], { hex: GREEN, pitch: .4, rise: .025, t: .07, soffit: '#6f5d49', fascia: GREEN }); s.beam([m * .85, y - .75, Z1 + .05], [m * .85, y - .02, zf - .15], .09, .1, GREEN, { ends: 'both' }); }
  s.beam([-W, y - .06, zf - .1], [W, y - .06, zf - .1], .08, .1, GREEN, { ends: 'both' });
}
// ---- tower: rubble, white pointed window, round louvre with a cross, pyramid roof -------------------------------------------------------------------
{
  const BIG = pointed(0, UP + .2, 1.2, 2.75), EYE = disc(0, 7.35, .55, 14), tone = f => (P2, H) => rubble(f, P2, H, { tones: DARK, h: .36, w: .52, d: .08, y0: 0 }), z = [Z1 - 2.6, T.z], h = [-3, T.h];
  const Q = body(k, [-T.w, T.w], z, h, BED, { holes: { s: [BIG, EYE], e: [disc(-.4, 7.6, .4, 12)], w: [disc(.4, 7.6, .4, 12)] }, t: .4, topHex: '#5d574c' });
  tone(Q.s)(box(0, 0, 2 * T.w, T.h), [BIG, EYE]); for (const s of ['e', 'w', 'n']) { const g = Q[s], H = s === 'n' ? [] : [disc(s === 'e' ? -.4 : .4, 7.6, .4, 12)]; const D = g.half, lo = s === 'n' ? RIDGE - .5 : 0; tone(g)(box(0, lo, 2 * D, T.h - lo), H); H.forEach(q => { louvres(g, q, { hex: '#777468', d: .3, step: .2 }); surround(g, q, .1, .05, '#8a8173', { closed: true }); }); }
  const f = Q.s; lights(f, BIG, UP + 1.95, { n: 2, rows: [.52], glass: '#4a565c', head: '#5d6a70', frame: WHITE, bar: .08, edge: .1, heads: true, trim: WHITE, tw: .11, td: .09, sillHex: WHITE, lit: true });
  louvres(f, EYE, { hex: '#8a8779', d: .3, step: .2 }); surround(f, EYE, .13, .08, '#8f8676', { closed: true }); for (const [a, b, c, d] of [[-.05, .05, 6.82, 7.88], [-.52, .52, 7.3, 7.4]]) f.box(a, b, c, d, -.1, -.02, WHITE, { skip: 'n' });
  belt(k, [-T.w, T.w], z, [[T.h - .12, T.h, .12]], '#5b6b62'); const m = (z[0] + z[1]) / 2; k.poly([[-1.9, T.h, m - 2.5], [1.9, T.h, m - 2.5], [1.9, T.h, m + 2.5], [-1.9, T.h, m + 2.5]], '#6d6a5c');
  const A = [[-1.92, T.h + .02, T.z + .32], [1.92, T.h + .02, T.z + .32], [1.92, T.h + .02, z[0] - .32], [-1.92, T.h + .02, z[0] - .32]], top = [0, T.h + 1.85, m]; range(4, i => slope(k, [A[i], A[(i + 1) % 4], top, top], { hex: '#4c5a53', pitch: .5, rise: .025, t: .1, soffit: '#6d6a5c', fascia: GREEN }));
  cross(k, 0, m, T.h + 1.8, 1.15, '#dfe2e2', { t: .035 });
}
// ---- twin flights with cement cheeks over rubble, handrails in the bright colours of the photographs ----------------------------------------------------
for (const s of [-1, 1]) {
  const x = s * 2.95, w = .92, zt = Z1 + 1.15; k.box(x - w - .24, x + w + .24, -2, UP, Z1, zt, CEMENT, { skip: 'bn' }); const e = flight(k, x - w, x + w, zt, UP, 0, { rise: .17, tread: .3, hex: '#8d8980', cheek: .24, cheekHex: '#9f9a8f' }), M = (zt + e) / 2, H = (e - zt) / 2;
  rubble(k.at(x + s * (w + .245), M, s * PI / 2), [[-H, 0], [H, 0], [s * H, UP - .3]], [], { tones: DARK, h: .34, w: .5, d: .04, y0: 0 }); // outer side, below the slope of the cheek
  const C = ['#d8b33a', '#3f6fae', '#b9403c', '#3f8a5a'], at = t => [x, UP * (1 - t) + .14, zt + (e - zt) * t]; for (const m of [-1, 1]) range(8, i => { const [p, q] = [at(i / 8), at((i + 1) / 8)].map(p => [p[0] + m * (w + .12), p[1], p[2]]), up = (p, h) => k.w([p[0], p[1] + h, p[2]]), c = C[(i >> 1) % 4]; tube(k.b, [up(p, .72), up(q, .72)], .035, c, { sides: 4 }); tube(k.b, [up(p, 0), up(p, .72)], .03, c, { sides: 4 }); });
  const q = k.at(x + s * (w + .12), Z1 + .1, 0, UP); for (const [a, b] of [[[0, .86, 0], [0, .86, 1.05]], [[0, .45, 0], [0, .45, 1.05]], [[0, 0, 0], [0, .86, 0]]]) tube(k.b, [q.w(a), q.w(b)], .03, '#4d6f66', { sides: 4 });
}
for (const [x, z, r] of [[-.75, 7.9, .7], [.7, 8, .65], [0, 9, .5]]) shrub(k, x, z, 0, r, { h: r * .8, seed: 30 + x * 9 | 0 }); clipped(k, -5.4, 11.8, 0, 2.6, { pads: 2, r: 1.1, seed: 5 }); clipped(k, 5.3, 11.9, 0, 2.2, { pads: 2, r: .9, seed: 8 }); clipped(k, 5.8, -3.6, 0, 1.8, { pads: 2, r: .65, seed: 3 });
for (const x of [-.55, 0, .55]) k.cyl(x, 10.4, -.3, .5, .24, .24, 8, '#a57c50', { cap: true });

const zs = Z1 + 1.15, steps = [-1, 1].flatMap(s => Array.from({ length: 16 }, (_, i) => [s * 2.95 - 1.15, s * 2.95 + 1.15, zs + i * .3, zs + (i + 1) * .3, G + UP * (1 - (i + 1) / 16)]));
await publish(k, {
  id: 'yeosu-jangcheon-church', name: '여수 장천교회', en: 'Yeosu Jangcheon Church', gu: '여수', enGu: 'Yeosu', lat: 34.880142, lon: 127.575588, ry: 1.4968, near: 1300,
  yard: { level: 20.4, outline: [[-6.6, -8], [6.6, -8], [6.6, 13.4], [-6.6, 13.4]], edge: 4, reach: 14 },
  footprint: [[-6.6, -8], [6.3, -8], [6.3, 13.8], [-6.6, 13.8]],
  coll: [block(X, L, G + 6.5, 0, (Z0 + Z1) / 2), block(T.w, 1, G + T.h, 0, T.z - 1), [-6.6, 6.3, -8, 13.4, G], ...[-1, 1].map(s => [s * 2.95 - 1.15, s * 2.95 + 1.15, Z1, zs, G + UP]), ...steps],
  code: '79/0001150000000/36',
  documented: 'church of 1924, two storeys, 223.3 m2, the first stone building of Yulchon-myeon that still stands, in one row with the churches of 1973 and 2003 on the same ground (those two are not modelled). Rubble walls, the tower with its pointed window and round opening, the two flights of steps with coloured handrails, green hoods and the boulder wall follow the official photographs.',
  estimated: 'body of 8.8 x 11.6 m from the registered area on the mapped outline of 10 x 13.5 m; storey heights, the rear and left walls and the number of windows are read by eye. The yard stands .4 m over the ground of the game, lower than in reality.',
});
