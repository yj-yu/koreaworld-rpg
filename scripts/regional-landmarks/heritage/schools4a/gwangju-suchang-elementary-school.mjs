// Main building of Suchang Elementary School, Gwangju (1931): a very long, shallow bar of two brick storeys under one green hipped roof
// with triangular air vents in the middle, ribbed brickwork between the floors and an ornate entrance bay at the rear.
import { addBox, addStrut, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { broadTree } from '../civic-east/parts-garden.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { sills } from '../schools-east/parts-fronts.mjs';
import { deodar } from '../schools-east/parts-trees.mjs';
import { crossGable, hip } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { bays, cheek } from './parts-bays.mjs';
import { corbelledFrame, ribs, steppedPier } from './parts-brickwork.mjs';
import { dormer } from './parts-dormers.mjs';
import { coolingUnit, deck, tank } from './parts-flat.mjs';

const b = start(1931), k = kitOf(b), BRICK = 0x8f4a3a, CREAM = 0xe4dabd, ROOF = 0x3f7566, PIPE = 0x2f6650, FRAME = 0x3c3230, PINK = 0xa3656a;
const X0 = -54, X1 = 55.4, Z = 6, BACK = -2.45, EAVE = 7.4, WING = 47, WZ = 7.3, FLOOR = .5, MID = 6.2, H = [3.45, 4.35], over = .6, half = (Z - BACK) / 2, pitch = 2.75 / (half + over);
const brick = { hex: BRICK, row: 1.1, run: 8, amount: .07 }, sash = { cols: 3, rows: 1, meet: .68, frame: FRAME, lit: .14, depth: .24 }, rows = [[1.2, 2.05], [4.75, 2.05]], TOP = EAVE - .2;
const sill = { hex: shade(BRICK, .8), h: .14, out: .1 }, pier = { w: .7, out: .12, hex: BRICK }, base = (f, u0, u1) => slab(b, f, u0, u1, -3.3, FLOOR, .1, shade(BRICK, .78));
const front = wallFrame('front', Z), rear = wallFrame('back', -BACK);

// Playground side: twelve classrooms with two broad windows each on both floors, the way in under the vents of the roof.
const step = (WING - X0) / 12, door = 7, du = X0 + (door + .5) * step;
bays(b, front, X0, WING, 12, { y0: FLOOR, y1: TOP, rows, w: 2.45, gap: 1.05, wall: brick, sash, sill, pier, pipes: 1, pipeHex: PIPE, skip: (i, r) => i === door && !r, extra: [{ u: du, y: FLOOR, w: 3, h: 2.6, kind: 'door', leaves: 4, glass: .75, hex: 0x5a4438, lit: 1, depth: .35 }] });
ribs(b, front, X0, WING, ...H, BRICK, { step: .22 }); base(front, X0, WING);
addBox(b, du - 2.6, du + 2.6, 3.3, 3.5, Z, Z + 2.2, CREAM, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, du + s * 2.3 - .14, du + s * 2.3 + .14, -1, 3.3, Z + 1.75, Z + 2.03, CREAM);
addBox(b, du - 2.6, du + 2.6, -3, FLOOR - .04, Z, Z + 2.2, 0xaaa59a); steps(b, { u: du, w: 5.2, edge: Z + 2.2, y0: 0, y1: FLOOR - .04, n: 2, hex: 0xaaa59a, cheek: false });

// Rear, seen from the lane: single upright windows, two flat roofed stair towers of a later time, the old entrance bay between them.
const TOWERS = [[27.4, 36.4], [-30.4, -21.2]], BAY = [MID - 8.6, MID + 8.6], runs = [[-X1, -TOWERS[0][1], 5], [-TOWERS[0][0], -BAY[1], 3], [-BAY[0], -TOWERS[1][1], 5], [-TOWERS[1][0], -X0, 6]];
for (const [u0, u1, n] of runs) {
  const last = u0 === -X1; bays(b, rear, u0, u1, n, { y0: FLOOR, y1: TOP, rows, per: 1, w: 1.55, wall: brick, sash: { ...sash, cols: 2 }, sill, pipes: 2, pipeHex: PIPE, skip: (i, r) => last && !i && !r, extra: last ? [{ u: u0 + (u1 - u0) * .1, y: FLOOR, w: 1.6, h: 2.3, kind: 'door', leaves: 2, glass: .5, hex: 0x4d5a55, lit: .5 }] : [] });
  ribs(b, rear, u0, u1, ...H, BRICK, { step: .3 }); base(rear, u0, u1);
  if (last) { const u = u0 + (u1 - u0) * .1; bar(b, rear, u - 1.5, u + 1.5, 3.05, 3.2, 0, 1.3, CREAM); bar(b, rear, u - 1.1, u + 1.1, -1, FLOOR - .04, 0, 1.1, 0xa6a196); }
}
for (const [x0, x1] of TOWERS) {
  const z = -10.3, f = wallFrame('back', -z), c = -(x0 + x1) / 2, plain = { ...brick, hex: shade(BRICK, .92), row: 2.2 }, slit = { w: 3.1, h: .55, cols: 3, rows: 1, frame: FRAME, depth: .15 };
  const O = [2.2, 5.9].map(y => ({ u: c + 1.6, y, ...slit })); banded(b, f, -x1, -x0, 0, 8.9, O, plain); for (const o of O) for (const y of [o.y - .16, o.y + o.h]) slab(b, f, o.u - 1.75, o.u + 1.75, y, y + .16, .06, CREAM);
  for (const [g, u0, u1] of [[wallFrame('right', x1), -BACK, -z], [wallFrame('left', -x0), z, BACK]]) banded(b, g, u0, u1, 0, 8.9, [2.4, 5.6].map(y => ({ u: (u0 + u1) / 2, y, w: .9, h: 1.3, cols: 1, rows: 1, meet: .6, frame: FRAME })), plain);
  addBox(b, x0, x1, -3.4, 0, z, BACK, 0x8d877c); deck(b, rect(x0, x1, z, BACK + .6), 8.9, { hex: 0x7a9a8c, wall: BRICK, cope: 0xc9c2b2, h: .35 });
}
tank(b, 32, -7.2, 4.4, 3.2, 9, 1.9); for (const x of [-28.6, -23]) for (const z of [-9, -4.5]) addStrut(b, [x, 8.9, z], [x, 11, z], .05, 0xc8ccca);
for (const y of [10, 11]) for (const [p, q] of [[[-28.6, -9], [-23, -9]], [[-28.6, -4.5], [-23, -4.5]], [[-28.6, -9], [-28.6, -4.5]], [[-23, -9], [-23, -4.5]]]) addStrut(b, [p[0], y, p[1]], [q[0], y, q[1]], .04, 0xc8ccca);

// Entrance bay: blocks with flat windows in corbelled frames at both sides, in the middle ribbed piers between five upper lights.
{
  const out = 1.1, f = (u, y, d) => rear(u - MID, y, d + out), W = 8.6, M = 4.9, flank = [[1, .85], [2.45, .85], [4.85, 1.7]].map(([y, h]) => ({ y, h, w: 2.3 }));
  for (const s of [-1, 1]) {
    const u = s * (W + M) / 2, O = flank.map(o => ({ u, ...o, cols: 3, rows: 1, frame: FRAME, lit: .2, depth: .3 })); banded(b, f, Math.min(s * M, s * W), Math.max(s * M, s * W), FLOOR, TOP, O, { ...brick, row: .5, run: 1.8 });
    for (const o of O) corbelledFrame(b, f, o, BRICK); cheek(b, MID + s * W, BACK - out, BACK, -3, TOP, s, BRICK);
  }
  const lights = Array.from({ length: 5 }, (_, i) => ({ u: (i - 2) * 1.84, y: 4.85, w: 1.1, h: 2.05, cols: 1, rows: 1, meet: .65, frame: FRAME, lit: .3, depth: .3 })), narrow = [-3.7, 3.7].map(u => ({ u, y: .95, w: .75, h: 2.2, cols: 1, rows: 2, frame: FRAME, depth: .4 }));
  const way = { u: 0, y: FLOOR, w: 3, h: 2.7, kind: 'door', leaves: 4, glass: .7, hex: 0x4a3c34, lit: 1, depth: .8 }; banded(b, f, -M, M, FLOOR, TOP, [...lights, ...narrow, way], { ...brick, row: .5, run: 1.8 });
  for (let i = 0; i < 6; i++) steppedPier(b, f, (i - 2.5) * 1.84, .7, 4.85, TOP, .5, BRICK, { block: CREAM });
  slab(b, f, -M, M, TOP - .28, TOP, .3, CREAM, { under: true }); for (const o of narrow) corbelledFrame(b, f, o, BRICK, { lap: .15 });
  // Thick jambs of the doorway, their corners rounded in brick and grooved every few courses.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const P = (j, y) => { const t = j / 3 * Math.PI / 2; return f(s * (2.1 - .55 * Math.cos(t)), y, .5 * Math.sin(t)); }, q = [P(i, FLOOR), P(i + 1, FLOOR), P(i + 1, 3.4), P(i, 3.4)];
    b.pushQuad(0, ...(s > 0 ? q : q.reverse()), shade(BRICK, .85 + i * .08));
  }
  for (const s of [-1, 1]) { bar(b, f, s > 0 ? 2.1 : -2.8, s > 0 ? 2.8 : -2.1, FLOOR, 3.4, 0, .5, BRICK); ribs(b, f, s > 0 ? 2.1 : -2.8, s > 0 ? 2.8 : -2.1, FLOOR + .1, 3.4, shade(BRICK, .85), { step: .4, out: .03, d: .5 }); }
  slab(b, f, -2.95, 2.95, 3.4, 3.75, .58, shade(BRICK, .82), { under: true }); slab(b, f, -W, W, -3.2, FLOOR, .1, shade(BRICK, .78));
  bar(b, f, -2.1, 2.1, -1, FLOOR - .04, 0, 1.6, 0xa6a196); bar(b, f, -2.1, 2.1, -1, .22, 1.6, 1.95, 0xa6a196);
  for (const s of [-1, 1]) downpipe(b, f, s * (W - .3), 0, TOP, PIPE);
}

