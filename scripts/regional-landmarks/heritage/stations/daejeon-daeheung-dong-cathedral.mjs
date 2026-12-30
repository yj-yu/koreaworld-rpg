// Daeheung-dong Cathedral in Daejeon (1960s): white concrete modernism. A bell tower that steps back in tall slotted slabs, a folded
// plate canopy cantilevered over the doors, broad side walls with grouped slots, a wide hall without columns under a low gable.
//   node scripts/regional-landmarks/heritage/stations/daejeon-daeheung-dong-cathedral.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, cornice, fill, pierce } from '../churches-east/parts-walls.mjs';
import { glaze, leaves } from '../churches-east/parts-openings.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { flight, handrail, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { foldedCanopy, screen, slabStage } from './parts-modern.mjs';
import { block, publish, range } from './parts-site.mjs';

const k = new Kit({ seed: 643, rough: .86 }), { PI } = Math, X = 13.2, Z0 = -25.6, ZF = 19, EAVE = 12.2, RIDGE = 15, P = (RIDGE - EAVE) / X, FL = 1.05;
const WHITE = '#dcdad2', SHADE = '#c6c4bb', PINK = '#a88f82', SALMON = '#c08a68', FRAME = '#4a5250', GLASS = '#33474a', STAIN = ['#4f7a8c', '#8a6a4a', '#5f7f5c', '#7c4f55'];

