// Jungakdan, the royal altar to the god of Gyeryongsan at Sinwonsa: shrine, middle gate and front gate in one axis inside flower walls.
// Run: node scripts/regional-landmarks/heritage/halls-chungcheong/gongju-gyeryongsan-jungakdan.mjs
import { finishSite } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { signboard, gateLeaves } from './parts-doors.mjs';
import { BARE, DANCHEONG, timberHall, ridgeFigures } from './parts-hall.mjs';
import { flowerWall, masonry } from './parts-walls.mjs';
import { SOURCE, groundOf, terrace, block, flight, shrub, wallBox } from './parts-yard.mjs';

const { PI, max, min } = Math;
const lat = 36.335451, lon = 127.184918, ry = -.7731, G = groundOf(lat, lon, ry, 42), k = new Kit({ seed: 83 }), coll = [];

// ---- shrine: brackets on all four sides, palace figures on the hips -------------------------------------------------------
const Y = 1.6, p = { ...DANCHEONG, column: '#6f3a2c', beam: '#643226', plaster: '#d9caa9', transom: '#5d3a2e', door: '#6d4a38', lattice: '#6d4a38', paper: '#ddd2b8', panel: '#7d563f', motif: '#4f7f6c', gable: '#8a5a43', bud: '#c86f62', tongue: ['#4b7a68', '#2f6656', '#56705f'], arms: ['#7c9a7e', '#8d4a38', '#4f7f6c'] };
const door = { t: 'door', leaves: 4, lattice: 'diag', step: .22, foot: .26, head: .1 }, plain = masonry({ share: .4 }), side = { t: 'wall', draw: plain }, rear = { t: 'wall', draw: masonry({ plain: true }) };
const hall = timberHall(k.at(0, 0, 0, Y), {
  bx: [2.75, 3.1, 2.75], bz: [2, 2.2, 2], colH: 2.95, kind: 'paljak', over: [2.2, 2.25], rise: 3.3, r: .21, p, split: .46, lift: .62, rafters: .7, pitch: .55, rows: 2,
  set: { steps: 2, out: .3, h: .29, tongues: ['up', 'bud', 'bud'], half: .38 }, between: { s: [2, 2, 2], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [{ ...door, lit: [2] }, { ...door, open: [1, 2] }, { ...door, lit: [1] }], n: rear, w: side, e: side },
});
ridgeFigures(k.at(0, 0, 0, Y), hall, 7);
signboard(k.at(0, 0, 0, Y), hall.y1 + .28, hall.Z + .85, 2.1, .74, { bg: '#1f1f1e', ink: '#e9e4d6', rim: '#2f6656' });
// Dressed base of 1.5 m over a lower grass terrace, three flights for the spirit way and the priests.
const zf = 5.1, court = .1, zc = 9;
terrace(k, block(6.4, zf, -4.7), Y, G, { kind: 'ashlar', w: 2, h: .5, floorHex: '#b8ae9c', skip: [2] });
terrace(k, block(7.6, zc, zf - .2), court, G, { w: 1.8, h: .6, floorHex: '#7d8a55', skip: [2] });
flight(k, 0, zf, 2.1, Y, court, { rise: .19, deep: .3, hex: '#b4aea2', cheek: '#a19b8f' });
for (const s of [-1, 1]) flight(k, s * 4.2, zf, 1.3, Y, court, { rise: .19, deep: .3, hex: '#a9a397', cheek: '#979184' });
const down = zc + flight(k, 0, zc, 2.3, court, G(0, zc + 3.6), { rise: .19, tread: .36, hex: '#aca69a', cheek: '#979184' });

// ---- gatehouses: low bare timber with masonry bays -------------------------------------------------------------------------
const bare = { ...BARE, column: '#5f4736', beam: '#664d3b', lintel: '#6d5340', infill: '#c9b48e', plaster: '#d5c4a0', gable: '#7d6552', transom: '#d5c4a0' };
const wall = { t: 'wall', draw: masonry({ window: true }) }, solid = { t: 'wall', draw: masonry() }, open = { t: 'open' }, slat = { t: 'door', leaves: 2, lattice: 'slat', step: .26, foot: .3 };
// Highest ground under a rectangle decides the floor.
const under = (x0, x1, z0, z1) => max(...[x0, (x0 + x1) / 2, x1].flatMap(x => [z0, z1].map(z => G(x, z))));
function house(x, z, turn, y, o) {
  const f = k.at(x, z, turn, y), h = timberHall(f, { p: bare, set: { steps: 0, out: 0, h: .08 }, bracketSides: '', double: false, r: .14, lod: 2, bases: false, sides: 5, pitch: .8, rows: 2, rafters: 1, lift: .2, drop: .25, over: [.7, 1], ...o });
  const a = h.X + .45, c = h.Z + .5, low = min(G(x - 4, z + 4), G(x + 4, z + 4), G(x, z)) - y;
  terrace(f, block(a, c), .02, () => low, { w: 2, h: .5, deep: 2.5, cap: .2, skip: [2], floorHex: '#b0a48e' });
  const [X, Z] = turn ? [h.Z, h.X] : [h.X, h.Z]; coll.push({ x: [x - X, x + X], z: [z - Z, z + Z], y, h, passage: o.passage }); return h;
}
// Middle gate: five bays, the way through in the middle.
const ym = under(-5.6, 5.6, 17.8, 21.3) + .12, zm = 19.55;
const mid = house(0, zm, 0, ym, { bx: [2.1, 2.2, 2.7, 2.2, 2.1], bz: [2.9], colH: 2.5, rise: 1.7, over: [.75, 1], faces: { s: [solid, wall, open, wall, solid], n: [slat, slat, open, slat, slat], e: rear, w: rear }, passage: 1.25 });
gateLeaves(k.at(0, zm + 1.2), 2.4, ym + .1, ym + 2.15, '#6b4634');
// Front gate: a raised roof over the door, a wing on each side, end wings that run back with their gables to the front.
const zg = 29.9, yg = under(-3, 3, 28.4, 31) + .1;
house(0, zg, 0, yg, { bx: [2.9], bz: [3.1], colH: 3.35, rise: 1.75, r: .18, over: [.75, 1.05], lift: .26, faces: { s: open, n: open, e: rear, w: rear }, passage: 1.25 });
gateLeaves(k.at(0, zg + .1), 2.5, yg + .12, yg + 2.7, '#5f3d2f'); k.at(0, zg + .1, 0, yg).beam([-1.4, 2.8, 0], [1.4, 2.8, 0], .16, .2, bare.beam, { ends: '' });
for (const s of [-1, 1]) {
  const y = under(s * 2, s * 6.5, 28.6, 31) + .08, ye = under(s * 6.6, s * 10, 24, 32) + .08, flip = a => (s > 0 ? a : [...a].reverse());
  house(s * 4.05, zg, 0, y, { bx: flip([2.4, 2.5]), bz: [2.7], colH: 2.35, rise: 1.45, over: [.15, .95], faces: { s: flip([slat, wall]), n: flip([rear, open]), e: rear, w: rear } });
  house(s * 8.25, 27.9, s * PI / 2, ye, { bx: [2.6, 2.6, 2.6], bz: [2.9], colH: 2.4, rise: 1.9, kind: 'paljak', split: .42, lift: .32, over: [.9, .95], faces: { s: [solid, wall, slat], n: [slat, slat, rear], e: s > 0 ? rear : wall, w: s > 0 ? wall : rear } });
}
flight(k, 0, zg + 2.1, 2.9, yg, G(0, zg + 4), { rise: .18, tread: .42, hex: '#a29a8a' });
flight(k, 0, zm + 2, 2.6, ym, G(0, zm + 4.2), { rise: .18, tread: .4, hex: '#a29a8a' });