// Ends: three windows a floor, on the right with a door under a flat arch; the later pink front stands before the right-hand rooms.
for (const s of [-1, 1]) {
  const f = wallFrame(s > 0 ? 'right' : 'left', s > 0 ? X1 : -X0), U = [-2.7, 0, 2.7].map(u => u - s * 1.78), o = { w: 1.45, h: 2.05, ...sash, cols: 2 }, exit = U[2];
  const O = U.flatMap(u => rows.map(([y]) => ({ u, y, ...o }))).filter(q => s < 0 || q.y > 4 || q.u !== exit); banded(b, f, s > 0 ? -Z : BACK, s > 0 ? -BACK : Z, FLOOR, TOP, s > 0 ? [...O, { u: exit, y: FLOOR, w: 1.5, h: 2.1, kind: 'door', leaves: 2, glass: .4, hex: 0x3a3230, lit: .4 }] : O, brick);
  sills(b, f, O, shade(BRICK, .8)); ribs(b, f, s > 0 ? -Z : BACK, s > 0 ? -BACK : Z, ...H, BRICK, { step: .22 }); base(f, s > 0 ? -Z : BACK, s > 0 ? -BACK : Z);
  if (s > 0) for (let i = 0; i < 6; i++) { const u = exit - .95 + i * .32; bar(b, f, u, u + .3, 2.72 + .16 * Math.sin((i + .5) / 6 * Math.PI), 3.05 + .16 * Math.sin((i + .5) / 6 * Math.PI), 0, .06, shade(BRICK, .75)); }
}
{
  const f = wallFrame('front', WZ), c = (WING + X1) / 2, w = (X1 - WING) / 2, apex = 9.7, z0 = (Z + BACK) / 2;
  banded(b, f, WING, X1, -3, EAVE, [[c - 2.2, 1, 1.1, .8], [c + .2, 1, 1.1, .8], [c + 2.3, 4.6, 1.5, 1.7]].map(([u, y, W, h]) => ({ u, y, w: W, h, cols: 2, rows: 1, frame: 0x5c5450, lit: .2 })), { hex: PINK, row: 4, run: 9, amount: .02 });
  for (const s of [-1, 1]) cheek(b, c + s * w, Z, WZ, -3, EAVE, s, PINK);
  b.pushTri(0, f(WING, EAVE, 0), f(X1, EAVE, 0), f(c, apex, 0), CREAM); slab(b, f, WING, X1, EAVE - .08, EAVE + .1, .06, CREAM);
  crossGable(b, c, w, EAVE, apex, WZ, z => EAVE + 2.75 - pitch * Math.abs(z - z0), { hex: ROOF, step: 1.5, rib: .05, amount: .03, over: .3, end: .3, edge: PIPE, under: CREAM });
}

