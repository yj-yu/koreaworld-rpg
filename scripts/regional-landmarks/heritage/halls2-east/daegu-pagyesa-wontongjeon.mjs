// Wontongjeon of Pagyesa in Daegu, 1606: a gable roofed hall with a blue painted front on a framed stone base that is older than the house.
// Run: node scripts/regional-landmarks/heritage/halls2-east/daegu-pagyesa-wontongjeon.mjs
import { addStoneLantern } from '../../../lib/heritage-park-kit.mjs';
import { quad } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight, bannerPosts, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { foldedDoor, ogee } from '../halls2-south/parts-paint.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { framedBase } from './parts-base.mjs';
import { shutEaves } from './parts-eaves.mjs';
import { charBoard } from './parts-names.mjs';

const at = { lat: 36.001574, lon: 128.64111, ry: -.2945, seed: 1850 }, { k, G, up } = open(at);
const Y = 1.05, S = 2.5, M = 2.9, f = up(Y), BLUE = '#4a6491';
const p = { ...DANCHEONG, column: '#7c3d33', beam: '#6f4a3c', plaster: '#d8c7a0', transom: '#5b6f8e', door: '#6fa79b', lattice: '#55635f', paper: '#e4e4da', panel: '#557599', motif: '#b8483c', lintel: '#6b8d84', bands: ['#b89a5e', '#a14a3c', BLUE], tongue: ['#7e9a88', '#b0a27e', '#5f8575'], arms: ['#5c8a78', '#8c5a48', '#789a86'], lip: '#d6cbaa', infill: '#5a4a3c', rafter: '#7a4438', barge: '#7c2a22', gable: '#86322a', gableWall: '#d8c7a0', soffit: '#6d6a55' };
const door = { t: 'door', leaves: 4, lattice: 'grid', step: .15, foot: .32, head: .06 }, wall = { t: 'wall', rails: [.36, .72], posts: [0] }, small = { t: 'door', leaves: 1, lattice: 'slat', foot: .28, head: .2 };
const hall = timberHall(f, {
  bx: [S, M, S], bz: [2.05, 2.05, 2.05], colH: 2.75, over: [1.75, 1.9], rise: 3.15, r: .23, p, lift: .42, pitch: .5, rafters: .7,
  set: { steps: 2, out: .32, h: .3, tongues: ['up', 'up', 'blunt'], half: .4 }, between: { s: [2, 2, 2], n: [2, 2, 2] },
  faces: { s: [door, { draw: foldedDoor({ share: .23, white: '#f0eee6' }) }, { ...door, lit: [1, 2] }], n: [wall, small, wall], e: [small, wall, wall], w: [wall, wall, small] },
});
eaveTiles(f, hall, { sides: 's', pitch: .5 }); ridgeEnds(f, hall, { size: .55 }); eaveBoards(f, hall, p.gable); shutEaves(f, hall, p.infill, 'sn');
charBoard(f, '圓通殿', { y: hall.y1 + .16, z: hall.Z + .72, size: .5, ink: '#2a2522', ground: '#cfc8b4', rim: '#8a5a44', edge: .13, lean: .32 });
for (const x of [-hall.X, -M / 2, M / 2, hall.X]) {
  verse(f, x, hall.Z + .33, .62, 2.35, { ground: '#26272b', ink: '#e6e4dc', w: .25 });
  for (const s of [-1, 1]) if (Math.abs(x + s * .3) < hall.X) quad(f, x + s * .36 - .06, x + s * .36 + .06, .28, 2.4, hall.Z + .12, BLUE); // blue door posts
}
for (const m of [-1, 0, 1]) for (const u of [-1, 0, 1]) ogee(f.at(m * (S + M) / 2 + u * (m ? S : M) / 3, hall.Z - .015), hall.y1 + .03, .3, .62, '#c9b182'); // plaster between the sets

// Framed base with four broad steps, a second low tier with lanterns and banner stones before it.
const zf = 4.95, W = 5.7, y2 = Y - 1, z2 = 8.6, W2 = 5.5, HEWN = '#b3ab99';
framedBase(k, -W, W, -4.2, zf, Y, { h: 1, tone: HEWN, sides: 'sew', gap: [-1.3, 1.3] });
flight(k, 0, zf, 2.6, Y, y2, { rise: .2, tread: .34, hex: '#bcb4a2', cheek: '#a59d8b' });
terrace(k, block(W2, z2, zf - .1), y2, G, { kind: 'ashlar', w: 1.5, h: .46, cap: .22, tone: ['#a8a08e', '#b5ad9b', '#989080'], floorHex: '#b0a68f', skip: [2] });
flight(k, 0, z2, 3, y2, G(0, z2 + 2.6), { rise: .22, tread: .33, hex: '#b1a998' });
for (const s of [-1, 1]) {
  addStoneLantern(k.b, { x: s * 2.55, z: 7.6, y: y2, scale: .95 });
  for (const x of [3.6, 4.7]) bannerPosts(k, s * x, 7.7, y2, { h: .95, gap: .16, w: .28, t: .2, hex: '#a39c8c' });
  k.cyl(s * 1.7, zf + .7, y2 - .1, y2 + .26, .17, .24, 7, '#6e4a3c'); shrub(k, s * 1.7, zf + .7, y2 + .3, .28, '#b33a34');
}

await close(k, at, {
  id: 'daegu-pagyesa-wontongjeon', name: '대구 파계사 원통전', en: 'Wontongjeon Hall of Pagyesa Temple, Daegu', gu: '대구 동구', enGu: 'Dong-gu, Daegu', code: '12|0018500000000|22',
  footprint: [[-5.6, 9], [-1.6, 9], [-1.6, 10.9], [1.6, 10.9], [1.6, 9], [5.6, 9], [5.6, 5.2], [6, 5.2], [6, -5.2], [-6, -5.2], [-6, 4.6], [-5.6, 4.6]], coll: [[-W, W, -4.2, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6]],
  notes: 'Documented: rebuilt in 1605 and 1606, three bays by three, gable roof, doors in all three front bays, two bracket steps inside and outside, a framed stone base with angled corner stones that may go back to the Silla period. Also documented (https://encykorea.aks.ac.kr/Article/E0059540): two bracket sets between the columns, banner stones and stone lanterns on both sides below the base. Place, heading and the 11.5 by 10 m of the roof follow the mapped outline. From the photographs by eye: red wind boards, white papered grid doors with blue panels and a red medallion, blue door posts, the middle leaves folded back, a pale board, dark verse boards, two low tiers with stairs in the middle, pots of red flowers. The strokes on the name board are simplified. Estimated: bay widths, heights, side and rear walls (the record only infers plank doors once at the rear), the height of the tiers on the sloping ground.',
});
