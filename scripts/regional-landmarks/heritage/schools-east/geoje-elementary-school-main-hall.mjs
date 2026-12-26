// Main hall of Geoje Elementary School (1956): two storeys of local granite, 80 m long, with stone piers that rise above the eaves
// between the class rooms, a gable over the entrance porch in the middle, and the green stands and the stage of the yard.
import { addBox, bar, handrail, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { flagpole, letters } from '../../../lib/modern-kit.mjs';
import { clock } from '../civic-west/parts-front.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { downpipe, palm, plaque } from '../modern-west/parts-yard.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { crossGable, hip } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab, spread } from '../schools-west/parts-walls.mjs';
import { deepDoor, landing, storeys } from './parts-fronts.mjs';
import { dressings, rockWall } from './parts-stone.mjs';

const b = start(1956), k = kitOf(b), STONE = 0x8f8c82, SMOOTH = 0xaaa498, PINK = 0xdba58c, FRAME = 0xeceeec, CREAM = 0xe5dac4, GREEN = 0x3f7a54, BRICK = 0x5d4038;
const X = 40, Z = 5.6, FLOOR = .7, EAVE = 8.2, MID = 3.9, SHIFT = 1, rows = [[FLOOR + .95, 1.9], [FLOOR + 4.55, 1.9]];
const stone = { hex: STONE, row: .72, len: 2.3, rough: .06, amount: .12, tint: .08 }, sash = { w: 1.2, cols: 2, rows: 1, meet: .62, frame: FRAME, lit: .3, depth: .24 };
const F = Object.fromEntries([['front', Z], ['back', Z], ['left', X], ['right', X]].map(([s, d]) => [s, wallFrame(s, d)]));
const room = (X - MID) / 4, rooms = [-1, 1].flatMap(s => Array.from({ length: 4 }, (_, i) => spread(MID + room * i + .55, MID + room * (i + 1) - .55, 4)).flat().map(u => s * u));
const SIDE = [Math.min(...rooms), Math.max(...rooms)];

// ---- walls ----
{
  const O = storeys(rooms, rows, sash, (u, i) => !i && SIDE.includes(u)); rockWall(b, F.front, -X, X, -.6, EAVE, [...O, ...SIDE.map(u => ({ u, y: FLOOR, w: 1.2, h: 2.5, kind: 'door', leaves: 2, glass: .7, hex: 0x59605f, lit: .5 }))], stone);
  for (const o of O) slab(b, F.front, o.u - .75, o.u + .75, o.y - .16, o.y, .11, SMOOTH);
  // Rear along the lane: rendered, with wide windows.
  const R = storeys(spread(-X + 1, X - 1, 20), rows, { ...sash, w: 1.7 }, u => Math.abs(Math.abs(u) - 33.5) < 4.6); banded(b, F.back, -X, X, -.6, EAVE, R, { hex: 0xc9beab, row: 2, run: 9, amount: .03 });
  for (const y of [rows[0][0], rows[1][0]]) slab(b, F.back, -X, X, y - .16, y, .1, shade(0xc9beab, .85));
  // Ends: two tall stair windows towards the front corner, small windows behind them.
  for (const [side, s] of [['left', 1], ['right', -1]]) {
    const f = F[side], E = [...storeys([-3.7, -1.1], rows, { ...sash, w: 1.05 }).map(o => ({ ...o, u: o.u * s })), ...[1.75, 3.55].map(u => ({ u: u * s, y: 3.1, w: 1.05, h: 4.3, cols: 2, rows: 6, frame: FRAME, lit: .6, depth: .24 }))];
    rockWall(b, f, -Z, Z, -.6, EAVE, E, { ...stone, len: 1.4 }); dressings(b, f, E, SMOOTH, { lintel: .24, sill: .14, lap: .12 });
  }
  addBox(b, -X, X, -4.5, FLOOR, -Z, Z, shade(STONE, .8));
}
// Stone piers: at the corners, between the class rooms and on both sides of the gable, with capstones above the eaves.
const pier = (x, z, w, d, y1) => { for (let i = 0, y = -4.4; y < y1 - .05; i++) { const y0 = i ? y : -4.4; y = i ? Math.min(y1, y + .72) : .1; addBox(b, x - w / 2, x + w / 2, y0, y - .015, z - d / 2, z + d / 2, shade(STONE, .92 + b.rng() * .2)); } addBox(b, x - w / 2 - .08, x + w / 2 + .08, y1, y1 + .16, z - d / 2 - .08, z + d / 2 + .08, SMOOTH, 0, { bottom: true }); };
for (const s of [-1, 1]) for (const i of [1, 2, 3]) pier(s * (MID + room * i), Z + .02, .95, .62, 9.1);
for (const s of [-1, 1]) { pier(s * (X - .35), Z - .2, .95, .95, 9.1); pier(s * (X - .3), -Z + .3, .8, .8, 8.7); }
hip(b, -X, X, -Z, Z, EAVE + .3, 1.5, { hex: 0xc58f7a, step: 3.2, rib: 0, amount: .05, over: .42, fascia: .3, fasciaHex: PINK, ridgeR: .07 });
for (const u of [-X + 1.1, -21.4, -MID - .35, MID + .35, 21.4, X - 1.1]) downpipe(b, F.front, u, 0, EAVE - .3, 0xc9c6bc);

