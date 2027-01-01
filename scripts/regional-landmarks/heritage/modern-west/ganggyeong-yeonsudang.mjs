// Yeonsudang, a herbal pharmacy of 1923 in Ganggyeong: a two-storey timber shop between hanok and Japanese town house, a tiled
// pent roof over the boarded shopfront, staggered lattice in the upper windows, a one-storey neighbour and a house at the back.
import { addBox, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { row } from './parts-openings.mjs';
import { japaneseRoof, pent } from './parts-roofs.mjs';
import { boards, eavesLogs, framedWall, rafters, staggered } from './parts-timber.mjs';
import { shrub } from './parts-yard.mjs';
import { placeOn, publish, start, turned } from './parts-site.mjs';

const b = start(23), WOOD = 0x3d2f27, PLASTER = 0xd9d4c8, GREY = 0xa8a59d, BOARD = 0x4a3029, TILE = 0x454c54, X = 5.2, Z = 2.3, FLOOR = .22, PENT = 3.5, WALL = 5.95;
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
// Three wide bays and a narrow one at the right-hand end.
const posts = [-X + .1, -2.3, .55, 3.4, X - .1], mids = [-3.75, -.87, 1.98];
const frame = { wood: WOOD, plaster: PLASTER, lowerHex: GREY };
const light = { y: 4.4, w: 1.6, h: 1.12, cols: 2, rows: 1, frame: 0x3a2c24, lit: .7, casing: 0x8b6f4c };

// ---- upper floor ----
framedWall(b, front, -X, X, PENT - .1, WALL, { ...frame, lower: 4.28, posts, rails: [4.28, 5.72], openings: row(mids, light) });
bar(b, front, 3.5, X - .2, 5.0, 5.1, 0, .05, WOOD);
for (const u of mids) staggered(b, front, u, light.y, light.w, light.h, 0x3a2c24, -.03);
framedWall(b, rear, -X, X, PENT - .1, WALL, { ...frame, lower: 4.28, posts: posts.map(u => -u), rails: [4.28, 5.72], openings: row([-2, .9, 3.7], { ...light, w: 1.2, cols: 4, rows: 3 }) });
framedWall(b, left, -Z, Z, PENT - .1, WALL, { ...frame, lower: 4.28, posts: [-Z + .1, 0, Z - .1], rails: [4.28, 5.1, 5.72] });
framedWall(b, right, -Z, Z, FLOOR, WALL, { ...frame, lower: 1.1, posts: [-Z + .1, 0, Z - .1], rails: [1.1, 2.3, 3.2, 4.28, 5.1, 5.72] });

// ---- shopfront ----
const shop = { ...frame, posts, rails: [2.72, 3.25] };
framedWall(b, front, -X, X, 2.65, PENT, shop);
framedWall(b, front, 3.4, X, FLOOR, 2.65, { ...frame, lower: 1.05, posts: [X - .1], rails: [1.05, 1.9], openings: [{ u: 4.35, y: 1.95, w: .8, h: .6, cols: 3, rows: 2, frame: WOOD, lit: 1 }] });
// First bay: a glazed lattice window over boards and an orange plywood door, then two bays of heavy upright shutters.
framedWall(b, front, -X, -2.3, FLOOR, 2.65, { ...frame, plaster: 0x7c6650, posts: [-3.72], rails: [], openings: [{ u: -4.45, y: 1.05, w: 1.15, h: 1.45, cols: 4, rows: 4, frame: WOOD, lit: 1 }, { u: -3, y: FLOOR + .05, w: 1.1, h: 2.25, kind: 'door', leaves: 1, hex: 0x9c5c34 }] });
boards(b, front, -5.05, -3.85, FLOOR, .95, BOARD, { w: .2 });
boards(b, front, -2.2, 3.3, FLOOR + .12, 2.62, BOARD, { w: .23 });
for (const u of [-2.3, .55, 3.4]) bar(b, front, u - .11, u + .11, FLOOR, 2.65, 0, .14, jitter(b, WOOD, .1));
for (const y of [FLOOR + .06, 1.45, 2.6]) bar(b, front, -2.2, 3.3, y - .05, y + .06, 0, y === 1.45 ? .07 : .11, shade(BOARD, .8));
for (let i = 0; i < 4; i++) panel(b, front, -.6 + i * .95, -.48 + i * .95, 1.5, 1.56, .08, 0x8a8478);
framedWall(b, left, -Z, Z, FLOOR, PENT, { ...frame, lower: 1.1, posts: [], rails: [2.3] });

// Pent roof over the street front, on short brackets.
pent(b, front, -X - .3, X + .35, { top: PENT + .12, low: 2.95, out: 1.05, hex: TILE, ribs: .36, tile: true, rib: .085, thick: .09, under: 0x5a4636, edge: 0x2f3338, amount: .14 });
for (const u of posts) { addStrut(b, front(u, 2.55, .06), front(u, 2.9, .8), .055, WOOD); bar(b, front, u - .06, u + .06, 2.88, 2.98, 0, .95, WOOD); }
addStrut(b, front(-X - .3, 2.86, .97), front(X + .35, 2.86, .97), .06, 0x5a4636);
bar(b, front, -X - .3, X + .35, PENT + .08, PENT + .24, 0, .12, 0x33383d);

// ---- main roof: long, low, hips with raised ends ----
const ROOF = { X: X + .95, Z: Z + .95, eave: WALL + .12, ridge: 7.5, gx: 3.9, zg: 1.15, sag: .1, lift: .2, tile: TILE, seg: 3, pitch: .45, rollR: .095, ridgeH: .32, ridgeW: .28, soffit: 0x6b5644, wood: WOOD };
japaneseRoof(b, ROOF);
for (const [f, a, c] of [[front, -X, X], [rear, -X, X], [left, -Z, Z], [right, -Z, Z]]) {
  eavesLogs(b, f, a, c, [[WALL + .02, .08]], WOOD, { r: .09 });
  rafters(b, f, a - .4, c + .4, .85, [WALL + .24, .02], [WALL + .04, .8], 0x5f4a3a, .038);
}
for (const s of [-1, 1]) { addStrut(b, [s * 1.9, 7.7, 0], [s * 1.9, 8.12, 0], .07, 0x3c4349); addBox(b, s * 3.9 - .14, s * 3.9 + .14, 7.4, 8, -.18, .18, 0x33383d); for (const k of [-1, 1]) addBox(b, s * (X + .8) - .13, s * (X + .8) + .13, WALL + .25, WALL + .62, k * 3.1 - .13, k * 3.1 + .13, 0x33383d); }
addBox(b, -X - .1, X + .1, -3.2, FLOOR, -Z - .1, Z + .14, 0x8f887c);
for (const u of posts) bar(b, front, u - .19, u + .19, FLOOR - .04, FLOOR + .1, 0, .24, 0xa39c90);

// ---- one-storey neighbour on the left with a rolled steel shutter ----
{
  const x0 = -8.6, x1 = -X - .1, cx = (x0 + x1) / 2, f = wallFrame('front', Z - .25, cx), h = (x1 - x0) / 2;
  japaneseRoof(b, { X: h + .1, Z: 2.75, gx: h + .1, cx, cz: -.25, eave: 2.72, ridge: 4, sag: .08, lift: .04, tile: TILE, pitch: .5, seg: 2, ridgeH: .3, ridgeW: .28, wood: WOOD, soffit: 0x5a4636 });
  framedWall(b, wallFrame('left', -x0), -2.6, Z - .25, .1, 2.7, { ...frame, lower: 1, posts: [-2.5, -.3, 1.95], rails: [1, 2.6] });
  framedWall(b, wallFrame('back', 2.6, cx), -h, h, .1, 2.7, { ...frame, lower: 1, posts: [-h + .1, 0, h - .1], rails: [1, 2.6] });
  bar(b, f, -h, h, .1, 2.7, -.1, 0, 0x7d7a74); panel(b, f, -h + .18, h - .18, .12, 2.3, .015, 0xb3bcc4);
  for (let y = .28; y < 2.3; y += .19) panel(b, f, -h + .18, h - .18, y, y + .03, .025, 0x8d979f);
  bar(b, f, -h + .1, h - .1, 2.3, 2.58, 0, .2, 0xa2abb2);
  addBox(b, x0 - .05, x1, -3, .1, -2.65, Z - .2, 0x8f887c);
}

// ---- kitchen range behind the shop and the house across the yard, both under plain tiled roofs ----
{
  const x0 = -X, x1 = 1.4, z = 5.5, w = x1 - x0, cx = (x0 + x1) / 2, f = wallFrame('back', z, cx);
  framedWall(b, f, -w / 2, w / 2, .15, 2.35, { ...frame, lower: .95, posts: [-w / 2 + .1, 0, w / 2 - .1], rails: [.95, 2.3], openings: [{ u: -1.6, y: 1.05, w: 1.2, h: .9, cols: 4, rows: 2, frame: WOOD }, { u: 1.6, y: .2, w: 1.4, h: 1.95, kind: 'door', hex: 0x5e4637 }] });
  for (const [s, d, a, c] of [['left', -x0, -z, -Z], ['right', x1, Z, z]]) framedWall(b, wallFrame(s, d), a, c, .15, 2.35, { ...frame, lower: .95, posts: [a + .1, c - .1], rails: [.95, 2.3] });
  pent(b, rear, -x1 - .2, -x0 + .2, { top: 3.4, low: 2.4, out: z - Z + .6, hex: TILE, ribs: .5, tile: true, rib: .08, thick: .1, under: 0x5a4636, amount: .12 });
  addBox(b, x0 - .06, x1 + .06, -3.2, .15, -z - .06, -Z, 0x8f887c);
}
{
  const h = turned(b, 7.5, -8.7, .963), L = 4.4, D = 2.5, y0 = .35, y1 = 2.75, doors = { y: .45, w: 1.5, h: 1.95, cols: 6, rows: 7, frame: 0x5a4636, lit: .5 };
  framedWall(h, wallFrame('left', L), -D, D, y0, y1, { ...frame, lower: 1.1, posts: [-D + .1, 0, D - .1], rails: [1.1, 2.65] });
  framedWall(h, wallFrame('right', L), -D, D, y0, y1, { ...frame, lower: 1.1, posts: [-D + .1, 0, D - .1], rails: [1.1, 2.65] });
  for (const s of ['front', 'back']) framedWall(h, wallFrame(s, D), -L, L, y0, y1, { ...frame, posts: [-L + .1, -1.45, 1.45, L - .1], rails: [2.65], openings: row([-2.9, 0, 2.9], s === 'back' ? doors : { ...doors, y: 1.3, h: 1, rows: 3 }) });
  japaneseRoof(h, { X: L + .7, Z: D + .75, gx: 3.1, zg: 1.2, eave: 2.85, ridge: 4.5, sag: .22, lift: .25, tile: TILE, pitch: .74, seg: 2, ridgeH: .36, ridgeW: .32, wood: WOOD, soffit: 0x6b5644 });
  addBox(h, -L - .3, L + .3, -3, y0, -D - .4, D + .4, 0x9b9488);
}
for (const [x, z, r] of [[2.9, -5, .5], [3.6, -3.4, .4], [2.4, -7.2, .55]]) shrub(b, x, z, r, 0, 0x4f6238, Math.round(x * 9));

await publish(b, {
  id: 'ganggyeong-yeonsudang', town: 'nonsan', record: '79-0000100000000-34', name: '강경 구 연수당 건재 약방', en: 'Former Yeonsudang Herbal Pharmacy, Ganggyeong',
  ...placeOn([36.1621, 127.01832], [[-.8, 4.1], [.7, 15.1]], 2.7),
  footprint: [[-8.7, -5.7], [1.8, -5.9], [8, -14.6], [14.6, -10.2], [5.6, 2.8], [-8.7, 2.8]],
  coll: [[-8.6, X, -Z, Z, 6], [-X, 1.4, -5.5, -Z, 2.6], { pts: [[7.8, -12.7], [12.6, -9.8], [7.2, -4.7], [2.4, -7.6]], h: 3 }],
  documented: 'Two-storey timber pharmacy of 1923 with 91 m2, the only building left from the photographs of the Ganggyeong market of the 1920s.',
  estimated: 'heights, bay widths from the mapped front of 11 m, everything behind the shop (only the L-shaped outline is known), the one-storey neighbour after one photograph.',
});
