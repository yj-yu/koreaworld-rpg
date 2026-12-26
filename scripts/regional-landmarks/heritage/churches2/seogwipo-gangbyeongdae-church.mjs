// Gangbyeongdae Church, Daejeong (1952), built by army engineers for the training centre at Moseulpo: long low hall of dark
// basalt rubble with white pointed windows, a square tower with open porch arches, a copper brown spire and a sheet roof.
//   node scripts/regional-landmarks/heritage/churches2/seogwipo-gangbyeongdae-church.mjs
import { letters } from '../../../lib/modern-kit.mjs';
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, coping, pierce, pointed, rubble, surround } from '../churches-east/parts-walls.mjs';
import { gable } from '../churches-east/parts-roofs.mjs';
import { board, flight, shrub } from '../churches-east/parts-yard.mjs';
import { archDoor, wall } from './parts-openings.mjs';
import { cap, corners, cross, pinnacle, spire, stage } from './parts-tower.mjs';

const k = new Kit({ seed: 38, rough: .92 }), BED = '#807a70', WHITE = '#eceae3', BASALT = ['#544c44', '#61584d', '#484139', '#6b6153', '#575047'], LEAD = '#4a3a33', COPPER = '#6b4338', BLUE = '#3f78a8', RUBBLE = { h: .52, w: 1.05, tones: BASALT, d: .05, gap: .028 };
const HW = 5.35, ZB = -28.4, ZF = 23.5, EAVE = 3.75, RIDGE = 6.5, BASE = -3, win = { trim: WHITE, tw: .17, td: .07, frame: '#d9d7cf', nv: 2, nh: 3, edge: .05 };
const stones = (f, P, holes) => rubble(f, P, holes, { ...RUBBLE, h: .6, w: 1.2, y0: 0 });
const face = (f, P, holes, o) => { wall(f, P, holes, BED, { t: .4, ...win, ...o }); stones(f, P, holes); };