// ---- middle: stone gable with the school emblem and a clock, porch on two square pillars ----
{
  const D = Z + .6, f = wallFrame('front', D), W = MID, apex = 10.9, h = EAVE + .15, half = y => (y <= h ? W : W * (apex - y) / (apex - h)), limit = y => [-half(y), half(y)];
  const O = [-2.3, 0, 2.3].map(u => ({ u, y: rows[1][0], h: 1.9, ...sash, depth: .3, lit: .7 }));
  rockWall(b, f, -W, W, FLOOR + 2.9, apex, O, { ...stone, len: 1.4, row: .55, limit }); for (const s of [-1, 1]) rockWall(b, f, s < 0 ? -W : 2.3, s < 0 ? -2.3 : W, -.6, FLOOR + 2.9, [], { ...stone, len: 1.1 });
  dressings(b, f, O, SMOOTH, { lintel: .22, sill: .16, lap: .12 }); for (const s of [-1, 1]) { const q = [[s * W, -.6, D], [s * W, -.6, Z], [s * W, h, Z], [s * W, h, D]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), STONE); }
  raking(b, f, [[-W - .3, h - .1], [-W + .5, h + .2], [0, apex + .05], [W - .5, h + .2], [W + .3, h - .1]], SMOOTH, { layers: [[-.05, .18, .16]], back: -.4 });
  crossGable(b, 0, W, h, apex, D - .3, z => EAVE + .3 + 1.5 * Math.min(1, (Z + .42 - z) / (Z + .42)), { hex: 0xc58f7a, step: 2, rib: 0, over: 0, end: 0, edge: PINK });
  clock(b, f, 1.5, 8.2, .85, .06);
  // Round emblem: two green rings on a pale disc; its drawing is too small to read in the photograph.
  const ring = (r0, r1, d, hex) => { for (let i = 0; i < 14; i++) { const [p, q] = [i, i + 1].map(v => v / 7 * Math.PI), P = (a, r) => f(r * Math.cos(a), 8.75 + r * Math.sin(a), d); if (r0) b.pushQuad(0, P(p, r0), P(p, r1), P(q, r1), P(q, r0), hex); else b.pushTri(0, P(0, 0), P(p, r1), P(q, r1), hex); } };
  ring(.42, .62, .1, 0x2f6b4c); ring(0, .42, .09, 0xe6e4d6); ring(.14, .26, .1, 0x4f8a5f);
  deepDoor(b, f, 0, FLOOR, 4.6, 2.9, { depth: .5, wall: STONE, frame: 0x4a4e4e, open: 1, floor: SMOOTH });
  // Porch: block pillars, deep beam with the blue board, terrace above it with a low rail.
  const E = Z + 3.7, top = 4.15; addBox(b, -3.75, 3.75, -4, FLOOR, Z, E, 0xa39f94);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) addBox(b, s * 3.1 - .5, s * 3.1 + .5, FLOOR + i * .69, FLOOR + (i + 1) * .69 - .015, E - 1.15, E - .15, shade(SMOOTH, .94 + (i % 2) * .08)); bar(b, f, s * 3.1 - .4, s * 3.1 + .4, FLOOR, top, 0, .3, SMOOTH); }
  addBox(b, -3.75, 3.75, top, top + .75, Z, E, CREAM, 0, { bottom: true }); addBox(b, -3.95, 3.95, top + .75, top + .92, Z, E + .2, shade(CREAM, 1.06), 0, { bottom: true });
  const g = wallFrame('front', E); bar(b, g, -3.6, 3.6, top + .02, top + .73, 0, .08, 0x2b3f7c); letters(b, '거제초등학교', { x: 0, y: top + .16, z: E + .08, h: .42, hex: '#eef0ee', depth: .02, track: .5 }); addBox(b, -.25, .25, top - .1, top, E - 1.8, E - 1.3, 0xf2e8cc, 2, { bottom: true });
  landing(b, 0, 5, E, .01, FLOOR, 0xb0aca1, { n: 2, tread: .4 });
}
// White hoods over the side doors at both front corners.
for (const u of SIDE) bar(b, F.front, u - .95, u + .95, 3.45, 3.8, 0, 1, 0xe8e8e4);

