// Daeungjeon of Hwanseongsa in Gyeongsan: five equal bays, nearly as deep as wide, short columns under heavy brackets on a tall wall of tawny blocks.
// Run: node scripts/regional-landmarks/heritage/halls2-east/gyeongsan-hwanseongsa-daeungjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight, pagoda, shrub, stoneFace } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from '../halls2-south/parts-names.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { planks } from '../halls2-south/parts-walls.mjs';
import { shutEaves } from './parts-eaves.mjs';
import { fireTable, sunkPanels } from './parts-stone.mjs';

const at = { lat: 35.936369, lon: 128.766131, ry: -.135, seed: 562 }, { k, G, up } = open(at);
const Y = 1.15, B = 2.4, f = up(Y);
const p = { ...DANCHEONG, column: '#7b2a26', beam: '#742522', plaster: '#d9c7a2', transom: '#2f5a4d', door: '#4a9180', lattice: '#4a9180', paper: '#b4c9ba', panel: '#5aa08d', motif: '#7fb29f', lintel: '#2d6555', bands: ['#a9813f', '#7a2f2a', '#2b4f74'], tongue: ['#3a7a66', '#8a4a38', '#2f6656'], arms: ['#3f7f6b', '#6d352c', '#4c8a75'], infill: '#1f3b34', rafter: '#5f3a2e', gable: '#7a2f27', soffit: '#47584a' };
const grid = { t: 'door', leaves: 2, lattice: 'grid', step: .2, foot: .16, head: .06 }, clay = { t: 'wall', rails: [.38, .74], posts: [0] };
const single = { t: 'door', leaves: 1, lattice: 'grid', step: .2, foot: .2, head: .1 }, walled = { t: 'wall', rails: [.9], posts: [-.72, .72] };
const hall = timberHall(f, {
  bx: [B, B, B, B, B], bz: [B, B, B, B], colH: 2.6, kind: 'paljak', over: [3.3, 3.15], rise: 4.1, r: .23, p, props: true, split: .56, lift: .85, pitch: .62, rafters: 1.2,
  set: { steps: 3, out: .31, h: .31, tongues: ['up', 'up', 'up', 'blunt'], half: .42 }, between: { s: [1, 1, 1, 1, 1], n: [0, 0, 0, 0, 0], e: [1, 1, 1, 1], w: [1, 1, 1, 1] },
  faces: { s: [grid, grid, { ...grid, lit: [0, 1] }, grid, grid], n: [planks(), clay, grid, clay, planks()], e: [walled, clay, clay, clay], w: [clay, clay, clay, single] },
});
eaveTiles(f, hall, { sides: 's', pitch: .62 }); shutEaves(f, hall, p.infill); ridgeEnds(f, hall, { size: .6 });
nameBoard(f, '大雄殿', { y: hall.y1 + .34, z: hall.Z + 1.02, size: .56, ink: '#eef0e8', ground: '#26423c', rim: '#2f6656', edge: .08, lean: .34 });
for (let i = 0; i < 6; i++) verse(f, (i - 2.5) * B, hall.Z + .32, .3, 2.2, { ground: '#1b1b1c', ink: '#e8e6de', w: .25 });

// Retaining wall of large weathered blocks with thick capstones, ten steps in its middle, 1.6 m over the yard.
const W = 9.7, zf = 8.1, y2 = Y - 1.6, SAND = ['#b89a70', '#a88c66', '#c4a881', '#96825f', '#a39478'], block2 = { kind: 'ashlar', w: 1.9, h: .58, cap: .42, tone: SAND, floorHex: '#b7a07a' };
terrace(k, block(W, zf, -7.2), Y, G, { ...block2, to: y2 - .1, skip: [1, 2, 3] });
for (const [a, b] of [[[W, zf], [W, -7.2]], [[-W, -7.2], [-W, zf]]]) stoneFace(k, a, b, Y, G, block2);
flight(k, 0, zf, 2, Y, y2, { rise: .16, tread: .31, hex: '#9c9078', cheek: '#a8946f' });

// The yard is level and ends in rough boulders with broad rough steps through them.
const ze = 14.9;
terrace(k, block(W + .3, ze, zf - .1), y2, G, { tone: ['#8d8172', '#a08f7a', '#7d7367'], w: 1.4, h: .85, cap: .3, floorHex: '#b9a888', skip: [2] });
flight(k, 0, ze, 4.4, y2, G(0, ze + 3.2), { rise: .4, tread: .45, hex: '#857a6c', cheek: '#94877a' });

// On the axis a pagoda on a panelled base, then the stone table, two lanterns, round clipped bushes and notice boards.
const pz = 12.3, STONE = '#9d988b';
pagoda(k, 0, pz, y2, [[.36, .78, .62], [.33, .3, .5], [.24, .2, .36]], { base: [[1.15, .28], [.78, 1.02], [.98, .17], [.55, .14]], hex: STONE, finial: .55 });
sunkPanels(k, 0, pz, y2 + .42, y2 + 1.18, .78);
fireTable(k, -4.6, 14.1, y2, { h: 1.25, r: .62, post: .24, hex: '#a89a80' });
for (const s of [-1, 1]) {
  addStoneLantern(k.b, { x: s * 3.4, z: 13.4, y: y2, scale: .72 });
  const x = s * 2.7; k.cyl(x, zf + 1.5, y2 - .3, y2 + .45, .07, .05, 5, '#5c4633'); shrub(k, x, zf + 1.5, y2 + .42, .72, '#5d7038');
  infoBoard(k, s * 6.6, zf + 1.6, y2, { w: 1.3, post: '#6a4a36' });
}

await close(k, at, {
  id: 'gyeongsan-hwanseongsa-daeungjeon', name: '경산 환성사 대웅전', en: 'Daeungjeon Hall of Hwanseongsa Temple, Gyeongsan', gu: '경산', enGu: 'Gyeongsan', code: '12|0005620000000|37',
  footprint: [[-10.2, 15.2], [-2.6, 15.2], [-2.6, 18.6], [2.6, 18.6], [2.6, 15.2], [10.2, 15.2], [10.2, -8.3], [-10.2, -8.3]], coll: [[-W, W, -7.2, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7], [-1.15, 1.15, pz - 1.15, pz + 1.15, 4]],
  notes: 'Documented: rebuilt in 1635 and 1897, five bays by four, hip and gable roof, bracket sets on and between the columns, front almost as long as the side. Also documented (https://encykorea.aks.ac.kr/Article/E0064994): equal bays, brackets tall for the short columns, grid lattice doors in all five front bays, a single grid door in the first bay of one side and a walled up one opposite, at the rear doors in the middle and end bays with clay walls between, ten stone steps in the middle of a stone terrace 1.6 m high. Place, heading and the 18.6 by 15.9 m of the eaves follow the mapped outline. From the photographs by eye: green doors between dark red columns, dark verse boards, red props under the hips, tawny blocks, pagoda with panelled base, stone table, two lanterns, bushes, notice boards, the boulder wall with broad steps below the yard. Estimated: bay width 2.4 m, heights, three bracket steps, one set between columns (none is drawn at the rear to save geometry), which side has the walled up door, places and sizes in the yard, the depth of the yard (the boulder wall is tall, because the elevation data falls steadily).',
});