// ---- spirit way of stone and brick, walls, planting -------------------------------------------------------------------------
for (const [a, c] of [[down, zm - 2.1], [zm + 4.2, zg - 2.2]]) for (let z = a; z < c - .3; z += 1.1) for (const [x0, x1, hex] of [[-.75, .75, '#b1a897'], [-1.15, -.8, '#98694e'], [.8, 1.15, '#98694e']]) {
  const h = (x, w) => G(x, w) + .05; k.poly([[x0, h(x0, z + 1.05), z + 1.05], [x1, h(x1, z + 1.05), z + 1.05], [x1, h(x1, z), z], [x0, h(x0, z), z]], k.v(hex, .1));
}
const W = 9.4, back = -7.4;
for (const run of [[[-6.1, zm], [-W, zm], [-W, back], [W, back], [W, zm], [6.1, zm]], [[-W, 23.4], [-W, zm]], [[W, zm], [W, 23.4]]]) {
  flowerWall(k, run, G); run.slice(1).forEach((q, i) => coll.push(wallBox(run[i], q, .55, max(G(...run[i]), G(...q)) + 1.8)));
}
for (const [x, z, r, hex] of [[-7.6, 33.4, .6, '#4f6d3a'], [-5.4, 33.2, .42, '#c0a030'], [-4.3, 33.4, .36, '#c9a92f'], [4.3, 33.2, .42, '#c9a92f'], [5.5, 33.4, .36, '#c0a030'], [7.7, 33.3, .55, '#5c7840'], [-6.4, 14, .5, '#4f6d3a'], [6.4, 13.6, .5, '#4f6d3a']]) shrub(k, x, z, G(x, z), r, hex);

const boxes = coll.flatMap(c => (c.pts ? [c] : c.passage ? [[c.x[0], -c.passage, ...c.z, c.y + 4], [c.passage, c.x[1], ...c.z, c.y + 4]] : [[...c.x, ...c.z, c.y + 4]]));
await finishSite(k.b, {
  id: 'gongju-gyeryongsan-jungakdan', name: '공주 계룡산 중악단', en: 'Jungakdan Shrine in Gyeryongsan Mountain, Gongju', gu: '충남 공주시', enGu: 'Gongju, Chungnam', lat, lon, ry, town: false,
  footprint: [[-10.3, 33.2], [10.3, 33.2], [10.3, 23], [9.9, 22], [9.9, -7.9], [-9.9, -7.9], [-9.9, 22], [-10.3, 23]], coll: [[-6.4, 6.4, -4.7, zf, Y], [-7.6, 7.6, zf, zc, court], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6.5], ...boxes],
  notes: `Documented: state altar to the mountain god, rebuilt in 1879; front gatehouse, middle gatehouse and shrine symmetrical on one axis from north-east to south-west with a wall round them; stone base of 1.5 m, three bays by three, hip and gable roof, bracket sets on and between the columns, seven clay figures on every roof ridge as on palaces (${SOURCE('12|0012930000000|34')}); a spirit way of stone and brick (https://dh.aks.ac.kr/~heritage/wiki/index.php/%EA%B3%B5%EC%A3%BC_%EA%B3%84%EB%A3%A1%EC%82%B0_%EC%A4%91%EC%95%85%EB%8B%A8). Places, heading and sizes of the shrine, the middle gatehouse (12 x 4.5 m) and the two halves of the front gatehouse follow the mapped outlines. From the official photographs by eye: front gate with a raised middle roof, masonry of field stone below and brick above, barred windows. Estimated: bays, heights, rooms at the back, the lower terrace that takes up the slope, course and height of the walls. The tile motifs of the flower walls are free examples of the kind, not copies. The strokes on the board are not the real letters.`,
});
