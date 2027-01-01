// Daeungjeon of Donghwasa in Daegu: the largest hall of the group, on trunks left as they grew, with doors full of carved flowers and a half round stair.
// Run: node scripts/regional-landmarks/heritage/halls2-east/daegu-donghwasa-daeungjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, bannerPosts } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from '../halls2-south/parts-names.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { bloomDoor } from './parts-blossoms.mjs';
import { shutEaves } from './parts-eaves.mjs';
import { fireTable, roundFlight } from './parts-stone.mjs';

const at = { lat: 35.993219, lon: 128.704241, ry: -.3068, seed: 1563 }, { k, G, up } = open(at);
const Y = 1.2, S = 4.2, M = 4.9, f = up(Y);
const p = { ...DANCHEONG, column: '#744436', beam: '#6b3d30', plaster: '#cdb68c', transom: '#54786a', door: '#4c8a74', lattice: '#4c8a74', paper: '#7e9d8c', panel: '#5c9680', motif: '#a8745a', lintel: '#5a8272', bands: ['#a98a5a', '#8a4d3e', '#4f6f86'], tongue: ['#557c6a', '#8b7a58', '#4a7263'], arms: ['#4f7d6b', '#6f4a3a', '#5d8a75'], lip: '#b9a883', under: '#54382c', block: '#9a7a50', infill: '#33443c', rafter: '#6a4636', tip: '#5f8a78', gable: '#6e4034', soffit: '#56604f' };
// Trunks that lean and swell a little, each in its own way; the head stays on the axis of its beam.
const bend = (x, z, t) => { const a = Math.sin(x * 7.3 + z * 3.1), b = Math.cos(x * 2.9 - z * 5.7), q = Math.sin(t * Math.PI); return [a * .1 * q, b * .08 * q, 1.12 - .22 * t + a * .06 * q]; };
const wall = { t: 'wall', rails: [.34, .7], posts: [-.33, .33] }, side = { t: 'door', leaves: 2, lattice: 'slat', foot: .28, head: .3 };
const hall = timberHall(f, {
  bx: [S, M, S], bz: [4.05, 4.1, 4.05], colH: 3.85, kind: 'paljak', over: [3.35, 3.2], rise: 5.1, r: .33, p, bend, sides: 8, split: .58, lift: .8, pitch: .85, rafters: 1.35,
  set: { steps: 3, out: .32, h: .32, tongues: ['up', 'up', 'up', 'blunt'], half: .42 }, between: { s: [2, 3, 2], n: [0, 0, 0], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [bloomDoor({ m: 3,  leaves: ['net', 'bloom', 'bloom', 'net'] }), bloomDoor({ m: 3,  leaves: ['bloom', 'open', 'open', 'bloom'] }), bloomDoor({ m: 3,  leaves: ['net', 'bloom', 'bloom', 'net'] })], n: [wall, side, wall], e: [side, wall, wall], w: [wall, wall, side] },
});
eaveTiles(f, hall, { sides: 's', pitch: .85, r: .1 }); ridgeEnds(f, hall, { size: .8 }); shutEaves(f, hall, p.infill);
nameBoard(f, '大雄殿', { y: hall.y1 + .28, z: hall.Z + 1.04, size: .74, ink: '#d9a640', ground: '#1c1a18', rim: '#6d4a34', edge: .13, lean: .4, weight: .14 });
for (const x of [-hall.X, -M / 2, M / 2, hall.X]) verse(f, x, hall.Z + .42, .35, 3.35, { ground: '#1d1c1c', ink: '#ece9df', w: .42 });

// Tall terrace of dressed courses with a projecting coping, the stair of half oval steps in its middle.
const W = 9.1, zf = 8.6, g = x => G(x, zf + 1);
terrace(k, block(W, zf, -8), Y, G, { kind: 'ashlar', w: 2.1, h: .56, cap: .26, tone: ['#aca590', '#b8b19c', '#9e9784', '#b1a78f', '#a39c8b'], floorHex: '#b8ab90', skip: [2] });
roundFlight(k, 0, zf, Y, G(0, zf + 2.4), { r: 1.75, grow: .1, tread: .28, rise: .25, hex: '#b3a78d' });
for (const s of [-1, 1]) {
  for (const x of [3.35, 4.25]) bannerPosts(k, s * x, zf + 1.1, g(s * x), { h: 1.35, gap: .1, w: .26, t: .24, turn: Math.PI / 2, hex: '#a9a08a' });
  fireTable(k, s * 6.1, zf + 1.2, g(s * 6.1), { h: 1.75, r: .72, post: .27 });
  infoBoard(k, s * 7.9, zf + 1.1, g(s * 7.9), { w: 1.4, post: '#4b4038' });
}

await close(k, at, {
  id: 'daegu-donghwasa-daeungjeon', name: '대구 동화사 대웅전', en: 'Daeungjeon Hall of Donghwasa Temple, Daegu', gu: '대구 동구', enGu: 'Dong-gu, Daegu', code: '12|0015630000000|22',
  footprint: [[-8.8, 11], [10.4, 11], [10.4, -9.4], [-10.4, -9.4], [-10.4, 8.4], [-8.8, 8.4]], coll: [[-W, W, -8, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 8]],
  notes: 'Documented: rebuilt between 1727 and 1732, three bays by three, hip and gable roof, bracket sets on and between the columns, doors of carved flower lattice in several colours, columns of trunks left undressed. Also documented (https://encykorea.aks.ac.kr/Article/E0016912): tall terrace of dressed stones in courses, natural foundation stones, three bracket steps outside with tongues that turn up. Place, heading and the 20 by 18.6 m of the eaves follow the mapped outline. From the photographs by eye: half round stone stair, plain leaves at the sides and flower leaves in the middle of each bay, white line round the doors, the middle bay standing open, black board with gilt letters, broad verse boards, two table stones, pairs of banner stones, notice boards. Estimated: bay widths, heights (terrace drawn narrower than the eaves to keep clear of the building beside it), how each trunk bends, sets between the columns (left out at the rear to save geometry), side and rear walls, the height of the terrace on sloping ground.',
});
