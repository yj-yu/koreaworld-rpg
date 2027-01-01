// Former Boseong Inn, Beolgyo (1930s): glazed shop doors along the street under a sheet pent roof and a long tiled roof, a boarded
// upper storey that stands behind it at right angles to the street, brick side wall, yard gate, and tiled wings round a court.
import { addBox, addStrut } from '../../../lib/honam-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { plinth, wall } from '../modern-west/parts-walls.mjs';
import { downpipe, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, gable, gutter, hip, pent, rafters } from '../modern-east/parts-roofs.mjs';
import { cloudPine } from '../modern-east/parts-yard.mjs';
import { boardedStorey, cornerPosts, shopBay, skirtRoof, struts } from './parts-timber.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';
import { rockEdge } from './parts-yard.mjs';

const k = start(19), b = k.b, FLOOR = .32, TOP = 3.95, WOOD = '#5b392a', DARK = '#3f2a20', BRICK = 0x94503f;
const BROWN = ['#6f4a35', '#7b533b', '#644231', '#80593f', '#5c3d2e'], x0 = -9.6, x1 = 6.7, zf = 9.4, zs = 2, zr = -7.9, UP = { x0: 0, x1: 5.6, z0: -9.4, z1: 7.7 };
const F = k.at(0, zf), right = (x, z) => k.at(x, z, Math.PI / 2), left = (x, z) => k.at(x, z, -Math.PI / 2), back = (x, z) => k.at(x, z, Math.PI);
const TILE = { ...COVER.tile, lo: '#4b4f53', hi: '#767b7e', rows: 3, step: .34 }, SHEET = { ...COVER.tin, step: .8, rows: 1, lo: '#7f8180', hi: '#a5a7a4', ridge: '#8a8c8a', under: '#4c382c', edge: '#d3d3cd' };
const brick = { hex: BRICK, row: .5, run: 2.8, amount: .08 };

// ---- street front: shop bays between posts, beam, plaster band above the pent roof ----
const posts = [x0 + .1, -7.7, -5.8, -3.9, -1.9, -.1, 1.65, 3.35, 5.05, x1 - .1];
[[0, 2, 4, .55], [2, 4, 4, .75], [5, 6, 2, .15], [6, 8, 4, .2], [8, 9, 2, .2]].forEach(([p, q, leaves, paper], i) => shopBay(F, posts[p] + .08, posts[q] - .08, FLOOR + .05, 2.4, { leaves, grid: [leaves > 2 ? 3 : 2, 3], wood: WOOD, paper, lit: i % 2 === 0 }));
F.box(x0, x1, 2.4, 2.66, 0, .1, WOOD, { skip: 'n' }); F.box(x0, x1, FLOOR - .05, FLOOR + .06, 0, .14, WOOD, { skip: 'n' });
F.poly([[x0, 2.66, .01], [x1, 2.66, .01], [x1, TOP, .01], [x0, TOP, .01]], '#e4dfd0'); F.box(x0, x1, 2.98, 3.12, 0, .1, WOOD, { skip: 'new' }); F.box(x0, x1, TOP - .16, TOP, 0, .12, WOOD, { skip: 'new' });
posts.forEach((x, i) => F.box(x - .08, x + .08, [0, 2, 4, 5, 6, 8, 9].includes(i) ? FLOOR : 2.4, TOP, 0, .13, WOOD, { skip: 'nbt' }));
skirtRoof(F, x0, -2.05, 2.78, 3.2, .9, { cover: SHEET, mitre: 'l' }); skirtRoof(F, .05, x1 + .3, 2.78, 3.2, .9, { cover: SHEET });
struts(F, posts, 3.2, TOP - .38, .6, DARK, .09);
// Way in: a leaf of white paper, a dark leaf beside it, and a small boarded gable that breaks the pent roof.
{
  const g = k.at(-1, zf);
  shopBay(g, -.82, .02, FLOOR + .05, 2.4, { leaves: 1, grid: [2, 3], wood: WOOD, paper: 0, lit: true }); g.box(.06, .8, FLOOR + .05, 2.4, 0, .1, '#e9e6dc'); g.box(.42, .45, FLOOR + .05, 2.4, .1, .12, '#8a857a');
  gable(k.at(-1, zf + .35, Math.PI / 2), { X: .75, Z: .85, top: 2.95, pitch: .62, over: .28, end: .16, cover: { ...TILE, rows: 1, step: .28 }, board: WOOD });
  const e = k.at(-1, zf + 1.12); e.poly([[-.85, 3.05, 0], [.85, 3.05, 0], [0, 3.6, 0]], '#6b4633'); e.box(-1, 1, 2.92, 3.06, -.06, .06, WOOD); for (const s of [-1, 1]) k.beam([-1 + s * .85, 2.3, zf + .05], [-1 + s * .85, 2.95, zf + 1], .09, .09, DARK, { ends: '' });
}
addBox(b, x0 - .15, x1 + .1, -2.5, .16, zf + .02, zf + .62, 0xa7a297); // stone kerb before the doors

