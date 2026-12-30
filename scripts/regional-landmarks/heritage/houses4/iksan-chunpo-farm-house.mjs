// House of a Japanese farm at Chunpo-ri, Iksan (1940s): a nearly square tiled house in weathered boards, a tall upper room that runs
// through it from front to back with a gable at both ends, a balcony over the garden, and a square stack before the garden front.
import { chimney } from '../schools-west/parts-roofs.mjs';
import { shopBay } from '../civic-west/parts-timber.mjs';
import { COVER, hip, pent } from '../modern-east/parts-roofs.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { jitter } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { GREY, hipGable } from './parts-roofs.mjs';
import { balcony, ring, shutterBox, storey } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(71), b = k.b, FLOOR = .45, TOP = 3.35, UP = 6.5, X = 6, Z = 4.45, U = { x0: -3.1, x1: 1.3, z0: -3.95, z1: 4.5 };
const GRAIN = ['#6f655a', '#746a5e', '#6a6055', '#786e62', '#655b50'], OLD = '#4d443b', RUST = '#8a5a3c';
const look = { tones: GRAIN, timber: OLD, frame: '#5e5144', bar: '#7d6f60', plaster: '#dcd8cc', batten: .62, row: .27, bay: 1.95 };
const tall = { y: FLOOR + .05, h: 1.95, leaves: 4, grid: [2, 4], panel: .22 }, high = { y: 1.35, h: 1.1 };

// ---- ground floor: front, right, back, left ----
const [front, right, back, left] = storey(k, ring(-X, X, -Z, Z), FLOOR, 2.72, TOP, [
  [{ ...tall, x: 1.35, w: 1.9, leaves: 2 }, { ...tall, x: 4.35, w: 2.7, lit: true }, { ...high, x: 9.2, w: 3.4, leaves: 4, grid: [2, 3] }],
  [{ ...high, x: 2.1, w: 1.7 }, { ...high, x: 6.4, w: 1.6, lit: true }],
  [{ ...high, x: 2.15, w: 1, grid: [2, 2] }, { x: 3.55, w: 1.05, y: 1.75, h: .5, grid: [2, 1] }, { ...high, x: 5.35, w: 1.6, y: 1.05, h: 1.35, grid: [3, 3] }, { ...high, x: 7.85, w: 2.2, y: 1.45, leaves: 3, grid: [2, 2], lit: true }, { x: 9.75, w: .85, y: FLOOR + .02, h: 2.05, leaves: 1, grid: [2, 3], panel: .45, bar: '#6e8390' }, { ...high, x: 11.1, w: 1.4, y: 1.45, grid: [3, 2] }],
  [{ ...high, x: 2.6, w: 1.6 }, { ...tall, x: 6.3, w: 1.8, leaves: 2 }],
], { ...look, foot: '#8f897c' });
// Rendered dado under the kitchen windows and three hooded shutter boxes at the back, as in the photograph.
back.box(6.72, 9.25, FLOOR, 1.3, 0, .1, '#b8b2a2', { skip: 'n' });
for (const [a, c] of [[4.4, 6.3], [6.6, 9.1]]) back.box(a, c, 2.45, 2.72, 0, .42, '#4b4239', { skip: 'n', low: .7 });
shutterBox(back, 6.2, 6.62, 1, 2.42, { hex: '#6d6256' }); shutterBox(front, 5.85, 6.45, FLOOR + .05, 2.45, { hex: '#6a5f53' }); shutterBox(right, 3.05, 3.75, 1.3, 2.5, { hex: '#6a5f53' });
hip(k, { X, Z, top: TOP, pitch: .46, over: .85, cover: GREY });

// ---- upper room, ridge from front to back ----
const upper = storey(k, ring(U.x0, U.x1, U.z0, U.z1), TOP - .1, 5.72, UP, [
  [{ x: 1.7, w: 2.7, y: 4.2, h: 1.55, leaves: 4, grid: [2, 3], lit: true }, { x: 3.75, w: .75, y: 4.35, h: 1.3, leaves: 1, grid: [2, 3] }],
  [{ x: 2, w: 1.7, y: 4.75, h: .9 }], [{ x: 2.35, w: 1.9, y: 4.7, h: .85, leaves: 2, grid: [3, 2] }], [{ x: 5.6, w: 1.7, y: 4.75, h: .9 }],
], { ...look, corner: .2 });
hipGable(k.at((U.x0 + U.x1) / 2, (U.z0 + U.z1) / 2, Math.PI / 2), { X: (U.z1 - U.z0) / 2, Z: (U.x1 - U.x0) / 2, top: UP, pitch: .5, over: .8, iz: 1.15, end: .3, field: '#c9c4b6', slats: 6 });
balcony(upper[0], .15, 3.2, 4.12, 1, { wood: OLD, board: RUST, h: .82 });
for (const x of [.2, 3.15]) upper[0].box(x - .05, x + .05, 4.9, 5.85, .88, .98, OLD, { skip: 'b' });
upper[0].box(.1, 3.25, 5.78, 5.9, .86, 1, OLD, { skip: '' });

