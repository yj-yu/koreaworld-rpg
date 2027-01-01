// Former Daegu Normal School: the main building of 1923 with its portico of four square stone pillars and two great stone balls,
// and beside it the auditorium of 1925, a brick hall with buttressed corners and six half round dormers.
import { addBox, addPolyFrustum, bar, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { dome, lathe } from '../../../lib/modern-kit.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { crossGable, gable } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { creeper } from '../schools-west/parts-stonework.mjs';
import { banded, belts, blockBase, piers, spread } from '../schools-west/parts-walls.mjs';
import { deepDoor, sills, storeys } from './parts-fronts.mjs';
import { copedGable, roundDormer } from './parts-gables.mjs';
import { deodar } from './parts-trees.mjs';

const b = start(1923), k = kitOf(b), BRICK = 0x7d4335, WHITE = 0xdcd8cc, STONE = 0xb2aea3, ROOF = 0x54504e, FRAME = 0x6b6f6c;
const brick = { hex: BRICK, row: .8, run: 4.5, amount: .08 }, shingle = { hex: ROOF, step: 2.4, rib: 0, amount: .05, edge: WHITE, under: 0x6d665c };

// ---- main building, x from -MX to MX round x = M ----
const M = -14, MX = 33.5, MZ = 5.5, FLOOR = .75, EAVE = 8.1, APEX = 11.7, sash = { w: 1.15, cols: 2, rows: 1, meet: .68, frame: FRAME, lit: .3, depth: .26 };
const at = (side, d) => wallFrame(side, d, M, 0), rows = [[1.75, 2], [5.35, 2]], CB = 3.6, CZ = MZ + .55;
const main = (f, half, U, extra = [], skip, wall = brick) => {
  const O = storeys(U, rows, sash, skip); banded(b, f, -half, half, FLOOR, EAVE, [...O, ...extra], wall); sills(b, f, O, STONE);
  blockBase(b, f, -half, half, -.3, FLOOR, STONE, { len: 2.8 }); belts(b, f, -half, half, WHITE, [[EAVE - .42, .3, .16]]);
  return O.map(o => [o.u - .7, o.u + .7, o.y - .15, o.y + 2.1]);
};
{
  const front = at('front', MZ), back = at('back', MZ), wing = [-1, 1].flatMap(s => spread(CB + .5, MX - .7, 12).map(u => s * u));
  const holes = main(front, MX, wing, [], undefined, { ...brick, row: 1.6, run: 9 });
  main(back, MX, spread(-MX + .6, MX - .6, 17), [-17.5, 17.5].map(u => ({ u, y: FLOOR, w: 1.8, h: 2.7, kind: 'door', leaves: 2, glass: .55, hex: 0x59483b, lit: .5 })), (u, r) => !r && [-17.5, 17.5].some(v => Math.abs(Math.abs(u) - Math.abs(v)) < 1.7), { ...brick, row: 1.6, run: 12 });
  // The end towards the auditorium is rendered white with shallow panels, the far one is brick with windows under creeper.
  const right = at('right', MX), left = at('left', MX);
  copedGable(b, right, MZ, FLOOR, EAVE, APEX, [], { wallOpt: { hex: WHITE, row: 9, run: 12, amount: .02 }, cope: WHITE });
  for (const u of [-3.4, 0, 3.4]) for (const s of [-1, 1]) bar(b, right, u + s * 1.25 - .06, u + s * 1.25 + .06, 1.4, 7.2, 0, .06, shade(WHITE, .86));
  copedGable(b, left, MZ, FLOOR, EAVE, APEX, storeys([-3, 0, 3], rows, sash), { wallOpt: brick, cope: WHITE });
  for (const f of [left, right]) blockBase(b, f, -MZ, MZ, -.3, FLOOR, STONE, { len: 1.8 });
  addBox(b, M - MX, M + MX, -3.4, FLOOR, -MZ, MZ, STONE);
  const y = gable(b, M - MX + .3, M + MX - .3, 0, MZ, EAVE, APEX, { ...shingle, over: .45, end: 0 }), pitch = (APEX - EAVE) / MZ;
  for (const u of [-24, -14, 14, 24]) roundDormer(b, M + u, y(3) - .02, 3, .62, pitch, { hex: ROOF, frame: WHITE });
  // Creeper: closed curtain on the street side, up to the eaves on the far end.
  const big = { w: 1.05, h: .85, d: .1, bulge: .28 }, portal = [-CB - .1, CB + .1, 0, 9];
  creeper(b, front, -MX - .1, MX + .1, .4, EAVE - .45, { ...big, cover: u => .8 + .2 * Math.sin(u * .8), holes: [...holes.filter((_, i) => i % 7 !== 3), portal] });
  creeper(b, left, -MZ, MZ, .6, EAVE, { ...big, cover: () => 1, holes: storeys([-3, 0, 3], rows, sash).map(o => [o.u - .6, o.u + .6, o.y, o.y + 2]) });
  // Middle bay with its own gable in white coping.
  const f = at('front', CZ), trio = [-2.2, 0, 2.2], line = { hex: ROOF, over: .3, end: .2, step: 2, rib: 0, edge: WHITE, under: 0x6d665c };
  copedGable(b, f, CB, FLOOR, EAVE + .1, 10.7, [...trio.map(u => ({ u, y: 5.35, h: 2, ...sash, w: 1.1, lit: .7 })), { u: 0, y: 8.75, w: .9, h: .9, cols: 2, rows: 2, frame: FRAME, depth: .2 }], { wallOpt: { ...brick, run: 2.4 }, cope: WHITE, foot: .4 });
  for (const s of [-1, 1]) { const q = [[M + s * CB, FLOOR, CZ], [M + s * CB, FLOOR, MZ], [M + s * CB, EAVE, MZ], [M + s * CB, EAVE, CZ]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), BRICK); }
  crossGable(b, M, CB, EAVE + .1, 10.7, CZ - .3, y0 => y(y0), { ...line, over: 0, end: 0 });
  belts(b, f, -CB, CB, WHITE, [[4.95, .3, .1], [8.2, .2, .1]]); blockBase(b, f, -CB, CB, -.3, FLOOR, STONE, { len: 1.8 });
}
// Portico: four square stone pillars under a flat roof, two stone balls on blocks before the outer ones.
{
  const W = 3.5, D = CZ + 3.1, top = 3.95, f = wallFrame('front', D - .3, M);
  addBox(b, M - W, M + W, -3.2, FLOOR, CZ - .1, D, shade(STONE, .95)); steps(b, { u: M, w: 4.4, edge: D, y0: 0, y1: FLOOR, n: 5, tread: .34, hex: 0xa8a59b, cheek: false });
  for (const u of [-3, -1.35, 1.35, 3]) {
    const s = .34; addBox(b, M + u - s - .08, M + u + s + .08, FLOOR, FLOOR + .3, D - 1.04, D - .2, STONE);
    for (let i = 0; i < 4; i++) addBox(b, M + u - s, M + u + s, FLOOR + .3 + i * .68, FLOOR + .285 + (i + 1) * .68, D - .96, D - .28, shade(STONE, .95 + (i % 2) * .1));
    addBox(b, M + u - s - .1, M + u + s + .1, top - .2, top, D - 1.06, D - .18, shade(STONE, 1.08), 0, { bottom: true });
  }
  piers(b, wallFrame('front', CZ, M), [-3, 3], .6, FLOOR, top, .2, STONE);
  addBox(b, M - W, M + W, top, top + .55, CZ - .05, D, STONE, 0, { bottom: true }); addBox(b, M - W - .2, M + W + .2, top + .55, top + .75, CZ - .05, D + .2, shade(STONE, 1.1), 0, { bottom: true });
  addBox(b, M - W + .1, M + W - .1, top + .75, top + 1.05, CZ, D, STONE); bar(b, f, -1.1, 1.1, top + .1, top + .45, .3, .36, 0x3b3f3e);
  deepDoor(b, wallFrame('front', CZ + .32, M), 0, FLOOR, 3.4, 3, { depth: .3, wall: BRICK, frame: 0x59483b, floor: STONE });
  for (const s of [-1, 1]) {
    const x = M + s * 3, z = D + .75; addBox(b, x - .55, x + .55, -2.4, .55, z - .55, z + .55, shade(STONE, .92)); addPolyFrustum(b, { cx: x, cz: z, y0: .55, y1: .72, r0: .4, r1: .3, sides: 12, hex: STONE });
    const r = .56; lathe(b, x, z, [...dome(r, r, .72 + r, 5).map(([q, y]) => [q, 2 * (.72 + r) - y]).reverse(), ...dome(r, r, .72 + r, 5).slice(1)], '#bcb8ad', { sides: 14 });
  }
}