// ---- the block along the street: left end boarded, right end brick, long hipped roof ----
const mid = (zf + zs) / 2, depth = (zf - zs) / 2;
boardedStorey(left(x0, mid), -depth, depth, FLOOR, 2.98, TOP, { tones: BROWN, timber: DARK, frame: WOOD, bar: '#7a523c', row: .3, posts: [-depth + .1, -1.2, 1.25, depth - .1], openings: [{ x: 2.45, w: 1.8, y: 1, h: 1.4, leaves: 2, grid: [3, 3] }, { x: -2.4, w: 1.5, y: 1, h: 1.4, leaves: 2, grid: [2, 3], lit: true }] });
skirtRoof(left(x0, mid), -depth, depth, 2.78, 3.2, .9, { cover: SHEET, mitre: 'r' });
boardedStorey(back((x0 - .1) / 2, zs), -4.75, 4.75, FLOOR, 2.98, TOP, { tones: BROWN, timber: DARK, frame: WOOD, bar: '#7a523c', row: .3, posts: [-4.65, -2.3, 0, 2.3, 4.65], openings: [{ x: -3.4, w: 1.6, y: FLOOR, h: 2.2, grid: [2, 3], panel: .3 }, { x: 1.1, w: 1.7, y: .95, h: 1.5, leaves: 4, grid: [1, 3] }, { x: 3.4, w: 1.6, y: .95, h: 1.5, lit: true }] });
hip(k.at((x0 + x1) / 2, mid), { X: (x1 - x0) / 2, Z: depth, top: TOP, pitch: .48, over: .95, cover: TILE });
rafters(F, x0, x1, 0, TOP + .12, .85, .48, { step: .8, hex: '#5a3d2d', tip: '#7a5a44' });
gutter(F, x0 - .9, x1 + .9, 3.68, .98, [], { hex: '#b9bab5' });
cornerPosts(k, [[x0, zf], [x0, zs], [x1, zf]], FLOOR, TOP, WOOD);

// ---- two-storey block at right angles: brick below on the yard side, brown boards above ----
{
  const S = sides(x1 - 6.7, x1, zr, zf), H2 = 7.15, Y2 = TOP + .1, cx = (UP.x0 + UP.x1) / 2, cz = (UP.z0 + UP.z1) / 2, hz = (UP.z1 - UP.z0) / 2, hx = (UP.x1 - UP.x0) / 2;
  const low = { y: 1.35, w: 1.25, h: 1.25, cols: 2, rows: 2, frame: 0x5b392a, depth: .12, lit: .3, sill: { h: .1, hex: 0xb7b0a2 } };
  wall(b, S.right, -zf, -zr, FLOOR, TOP - .25, [-.2, 3, 6.2].map(u => ({ u, ...low })), brick);
  wall(b, S.left, zr, zs, FLOOR, TOP - .2, [-6.4, -3.6, -.8].map(u => ({ u, ...low, y: 1.1, h: 1.5 })), { ...brick, hex: 0xd8d2c4, row: 1.2, run: 5, amount: .02 });
  plinth(b, 0, x1, zr, zf, FLOOR, 0x98928a, { lip: .05 }); plinth(b, x0, 0, zs, zf, FLOOR, 0x98928a, { lip: .05 });
  const look = { tones: BROWN, timber: '#51362a', frame: '#4f3528', bar: '#d9d6cb', row: .34, batten: 40 }, end = H2 - .02;
  const win = { w: 1.75, y: 5.05, h: 1.15, leaves: 4, grid: [1, 3] };
  boardedStorey(right(UP.x1, cz), -hz, hz, Y2 - .3, end, end, { ...look, posts: [-4.3, 0, 4.3], openings: [-6.5, -2.2, 2.2, 6.5].map((x, i) => ({ ...win, x, lit: i === 1 })) });
  boardedStorey(left(UP.x0, cz), -hz, hz, Y2 - .3, end, end, { ...look, posts: [-4.3, 0, 4.3], openings: [-6.5, -2.2, 2.2].map((x, i) => ({ ...win, x, lit: i === 2 })) });
  // Street end: two narrow upright windows and light corner posts.
  boardedStorey(k.at(cx, UP.z1), -hx, hx, Y2 + .2, end, end, { ...look, posts: [0], openings: [-1.35, 1.35].map((x, i) => ({ x, w: .75, y: 5.2, h: 1.5, leaves: 1, grid: [2, 4], lit: !i })) });
  boardedStorey(back(cx, UP.z0), -hx, hx, 2.6, end, end, { ...look, posts: [0], openings: [{ ...win, x: 0 }] });
  cornerPosts(k, [UP.x0, UP.x1].flatMap(x => [[x, UP.z0], [x, UP.z1]]), 2.6, end, '#5b3d2f');
  hip(k.at(cx, cz, Math.PI / 2), { X: hz, Z: hx, top: H2, pitch: .42, over: .75, cover: { ...TILE, rows: 2 } });
  for (const f of [right(UP.x1, cz), left(UP.x0, cz)]) gutter(f, -hz - .7, hz + .7, H2 - .16, .78, [], { hex: '#b9bab5' });
  // Tiled lean-to below the upper windows on the yard side and a dark flashing above it.
  pent(right(x1, (zr + zs) / 2 + .2), -(zs - zr) / 2 - .6, (zs - zr) / 2 + .5, 3.42, 4.35, .7, { cover: { ...TILE, rows: 1 } });
  b.pushQuad(0, [x1, 4.3, zs + .8], [x1, 4.3, zr - .6], [UP.x1, 4.62, zr - .6], [UP.x1, 4.62, zs + .8], 0x4d5154);
  pent(left(0, (zr + zs) / 2), -4.9, 4.9, 3.3, 3.9, .75, { cover: { ...TILE, rows: 1 } });
  for (const u of [-zf + .3, -zs - .2, -zr - .3]) downpipe(b, S.right, u, .2, 3.5, 0xb9bab5);
  addBox(b, x1, x1 + .06, 1.4, 2.35, 5, 6.5, 0xdedcd2); addBox(b, x1, x1 + .06, 1.4, 2.35, 2.6, 4.1, 0xdedcd2); // two notice boards
}

