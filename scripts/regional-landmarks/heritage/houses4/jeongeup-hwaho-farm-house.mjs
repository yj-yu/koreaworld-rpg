// House of a Japanese farm at Hwaho-ri, Jeongeup (1920s): a reception and office pavilion that stands forward on the left, the
// dwelling behind it on the right, a glazed passage between them. Both have roofs in two tiers with an upper wall between the tiers.
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { shopBay } from '../civic-west/parts-timber.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { jar } from '../houses2/parts-garden.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { addPolyFrustum } from '../../../lib/honam-kit.mjs';
import { twoTier } from './parts-roofs.mjs';
import { ring, shutterBox, storey } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(72), b = k.b, FLOOR = .5, TOP = 3.15, WOOD = '#4c4037';
const CEMENT = { ...COVER.cement, step: .33, lo: '#66645e', hi: '#8d8a82', ridge: '#54524d', under: '#6a5b4b', edge: '#4c4036' };
const BLUE = { ...COVER.tin, step: .45, rows: 1, round: .3, lo: '#3a7fb8', hi: '#4a93cc', ridge: '#2f70a8', under: '#6a5b4b', edge: '#2c5f8c' };
const look = { tones: ['#8d8779', '#969082', '#858071'], timber: WOOD, frame: '#5a4d40', bar: '#cfcabb', plaster: '#d3cdbf', batten: 1.9, row: .9, bay: 1.9, foot: '#8f897c' };
const O = { x: -2.9, z: 1.9, X: 3.3, Z: 3.55 }, H = { x: 6.6, z: -6.6, X: 5.5, Z: 4.55 };
const tall = { y: FLOOR + .05, h: 1.9, leaves: 4, grid: [2, 4], panel: .25 }, mid = { y: 1.3, h: 1.15 };

// ---- office pavilion: plaster over a boarded dado, doors to the garden, verandah posts under the wide skirt ----
const office = k.at(O.x, O.z), so = storey(office, ring(-O.X, O.X, -O.Z, O.Z), FLOOR, 1.25, TOP, [
  [{ x: 2, w: 1.75, y: FLOOR + .05, h: 2, leaves: 2, grid: [2, 4], panel: .4, lit: true }, { ...mid, x: 4.8, w: 1.8 }],
  [{ ...mid, x: 1.7, w: 1.6 }],
  [{ ...mid, x: 3.3, w: 1.8 }],
  [{ ...tall, x: 1.95, w: 1.7, leaves: 2 }, { ...tall, x: 5.1, w: 3, lit: true }],
], look);
twoTier(office.at(0, 0, Math.PI / 2), { X: O.Z, Z: O.X, top: TOP, over: 1.45, back: .75, cover: CEMENT, up: { over: .65, iz: 1.15, end: .3, field: '#8d877a', slats: 7 } });
shutterBox(so[3], 6.65, 7.0, FLOOR, 2.5, { hex: '#5d5145' });
for (const [x, z] of [[-O.X - 1.2, -O.Z], [-O.X - 1.2, -1.2], [-O.X - 1.2, 1.2], [-O.X - 1.2, O.Z + 1.2], [-1.1, O.Z + 1.2], [1.1, O.Z + 1.2], [O.X + 1.2, O.Z + 1.2]]) {
  office.box(x - .055, x + .055, .1, TOP - .28, z - .055, z + .055, WOOD, { skip: 'bt' }); office.box(x - .14, x + .14, -1.5, .12, z - .14, z + .14, '#99927f');
}
// Verandah of boards along the garden side, stepping stone before it.
so[3].box(.2, 6.9, FLOOR - .14, FLOOR - .02, .06, .85, '#6a5a49', { skip: 'n' }); for (const x of [.3, 2.5, 4.7, 6.8]) so[3].box(x - .05, x + .05, -1, FLOOR - .14, .72, .82, WOOD, { skip: 'bt' });
so[3].box(4.4, 5.8, -1.2, .22, 1.0, 1.5, '#9c9686', { skip: '' }); so[0].box(1.1, 2.9, -1.5, .26, .06, .75, '#9c9686', { skip: 'n' });

// ---- dwelling, larger, with the same roof under blue painted sheet ----
const home = k.at(H.x, H.z), sh = storey(home, ring(-H.X, H.X, -H.Z, H.Z), FLOOR, 1.25, TOP, [
  [{ ...mid, x: 2.4, w: 1.6 }, { ...tall, x: 6.2, w: 3.4, lit: true }, { ...tall, x: 9.4, w: 1.8, leaves: 2 }],
  [{ ...mid, x: 2.4, w: 1.7, lit: true }, { ...mid, x: 6.6, w: 1.7 }],
  [{ ...mid, x: 2, w: 1.5 }, { x: 4.6, w: .9, y: FLOOR + .02, h: 1.95, leaves: 1, grid: [2, 3], panel: .5 }, { ...mid, x: 7.6, w: 2.4, leaves: 3, grid: [2, 3] }, { x: 9.9, w: .8, y: 1.8, h: .55, grid: [1, 2] }],
  [{ ...tall, x: 3, w: 3.4, lit: true }, { ...mid, x: 7.2, w: 1.7 }],
], look);
twoTier(home, { X: H.X, Z: H.Z, top: TOP, over: 1.25, back: 1.35, band: .6, cover: BLUE, up: { over: .7, iz: 1.2, field: '#a9b7bd', board: '#2c5f8c' }, wall: ['#dcd8cc', '#4a3d33'] });
shutterBox(sh[0], 8.05, 8.4, FLOOR, 2.5, { hex: '#5d5145' }); shutterBox(sh[3], 4.8, 5.3, FLOOR, 2.5, { hex: '#5d5145' });
for (const x of [4.4, 6.2, 8]) { sh[0].box(x - .05, x + .05, .1, TOP - .25, .98, 1.08, WOOD, { skip: 'bt' }); }
sh[0].box(4.4, 8, FLOOR - .14, FLOOR - .02, .06, .8, '#6a5a49', { skip: 'n' });