// ---- auditorium round x = A, z = C ----
{
  const A = 34.4, C = 13.9, AX = 13.7, AZ = 8.55, E = 6.6, P = 11.6, base = .6, F = (s, d) => wallFrame(s, d, A, C), tall = { y: 1.6, w: 1.35, h: 3.5, cols: 2, rows: 1, meet: .7, frame: FRAME, lit: .45, depth: .28 };
  for (const side of ['front', 'back']) {
    const f = F(side, AZ), O = spread(-AX + .9, AX - .9, 9).map(u => ({ u, ...tall })), w = (AX * 2 - 1.8) / 9;
    banded(b, f, -AX, AX, base, E, O, { ...brick, row: 1.2, run: 3 }); sills(b, f, O, WHITE);
    piers(b, f, Array.from({ length: 8 }, (_, i) => -AX + .9 + w * (i + 1)), .62, -.2, E - .45, .3, shade(BRICK, .95));
    belts(b, f, -AX, AX, WHITE, [[E - .42, .3, .34]]); blockBase(b, f, -AX, AX, -.3, base, STONE, { len: 1.6 });
    for (const u of [-w * 2.5, w * 2.5]) downpipe(b, f, u + w / 2, .1, E - .5, 0x8f8f86, .3);
    if (side === 'front') creeper(b, f, -AX, AX, .6, E - .45, { w: 1, h: .95, d: .3, bulge: .25, cover: u => .55 + .45 * Math.sin(u * 1.3), holes: O.map(o => [o.u - .55, o.u + .55, o.y - .1, o.y + 3.5]) });
  }
  // Ends: buttressed corners, a white band at the eaves and one at the sills; the street end carries the doors.
  for (const side of ['left', 'right']) {
    const f = F(side, AX), way = side === 'right', small = { w: 1.2, h: 2.2, cols: 2, rows: 2, frame: FRAME, lit: .4 };
    copedGable(b, f, AZ, base, E, P, [...[-5.2, 5.2].map(u => ({ u, y: 1.9, ...small })), { u: 0, y: 7.4, w: 1.6, h: 1.5, cols: 3, rows: 2, frame: FRAME, lit: .4 },
      way ? { u: 0, y: base, w: 2.4, h: 2.9, kind: 'door', leaves: 2, glass: .4, hex: 0x4f6b62, lit: 1 } : { u: 0, y: 1.9, ...small, w: 1.8 }], { wallOpt: brick, cope: WHITE });
    for (const s of [-1, 1]) {
      const a = s < 0 ? -AZ : AZ - 2.2; belts(b, f, a, a + 2.2, WHITE, [[E - .75, .28, .07], [4.6, .2, .07]]);
      // Two-stage buttress on the corner with sloping heads.
      for (const [o, y1, w] of [[.75, 3.1, .9], [.42, 5.4, .75]]) { const u = s * (AZ - .5); bar(b, f, u - w / 2, u + w / 2, -3, y1, 0, o, shade(BRICK, .92)); b.pushQuad(0, f(u - w / 2 - .05, y1, o + .06), f(u + w / 2 + .05, y1, o + .06), f(u + w / 2 + .05, y1 + .5, 0), f(u - w / 2 - .05, y1 + .5, 0), WHITE); }
    }
    blockBase(b, f, -AZ, AZ, -.3, base, STONE, { len: 1.6 });
    if (way) { bar(b, f, -1.7, 1.7, 3.75, 3.95, 0, 1.3, WHITE); steps(b, { u: C, w: 3.4, edge: A + AX, y0: 0, y1: base, n: 4, dir: 'x+', hex: 0xa8a59b }); }
  }
  addBox(b, A - AX, A + AX, -3.4, base, C - AZ, C + AZ, STONE);
  const y = gable(b, A - AX + .3, A + AX - .3, C, AZ, E, P, { ...shingle, over: .5, end: 0 });
  for (const s of [-1, 1]) for (const u of [-8.4, 0, 8.4]) roundDormer(b, A + u, y(4.6) - .02, C + s * 4.6, .7, (P - E) / AZ, { face: s, hex: ROOF, frame: WHITE });
}

