// Japanese style house at Okcheon-dong, Suncheon (1935): a long single storey built for the staff of a cannery, black boards under one
// large gable roof of cement tiles, tiled lean-to roofs across its ends, and the brick wall, tin roofs and annex that later years added.
import { COVER, gable, pent } from '../modern-east/parts-roofs.mjs';
import { pots } from '../civic-east/parts-allotment.mjs';
import { yardWall } from '../houses4/parts-roofs.mjs';
import { ring, storey } from '../houses4/parts-storey.mjs';
import { bond } from '../industry/parts-brick.mjs';
import { box } from '../churches-east/parts-walls.mjs';
import { jar, shrub } from '../modern-east/parts-yard.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { uprightBoards, sash } from '../works/parts-timber.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(225), b = k.b, FLOOR = .5, TOP = 2.95, PITCH = .5, coll = [], BOARD = ['#3a322c', '#443a32', '#302924', '#4c4138'], WOOD = '#4a3f36', MUD = '#b3a58c';
const TILE = { ...COVER.tile, step: .32, rows: 5, round: .85, lo: '#33312f', hi: '#5c5853', ridge: '#2b2927', under: '#4c3f34', edge: '#53473c' }, TIN = { ...COVER.tin, step: .3, rows: 1, round: .8, lo: '#5f5148', hi: '#857468', under: '#6d6053', edge: '#4d423a' };
const H = { x0: -6.3, x1: 5.6, z0: -3.05, z1: 3.05 }, cx = (H.x0 + H.x1) / 2, X = (H.x1 - H.x0) / 2, Z = H.z1;

// ---- hall of boards: glazed verandah on the yard side, small barred windows to the lane ----
const look = { tones: BOARD, timber: WOOD, plaster: MUD, frame: '#5d4c3f', bar: '#8a7a66', row: .32, bay: 1.82, foot: '#8f897e', deep: 2.2 }, tall = { y: FLOOR + .06, h: 1.9, leaves: 4, grid: [1, 3], panel: .28 };
const [front, , back] = storey(k, ring(H.x0, H.x1, H.z0, H.z1), FLOOR, 2.2, TOP, [
  [{ ...tall, x: 1.85, w: 3, lit: true }, { ...tall, x: 4.65, w: 1.4, leaves: 2 }, { ...tall, x: 9.5, w: 3.2 }], [],
  [{ x: 1.8, w: 1.5, y: 1.35, h: .95, grid: [1, 2], bar: '#6c8f7e' }, { x: 4.4, w: .95, y: FLOOR, h: 1.95, leaves: 1, grid: [2, 3], panel: .45 }, { x: 7.2, w: 1.5, y: 1.35, h: .95, grid: [1, 2], bar: '#6c8f7e', lit: true }, { x: 10, w: 1.2, y: 1.45, h: .8, grid: [1, 2], bar: '#6c8f7e' }], [],
], look);
for (const u of [1.8, 7.2, 10]) for (let i = 0; i < 7; i++) back.box(u - .6 + i * .2 - .012, u - .6 + i * .2 + .012, 1.3, 2.35, .16, .185, '#7f8f86', { skip: 'nbt' }); // window bars
const roof = gable(k.at(cx, 0), { X, Z, top: TOP, pitch: PITCH, over: .62, end: .35, cover: TILE, board: '#5b5047' });

