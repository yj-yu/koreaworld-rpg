// Geungnakbojeon of Cheoneunsa in Gurye: the richly carved three bay hall of 1774, wide hipped eaves on four thin props, painted side walls.
// Run: node scripts/regional-landmarks/heritage/halls2-south/gurye-cheoneunsa-geungnakbojeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight, bannerPosts, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { dragon } from '../halls-south/parts-brackets.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { nameBoard } from './parts-names.mjs';
import { foldedDoor, gableEmblem, pictureBay } from './parts-paint.mjs';
import { eaveTiles, ridgeEnds } from './parts-roof.mjs';
import { open, close } from './parts-site.mjs';

const at = { lat: 35.273908, lon: 127.476326, ry: -.0491, seed: 2024 }, { k, G, up } = open(at);
const Y = .95, f = up(Y);
const p = { ...DANCHEONG, column: '#7f2f25', beam: '#74291f', plaster: '#d6a955', transom: '#5e2c22', door: '#3a7560', lattice: '#3a7560', paper: '#a5bfa6', panel: '#467f69', motif: '#a8543c', lintel: '#2c5f4e', infill: '#3c5a49', tongue: ['#386c58', '#47806a', '#4d7e5f'], arms: ['#3d7560', '#5a8d70', '#7a4334'], lip: '#b9a880', bud: '#c77a63', gable: '#6e2c25', soffit: '#4d5a49' };
const green = { t: 'door', leaves: 4, lattice: 'flower', step: .2, foot: .2, head: .08 };
const plain = { t: 'door', leaves: 1, lattice: 'slat', foot: .2, open: [0], back: '#ece9df', swing: 1.6 };
const wall = n => ({ draw: pictureBay({ n }) });
const low = { t: 'wall', rails: [.36, .7], posts: [0] };
const hall = timberHall(f, {
  bx: [3.05, 4.1, 3.05], bz: [2.8, 2.8, 2.8], colH: 3.1, kind: 'paljak', over: [2.9, 2.55], rise: 3.9, r: .24, p, props: true, split: .47, lift: .72, pitch: .52, rafters: .7,
  set: { steps: 3, out: .29, h: .29, tongues: ['up', 'bud', 'bud', 'blunt'], half: .42 }, between: { s: [2, 2, 2], n: [1, 1, 1], e: [1, 1, 1], w: [1, 1, 1] },
  faces: { s: [green, { draw: foldedDoor() }, green], n: [low, low, low], w: [wall(1), wall(2), plain], e: [plain, wall(2), wall(1)] },
});
eaveTiles(f, hall, { sides: 'sew', pitch: .52 }); ridgeEnds(f, hall); gableEmblem(f, hall);
nameBoard(f, '極樂寶殿', { y: hall.y1 + .12, z: hall.Z + 1, size: .62, ink: '#e7e2d2', ground: '#2a2320', rim: '#6d3327', lean: .3 });
// Dragons that look out beside the middle bay, black verse boards with white ink on all four columns.
for (const x of [-2.05, 2.05]) dragon(f, x, hall.y1 - .16, hall.Z + .22, .85, '#4d8069', { mouth: '#b04a36', eye: '#e6e0cc' });
for (const x of [-hall.X, -2.05, 2.05, hall.X]) verse(f, x, hall.Z + .33, .5, 2.75, { ground: '#1f1d1b', ink: '#e8e4d8', w: .27, tip: '#e8e4d8' });

// Grey ashlar terrace, flight in the middle, two pairs of banner stones and the cobbled path that leads up to it.
const W = 8.4, zf = 7.1, g0 = G(0, zf + 1.6);
terrace(k, block(W, zf, -6.7), Y, G, { kind: 'ashlar', w: 1.35, h: .46, tone: ['#a39d8e', '#b1aa99', '#938d80', '#a99c85'], floorHex: '#b5a88f', skip: [2] });
flight(k, 0, zf, 2.3, Y, g0, { rise: .2, tread: .32, hex: '#a8a498', cheek: '#97928a' });
path(k, 0, 2.6, zf + 2.6, zf + 9, (x, z) => G(x, z) + .06, { irregular: true, step: .8, cols: 3, hex: '#a29c90' });
for (const s of [-1, 1]) for (const x of [2.35, 6.9]) bannerPosts(k, s * x, zf + 1, G(s * x, zf + 1), { h: 1.15, gap: .3, w: .26, t: .18 });
for (let i = 0; i < 6; i++) { const x = 3.4 + i * .62; shrub(k, x, zf + .7 + k.rng() * .3, G(x, zf + .8), .32 + k.rng() * .16, i % 3 ? '#50743f' : '#6a7f45'); }

await close(k, at, {
  id: 'gurye-cheoneunsa-geungnakbojeon', name: '구례 천은사 극락보전', en: 'Geungnakbojeon Hall of Cheoneunsa Temple, Gurye', gu: '구례', enGu: 'Gurye', code: '12|0020240000000|36',
  footprint: block(8.7, 9.6, -7.1), coll: [[-W, W, -6.7, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 7]],
  notes: 'Documented: built in 1774, three bays by three, hip and gable roof, multi bracket sets with floral tongues, dragons carved on the members over the columns, 86 m2. Place, heading and the 16 by 13.5 m eaves follow the mapped outline. From the photographs by eye: green lattice doors, the middle leaves standing open, painted panels over ochre fields on the side walls, a three comma emblem on a red gable, thin red props under the hips, dark verse boards, grey ashlar terrace, banner stones and a stone path. Left out: the phoenix heads on the brackets. Estimated: bay widths, heights, carving, the subjects of the paintings, the rear wall, the height of the terrace.',
});