// Garden towards the street: old cedars, shrubs, the stone of the heritage service.
for (const [x, z, h, seed] of [[-27, 13, 12, 1], [11.5, 13.5, 13, 3], [51.6, 9, 11, 4]]) deodar(b, x, z, h, { seed, tiers: 8, n: 7 });
for (const [i, x] of [-43, -38, -33, -20.5, -7.4, 5, 16].entries()) shrub(k, x, 8.6 + (i % 2) * .8, 1.1, { h: .85, seed: i + 2, sub: 0 });
plaque(b, -21.5, 11.5);

const [cx, cz, ry] = [18.5, 4.9, -3.1162];
await publish(b, {
  id: 'daegu-old-normal-school', record: '79-0000050000000-22', name: '구 대구사범학교 본관과 강당', en: 'Former Daegu Normal School Main Building and Auditorium', gu: '대구 중구', enGu: 'Jung-gu, Daegu',
  ...placeAt([35.863045, 128.601623], 0, [cx + M * Math.cos(ry) * -1, cz - M * Math.sin(ry) * -1]), ry,
  footprint: [[-48.2, -6.3], [20.2, -6.3], [20.2, 4.6], [48.8, 4.6], [48.8, 23], [20.2, 23], [20.2, 15.4], [-48.2, 15.4]],
  coll: [[M - MX, M + MX, -MZ, MZ, 9], [20.7, 48.1, 5.35, 22.45, 9], [M - 3.6, M + 3.6, 5.5, 6.1, 9]],
  documented: 'Teacher training school of the colonial period. Main building 1923 (1,293.9 m2) with a projecting flat roofed entrance on four square pillars in the middle of the front and two large ball shaped stones before them; auditorium 1925 (404.6 m2) with six half round dormers on the two slopes and buttresses at the corners.',
  estimated: 'heights, numbers of windows, the front facing the avenue to the north, creeper and trees. The record calls the roof of the auditorium hipped, the photographs show gables with a white coping, which is what the model has.',
});