// One roof over everything, with three air vents side by side on either slope.
hip(b, X0, X1, BACK, Z, EAVE, 2.75, { hex: ROOF, step: 1.75, rib: .05, amount: .03, over, fascia: .22, fasciaHex: PIPE, ridgeR: .11 });
for (const i of [-1, 0, 1]) { dormer(b, front, MID + 1.8 + i * 3.1, EAVE + 1.05, over - 1.05 / pitch, 2.1, 0, pitch, { hip: 0, rise: .95, over: .18, roof: ROOF, dark: 0x252a28 }); dormer(b, rear, -MID - 1.8 + i * 3.1, EAVE + 1.05, over - 1.05 / pitch, 2.1, 0, pitch, { hip: 0, rise: .95, over: .18, roof: ROOF, dark: 0x252a28 }); }

// Edge of the playground: cedars, a willow, azaleas and a green arbour on steel posts.
for (const [x, z, h, seed] of [[-41, 10.4, 7, 3], [-13.5, 10.6, 7.5, 4], [17, 10.4, 8, 6]]) deodar(b, x, z, h, { r: h * .33, seed, tiers: 6, n: 7, hex: 0x5a7257 });
broadTree(b, 37, 11, 6.6, 2.5, 0, { hex: 0x86a043, seed: 7 }); broadTree(b, 26, 10.4, 6, 1.9, 0, { hex: 0x5a7257, seed: 2 });
for (const x of [-49, -34, -22, -4, 12, 32]) shrub(k, x, Z + 2, .9, { h: .8, hex: '#6b5a34', seed: x + 60, sub: 0 });
for (let x = -36; x <= -18; x += 3) for (const z of [11.4, 13.4]) addStrut(b, [x, -.5, z], [x, 2.4, z], .05, PIPE);
addBox(b, -36.4, -17.6, 2.4, 2.5, 11, 13.8, PIPE, 0, { bottom: true }); for (let i = 0; i < 7; i++) shrub(k, -35 + i * 2.7, 12.4, 1.6, { y: 2.2, h: .42, hex: '#6f8f35', seed: i + 1, sub: 0 });
for (const x of [44, 20, -9]) coolingUnit(b, x, 0, BACK - .8);