// ---- both gables: upright black boards, purlin ends, below them the tiled lean-to ----
for (const s of [1, -1]) {
  const f = k.at(cx + s * X, 0, s * Math.PI / 2), up = x => roof.y - .22 - Math.abs(x) * PITCH;
  uprightBoards(f, -Z, Z, TOP - .05, up, { width: .2, tones: BOARD }); f.box(-Z - .1, Z + .1, TOP + .36, TOP + .44, 0, .14, '#8b857a', { skip: 'n' });
  for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) f.box(x - .06, x + .06, up(x) - .16, up(x) - .01, 0, .32, WOOD, { skip: 'n' });
  const d = s > 0 ? 1.75 : 1.2; pent(f, -Z - .35, Z + .35, 2.42, TOP + .4, d, { cover: { ...TILE, rows: 3 } }); f.beam([-Z - .3, 2.42 + .08, d], [-Z - .3, TOP + .48, 0], .22, .16, TILE.ridge); f.beam([Z + .3, 2.42 + .08, d], [Z + .3, TOP + .48, 0], .22, .16, TILE.ridge);
}
// Room below the lean-to of the street end: a wall of red and burnt bricks with two small barred openings.
{
  const x1 = H.x1 + 1.45, f = k.at(x1, 0, Math.PI / 2), L = Z + .1, holes = [box(.55, 1.55, .95, .6), box(2.15, 1.75, .6, .55)], BRICK = { tones: ['#a4513f', '#96493a', '#b05c48', '#7d4336', '#6e4a3c'], h: .15, w: .44, joint: .022, line: '#d9cdbd' };
  k.box(H.x1, x1, -2.5, 2.5, -L, L, '#96493a', { skip: 'wbt' }); bond(f, box(0, -.1, 2 * L, 2.55), holes, BRICK);
  bond(k.at((H.x1 + x1) / 2, L), box(0, -.1, x1 - H.x1, 2.55), [], BRICK); bond(k.at((H.x1 + x1) / 2, -L, Math.PI), box(0, -.1, x1 - H.x1, 2.55), [], BRICK);
  for (const [[p, q], [r]] of holes.map(o => [[o[0], o[2]], [o[1][0]]])) { f.poly([[p[0], p[1], .015], [r, p[1], .015], [r, q[1], .015], [p[0], q[1], .015]], '#2c2a27', 1); for (let i = 1; i < 6; i++) { const u = p[0] + (r - p[0]) * i / 6; f.box(u - .012, u + .012, p[1], q[1], .03, .055, '#b9b4a8', { skip: 'nbt' }); } f.box(p[0] - .06, r + .06, p[1] - .07, p[1], 0, .06, '#b8ad9c', { skip: 'n' }); }
  coll.push([H.x1, x1, -L, L, 2.6]);
}
storey(k, ring(H.x0 - .95, H.x0, -Z + .1, Z - .1), .3, 1.9, 2.4, [[], null, [], [{ x: 1.6, w: 1.3, y: 1.1, h: .9, grid: [2, 2], bar: '#8d4a3c' }, { x: 4.2, w: 1.5, y: 1.1, h: .9, grid: [2, 2], bar: '#8d4a3c', lit: true }]], { ...look, corner: .14 }); coll.push([H.x0 - .95, H.x0, -Z + .1, Z - .1, 2.6]);

// ---- yard side: rusty corrugated roofs over the verandah, bench below, annex with its own small gable towards the slope ----
pent(front, .1, 5.3, 2.22, 2.62, 1.5, { cover: TIN }); pent(front, 8, 11.8, 2.22, 2.62, 1.3, { cover: TIN });
for (const x of [.4, 2.7, 5]) front.box(x - .05, x + .05, 0, 2.2, 1.32, 1.42, '#7a6a5a', { skip: 'bt' }); front.box(.4, 3.4, .32, .42, .12, .85, '#b88f3e', { skip: 'n' }); coll.push([H.x0 + .4, H.x0 + 3.4, Z + .12, Z + .85, .42]);
{
  const A = { x0: -.65, x1: 2, z0: 3.5, z1: 7.9 }, m = (A.x0 + A.x1) / 2, c = (A.z0 + A.z1) / 2, f = k.at(m, c, -Math.PI / 2);
  k.box(A.x0, A.x1, -2.5, 2.35, A.z0, A.z1, MUD, { skip: 'bt', amt: .03 }); gable(f, { X: (A.z1 - A.z0) / 2, Z: (A.x1 - A.x0) / 2, top: 2.35, pitch: .42, over: .4, end: .35, cover: { ...TILE, rows: 3, lo: '#5d5148', hi: '#7a6a5d' }, board: '#5b5047' });
  for (const s of [1, -1]) k.at(m, s > 0 ? A.z1 : A.z0, s > 0 ? 0 : Math.PI).poly([[-1.32, 2.34, 0], [1.32, 2.34, 0], [0, 2.92, 0]], MUD);
  const g = k.at(A.x0, c, -Math.PI / 2); g.box(-.55, .3, .1, 2, 0, .05, '#6b5a49', { skip: 'n' }); sash(g, .75, 1.6, 1.15, 1.9, { leaves: 2, grid: [1, 2], bar: '#8a7a66', frame: '#5d4c3f' }); k.at(m, A.z1).box(-1.32, 1.32, .75, .79, 0, .02, '#8f846f', { skip: 'n' });
  pent(k.at(A.x0, c - .8, -Math.PI / 2), -1.4, 1.4, 1.95, 2.3, 1.4, { cover: TIN }); for (const z of [-1.3, 1.3]) k.box(A.x0 - 1.35, A.x0 - 1.2, -.3, 1.95, c - .8 + z - .08, c - .8 + z + .08, '#8e8779'); coll.push([A.x0, A.x1, A.z0, A.z1, 2.8]);
}

