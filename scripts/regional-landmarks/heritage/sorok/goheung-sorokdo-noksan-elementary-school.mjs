// Former Noksan Elementary School on Sorokdo (1935): one long storey of red brick between piers under a tiled gable roof. At its west
// end a flat concrete slab with a deep edge covers the entrance and a small room; on the hill side stand low flat roofed wash rooms.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-noksan-elementary-school.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { cornice } from '../churches-east/parts-walls.mjs';
import { board, shrub } from '../churches-east/parts-yard.mjs';
import { chimney } from '../churches2/parts-brickwork.mjs';
import { COVER, gable, gutter } from '../modern-east/parts-roofs.mjs';
import { publish, range } from '../stations/parts-site.mjs';
import { body, bricks, centres, door, pediment, piers, row, win } from './parts-fabric.mjs';
import { slabRoof, stainedEdge } from './parts-concrete.mjs';

const k = new Kit({ seed: 1935, rough: .92 }), { PI } = Math;
const TONES = ['#9c4a36', '#96442f', '#a24f39', '#994632', '#8f412f', '#a04c38'], RED = '#8f3d2b', CON = '#a3a29b', FL = .3;
// Front +z is the lawn in the north, +x the entrance end. Main range x -21.6..16.8, z -5.2..5.2.
const X0 = -21.6, X1 = 16.8, Z = 5.2, EAVE = 3.9, PITCH = .56, XM = (X0 + X1) / 2, L = X1 - X0, BAY = L / 8, U = centres(8, BAY);
const skin = bricks(TONES), open = { tw: 0, sillHex: CON, sillW: .24, sillOut: .1, frame: '#6a5a4c', glass: '#22282b', nv: 2, nh: 1, d: .26, edge: .06 };
const pair = (u, y, w, h, g = .16) => row([u - w / 2 - g, u + w / 2 + g], y, w, h, open);

