// Daeungjeon of Heungguksa in Yeosu: a large hall of 1624 with three equal bays, dense brackets and sea creatures cut into its terrace.
// Run: node scripts/regional-landmarks/heritage/halls2-south/yeosu-heungguksa-daeungjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight, bannerPosts } from '../halls-chungcheong/parts-yard.mjs';
import { dragon } from '../halls-south/parts-brackets.mjs';
import { nameBoard } from './parts-names.mjs';
import { eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';
import { seaRelief, turtleLantern } from './parts-stone.mjs';
import { planks, transomDoor } from './parts-walls.mjs';

const at = { lat: 34.821161, lon: 127.700473, ry: -1.9267, seed: 396 }, { k, G, up } = open(at);
const Y = .85, B = 4.5, f = up(Y);
// Old paint: green turned grey, tongues worn down to the wood.
const p = { ...DANCHEONG, column: '#6e3a2c', beam: '#6a4230', plaster: '#cdb58a', transom: '#5f3d2d', door: '#6b8272', lattice: '#5d7465', paper: '#aab39c', panel: '#5a7c6d', lintel: '#5d7a66', bands: ['#b09257', '#8a4a38', '#48667a'], tongue: ['#a98f63', '#8f7f58', '#b39a6c'], arms: ['#5f7d66', '#7c6547', '#6d8b72'], lip: '#cdb888', under: '#5b4634', block: '#a5834f', infill: '#54382b', rafter: '#7d4a35', tip: '#6d9079', gable: '#6b3a2e', soffit: '#6a6550' };
const door = transomDoor(), side = { t: 'wall', rails: [.34, .72], posts: [0] };
const hall = timberHall(f, {
  bx: [B, B, B], bz: [3.5, 3.5, 3.5], colH: 3.95, kind: 'paljak', over: [3.3, 3.2], rise: 4.9, r: .29, p, split: .46, lift: .8, pitch: .78, rafters: 1.15, rows: 3,
  set: { steps: 3, out: .31, h: .3, tongues: ['up', 'up', 'up', 'down'], half: .4 }, between: { s: [3, 3, 3], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [door, transomDoor({ lit: true }), door], n: [side, planks({ rails: [.45] }), side], e: [transomDoor({ n: 2 }), side, side], w: [side, side, transomDoor({ n: 2 })] },
});
eaveTiles(f, hall, { sides: 'sew', pitch: .78, r: .1 }); ridgeEnds(f, hall, { size: .85 });
nameBoard(f, '大雄殿', { y: hall.y1 + .2, z: hall.Z + 1.02, size: .92, ink: '#efeadd', ground: '#2a1f1b', rim: '#9a3d2e', edge: .17, lean: .42, weight: .16 });
// Two dragons wind out of the middle columns, the neck in a loop behind the head.
for (const s of [-1, 1]) {
  const x = s * B / 2, y = hall.y1 - .12, z = hall.Z + .3, C = Array.from({ length: 6 }, (_, i) => { const a = -.9 + i * .95; return [x, y + .32 + .42 * Math.sin(a), z + .3 + .34 * Math.cos(a)]; });
  for (let i = 0; i < 5; i++) f.beam(C[i], C[i + 1], .2, .24, i % 2 ? '#4f8076' : '#a08a55', { ends: 'both' });
  dragon(f, x, y + .28, z + .62, 1.05, '#558477', { mouth: '#a4483a', eye: '#ece6d2' });
}

// Terrace with capstones; a turtle and a crab on either side, dragons on the cheeks of the flight, pairs of banner stones before it.
const W = 9.9, zf = 8.7, g0 = G(0, zf + 1.8), STONE = '#b0a999';
terrace(k, block(W, zf, -8.4), Y, G, { kind: 'ashlar', w: 1.25, h: .5, tone: ['#a69f8f', '#b5ad9b', '#968f81', '#a89a83', '#b0a999'], floorHex: '#b3a78f', cap: .24, skip: [2] });
flight(k, 0, zf, 3.1, Y, g0, { rise: .22, tread: .33, hex: '#b1aa9b', cheek: STONE });
for (const s of [-1, 1]) {
  dragon(k, s * 1.72, g0 + .42, zf + 2.35, .8, STONE, { mouth: '#7e776a', eye: '#5d574c' });
  const wall = k.at(0, zf + .03); seaRelief(wall, s * 3.5, -.28, .85, 'turtle'); seaRelief(wall, s * 7.4, -.3, .75, 'crab');
  for (const x of [4.6, 7]) bannerPosts(k, s * x, zf + 1.5, G(s * x, zf + 1.5), { h: 1.65, gap: .34, w: .34, t: .24, turn: Math.PI / 2, hex: '#a8a192' });
}
turtleLantern(k, -8.7, zf + 1.6, G(-8.7, zf + 1.6));

await close(k, at, {
  id: 'yeosu-heungguksa-daeungjeon', name: '여수 흥국사 대웅전', en: 'Daeungjeon Hall of Heungguksa Temple, Yeosu', gu: '여수', enGu: 'Yeosu', code: '12|0003960000000|36',
  footprint: block(10.2, 10.5, -9.3), coll: [[-W, W, -8.4, zf, Y], [-9.4, -8, 9.4, 11.3, 1.4], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 8]],
  notes: 'Documented: rebuilt in 1624, three bays by three, hip and gable roof, three bracket sets in every front bay, front bays of equal width with tall diagonal lattice doors. Also documented (https://encykorea.aks.ac.kr/Article/E0065963): three steps of brackets with three tongues turned up and one down, four leaves a bay with small lattice windows above, a terrace with capstones; turtles and crabs cut into the terrace and dragons on the cheeks of the stairs (https://dh.aks.ac.kr/~heritage/wiki); a lantern on a turtle with four figures round its fire box (https://encykorea.aks.ac.kr/Article/E0065965). Place, heading and the 22 by 19 m of terrace and eaves follow the mapped outline. From the photographs by eye: worn paint, dragons on the middle columns, a large leaning board, banner stones. Estimated: bay widths, heights, the exact places of the carvings and of the lantern, side and rear walls, fewer sets on the sides and the rear than in front.',
});