await publish(b, {
  id: 'gwangju-suchang-elementary-school', record: '79-0000950000000-24', name: '광주 수창초등학교 본관', en: 'Suchang Elementary School Main Building, Gwangju', gu: '광주 북구', enGu: 'Buk-gu, Gwangju',
  ...placeAt([35.15685, 126.90656], .655, [0, 0]),
  footprint: [[-57.2, -7.4], [-31, -7.4], [-31, -10.9], [-20.6, -10.9], [-20.6, -8], [26.8, -8], [26.8, -11.4], [37, -11.4], [37, -7], [58.6, -6.4], [58, 7.55], [-57.2, 7.55]],
  coll: [[X0, X1, BACK, Z, EAVE], [WING, X1, Z, WZ, EAVE], [MID - 8.6, MID + 8.6, BACK - 1.1, BACK, EAVE], ...TOWERS.map(([a, c]) => [a, c, -10.3, BACK, 9]), [du - 2.6, du + 2.6, Z, Z + 2.2, .46]],
  documented: 'Built in 1931 for a public school founded in 1921, two storeys of brick; the bond changes between the first and second floor to enliven the walls, dormers in the roof let in light and air and keep the frame from rotting.',
  estimated: 'heights, number of windows, which slope the vents stand on, the entrance on the playground side, planting. The record gives 925.27 m2 as total floor area, but the photographs show one building of two floors about as long as the mapped outline (1,577 m2, which also takes in the rear additions). The old bar is therefore as long as mapped and only 8.5 m deep, so that its area on the ground is that of the record. The two flat roofed towers and the pink front at the right are later additions shown in the photographs.',
});
