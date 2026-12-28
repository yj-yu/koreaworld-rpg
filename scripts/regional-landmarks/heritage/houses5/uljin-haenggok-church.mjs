// Haenggok Church, Uljin (about 1934): a Korean house of four bays built from the timbers of a soldiers' lodging of the town fortress,
// long from east to west, white plaster between ochre posts, a door in the second bay and the name of the church on the middle post.
import { letters } from '../../../lib/modern-kit.mjs';
import { pot } from '../churches-east/parts-yard.mjs';
import { tree } from '../houses2/parts-garden.mjs';
import { platform, tiledRoof, tint, whiteHouse } from './parts-frame.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(286), OAK = '#a3632f', Y = .42, TOP = 3.2, X = 5.6, Z = 2.85, coll = [];
tint({ wood: '#8f5729', tip: '#c88a4a', tile: '#202a3a', tileHi: '#46536a', ridge: '#1b2230', gable: '#8a5a34', soffit: '#c9a273' });

// Concrete yard before the platform of rough stones.
const YARD = [[-7.2, 2.6], [7.2, 2.6], [7.2, 8.6], [-7.2, 8.6]];
k.box(-7.2, 7.2, -2.5, .04, 2.6, 8.6, '#b9b3a5', { amt: .02 }); coll.push({ pts: YARD, h: .04 });
for (const x of [-2.4, 2.4]) k.box(x - .015, x + .015, .04, .046, 3.9, 8.6, '#8f897c', { skip: 'bnsew' });
platform(k, -X - .75, X + .75, -Z - .7, Z + .85, Y - .06, { hex: '#a39a88', top: '#b8b1a2', block: .55 }); coll.push([-X - .75, X + .75, -Z - .7, Z + .85, Y - .06]);

// ---- walls ----
const px = [-X, -X + 2.75, -X + 5.8, -X + 8.75, X], pz = [-Z, 0, Z], pane = '#5d5a45', win = { w: 1.3, h: .82, y: Y + 1.15, grid: [3, 3], bar: '#b8874c', glass: pane };
whiteHouse(k, px, pz, Y, TOP, {
  front: [[win, { kind: 'vent', w: .55, h: .36, y: Y + 2.18, x: .02 }], [{ w: 1.6, h: 2, y: Y + .16, grid: [2, 4], panel: .26, bar: '#b57a3c', glass: pane, lit: true }], [win], [{ kind: 'door', x: .1, w: .95, h: 2.02, y: Y + .14, leaves: 1, grid: [6, 7], bar: '#b57a3c', paper: '#8b8370' }]],
  right: [[], [{ ...win, w: 1 }]], back: [[], [win], [{ ...win, lit: true }], []], left: [[{ ...win, w: 1 }], []],
}, { wood: OAK, white: '#efeee9', rails: [Y + .08, Y + 1.12, Y + 2.12], wave: .012, thick: .13, foot: [.3, '#cfcbc0'], right: { rails: [Y + 1.12, Y + 2.12] } });
tiledRoof(k, X, Z, TOP, { over: .95, rise: 2.35, split: .5, lift: .42 });

// ---- name board on the middle post, small plaque beside it, bell shaped lamp under the eave, step before the door ----
const zf = Z + .1; k.box(.08, .34, Y + .72, Y + 2.2, zf, zf + .06, '#8a5226', { skip: 'n' });
[...'행곡교회'].forEach((c, i) => letters(k.b, c, { x: .21, y: Y + 1.86 - i * .35, z: zf + .065, h: .22, hex: '#2a1d13', depth: .012, weight: .14 }));
k.box(.52, .86, Y + 1.98, Y + 2.24, Z, Z + .05, '#3a352f', { skip: 'n' }); k.box(-1.42, -1.26, TOP - .34, TOP - .16, Z + .14, Z + .3, '#f1e3bd', { bucket: 2, skip: 't' });
k.box(-2.35, -.45, -.5, Y - .2, Z + .85, Z + 1.2, '#aaa397', { skip: 'bn' }); coll.push([-2.35, -.45, Z + .85, Z + 1.2, Y - .2]);

// ---- persimmon tree in a round bed, flower pots along the edge of the yard ----
k.cyl(-2.9, 6.4, -.3, .34, .95, .95, 14, '#b3ada0', { cap: true }); tree(k, -2.9, 6.4, 4.6, 1.75, { y: .3, seed: 3 });
for (let i = 0; i < 8; i++) if (i !== 4) pot(k, -6.6 + i * 1.75, 8.25, .04, .7 + (i % 3) * .2, i % 3 ? '#3a4348' : '#3c6a9c');

coll.push([-X, X, -Z, Z, 4.6]);
await publish(k, {
  id: 'uljin-haenggok-church', place: 'uljin', record: '79-0002860000000-37', name: '울진 행곡교회', en: 'Haenggok Church, Uljin',
  ...anchor([36.970588, 129.377607], 0, [.1, -.2], 2.4544 - Math.PI), town: false,
  footprint: [[-6.7, -4], [6.7, -4], [6.7, 8.7], [-6.7, 8.7]], coll,
  documented: 'First church of the Uljin area, about 1934, one storey of 63.7 m2, built from the timbers of a soldiers\' lodging of the old town fortress. The plan is long from east to west, the main door is in the south side with windows left and right of it, and the pulpit stands to the right inside (the inside is not modelled). Four bays of unequal width, the high rail, the vent, the lattice door at the right end, the name on the middle post, the blue tiles and the tree in its round bed follow the photographs of the record. Place, heading and eaves from the regional map.',
  estimated: 'the back and the ends, heights, rafters, the size of the concrete yard, the flower pots. The low white lean-to on the left and the newer brick church beside it are not part of the model.',
});