terrace(k, [[-X - .7, Z0 - .5], [-X - .7, 25.8], [X + .7, 25.8], [X + .7, Z0 - .5]], .05, { deep: 4.5, top: '#aaa69c', side: '#918c81', rim: '#bab6ab' });
const top = u => EAVE + P * (X - Math.abs(u)), at = h => (h[0][0] + h[1][0]) / 2;
const panes = (f, H, nh, lit, o = {}) => H.forEach((h, i) => { const on = lit && i % lit === 1; glaze(f, h, { frame: FRAME, glass: on ? '#9fae9c' : GLASS, nv: 1, nh, d: .3, lit: on, bar: .07, edge: .06, ...o }); });
// ---- front walls beside the tower: five tall slots that climb with the roof, below them small, tiny and small windows ----------------------
{
  const f = k.at(0, ZF), H = [], rows = [[], [], [], []];
  for (const s of [-1, 1]) range(5, i => { const u = s * (6.6 + i * 1.27), q = [box(u, 8.1, .74, top(u) - 1.05 - 8.1), box(u, 4.75, .74, 1.55), box(u, 3.75, .74, .6), box(u, 1.75, .74, 1.65)]; q.forEach((h, j) => { rows[j].push(h); H.push(h); }); });
  pierce(f, [[-X, -3], [X, -3], [X, EAVE], [0, RIDGE], [-X, EAVE]], H, WHITE, { t: .4, reveal: SHADE }); rows.forEach((r, j) => panes(f, r, [7, 2, 1, 2][j], [3, 4, 0, 3][j]));
  for (const h of [...rows[1], ...rows[3]]) f.box(at(h) - .45, at(h) + .45, h[0][1] - .1, h[0][1], 0, .09, SHADE, { skip: 'n' });
  for (const s of [-1, 1]) { f.box(s * (X - .16) - .16, s * (X - .16) + .16, 0, EAVE, 0, .14, WHITE, { skip: 'nb' }); f.box(s * 9.2 - 3.5, s * 9.2 + 3.5, 0, .5, 0, .05, '#a5a198', { skip: 'n' }); }
}
// ---- long sides: frames of the hall as flat piers, between them three slots of coloured glass over low windows -----------------------------------
const L = (ZF - Z0) / 2, BAYS = 7, BW = 2 * L / BAYS;
for (const s of [-1, 1]) {
  const f = k.at(s * X, (ZF + Z0) / 2, s * PI / 2), tall = [], low = []; range(BAYS, i => { const c = -L + BW * (i + .5); for (const d of [-1.6, 0, 1.6]) tall.push(box(c + d, 5.2, .8, 5.7)); for (const d of [-1.3, 1.3]) low.push(box(c + d, 1.5, 1.5, 1.4)); });
  pierce(f, box(0, -3, 2 * L, EAVE + 3), [...tall, ...low], WHITE, { t: .4, reveal: SHADE }); panes(f, low, 2, 5); tall.forEach((h, i) => { glaze(f, h, { frame: FRAME, glass: STAIN[(i * 7 + (s > 0)) % 4], nv: 1, nh: 8, d: .3, lit: i % 2 === 0, bar: .07, edge: .06 }); });
  range(BAYS + 1, i => { const u = Math.min(L - .25, Math.max(-L + .25, -L + BW * i)); f.box(u - .25, u + .25, -3, EAVE - .1, 0, .45, WHITE, { skip: 'nb' }); }); f.box(-L, L, 4.3, 4.55, 0, .14, SHADE, { skip: 'n' }); f.box(-L, L, 0, .5, 0, .05, '#a5a198', { skip: 'n' });
}
{ // rear: blind wall with the low choir and two slots
  const f = k.at(0, Z0, PI), H = [-9, 9].map(u => box(u, 5.2, .9, 6)); pierce(f, [[-X, -3], [X, -3], [X, EAVE], [0, RIDGE], [-X, EAVE]], H, WHITE, { t: .4 }); panes(f, H, 8, 2); cornice(f, -X, X, [[4.3, 4.55, .14]], SHADE, { ends: '' });
}
const V = .75; gable(k, { X: X + V, z0: Z0 - .4, z1: ZF + .55, eave: EAVE + .22 - P * V, ridge: RIDGE + .22, hex: '#737d7a', seam: '#626c69', pitch: 1.35, rise: .05, t: .32, soffit: WHITE, fascia: SHADE });
// ---- tower: four stages, each narrower, taller and further forward than the one behind it ---------------------------------------------------------------
const y0 = 5.1, SLOT = { white: WHITE, shade: SHADE, frame: FRAME, glass: GLASS, sill: 7.6 };
slabStage(k, { ...SLOT, X: 5.7, z0: 13.6, z1: 20.1, y0: -3, y1: 18.2, inner: 3.5, slots: [4.1, 4.62, 5.14], w: .36, side: [[1.4, 10, 1.1, 2], [-1, 14.4, 1.1, 2]] });
slabStage(k, { ...SLOT, X: 3.6, z0: 13, z1: 21.2, y0, y1: 27.2, inner: 2.25, slots: [2.62, 3.14], w: .34, side: [[2.4, 20.4, 1, 2], [-.2, 20.4, 1, 2], [2.4, 23.6, 1, 2.1], [-.2, 23.6, 1, 2.1], [2.4, 16.4, 1, 2.2]] });
slabStage(k, { ...SLOT, X: 2.35, z0: 12.4, z1: 22.3, y0, y1: 32.4, inner: 0, slots: [.5, 1.05, 1.62], w: .36, side: [[3, 28.4, .9, 1.8], [.6, 28.4, .9, 1.8]], rib: .5 });
{ // lantern with pierced blocks, stepping down towards the back, and the cross
  const [a, z0, z1] = [1.62, 13.2, 21.6], y = 32.4, h = 35.6; k.box(-a, a, y, h, z0 + 2.6, z1, WHITE, { skip: 'b' }); k.box(-a, a, y, h - 1.5, z0, z0 + 2.6, WHITE, { skip: 'bs' });
  const f = k.at(0, z1); for (const u of [-.82, .82]) screen(f, u - .42, u + .42, y + .35, h - .45, { hex: SHADE, dark: '#4b4c49' }); for (const u of [-1.5, 0, 1.5]) f.box(u - .12, u + .12, y, h, 0, .3, WHITE, { skip: 'nb' });
  for (const s of [-1, 1]) { const g = k.at(s * a, (z0 + z1) / 2, s * PI / 2), m = -s; for (const [u, w] of [[2.9, 1.7], [-.2, .9]]) { screen(g, m * u - w / 2, m * u + w / 2, y + .35, h - .5, { hex: SHADE, dark: '#4b4c49' }); } for (const u of [1.5, .75]) fill(g, box(m * u, y + .4, .5, 2.2), .02, GLASS, 1); }
  k.box(-a - .1, a + .1, h, h + .2, z0 + 2.5, z1 + .3, WHITE, { skip: '' }); const c = z1 - .75, H = h + 4.6; k.box(-.24, .24, h, H, c - .24, c + .24, WHITE); for (const q of [[-1, 1, c - .24, c + .24], [-.24, .24, c - 1, c + 1]]) k.box(q[0], q[1], H - 1.6, H - 1.1, q[2], q[3], WHITE, { skip: '' });
}
// ---- entrance: podium with steps, reddish piers, three dark doors, the folded canopy, planters -----------------------------------------------------------------
{
  k.box(-7, 7, -3, FL, ZF, 24.4, '#b1ada2', { skip: 'b' }); const f = k.at(0, 22.36), DOORS = [-4.1, 0, 4.1];
  k.box(-5.75, 5.75, FL, y0, 20, 20.15, PINK, { skip: 'bt' }); for (const [u, w, z] of [[-5.3, .8, 21.3], [-2.3, .75, 22.35], [2.3, .75, 22.35], [5.3, .8, 21.3]]) k.box(u - w / 2, u + w / 2, FL, y0, 20, z, PINK, { skip: 'bt' });
  for (const u of DOORS) { const g = k.at(u, 20.5), w = u ? 1.9 : 2.3; g.box(-w / 2 - .5, w / 2 + .5, FL, y0, -.1, 0, '#8d776c', { skip: 'nb' }); leaves(g, 0, FL, w, 3, { d: -.03, n: 2, hex: '#3a2a26', panels: [[.05, .3, 'panel'], [.34, .94, 'glass']], glass: '#4a3a32', lit: u === 0, handle: '#b59a62' }); g.box(-w / 2 - .12, w / 2 + .12, FL + 3, FL + 3.14, 0, .1, '#57433c', { skip: 'n' }); }
  f.box(-6, 6, FL, FL + .22, -2.4, -2.1, '#7d6a62', { skip: 'nb' });
  foldedCanopy(k, { x0: -6.9, x1: 6.9, z0: 20.05, z1: 24.6, y: y0, folds: 5, rise: .62, drop: .35, t: .2, edge: SALMON, soffit: '#cbb9a9', top: '#b7a99b' });
  flight(k, -4.2, 4.2, 24.4, FL, .05, { rise: .165, tread: .36, hex: '#b9b5aa', deep: 3 }); for (const s of [-1, 1]) { k.box(s * 5.6 - 1.4, s * 5.6 + 1.4, -2, FL + .3, 24.4, 25.7, '#a8a59b', { skip: 'b' }); k.cyl(s * 5.6, 25.05, FL + .3, FL + .95, .5, .85, 10, '#77736a', { cap: true }); shrub(k, s * 5.6, 25.05, FL + .85, .85, { h: .55, seed: s + 5, hex: '#3f5a38' }); }
  for (const s of [-1, 1]) handrail(k, [[s * 7.2, FL, 23], [s * 9.4, .7, 23.9], [s * 12.6, .1, 23.9]], { h: .95, step: 1.2, hex: '#8f9391' }); k.box(7, 12.6, -2, .5, 22.8, 23.7, '#b1ada2', { skip: 'b' });
}

