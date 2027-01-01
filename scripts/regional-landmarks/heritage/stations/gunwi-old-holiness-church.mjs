// Old Gunwi Holiness Church (1937): a plain hall of one storey whose front has a tall pointed window between two gabled porches,
// two narrow pointed windows at the corners, a row of white diamonds and twin louvres under a green barge board.
//   node scripts/regional-landmarks/heritage/stations/gunwi-old-holiness-church.mjs
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { tube } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, cornice, fill, pointed, round_, surround } from '../churches-east/parts-walls.mjs';
import { glaze, leaves, louvres, sill } from '../churches-east/parts-openings.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { flight, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { gabledHall, gabledPorch, lights } from './parts-church.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 291, rough: .92 }), X = 3.9, Z0 = -7.7, Z1 = 6.35, EAVE = 3.65, RIDGE = 5.95, P = (RIDGE - EAVE) / X, FL = .45;
const OCHRE = '#c9ae72', PEACH = '#e2c092', WHITE = '#e6e5dd', GREEN = '#3f6b57', TEAL = '#4b8076', BASE = '#a5a79f', ROOF = '#56806c';

terrace(k, [[-X - .6, Z0 - .6], [-X - .6, 7.9], [X + .6, 7.9], [X + .6, Z0 - .6]], .04, { deep: 3, top: '#8d7a62', side: '#837058', rim: '#9a876d' });
// ---- walls: ochre roughcast front, peach sides, grey plinth, white corner strips ---------------------------------------------------
const MID = pointed(0, 1.35, 1.32, 2.6), SIDE = [-3.22, 3.22].map(u => pointed(u, 1.75, .56, 1.75)), LONG = [[-4.9, 1.05], [-2.75, 1], [-.65, .85], [1.25, .85], [3.05, .85]].map(([u, w]) => box(u, 1.35, w, 1.75)), REAR = box(4.75, FL, .85, 2.35);
const mirror = Q => Q.map(([u, y]) => [-u, y]).reverse();
const F = gabledHall(k, { X, z0: Z0, z1: Z1, eave: EAVE, ridge: RIDGE, hex: OCHRE, t: .28, holes: { s: [MID, ...SIDE], e: [...LONG, REAR], w: LONG.map(mirror) }, skip: 'en' });
{ const G = gabledHall(k, { X, z0: Z0, z1: Z1, eave: EAVE, ridge: RIDGE, hex: PEACH, t: .28, holes: { e: [...LONG, REAR], w: LONG.map(mirror), n: [] }, skip: 's' }); Object.assign(F, { e: G.e, w: G.w, n: G.n }); }
{
  const { s, e, w, n } = F;
  lights(s, MID, 2.75, { n: 4, rows: [.25, .5, .75], glass: '#56675f', frame: TEAL, bar: .05, trim: WHITE, tw: .15, td: .07, sillHex: WHITE });
  for (const S of SIDE) { lights(s, S, 2.9, { n: 2, rows: [.3, .62], glass: '#42544f', frame: TEAL, bar: .045, heads: false, trim: WHITE, tw: .12, td: .06 }); const u = (S[0][0] + S[1][0]) / 2; s.box(u - .32, u + .32, .5, 1.72, 0, .07, '#5d8473', { skip: 'n' }); }
  range(6, i => { const u = (i - 2.5) * .4, y = 4.32; fill(s, [[u, y - .16], [u + .16, y], [u, y + .16], [u - .16, y]], .03, '#eeece4'); });
  for (const u of [-.3, .3]) { const V = box(u, 4.72, .3, .5); s.box(u - .18, u + .18, 4.69, 5.25, 0, .03, GREEN, { skip: 'n' }); louvres(k.at(0, Z1 + .3), V, { hex: '#55766a', d: .27, step: .12 }); }
  range(150, () => { const u = (s.rng() - .5) * 7.2, y = .6 + s.rng() * 4.6; if (y > RIDGE - P * Math.abs(u) - .5 || Math.abs(u) < .95 && y < 4.1 || Math.abs(Math.abs(u) - 3.22) < .5 && y < 3.7) return; s.box(u - .1, u + .1, y, y + .035, 0, .02, '#b79c62', { skip: 'nb' }); }); // trowel marks of the roughcast
  for (const m of [-1, 1]) { s.box(m * (X - .13) - .15, m * (X - .13) + .15, 0, EAVE - .1, 0, .05, WHITE, { skip: 'nb' }); k.at(m * X, Z1 - .15, m * Math.PI / 2).box(-.17, .17, 0, EAVE - .1, 0, .05, WHITE, { skip: 'nb' }); }
  const dress = (f, H, lit) => H.forEach((h, i) => { glaze(f, h, { frame: TEAL, glass: i % 2 === lit ? '#b0a37e' : '#3b464a', nv: 2, nh: 2, d: .1, lit: i % 2 === lit, bar: .05 }); surround(f, h, .08, .04, TEAL, { closed: true }); sill(f, (h[0][0] + h[1][0]) / 2, 1.35, h[1][0] - h[0][0] + .3, '#8fa197', { h: .08 }); });
  dress(e, LONG, 0); dress(w, LONG.map(mirror), 1); leaves(e, 4.75, FL, .85, 2.35, { d: .12, n: 1, hex: '#7a8c84', panels: [[.05, .36, 'panel'], [.42, .95, 'glass']] }); surround(e, REAR, .08, .04, TEAL);
  for (const [f, L] of [[s, X], [n, X], [e, 7.02], [w, 7.02]]) f.box(-L - .04, L + .04, -3, FL, 0, .06, BASE, { skip: 'n', low: .85 });
  k.box(X + .06, X + .75, 0, .3, Z0 + 1.6, Z0 + 2.9, '#9d9b92'); // step of the rear door
  e.box(2.72, 3.38, 1.55, 2, .04, .5, '#cfcfc8', { skip: 'n' }); e.box(3.72, 3.8, .3, EAVE - .3, .05, .13, '#8d9a92', { skip: 'nb' });
  cornice(e, -7, 7, [[EAVE - .16, EAVE - .04, .06]], '#8d9a92', { ends: '' }); cornice(w, -7, 7, [[EAVE - .16, EAVE - .04, .06]], '#8d9a92', { ends: '' });
}
// ---- porches with steps between their piers ------------------------------------------------------------------------------------------------
for (const x of [-1.95, 1.95]) {
  const H = round_(0, FL, 1.08, 1.95), f = gabledPorch(k, x, Z1, { W: 1.72, d: 1.05, eave: 2.42, ridge: 3.08, hex: WHITE, H, roof: '#416a58', plinth: '#8fa898' });
  surround(f, H, .13, .03, '#f0efe8'); f.poly([[-.54, FL, -1], [.54, FL, -1], [.54, FL, 0], [-.54, FL, 0]].reverse(), '#a7aaa1'); const g = k.at(x, Z1 + .02);
  leaves(g, 0, FL, 1.2, 1.95, { d: -.02, n: 2, hex: '#b7ad98', panels: [[.04, .28, 'panel'], [.32, .56, 'glass'], [.6, .95, 'glass']], glass: x < 0 ? '#5a6a66' : '#2f3f73', lit: x < 0 }); flight(k, x - .54, x + .54, Z1 + 1.05, FL, .04, { rise: .14, tread: .26, hex: '#9db0a2', deep: 1 });
}
// ---- roof: worn green sheet, wide verge, grey moulding under it ---------------------------------------------------------------------------------
const O = .55; gable(k, { X: X + O, z0: Z0 - .35, z1: Z1 + .45, eave: EAVE + .12 - P * O, ridge: RIDGE + .14, hex: ROOF, seam: '#4f7664', pitch: .85, rise: .03, t: .1, soffit: '#8b9389', fascia: GREEN });
for (const s of [-1, 1]) { k.beam([0, RIDGE - .02, Z1 + .47], [s * (X + O), EAVE - P * O - .04, Z1 + .47], .07, .3, GREEN); k.beam([0, RIDGE - .26, Z1 + .06], [s * X, EAVE - .2, Z1 + .06], .12, .17, '#a9aca6', { ends: '' }); k.beam([0, RIDGE - .02, Z0 - .37], [s * (X + O), EAVE - P * O - .04, Z0 - .37], .07, .26, GREEN); }
range(22, i => { const s = k.rng() < .5 ? -1 : 1, x = .5 + k.rng() * 3.2, z = Z0 + 1 + k.rng() * 12, w = .3 + k.rng() * .5, y = u => RIDGE + .152 - P * u; const Q = [[s * (x + w), y(x + w), z], [s * (x + w), y(x + w), z - .8], [s * x, y(x), z - .8], [s * x, y(x), z]]; k.poly(s > 0 ? Q : Q.reverse(), i % 3 ? '#6c9180' : '#7a7a5e'); });
// ---- yard: brick path, wall of blocks, shrubs, pines, swing and seesaw of the kindergarten -------------------------------------------------------------
for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) k.box(-.8 + j * .4 + .01, -.8 + (j + 1) * .4 - .01, -.8, .06, 7.95 + i * .36, 7.95 + i * .36 + .34, '#7d5446', { skip: 'bnew', amt: .14 });
for (const s of [-1, 1]) k.box(s * .92 - .09, s * .92 + .09, -.8, .16, 7.9, 11.2, '#96968e');
range(8, i => { const z = 7.6 + i * .5; for (let j = 0; j < 4; j++) k.box(-4.1, -3.85, .02 + j * .3 - (j ? 0 : 1), .31 + j * .3, z + .01, z + .49, '#8e8f88', { amt: .12, skip: j < 3 ? 'bt' : 'b' }); }); k.box(-4.18, -3.77, 1.21, 1.3, 7.55, 11.6, '#75766f'); k.box(-4.22, -3.74, -1, 1.6, 11.2, 11.65, '#85867f'); k.box(-4.3, -3.66, 1.6, 1.7, 11.12, 11.73, '#6f706a');
[[-3.1, 8.8, .75], [-2.4, 9.8, .5], [1.9, 9.2, .7], [2.9, 9.8, .85], [3.7, 8.9, .55]].forEach(([x, z, r], i) => shrub(k, x, z, .02, r, { h: r * .9, seed: 20 + i, hex: i % 2 ? '#7b6a3a' : '#4c5f36' }));
{ const y = '#d5b437', f = (a, b) => tube(k.b, [a, b], .035, y, { sides: 4 }); for (const z of [1.6, 3.6]) for (const s of [-1, 1]) f([6.4 + s * .75, 0, z], [6.4, 2.1, z]); f([6.4, 2.1, 1.6], [6.4, 2.1, 3.6]); for (const z of [1.95, 3.25]) for (const s of [-1, 1]) f([6.4, 2.08, z], [6.4 + s * .45, .5, z]); for (const s of [-1, 1]) { k.box(6.4 + s * .5 - .2, 6.4 + s * .5 + .2, .5, .56, 1.95, 3.25, '#c9a94a', { skip: '' }); k.box(6.4 + s * .72 - .03, 6.4 + s * .72 + .03, .56, 1, 1.95, 3.25, '#b8923a', { skip: '' }); } k.box(6, 6.8, .22, .28, 2.1, 3.1, '#8c6a3f', { skip: '' }); }
k.beam([5.9, .32, -.4], [5.9, .62, -3.4], .24, .07, '#7fa695', { ends: 'both' }); k.box(5.8, 6, -.3, .45, -2, -1.8, '#6d7a74');
addKoreanPine(k.b, { x: 6.6, z: -8.8, y: 0, scale: 1, seed: 7, detail: 'low' }); addKoreanPine(k.b, { x: 2.4, z: -10.6, y: 0, scale: .9, seed: 12, detail: 'low' });