// ---- hall: twelve bays, a white pier strip at each end, sheet roof ----------------------------------------------------
for (const s of [1, -1]) {
  const f = k.at(s * HW, (ZB + ZF) / 2, s * Math.PI / 2), L = (ZF - ZB) / 2, bay = 2 * L / 13, H = [], door = s < 0 ? 9 : 4;
  for (let i = 0; i < 13; i++) { const u = -L + bay * (i + .5); H.push(i === door ? pointed(u, 0, 1.25, 2.75) : pointed(u, 1.05, .95, 1.85, { n: 4 })); }
  const D = H[door], W = H.filter(h => h !== D), P = box(0, BASE, 2 * L, EAVE - BASE);
  wall(f, P, H, BED, { ...win, t: .4, tw: 0, sillHex: null, lit: 0 }); stones(f, P, H);
  for (const h of W) { surround(f, h, .17, .07, WHITE); const [a, b] = h; f.box(a[0] - .2, b[0] + .2, a[1] - .14, a[1], 0, .13, WHITE, { skip: 'n' }); }
  archDoor(f, D, 2, { d: .3, hex: '#6a4a38', trim: WHITE, tw: .17, spokes: 1 });
  for (const u of [-L + .18, L - .18]) f.box(u - .2, u + .2, BASE, EAVE, 0, .08, WHITE, { skip: 'nb' });
  f.box(-L, L, EAVE - .22, EAVE, 0, .1, WHITE, { skip: 'nb' });
}
gable(k, { X: HW + .45, z0: ZB - .25, z1: ZF - .45, eave: EAVE - .05, ridge: RIDGE, hex: BLUE, seam: '#5a90bd', pitch: 1.3, soffit: '#cfd2d0', fascia: '#35688f', t: .12 });
{ // rear gable with three windows, estimated
  const f = k.at(0, ZB, Math.PI), P = [[-HW, BASE], [HW, BASE], [HW, EAVE], [0, RIDGE - .2], [-HW, EAVE]], H = [pointed(-3, 1.05, .95, 1.85), pointed(0, 1.5, 1.2, 2.6), pointed(3, 1.05, .95, 1.85)];
  face(f, P, H); for (const s of [-1, 1]) f.box(s * (HW - .18) - .2, s * (HW - .18) + .2, BASE, EAVE, 0, .08, WHITE, { skip: 'nb' });
}
{ // front wall: it stands above the roof with a level shoulder on both sides and a white coping
  const f = k.at(0, ZF), P = [[-HW - .15, BASE], [HW + .15, BASE], [HW + .15, 4.85], [3.7, 4.85], [2.2, 6.95], [-2.2, 6.95], [-3.7, 4.85], [-HW - .15, 4.85]], H = [-4.1, 4.1].map(u => pointed(u, 1.05, 1, 2.05));
  face(f, P, H); coping(f, P.slice(2).reverse(), .2, -.5, .1, WHITE); const g = f.at(0, -.42, Math.PI);
  g.poly([[-HW - .15, EAVE - .3, 0], [HW + .15, EAVE - .3, 0], [HW + .15, 4.85, 0], [3.7, 4.85, 0], [2.2, 6.95, 0], [-2.2, 6.95, 0], [-3.7, 4.85, 0], [-HW - .15, 4.85, 0]], BED);
  for (const s of [-1, 1]) { f.box(s * HW - .2, s * HW + .2, BASE, 4.85, 0, .09, WHITE, { skip: 'nb' }); const e = f.at(s * (HW + .15), -.21, s * Math.PI / 2); e.poly([[-.21, BASE, 0], [.21, BASE, 0], [.21, 4.85, 0], [-.21, 4.85, 0]], WHITE); }
}
// ---- tower: porch open on three sides, two storeys of windows -----------------------------------------------------------
{
  const w = 2.55, X = [-w, w], Z = [ZF, ZF + 5.15], R = pointed(0, .15, 2.5, 4.1), A = pointed(0, .15, 1.75, 3.75);
  const storey = (y0, y1, sets, skip) => { const F = stage(k, X, Z, [y0, y1], BED, { sets, skip, t: .55, skin: (f, h) => rubble(f, box(0, y0, 2 * f.half, y1 - y0), h, { ...RUBBLE, y0: Math.max(0, y0) }) }); corners(F, y0, y1, .3, .08, WHITE, skip ? 'sew' : 'senw'); return F; };
  const F = storey(BASE, 5, [{ on: 's', P: R, bare: 1 }, { on: 'ew', P: A, bare: 1 }], 'n');
  for (const [f, P] of [[F.s, R], [F.e, A], [F.w, A]]) surround(f, P, .24, .1, WHITE);
  { // inside of the porch: floor, vault and the door of the hall
    const i = w - .55, z0 = ZF, z1 = ZF + 4.6; k.poly([[-w, .15, Z[1]], [w, .15, Z[1]], [w, .15, z0], [-w, .15, z0]], '#a7a39a'); k.poly([[-w, 4.9, z0], [w, 4.9, z0], [w, 4.9, Z[1]], [-w, 4.9, Z[1]]], '#cfccc3');
    const n = k.at(0, z1, Math.PI), e = k.at(i, (z0 + z1) / 2, -Math.PI / 2), o = k.at(-i, (z0 + z1) / 2, Math.PI / 2), h = (z1 - z0) / 2;
    for (const [f, W2, H, off] of [[n, 2 * i, R, 0], [e, 2 * h, A, .275], [o, 2 * h, A, -.275]]) pierce(f, box(0, .1, W2, 4.8), [H.map(([u, y]) => [u + off, y])], '#d5d2c8', { t: 0 });
    const d = k.at(0, z0 + .02), D = pointed(0, .15, 1.9, 3.1); d.poly([[-i, .15, 0], [i, .15, 0], [i, 4.9, 0], [-i, 4.9, 0]], '#d5d2c8'); const q = d.at(0, .34); archDoor(q, D, 2.2, { d: .32, hex: '#7b8788', panels: [[.04, .96, 'glass']], head: '#4a5a60', trim: WHITE, tw: .14, td: -.24, spokes: 3 });
  }
  let y = cap(k, X, Z, 5, [[.28, .12]], WHITE);
  storey(y, 8.55, [{ on: 'sew', P: pointed(0, 5.95, 1.05, 1.95), ...win }]); y = cap(k, X, Z, 8.55, [[.26, .12]], WHITE);
  letters(k.b, '강병대교회', { x: 0, y: y + .12, z: Z[1] + .06, h: .42, hex: WHITE, weight: .14, depth: .05, track: .3 });
  storey(y, 12.2, [{ on: 'senw', P: pointed(0, 9.75, 1.05, 1.95), ...win, kind: 'louvre', slat: '#6d6a64' }]);
  y = cap(k, X, Z, 12.2, [[.5, .1], [.16, .24]], WHITE); const zc = (Z[0] + Z[1]) / 2;
  for (const s of [-1, 1]) for (const v of [-1, 1]) pinnacle(k, s * 2.25, zc + v * 2.25, y, { w: .5, h: .3, tip: 1.05, hex: LEAD, n: 8 });
  spire(k, 0, zc, y, 6.1, 1.5, { n: 8, hex: COPPER, flare: 1.12, bands: 5 }); cross(k, 0, zc, y + 6, 1.7, '#8b7a55', { ball: .11, t: .07 });
}
flight(k, -1.7, 1.7, ZF + 5.15, .15, -.3, { hex: '#8f8b83', rise: .15 });
for (let i = 0; i < 6; i++) shrub(k, -HW - 1.3, ZB + 3 + i * 3.8, -.1, .55, { h: .5, seed: 60 + i });
board(k, 5.2, ZF + 3.6, -.1, .2);

await finish(k, {
  id: 'seogwipo-gangbyeongdae-church', name: '남제주 강병대교회', en: 'Gangbyeongdae Church, Daejeong', gu: '서귀포', enGu: 'Seogwipo', lat: 33.226679, lon: 126.257399, ry: 1.717, near: 1500, night: 1,
  footprint: [[-6, -28.9], [6, -28.9], [6, 28.9], [-6, 28.9]], coll: [[-HW - .15, HW + .15, ZB, ZF, 6.5], [-2.55, 2.55, ZF, ZF + 5.15, 12.5]],
  notes: source(38, '79/0000380000000/50') + ': church of the first army training centre at Moseulpo, 1952, by engineer troops, walls of Jeju basalt, timber trusses and a sheet metal roof, 594.48 m2. Plan 57.5 x 11.5 m from the regional map. Tower with porch arches, white bands and window surrounds, letters, corner points, spire and the blue roof follow the official photographs. Heights are read off the photographs. Number of window bays, the rear gable, the place of the side doors and the shrubs are estimated.',
});