// ---- yard: terrace with clipped pines, green steps for spectators, the stage in the middle ----
{
  const T = .3, z0 = Z + 1.2, z1 = Z + 8, L = 31; addBox(b, -L, L, -4, T, z0, z1, 0xb9ab8e);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const [a, c] = s < 0 ? [-L, -9.4] : [7.2, L]; addBox(b, a, c, -4.5, T - .36 * i, z1 + .8 * i, z1 + .8 * (i + 1), i % 2 ? shade(GREEN, 1.1) : GREEN); bar(b, wallFrame('front', z1 + .8 * (i + 1)), a, c, T - .36 * i - .07, T - .36 * i, 0, .03, i ? 0xe3e3da : 0xd9b23c); }
  addBox(b, -7.2, 7.2, -4.5, T + .1, z1 - .6, z1 + 5, CREAM); addBox(b, -7.35, 7.35, T + .1, T + .24, z1 - .6, z1 + 5.15, shade(CREAM, 1.06), 0, { bottom: true });
  handrail(b, [[-7.1, T + .24, z1 - .2], [-7.1, T + .24, z1 + 4.9], [7.1, T + .24, z1 + 4.9], [7.1, T + .24, z1 - .2]], { step: 2, rails: 2 });
  const f = wallFrame('front', z1 + 5); panel(b, f, -5.6, -4.5, -1.4, .1, .02, 0x8f9a9c); panel(b, f, -5.5, -4.6, -1.35, .02, .03, 0xa9b2b3);
  steps(b, { u: -8.3, w: 2, edge: z1, y0: -1.6, y1: T, n: 9, tread: .3, hex: 0xc4b89c, cheek: false });
  for (const [x, h, s] of [[-26, 4.6, 1], [-12.5, 4.8, 3], [12.4, 4.7, 5], [25, 4.6, 7]]) cloudPine(k, x, Z + 3.7, h, { seed: s, y: T });
  for (const x of [-5.6, 5.5]) palm(b, x, Z + 3, 4.1, T); for (const [i, x] of [-21, -17, -7.6, 8.4, 16.4, 20.6].entries()) shrub(k, x, Z + 4, 1, { y: T, h: .95, seed: i + 1, sub: 0, hex: '#6f8f3f' });
  for (const x of [-14, -12.2, -10.4]) flagpole(b, x, z1 - .8, 9.5, null); plaque(b, 9.6, z1 - 1.2, T);
}
// Fence of the street end: brick posts on a low wall with iron bars between them.
{
  const x = -X - 1.7, f = wallFrame('left', -x), n = 5, a0 = -4, w = 3.4; bar(b, f, a0, a0 + n * w, -4, -1.05, -.12, .12, BRICK);
  for (let i = 0; i <= n; i++) { const u = a0 + i * w; addBox(b, x - .24, x + .24, -4, .55, u - .24, u + .24, shade(BRICK, .95 + (i % 2) * .1)); addBox(b, x - .3, x + .3, .55, .68, u - .3, u + .3, 0x9c9287, 0, { bottom: true }); if (i === n) break;
    for (const y of [-.75, .2]) bar(b, f, u + .24, u + w - .24, y, y + .05, -.03, .03, 0x33383a); for (let j = 1; j < 9; j++) panel(b, f, u + j * w / 9 - .02, u + j * w / 9 + .02, -1.05, .38, 0, 0x33383a); }
}

await publish(b, {
  id: 'geoje-elementary-school-main-hall', record: '79-0003560000000-38', name: '거제초등학교 본관', en: 'Geoje Elementary School Main Hall', gu: '거제', enGu: 'Geoje',
  ...placeAt([34.851634, 128.591588], .4009, [-SHIFT, .9]), ry: .4009,
  footprint: [[-X - .8, -Z - .5], [X + .8, -Z - .5], [X + .8, Z + 1.2], [31.5, Z + 1.2], [31.5, Z + 11], [7.6, Z + 13.4], [-9, Z + 13.4], [-31.5, Z + 11], [-31.5, Z + 1.2], [-X - .8, Z + 1.2]],
  coll: [[-X, X, -Z, Z, EAVE], [-3.6, -2.6, 8.1, 9.2, 4.9], [2.6, 3.6, 8.1, 9.2, 4.9], [-7.2, 7.2, 13, 18.6, .5]],
  documented: 'House of the oldest school of Geoje, built in 1956 on two floors (886.81 m2 of ground, 1,764.72 m2 of floors). Symmetrical front with class rooms on both sides of an entrance under a gable, walls of rectangular granite blocks quarried nearby; the people of the place helped to cut and carry stone and brick.',
  estimated: 'heights, numbers of windows, the rear, the east end (made like the photographed west end), layout of the terrace and the stage. The two short stair wings at the rear are left out because the mapped lane touches them; the board on the porch carries the name of the school in place of the motto in the photograph.',
});