// ---- passage: from the back of the office to the side of the dwelling, glazed towards the garden ----
{
  const x0 = -1.3, x1 = H.x - H.X, z0 = -4.35, z1 = O.z - O.Z, W = 1.45, F = { wood: '#6b5b4b', paper: .15, foot: .35, grid: [2, 3] }, P = [[x0, z1], [x0 + W, z1], [x0 + W, z0 + W], [x1, z0 + W], [x1, z0], [x0, z0]];
  const E = storey(k, P, FLOOR, FLOOR + .1, 2.65, [null, [], [], null, [], []], { ...look, bay: 1.3 });
  shopBay(E[5], .1, E[5].L - .1, FLOOR + .02, 2.3, { ...F, leaves: 3, lit: true }); shopBay(E[2], .2, E[2].L - .1, FLOOR + .02, 2.3, { ...F, leaves: 2 });
  const low = { top: 2.62, pitch: .36, over: .45, cover: { ...CEMENT, rows: 1 } };
  hip(k.at((x0 + x1) / 2 + .5, z0 + W / 2), { X: (x1 - x0) / 2 + .5, Z: W / 2, ...low }); hip(k.at(x0 + W / 2, (z0 + z1) / 2 + .4, Math.PI / 2), { X: (z1 - z0) / 2 + .4, Z: W / 2, ...low });
}

// ---- garden: bare soil with stalks and leaves, old trees behind, jars at the kitchen ----
for (let i = 0; i < 16; i++) { const x = -12 + (i * 1.87) % 4.6, z = -5 + (i * 2.71) % 11; k.beam([x, -.1, z], [x + .12, .9 + (i % 3) * .2, z + .06], .025, .025, '#a99a6c', { ends: '' }); }
rockEdge(b, [[-8.4, 6.2], [-8.6, -1.5]], { h: .22, size: .6, seed: 7 }); rockEdge(b, [[-8.6, -3], [-3, -6.8]], { h: .3, size: .7, seed: 9 });
for (const [x, z, r] of [[-3.6, -5, .8], [-5.2, -4.6, .6], [-2.4, -7.6, .9], [-9.4, 2.2, .6]]) shrub(k, x, z, r, { hex: '#58703f', seed: x * -3 | 0 });
forkedTree(b, -7.8, 0, -7.4, [[.5, 1.8, 5.2], [2.4, 1.9, 5.6], [4.6, 1.5, 4.6]], { r: .26, crown: 1.5, leaf: 0x77853f, seed: 5 }); forkedTree(b, 2.6, 0, -13.8, [[.2, 2, 6.2], [3.3, 2, 6.8]], { r: .3, crown: 1.7, leaf: 0x6f7f3d, seed: 6 });
for (let i = 0; i < 5; i++) jar(k, 9.2 + (i % 3) * .75, -12.2 - (i > 2) * .7, 0, .3 - i * .02);
addPolyFrustum(b, { cx: 4.2, cz: 1.4, y0: -2, y1: .65, r0: .62, r1: .6, sides: 10, hex: 0x9a958a }); k.cyl(4.2, 1.4, .6, .67, .5, .5, 10, '#5c5347', { cap: true });

await publish(k, {
  id: 'jeongeup-hwaho-farm-house', place: 'jeongeup', record: '79-0002150000000-35', name: '정읍 화호리 구 일본인 농장 가옥', en: 'Former Japanese Farm House, Hwaho-ri, Jeongeup',
  ...anchor([35.717869, 126.833967], 0, [0, 0], Math.PI / 2), town: false,
  footprint: [[-8, 7.2], [2, 7.2], [2.2, 0], [13.4, 0], [13.4, -13], [-.2, -13], [-1.8, -4.6], [-8, -3.4]],
  coll: [[O.x - O.X, O.x + O.X, O.z - O.Z, O.z + O.Z, 5], [H.x - H.X, H.x + H.X, H.z - H.Z, H.z + H.Z, 5.5], [-1.3, .15, -4.35, -1.65, 3], [.15, 1.1, -4.35, -2.9, 3], [3.6, 4.8, .8, 2, .65], [O.x - O.X - .85, O.x - O.X, -1.6, 5.2, FLOOR - .02], [H.x - 1.1, H.x + 2.5, H.z + H.Z, H.z + H.Z + .8, FLOOR - .02]],
  documented: 'House of a Japanese farm of the 1920s, one storey: a building for guests and office work stands forward on the left of the front, the dwelling behind it on the right, and a passage joins them. The roofs in two tiers, the grey tiles of the near building, the blue roof of the far one and the thin verandah posts follow the one outside photograph of the record.',
  estimated: 'plan sizes (together near the recorded 184.5 m2), heading and place, for the map has only a rough outline beside the official point, all heights, all openings, the sides not photographed, the garden and the well.',
});