// ---- walls of the yard: cement gate beside the brick end, low block wall towards the slope, bare plum tree, jars ----
yardWall(k, [7.05, 4.9], [7.05, 8.6], 1.9, { hex: '#b3ab9c' }); for (const z of [3.35, 4.9]) k.box(6.88, 7.22, -2, 2.25, z - .17, z + .17, '#aaa294'); k.box(6.7, 7.35, 2.25, 2.42, 3.05, 5.2, '#b9b1a3', { skip: '' }); k.box(7, 7.08, .1, 2.1, 3.52, 4.73, '#8f979a', { skip: 'b' });
yardWall(k, [-7.2, 8.6], [7.05, 8.6], 1, { block: .42, hex: '#8d8676' }); coll.push([6.95, 7.15, 3.2, 8.6, 2], [-7.2, 7.05, 8.5, 8.7, 1.05]);
forkedTree(b, 4.2, 0, 6.6, [[.5, 1, 2.9], [2.6, 1.1, 3.2], [4.6, .9, 2.7]], { r: .1, crown: .8, leaf: 0x7d8c4a, seed: 7 }); shrub(k, 5.6, 7.7, .6, { seed: 4, hex: '#5e7a3e' }); shrub(k, -6.3, 7.6, .5, { seed: 8, hex: '#6e8446' });
for (const [x, z, s] of [[-3.6, 7.6, .8], [-2.9, 7.9, .65], [-2.3, 7.5, .7]]) jar(k, x, z, s); pots(b, -5.8, -4.4, 5.2, 3, { seed: 2 });

coll.push([H.x0, H.x1, H.z0, H.z1, 4.3]);
await publish(k, {
  id: 'suncheon-okcheon-house', place: 'suncheon', record: '79-0002250000000-36', name: '순천 옥천동 일본식 가옥', en: 'Japanese Style House, Okcheon-dong, Suncheon',
  ...anchor([34.952724, 127.476774], 0, [1, .3], .5935), town: false,
  yard: { level: 34.9, outline: ring(-7.4, 7.2, -3.4, 8.4), edge: 1, reach: 9 }, // even yard, the lanes climb round it
  footprint: ring(-7.6, 7.3, -3.8, 8.2), coll,
  documented: 'House of 1935 for the staff of a cannery, one storey, 100.66 m2, one of a row of like houses on both sides of a lane, altered inside over the years. The gable roof, the lean-to roofs at the sides and the board walls that the record names are modelled. The brick wall under the lean-to of the street end, the corrugated roofs over the verandah, the annex with its small gable and the block wall follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'which long side faces the yard (read from the lanes of the map and the photograph of the street end), heights, the lane side, the far end, the size of the annex, gate and planting. The other houses of the row are not modelled.',
});
