// Lower Daeungjeon of Janggoksa: a small hall with rich brackets on two field stone terraces at the foot of the temple.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/cheongyang-janggoksa-lower-daeungjeon.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { SOURCE, groundOf, terrace, block, flight, shrub } from './parts-yard.mjs';

const lat = 36.417411, lon = 126.859706, ry = -.8713, G = groundOf(lat, lon, ry), k = new Kit({ seed: 23 });
const Y = 1.95, mid = .55, p = { ...DANCHEONG, column: '#9c3b30', beam: '#93382d', transom: '#8f3a2e', plaster: '#a34a3b', gableWall: '#b9a98a', door: '#8a8a76', lattice: '#77786a', paper: '#cfc9b4', panel: '#8f8f7c', motif: '#a99f78', gable: '#7a2f2a', tongue: ['#2c5f74', '#2f6656', '#3d7a66'] };
const door = { t: 'door', leaves: 2, lattice: 'diag', foot: .22, head: .12 }, red = { t: 'wall', rails: [.36, .76] };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [2.55, 3.1, 2.55], bz: [2.55, 2.55], colH: 2.65, over: [1.35, 1.95], rise: 2.7, r: .19, p,
  // Two sets in the wide middle bay, one in the others.
  set: { steps: 2, out: .29, h: .29, tongues: ['up', 'up', 'up'] }, between: { s: [1, 2, 1], n: [1, 2, 1] },
  faces: { s: [door, { ...door, leaves: 4, open: [0, 1, 2, 3], swing: 2.5 }, { ...door, lit: [0] }], n: red, w: [red, { ...door, lattice: 'slat' }], e: [{ ...door, lattice: 'slat' }, red] },
});
signboard(k.at(0, 0, 0, Y), hall.y1 + .22, hall.Z + .78, 1.75, .66, { bg: '#1f1d1b', ink: '#ece7da', rim: '#2f6656' });

const zf = 4.1, wide = 7.6;
terrace(k, block(5.6, zf, -3.6), Y, G, { w: .72, h: .34, floorHex: '#a3967f' });
terrace(k, block(wide, zf + 1.7, zf - .1), mid, G, { w: .78, h: .36, skip: [2], floorHex: '#8f8b6c' });
// Granite flight in the axis: over the upper wall, across the ledge, down to the yard.
const s = { rise: .19, tread: .31, hex: '#bdb5a8', cheek: '#a89f90' };
flight(k, 0, zf, 1.9, Y, mid, s); flight(k, 0, zf + 1.72, 2.1, mid, G(0, zf + 4.4), { ...s, tread: .34 });
// Field stone stairs beside the hall that climb towards the upper precinct.
for (let i = 0; i < 9; i++) { const z = 3.4 - i * .62, y = Math.max(G(-6.8, z - .3), G(-6.2, z - .3)) + .12; k.box(-7.35 + k.rng() * .1, -5.95 + k.rng() * .1, y - 1.6, y, z - .62, z, k.v('#94897a', .12), { skip: 'nb' }); }
// Stone bench and two boulders at the foot of the wall, plants on the ledge.
{ const x = 4.6, z = zf + 3, y = G(x, z); k.box(x - .8, x + .8, y + .42, y + .56, z - .28, z + .28, '#bcb6aa', { skip: '' }); for (const e of [-.55, .55]) k.box(x + e - .13, x + e + .13, y - .5, y + .42, z - .2, z + .2, '#a29c90'); }
for (const [x, z, r] of [[6.2, 7.1, .7], [7.3, 6.7, .5]]) shrub(k, x, z, G(x, z) - .1, r, '#80796d');
for (const x of [-6.6, -4.9, -3.2, 3, 4.7, 6.5]) shrub(k, x, zf + 1.1, mid, .32, '#58753f');

await finishSite(k.b, {
  id: 'cheongyang-janggoksa-lower-daeungjeon', name: '청양 장곡사 하 대웅전', en: 'Lower Daeungjeon Hall of Janggoksa Temple, Cheongyang', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', lat, lon, ry, town: false,
  footprint: block(7.8, 6.2, -5.2), coll: [[-5.6, 5.6, -3.6, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 5.6], [-wide, wide, zf, zf + 1.7, mid]],
  notes: `Documented: three bays by two, gable roof with bracket sets on and between the columns, much lower on the slope than the upper hall (${SOURCE('12|0001810000000|34')}); two sets in the wide middle bay, columns that taper, several terraces under a low base, facing south-west (https://encykorea.aks.ac.kr/Article/E0048289; the record of the Heritage Service says south-east). Place, heading and the 8.5 x 5.5 m body follow the mapped outline at the official point, whose long side faces south-west. From the official photographs by eye: two field stone walls with a flight in the axis, stairs on the left, diagonal lattice doors. Estimated: bay widths, heights, carving, depth of the ledge, stones and plants. The strokes on the board are not the real letters.`,
});