await publish(k, {
  id: 'gunwi-old-holiness-church', name: '구 군위성결교회', en: 'Old Gunwi Holiness Church', gu: '군위', enGu: 'Gunwi', lat: 36.234726, lon: 128.568241, ry: -.948,
  yard: { level: 100, outline: [[-5.5, -9], [7, -9], [7, 11.6], [-5.5, 11.6]], edge: 3, reach: 14 },
  footprint: [[-5.6, -9.2], [5.6, -9.2], [5.6, 9.2], [-5.6, 9.2]],
  coll: [block(X + .05, (Z1 - Z0) / 2, 5, 0, (Z1 + Z0) / 2), ...[-1, 1].map(s => [s * 1.95 - .86, s * 1.95 + .86, Z1, Z1 + 1.05, 2.8]), [-4.2, -3.75, 7.5, 11.65, 1.3], [5.6, 7.2, 1.5, 3.7, 1.8]],
  code: '79/0002910000000/22',
  documented: 'church of 1937, one storey, 109.56 m2, an early sound example of a rural Protestant church. The ochre front with the tall pointed window, two gabled porches, narrow corner windows, six diamonds and twin louvres, the peach side with five windows and a rear door, the green sheet roof and the yard follow the official photographs.',
  estimated: 'body of 7.8 x 14 m from the registered area, set on the mapped outline (10.6 x 17.5 m, drawn too large) next to the official point; the front faces the lane in the south-west, which the photographs suggest but do not prove. The left and rear walls, heights and the trees are read by eye or assumed.',
});