// ---- low wings round the court behind: white walls, tiles ----
const room = { hex: 0xe0dacb, row: 1.2, run: 5, amount: .02, bond: 0 }, pane = { y: 1.05, w: 1.5, h: 1.3, cols: 4, rows: 3, frame: 0x5b392a, depth: .1, lit: .35 };
for (const [a, c, z0, z1, list] of [[1.2, 5.8, -17.4, zr, { right: [10.4, 13.2, 15.9], back: [-3.5], left: [-10] }], [-5.2, 1.2, -17.4, -12, { front: [-3.4, -.8], back: [-.4, 3.2], left: [-14.7] }], [-2.7, 0, zr, -1.2, { left: [-6, -3], front: [-1.35] }]]) {
  const S = sides(a, c, z0, z1), long = z1 - z0 > c - a, H = 2.95;
  for (const [side, u0, u1] of [['front', a, c], ['back', -c, -a], ['right', -z1, -z0], ['left', z0, z1]]) wall(b, S[side], u0, u1, FLOOR, H, (list[side] ?? []).map(u => ({ u, ...pane })), side === 'right' && c > 5 ? brick : room);
  plinth(b, a, c, z0, z1, FLOOR, 0x98928a, { lip: .05 });
  hip(long ? k.at((a + c) / 2, (z0 + z1) / 2, Math.PI / 2) : k.at((a + c) / 2, (z0 + z1) / 2), { X: (long ? z1 - z0 : c - a) / 2, Z: (long ? c - a : z1 - z0) / 2, top: H, pitch: .46, over: .55, cover: { ...TILE, rows: 1, step: .5 } });
}
flat(b, rect(-5, 0, -11.9, 1.9), .03, 0x9b9282);
cloudPine(k, -2.6, -.2, 3.4, { seed: 4 }); for (const [x, z] of [[-4.2, -9.6], [-3.6, -3.4], [-4.4, .4]]) shrub(b, x, z, .5, 0, 0x55703f, Math.round(z * -5 + 3));

// Yard side: granite gate posts with a folding gate, a clipped hedge behind field stones.
for (const z of [zf - .9, zf - 5]) { addBox(b, 8.4, 9.1, -1, 1.75, z - .35, z + .35, 0xb5afa3); addBox(b, 8.32, 9.18, 1.75, 1.95, z - .43, z + .43, 0xa29c90); }
for (let i = 0; i < 9; i++) { const z = zf - 1.45 - i * .37; addStrut(b, [8.6, .1, z], [8.9, 1.25, z - .3], .025, 0xd9dcdb); addStrut(b, [8.9, .1, z], [8.6, 1.25, z - .3], .025, 0xd9dcdb); }
rockEdge(b, [[8, 2.6], [8, -14]], { h: .45, size: .95, seed: 6 });
for (let i = 0; i < 8; i++) shrub(b, 7.55, 1.6 - i * 2, .85, .35, i % 3 ? 0x3f5a35 : 0x4b6a3c, i + 30);

const MAP = .2837;
await publish(k, {
  id: 'boseong-yeogwan', town: 'boseong', record: '79-0001320000000-36', name: '구 보성여관', en: 'Former Boseong Inn, Beolgyo',
  ...anchor([34.843961, 127.343369], MAP, [0, 0], MAP + Math.PI / 2),
  footprint: [[-9.75, 1.6], [-5.4, 1.6], [-5.4, -17.7], [6.1, -17.7], [6.9, -8], [6.9, 10], [-9.75, 10]],
  coll: [[x0, 0, zs, zf, 5.8], [0, x1, zr, zf, 8.3], [1.2, 5.8, -17.4, zr, 4], [-5.2, 1.2, -17.4, -12, 4], [-2.7, 0, zr, -1.2, 4]],
  documented: 'Inn in the Japanese house manner on two floors with 368.26 m2, known from a novel as Namdo Inn. Shop doors, pent roof, boarded upper storey, brick side wall, gate and hedge follow the photographs. The map has the block at right angles to the street and the rear wings; the one-storey front beside it is missing there and was added on the empty plot to the south, as the photographs show. The areas add up to the record.',
  estimated: 'heights, length of the street front (16 m), the court side, the pattern of papered panes.',
});
