// House at Jongsin-ri, Gimje (about 1936), said to have belonged to a Japanese farm: a Japanese timber frame of two storeys under two
// Korean roofs with curved eaves and round rafters. The low upper storey stands back behind the lower roof and has a band of windows.
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { shrub } from '../churches-east/parts-yard.mjs';
import { cloudPine } from '../modern-east/parts-yard.mjs';
import { yardWall } from '../houses4/parts-roofs.mjs';
import { platform, tiledRoof, tint, whiteHouse } from './parts-frame.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(220), WOOD = '#3b2f29', WHITE = '#eae8e1', Y = .55, LOW = 3.05, UP = 3.75, TOP = 5.1, X = 7, Z = 3.45, U = 6.45, V = 2.6, coll = [];
tint({ wood: WOOD, tip: '#cfcabb', soffit: '#d5d0c3', gable: '#d8d4c8', tile: '#4b4742', tileHi: '#79736a', ridge: '#3a3835' });

platform(k, -X - .95, X + .95, -Z - .85, Z + 1, Y - .06, { hex: '#a29c90', top: '#aba598', block: 3.2 }); coll.push([-X - .95, X + .95, -Z - .85, Z + 1, Y - .06]);

// ---- ground floor: posts at bays of six feet on bell shaped footings, three rails, grey strip at the foot ----
const px = [-7, -4.6, -2.2, .2, 2.6, 4.8, 7], pz = [-Z, -1.2, 1.1, Z], glass = { kind: 'glass', h: 1.95, y: Y + .16, grid: [1, 2], bar: '#4b3a30', panel: .2 }, high = { w: 1.5, h: .85, y: Y + 1.2, grid: [1, 2], bar: '#4b3a30' };
whiteHouse(k, px, pz, Y, LOW, {
  front: [[{ ...glass, w: 2 }], [], [{ ...glass, w: 1.4, lit: true }], [], [{ ...glass, w: 1.8, h: 1.45, y: Y + .7, panel: 0 }], []],
  right: [[], [], []], back: [[], [high], [{ ...high, lit: true }], [{ kind: 'door', w: .95, h: 1.95, y: Y + .16, leaves: 1, grid: [3, 4] }], [high], []], left: [[], [high], []],
}, { wood: WOOD, white: WHITE, rails: [Y + .42, Y + 1.12, Y + 1.88], wave: .025, thick: .13, post: .2, foot: [.36, '#a6a7a4'] });
roof(k, { EX: X + 1.15, EZ: Z + 1.15, eave: LOW + .08, rise: 1.68, plate: LOW, wallX: X, wallZ: Z, split: .42, lift: .3, pitch: .5, rows: 2, rafters: .6, relief: true, buried: true });

// ---- upper storey: white panels between the posts, dark windows in the middle bays ----
k.box(-U, U, LOW + .3, UP, -V, V, WHITE, { skip: 'bt' });
const ux = [-U, -4.3, -1.9, .5, 2.9, U], small = { h: .58, y: UP + .42, leaves: 4, grid: [1, 1], bar: '#4b3a30' };
whiteHouse(k, ux, [-V, 0, V], UP, TOP, {
  front: [[], [{ ...small, w: 2.1 }], [{ ...small, w: 2.1, lit: true }], [], []], back: [[], [{ ...small, w: 1.8 }], [{ ...small, w: 1.8, lit: true }], [], []], right: [[], []], left: [[{ ...small, w: 1.1, leaves: 2 }], []],
}, { wood: WOOD, white: WHITE, rails: [UP + .3], wave: .015, thick: .12, post: .17, stone: null });
tiledRoof(k, U, V, TOP, { over: 1, rise: 1.95, split: .5, lift: .34, pitch: .5, rafters: .6 });

// ---- front garden: concrete path with a kerb, clipped junipers in a row, a low conifer hedge, block wall at the lane ----
k.box(-1.6, 1, -2, .06, Z + 1, 9.6, '#a8a295', { skip: 'bn' }); k.box(-7.4, 7.6, -2, .06, Z + 1, Z + 2.1, '#a8a295', { skip: 'bn' }); coll.push([-1.6, 1, Z + 1, 9.6, .06], [-7.4, 7.6, Z + 1, Z + 2.1, .06]);
k.box(-1.6, 1, -.5, Y - .32, Z + 1, Z + 1.32, '#b2ac9f', { skip: 'bn' }); coll.push([-1.6, 1, Z + 1, Z + 1.32, Y - .32]);
[[-6.4, 7.3, 2.5], [-3.3, 7, 2.9], [2.4, 6.9, 2.6], [4.9, 7.2, 2.4], [7.2, 6.8, 2.2]].forEach(([x, z, h], i) => cloudPine(k, x, z, h, { seed: i + 3, y: -.1 }));
[[-5, 8.8, .7], [-2.6, 8.9, .55], [1.9, 8.7, .5], [3.7, 9, .65], [6.3, 8.8, .6], [-7.8, 8.4, .8]].forEach(([x, z, r], i) => shrub(k, x, z, -.1, r, { hex: ['#3f5a33', '#56713a', '#4a6538'][i % 3], seed: i + 9 }));
yardWall(k, [9.4, 9.4], [9.4, -5.4], 1.35, { block: .42, hex: '#b5ada0' }); coll.push([9.28, 9.52, -5.4, 9.4, 1.4]);

coll.push([-X, X, -Z, Z, 6.4]);
await publish(k, {
  id: 'gimje-jongsin-house', place: 'gimje', record: '79-0002200000000-35', name: '김제 종신리 한 일 절충식 가옥', en: 'Korean and Japanese Style House, Jongsin-ri, Gimje',
  ...anchor([35.790558, 126.820561], 0, [.1, .6], -.0614), town: false,
  footprint: [[-8.4, -4.8], [8.4, -4.8], [8.4, 5.2], [-8.4, 5.2]], coll,
  documented: 'House of about 1936, two storeys, 168.26 m2 in all, said to have belonged to a Japanese farm that shipped rice from the area: a Japanese timber frame whose roofs use Korean methods. The two tiled roofs with curved eaves and round rafter ends, the low upper storey with its band of windows, the white walls with dark posts and three rails, the bell shaped footings, the concrete platform and the clipped junipers follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'that the front looks south, the split of the floor area over the two storeys, heights, the windows of the back and the left end, the exact place of plants, path and block wall.',
});