// ---- main range: eight bays, a pair of openings in each, taller ones towards the lawn -----------------------------------------------------------
{
  const front = U.flatMap(u => pair(u, .95, 1.42, 1.75)), back = U.flatMap((u, i) => (i === 6 ? [door(u, FL, 1.5, 2.2, { n: 2, hex: '#5b4a3e' })] : pair(u, 1.05, 1.36, 1.3)));
  const end = [win(-2.6, 1, 1.3, 1.5, open), win(2.6, 1, 1.3, 1.5, open)], F = body(k, [X0, X1], [-Z, Z], [-3, EAVE], RED, { holes: { s: front, n: back, w: end, e: [] }, skin, glow: 0, t: .32 });
  for (const s of 'snew') F[s].box(-F[s].half - .04, F[s].half + .04, -3, .22, 0, .05, '#77706a', { skip: 'nb' });
  for (const [f, y, h] of [[F.s, .95, 1.75], [F.n, 1.05, 1.3]]) {
    piers(f, [...Array(9).keys()].map(i => -L / 2 + i * BAY + (i ? i === 8 ? -.22 : 0 : .22)), .44, -.5, EAVE - .3, .16, TONES);
    // Each bay is a shallow field: brick frame round it, a concrete lintel across both openings.
    U.forEach((u, i) => { if (f === F.n && i === 6) return; f.box(u - 1.72, u + 1.72, y + h, y + h + .16, 0, .05, CON, { skip: 'n' }); for (const m of [-1, 1]) f.box(u + m * 1.78 - .08, u + m * 1.78 + .08, y - .1, EAVE - .62, 0, .06, TONES[4], { skip: 'nb' }); f.box(u - 1.86, u + 1.86, EAVE - .62, EAVE - .52, 0, .06, TONES[4], { skip: 'n' }); });
    cornice(f, -L / 2, L / 2, [[EAVE - .3, EAVE - .18, .07], [EAVE - .18, EAVE, .16]], TONES[0], { ends: '' });
  }
  const top = EAVE + Z * PITCH, slit = win(0, EAVE + .7, .42, .8, { ...open, nv: 1, nh: 1, sillHex: null });
  for (const s of 'ew') pediment(F[s], Z, EAVE, top, RED, { skin, holes: [slit] });
  const r = k.at(XM, 0), cover = { ...COVER.tile, rows: 4, lo: '#50504e', hi: '#747370', ridge: '#3b3b3a', under: '#8a7f70', edge: '#b7b3a8' };
  gable(r, { X: L / 2, Z, top: EAVE, pitch: PITCH, over: .55, end: .5, cover, board: '#cfcbc0' });
  gutter(k, X0, X1 - .3, EAVE - .1, Z + .55, [-12, -2.4, 7.2].map(x => x + .3), { hex: '#6f6b64', wall: Z + .1 });
}
// ---- entrance end: a room of brick with two windows and a door, the recess before the entrance, the slab over all of it ------------------------------
{
  const x0 = X1, x1 = 21.4, zr = 1.9, H = 3.05, F = body(k, [x0, x1], [-6, zr], [-3, H], RED, { holes: { e: [win(-2.3, .95, 1.55, 1.35, { ...open, nv: 1 }), door(-.3, FL, .85, 2.35, { n: 1, hex: '#6d6052', panels: [[.05, .4, 'panel'], [.46, .95, 'glass']] }), win(1.9, .95, 1.75, 1.35, { ...open, nv: 1 })], s: [door(-.7, FL, 1.5, 2.3, { n: 2, hex: '#53463c', d: .22 })], n: [win(0, 1, 1.5, 1.3, open)] }, skin, glow: 0, skip: 'w' });
  piers(F.e, [-F.e.half + .3, F.e.half - .3], .6, -.5, H, .06, TONES);
  k.box(x0, x1, -3, FL, zr, 6, '#8a4a3c'); k.box(x1, x1 + .7, -3, FL / 2, zr + .3, 6, '#8a4a3c'); // red floor of the recess
  body(k, [x1 - 1, x1], [4.7, 6], [-1, H], RED, { skin, glow: 0 }); range(3, i => k.box(x0 + .02, x0 + .1, FL, 2.7, zr + .7 + i * .9, zr + 1.3 + i * .9, i === 1 ? '#2b2624' : '#5d5047', { skip: 'wb' }));
  slabRoof(k, [x0 + .02, x1 + 1.1], [-6.7, 7], H, H + .2, 1.05, { hex: CON }); stainedEdge(k.at(x1 + 1.1, .15, PI / 2), 6.85, H, H + 1.05, CON); stainedEdge(k.at((x0 + x1 + 1.12) / 2, 7), (x1 + 1.1 - x0) / 2, H, H + 1.05, CON);
}
// ---- wash rooms on the hill side, joined by a covered passage ---------------------------------------------------------------------------------------
{
  const low = { ...open, nv: 1, d: .2 }, A = body(k, [-20.2, -12.6], [-12.6, -8.6], [-3, 2.55], RED, { holes: { s: row([-2.6, -.6], 1.5, .8, .6, low), n: row([-2.4, 0, 2.4], 1.5, .8, .6, low), w: [win(0, 1.5, .8, .6, low)], e: [win(-.8, 1.5, .8, .6, low)] }, skin, glow: 0 }), B = body(k, [-15.9, -13.2], [-8.6, -Z], [-3, 2.4], RED, { holes: { e: [win(0, 1.1, 1.3, .9, low)], w: [door(0, .1, 1.1, 2, { n: 1, hex: '#5b4a3e' })] }, skin, glow: 0, skip: 'sn' });
  piers(A.n, [-3.6, 3.6], .4, -1, 2.55, .08, TONES); piers(B.e, [-1.5, 1.5], .3, -1, 2.4, .06, TONES);
  slabRoof(k, [-20.7, -12.1], [-13.1, -8.1], 2.55, 2.63, .24, { hex: CON }); slabRoof(k, [-16.3, -12.8], [-8.4, -Z - .16], 2.86, 2.93, .2, { hex: CON });
  chimney(k, -18.6, -9.3, 2.5, 4.1, .62, .62, { tones: TONES }, { cope: CON, pots: 0 });
}
// Unmown grass at the walls and an old hedge plant or two: the building stands empty.
for (const [x, z, r] of [[-18, 6.6, .5], [-7.4, 6.4, .4], [3.6, 6.5, .45], [12.2, -6.4, .6], [-4.4, -6.5, .5], [-21, -14, .8]]) shrub(k, x, z, 0, r, { h: r * .7, hex: '#6d7f43', seed: 7 + Math.round(x) });
board(k, 18.6, 9.4, 0, .1);

await publish(k, {
  id: 'goheung-sorokdo-noksan-elementary-school', name: '고흥 소록도 구 녹산초등학교 교사', en: 'Former Noksan Elementary School, Sorokdo, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.50937, lon: 127.120336, ry: -2.9084, town: false,
  yard: { level: 12, outline: [[-22, -7], [22, -7], [22, 7], [-22, 7]], edge: 1, reach: 8 },
  footprint: [[-22.4, -13.6], [-12, -13.6], [-12, -7], [22.8, -7], [22.8, 7.2], [-22.4, 7.2]],
  coll: [[X0, X1, -Z, Z, 5.4], [X1, 21.4, -6, 1.9, 3.9], [X1, 21.4, 1.9, 6, FL], [20.4, 21.4, 4.7, 6, 3], [-20.2, -12.6, -12.6, -8.6, 2.8], [-15.9, -13.2, -8.6, -Z, 3]],
  code: '79/0000730000000/36',
  documented: 'school of 1935 for children who were patients of the hospital, one storey, 451.9 m2: a long main range, wash rooms and toilets joined to it by a passage, set up on the island itself. Red brick between piers, pairs of openings under concrete lintels, the gable with its slit, the grey tiles, the slab with the deep edge over entrance and end room, and the small flat roofed rooms with a chimney follow the official photographs, which show it empty and without glass in most openings.',
  estimated: 'length and heading come from the mapped outline of 44 by 13 m; that the entrance end is the western one follows from the slope and the road. Eight bays, all heights, the east end and the plan of the wash rooms are read by eye or assumed. The rooms inside are not shown.',
});