await publish(k, {
  id: 'daejeon-daeheung-dong-cathedral', name: '대전 대흥동성당', en: 'Daeheung-dong Cathedral', gu: '대전 중구', enGu: 'Jung-gu, Daejeon', lat: 36.326583, lon: 127.426489, ry: 2.0123, near: 2200,
  yard: { level: 55.9, outline: [[-13.8, -26], [13.8, -26], [13.8, 26], [-13.8, 26]], edge: 3, reach: 14 }, footprint: [[-14, -26.2], [14, -26.2], [14, 26.2], [-14, 26.2]],
  coll: [block(X + .4, L, EAVE + 1, 0, (ZF + Z0) / 2), [-5.75, 5.75, ZF, 20.15, 18], [-2.7, -1.9, 20.15, 22.35, 5], [1.9, 2.7, 20.15, 22.35, 5], [-5.7, -4.9, 20.15, 21.3, 5], [4.9, 5.7, 20.15, 21.3, 5], [-7, 7, ZF, 24.4, FL], ...[0, 1, 2, 3, 4].map(i => [-4.2, 4.2, 24.4 + i * .36, 24.76 + i * .36, FL - .167 * (i + 1)]), ...[-1, 1].map(s => [s * 5.6 - 1.4, s * 5.6 + 1.4, 24.4, 25.7, 1.35]), [7, 12.6, 22.8, 23.7, .5], [-X - .7, X + .7, Z0 - .5, 25.8, .05]],
  code: '79/0006430000000/25',
  documented: 'cathedral of the 1960s, 1,165.9 m2, an example of Korean modernist church building: a bell tower that restates the Gothic in modern form, a hall of reinforced concrete frames without columns, a folded plate canopy cantilevered over the main entrance. The stepped slabs with their slots, the pierced lantern, the cross with arms to all four sides, the canopy and the window groups of the front follow the official photographs.',
  estimated: 'length, width and heading come from the mapped outline of 52 x 27.5 m. Heights (tower 36 m, top of the cross 40 m), the long sides, the rear and the colours of the glass are read by eye or assumed; the paintings and reliefs inside are not modelled.',
});
