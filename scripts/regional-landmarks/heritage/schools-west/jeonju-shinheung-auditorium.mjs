// Smith Auditorium of Shinheung High School, Jeonju (1936): a brick hall with its broad gable to the front, a deep brick
// entrance bay with three stone arches between rusticated piers, and coloured windows above it.
import { addBox, addStrut, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { toLocal } from '../../../lib/modern-kit.mjs';
import { courses, raking, wall } from '../modern-west/parts-walls.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { gable } from './parts-roofs.mjs';
import { banded, piers, slab, spread } from './parts-walls.mjs';
import { blocks, stained, stoneArch } from './parts-stonework.mjs';
import { groundIn, kitOf, placeAt, publish, start } from './parts-site.mjs';

const POINT = [35.815981, 127.136131], RY = -1.1393, CENTRE = toLocal(14.1, 62.1, RY);
const b = start(1936), k = kitOf(b), BRICK = 0x9d6650, STONE = 0xb7b2a5, WHITE = 0xe2e2dc, DARK = 0x46484a, DEEP = -6;
const X = 10.45, Z = 23.7, FLOOR = 1.05, EAVE = 11, APEX = 15.4, BASE = 3.9;
const brick = { hex: BRICK, row: .7, run: 3.6, amount: .1 }, sash = { w: 1.7, h: 2.4, cols: 2, rows: 1, meet: .52, frame: WHITE, lit: .35, depth: .2 };
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
// Heavy stone lintel wider than the window, thinner sill of brick on edge.
const dress = (f, O, lap = .28) => { for (const o of O) { slab(b, f, o.u - o.w / 2 - lap, o.u + o.w / 2 + lap, o.y + o.h, o.y + o.h + .34, .07, STONE, { under: true }); slab(b, f, o.u - o.w / 2 - lap, o.u + o.w / 2 + lap, o.y - .2, o.y, .1, shade(BRICK, .75), { under: true }); } };

// Front gable with short level shoulders. Only the parts beside and above the entrance bay show.
const top = [[-X, EAVE + .35], [-X + 1.1, EAVE + .35], [0, APEX], [X - 1.1, EAVE + .35], [X, EAVE + .35]];
{
  const outer = [-8.4, 8.4].map(u => ({ u, y: 6.2, ...sash })), low = [-8.4, 8.4].map(u => ({ u, y: 1.9, ...sash, h: 1.7, meet: 0, grille: 6 })), side = [-4.2, 4.2].map(u => ({ u, y: 8.75, ...sash, w: 1.45, h: 1.75, meet: 0 }));
  const slit = { u: 0, y: 12.35, w: .62, h: 1.5, kind: 'arch', cols: 1, rows: 1, frame: DARK, trim: shade(BRICK, .8), depth: .25, arch: { rise: .2, band: .14, proud: .03, sill: false, lite: false, pane: 0xb9b19c } };
  const middle = { u: 0, y: 8.75, w: 1.9, h: 2.1, kind: 'arch', cols: 2, rows: 2, frame: 0x4d7f8c, trim: STONE, depth: .22, arch: { rise: .55, band: .3, proud: .09, sill: false, lite: false } };
  wall(b, front, -X, X, BASE, APEX, [...outer, ...side, middle, slit], { ...brick, top });
  dress(front, [...outer, ...side]); slab(b, front, -.55, .55, 12.15, 12.35, .1, shade(BRICK, .75), { under: true });
  for (const o of side) stained(b, front, o.u - .68, o.u + .68, o.y + .05, o.y + o.h - .05, -.18, 4, 4);
  stained(b, front, -.9, .9, 8.8, 10.25, -.19, 6, 4);
  for (const u of [-8.4, 8.4]) banded(b, front, u < 0 ? -X : 6.2, u < 0 ? -6.2 : X, 0, BASE, low.filter(o => o.u === u), { hex: STONE, row: .55, run: 1.1, amount: .1 });
  raking(b, front, top, 0x6b655e, { layers: [[-.05, .14, .16]], back: -.35 });
  // Stone of the apex with its small cross.
  addBox(b, -.35, .35, APEX - .1, APEX + .35, Z - .35, Z + .2, STONE); addStrut(b, [0, APEX + .3, Z - .1], [0, APEX + 1.5, Z - .1], .04, DARK); addStrut(b, [-.28, APEX + 1.1, Z - .1], [.28, APEX + 1.1, Z - .1], .035, DARK);
}
// Sides: nine bays between flat buttresses, a window below the gallery and one above it. Their number is estimated.
for (const f of [left, right]) {
  const U = spread(-Z + .4, Z - .4, 9), O = U.flatMap(u => [{ u, y: 4.4, ...sash }, { u, y: 7.9, ...sash, h: 2 }]);
  banded(b, f, -Z, Z, BASE, EAVE, O, { ...brick, run: 8 }); dress(f, O, .2);
  piers(b, f, U.slice(1).map((u, i) => (u + U[i]) / 2), .6, DEEP, EAVE - .7, .28, shade(BRICK, .94), { cap: .3, capHex: STONE });
  courses(b, f, -Z, Z, DEEP, BASE, { hex: STONE, row: 1.1, run: 4.5, amount: .09 });
  for (const u of U) { panel(b, f, u - .7, u + .7, 1.6, 2.7, .02, 0x3d4850, 1); panel(b, f, u - .03, u + .03, 1.6, 2.7, .04, WHITE); }
  slab(b, f, -Z, Z, EAVE - .45, EAVE - .22, .35, 0x7e7a72, { under: true });
}
// Rear gable: stage wall without windows, a door to the lower yard where the ground has fallen away.
{
  const line = [[-X, EAVE], [0, APEX - .15], [X, EAVE]]; wall(b, rear, -X, X, BASE, APEX, [-7, 7].map(u => ({ u, y: 7.9, ...sash, h: 2 })), { ...brick, run: 7, row: 1, top: line }); courses(b, rear, -X, X, DEEP, BASE, { hex: STONE, row: 1.1, run: 4.5 });
  panel(b, rear, -5.2, -3.4, -1.6, .8, .03, 0x5b4a3c); slab(b, rear, -5.6, -3, .9, 1.1, .8, STONE, { under: true });
}
addBox(b, -X, X, FLOOR - .3, FLOOR, -Z, Z, STONE);
gable(b, -Z, Z - .35, 0, X, EAVE, APEX - .15, { axis: 'z', hex: 0x6f7674, step: 1.5, rib: .07, over: .55, end: .02, thick: .22, edge: 0x8b8a83 });

// Entrance bay: three arches, stone corners up to the springing, a name tablet between two brick bands, a dark metal coping.
{
  const D = Z + 2.6, W = 6.15, f = wallFrame('front', D), TOP = 8.35, R = 1.3, S = 3.27, ys = FLOOR + 3.1, arches = [-S, 0, S];
  courses(b, f, -W, W, FLOOR, TOP, { ...brick, run: 2, holes: arches.map(u => [u - R, u + R, FLOOR, ys + R]) });
  for (const u of arches) stoneArch(b, f, u, FLOOR, ys, R, { hex: STONE, wall: STONE, limit: S / 2 - .008, long: .78, n: 11 });
  for (const s of [-1, 1]) {
    const g = wallFrame(s > 0 ? 'right' : 'left', W), a = s > 0 ? -D : Z, c = s > 0 ? -Z : D;
    courses(b, g, a, c, FLOOR, TOP, brick); blocks(b, g, a, c, DEEP + 3, BASE, { hex: STONE, out: .07, len: 1.3, row: .7 });
    blocks(b, f, Math.min(s * (S * 1.5), s * W), Math.max(s * (S * 1.5), s * W), FLOOR, BASE + .1, { hex: STONE, out: .12, len: .7, row: .48 });
    slab(b, f, s < 0 ? -W : 3.15, s < 0 ? -3.15 : W, 7.05, 7.22, .08, shade(BRICK, .72), { under: true });
    // Low stone cheeks ending in square blocks.
    addBox(b, s * 5.75 - .3, s * 5.75 + .3, DEEP + 3, FLOOR + .75, D, D + .7, STONE); addBox(b, s * 5.75 - .22, s * 5.75 + .22, DEEP + 3, .75, D + .7, D + 2.6, shade(STONE, .95)); addBox(b, s * 5.75 - .36, s * 5.75 + .36, DEEP + 3, .95, D + 2.6, D + 3.4, STONE);
  }
  // Tablet with a line of small carved letters, given as ticks.
  bar(b, f, -3.05, 3.05, 6.85, 7.55, 0, .09, shade(STONE, 1.1));
  for (let i = 0; i < 23; i++) { if (i === 6 || i === 8 || i === 14) continue; const u = -2.7 + i * .243, h = .3; panel(b, f, u, u + .035, 7.05, 7.05 + h, .1, 0x7c786e); if (i % 3) panel(b, f, u, u + .15, 7.05 + (i % 2 ? h - .04 : h / 2), 7.05 + (i % 2 ? h : h / 2 + .04), .1, 0x7c786e); }
  addBox(b, -W - .25, W + .25, TOP, TOP + .3, Z, D + .25, 0x3f4448, 0, { bottom: true }); addBox(b, -W - .3, W + .3, TOP + .3, TOP + .36, Z, D + .3, 0x3d6f92);
  addBox(b, -W, W, DEEP + 3, FLOOR, Z, D, STONE);
  steps(b, { u: 0, w: 10.9, edge: D, y0: -.15, y1: FLOOR, n: 6, tread: .36, hex: 0x9b988f, cheek: false, base: DEEP + 3 });
}
for (const [x, z, h, s] of [[-8.4, Z + 3, 4.6, 2], [-11.6, Z + 4.6, 3.8, 5], [8.6, Z + 2.8, 3.8, 7]]) cloudPine(k, x, z, h, { seed: s });
for (const [x, r] of [[-9.6, .8], [-7.4, .6], [9.8, .7]]) shrub(k, x, Z + 4.2, r, { h: r, seed: Math.round(x * 3 + 50) });

// The hall stands along a slope: level with the ground in front, a storey above it at the back.
const [gFront] = groundIn(POINT, [[CENTRE[0], CENTRE[1] + Z + 5]], RY), [gMid] = groundIn(POINT, [CENTRE], RY);
await publish(b, {
  id: 'jeonju-shinheung-auditorium', record: '79-0001720000000-35', name: '전주 신흥고등학교 강당과 본관 포치', en: 'Shinheung High School Auditorium, Jeonju', gu: '전주', enGu: 'Jeonju',
  ...placeAt(POINT, RY, CENTRE), yOff: +(gFront - gMid).toFixed(2),
  footprint: [[-X - .8, -Z - .8], [X + .8, -Z - .8], [X + .8, Z + 1], [6.5, Z + 1], [6.5, Z + 6], [-6.5, Z + 6], [-6.5, Z + 1], [-X - .8, Z + 1]],
  coll: [[-X, X, -Z, Z, EAVE], [-6.2, 6.2, Z, Z + 2.7, 8.4]],
  documented: 'Auditorium and gymnasium given by Mrs Richardson and finished in 1936, oblong brick building with a gabled roof, basement and upper floors, 1,043 m2 built over, 2,448 m2 in all, projecting entrance with three round arches.',
  estimated: 'heights, the west gable as the front, the side and rear walls, the roof covering, the inscription (only hinted at). The porch that remains of the main building of 1928 is not modelled: none of the photographs seen shows it.',
});
