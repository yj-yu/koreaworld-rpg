// Upper Daeungjeon of Janggoksa: the older of the two main halls of one temple, low and long under a gable roof with plank gables.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/cheongyang-janggoksa-upper-daeungjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard } from './parts-doors.mjs';
import { DANCHEONG, timberHall } from './parts-hall.mjs';
import { STONES, SOURCE, groundOf, terrace, block, flight, stoneFace } from './parts-yard.mjs';

const lat = 36.417621, lon = 126.860266, ry = .0491, G = groundOf(lat, lon, ry), k = new Kit({ seed: 17 });
// The slope rises to the east. The floor clears it there, so the west end stands on a high field stone wall.
const Y = 2.55, yard = 1.75, p = { ...DANCHEONG, column: '#9a5a3f', plaster: '#a5604a', gableWall: '#8c4a3a', transom: '#8f4c3b', door: '#c8b78e', lattice: '#b9a67c', paper: '#e4dcc6', panel: '#c2ae84', motif: '#a88f62', gable: '#6b2429' };
const door = { t: 'door', leaves: 4, lattice: 'grid', foot: .2, head: .13 }, red = { t: 'wall', rails: [.33, .72] };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [3.55, 3.9, 3.55], bz: [3.05, 3.05], colH: 2.85, over: [1.55, 2.15], rise: 3.05, r: .23, p, lift: .3,
  // Old fashioned sets: only one between two columns, tongues short and drooping.
  set: { steps: 2, out: .3, h: .3, tongues: ['down', 'down', 'blunt'], half: .44 }, between: { s: [1, 1, 1], n: [1, 1, 1] },
  faces: { s: [{ ...door, open: [1, 2] }, { ...door, open: [1, 2] }, { ...door, lit: [2] }], n: [red, { t: 'door', leaves: 2, lattice: 'slat', foot: .3 }, red], w: red, e: [red, { t: 'door', leaves: 2, lattice: 'grid', foot: .3 }] },
});
signboard(k.at(0, 0, 0, Y), hall.y1 + .2, hall.Z + .72, 2, .68, { bg: '#26221e', ink: '#d9d2c0', rim: '#5d2a24' });

// Low base of the hall on the narrow yard of the upper precinct.
terrace(k, block(6.35, 4.35, -4.2), Y, () => yard, { to: yard - .1, w: .8, h: .34, floorHex: '#a59a86', deep: 1 });
const P = [[-7.7, 9.6], [6.9, 9.6], [6.9, -4.9], [-7.7, -4.9]];
terrace(k, P, yard, G, { w: 1, h: .48, floorHex: '#b3ab9a', skip: [1, 2], cap: .2 });
stoneFace(k, P[1], P[2], yard, G, { w: 1, h: .48 });
flight(k, 0, 4.42, 2.1, Y, yard, { rise: .2, deep: .3, hex: '#a29a8a' }); flight(k, 5, 9.6, 1.9, yard, G(5, 11.6), { rise: .2, hex: '#a39a88', cheek: '#8f8676' });
for (const s of [-1, 1]) addStoneLantern(k.b, { x: s * 2.6, z: 6.9, y: yard, scale: .74 });
// Cobbled strip under the eaves drip line.
for (let i = 0; i < 26; i++) { const x = -6.2 + i * .5, r = .1 + k.rng() * .06; k.poly([[x - r, yard + .02, 5.25 + r], [x + r, yard + .02, 5.3 + r], [x + r, yard + .02, 5.3 - r], [x - r, yard + .02, 5.25 - r]], k.v(STONES.rubble[i % 5], .1)); }

await finishSite(k.b, {
  id: 'cheongyang-janggoksa-upper-daeungjeon', name: '청양 장곡사 상 대웅전', en: 'Upper Daeungjeon Hall of Janggoksa Temple, Cheongyang', gu: '충남 청양군', enGu: 'Cheongyang, Chungnam', lat, lon, ry, town: false,
  footprint: block(7.8, 9.8, -5.1), coll: [[-6.35, 6.35, -4.2, 4.35, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6], [-7.7, 6.9, -4.9, 9.6, yard]],
  notes: `Documented: three bays by two, gable roof, bracket sets on and between the columns, standing far above the lower hall of the same temple (${SOURCE('12|0001620000000|34')}); low base, round field stones under swelling columns (https://encykorea.aks.ac.kr/Article/E0048284). Place, heading and the 12.5 x 7.5 m size follow the mapped outline, which faces south by a few degrees; one source calls it south-east. From the official photographs by eye: red plastered walls, cream lattice doors, deep plank gables, drooping bracket tongues, two stone lanterns. Estimated: bay widths, heights, number of tongues, the yard, its retaining wall and the steps. The strokes on the board are not the real letters.`,
});