// ---- garden side: sheet lean-to over the right hand rooms, glazed porch, stack of cement blocks ----
pent(front, 7.3, 12.2, 2.3, 2.75, 1.5, { cover: { ...COVER.tin, step: .3, rows: 1, round: .5, lo: '#6d6a62', hi: '#8b887e', edge: '#4b4841' } });
for (const x of [7.4, 9.75, 12.1]) front.box(x - .05, x + .05, -1, 2.3, 1.35, 1.45, OLD, { skip: 'b' });
shopBay(front.at(7.35, 1.38), .1, 2.35, FLOOR - .2, 2.2, { leaves: 3, grid: [2, 3], wood: '#6b5c4c', paper: .2, foot: .35 });
front.box(9.9, 11.4, -.5, 1.15, 1.36, 1.44, '#c8c4b8', { skip: 'b' });
front.box(7.3, 12.2, -1.5, .18, 0, 1.5, '#8f897c', { skip: 'n' }); front.box(2.9, 5.9, -1.5, .22, .06, .65, '#99927f', { skip: 'n' });
chimney(b, -4.75, 6.1, .95, .95, -3.2, 4.25, 0x8d8474, { cap: 0x7a7265 });
for (let i = 0; i < 9; i++) k.box(-5.235, -4.265, .3 + i * .42, .315 + i * .42, 5.615, 6.585, '#6d6558', { skip: 'tb' });

// ---- overgrown garden ----
for (let i = 0; i < 26; i++) { const x = -7 + (i * 2.63) % 14.2, z = 7.4 + (i * 1.31) % 2.9; for (let j = 0; j < 3; j++) { const u = x + b.rng() * .5, h = .45 + b.rng() * .55, l = b.rng() * .3; b.pushTri(0, [u - .1, -.1, z], [u + .1, -.1, z + .05], [u + l, h, z], jitter(b, 0xa88a55, .15)); b.pushTri(0, [u + .1, -.1, z + .05], [u - .1, -.1, z], [u + l, h, z], jitter(b, 0x8f7547, .15)); } }
forkedTree(b, -2.2, 0, 8.6, [[.6, 1.5, 3.6], [2.6, 1.6, 3.9]], { r: .17, crown: 1.05, leaf: 0x7f8a4a, seed: 3 }); forkedTree(b, 6.4, 0, 8.3, [[1, 1.2, 3], [3.8, 1.3, 3.4]], { r: .14, crown: .9, leaf: 0x8a9150, seed: 8 });
rockEdge(b, [[-7.2, 7], [-1, 7.2]], { h: .28, size: .7, seed: 4 }); shrub(k, 4.2, 8, .6, { hex: '#6d7a45', seed: 5 });

const MAP = -2.7734;
await publish(k, {
  id: 'iksan-chunpo-farm-house', place: 'iksan', record: '79-0002110000000-35', name: '익산 춘포리 구 일본인 농장 가옥', en: 'Former Japanese Farm House, Chunpo-ri, Iksan',
  ...anchor([35.898839, 127.00598], 0, [0, 0], MAP + Math.PI),
  footprint: ring(-7, 7, -5.6, 10.6), coll: [[-X, X, -Z, Z, 4.6], [U.x0, U.x1, U.z0, U.z1, 7.6], [-5.25, -4.25, 5.6, 6.6, 4.3], [1.3, 6.2, 4.45, 5.95, .18], [-3.1, -.1, 4.5, 5.1, .22]],
  documented: 'Timber house in the Japanese manner of a farm in the 1940s, two storeys, 106.78 m2 on the ground and 139.83 m2 in all, a nearly square ground floor and a balcony that stands out from the upper storey. Boards with battens, the plaster band, the upper room with gables to both sides, the hoods at the back and the tall stack follow the photographs of the record.',
  estimated: 'plan sizes within the recorded areas (the mapped outline is larger and gives place and heading), heights, the sides of the house, window divisions, garden. Loose sheets and covers of the unused years are left out, the inner L shaped passage is not modelled.',
});
