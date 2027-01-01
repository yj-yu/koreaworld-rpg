// Auditorium of the former Gochang High Common School (1938): a brick hall under a broken gable roof, a pale string course all round,
// tall windows of six lights, and a porch whose round cornered slab rests on brick pillars set cornerwise.
import { addBox, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { courses } from '../modern-west/parts-walls.mjs';
import { deepDoor, sills } from '../schools-east/parts-fronts.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { diamondPillar, gambrel, roundSlab } from './parts-gambrel.mjs';
import { dentils } from './parts-masonry.mjs';

const b = start(1938), k = kitOf(b), BRICK = 0x9d4c39, UPPER = 0x8c4537, PALE = 0xc9c5b6, WOOD = 0x5b4636, WHITE = 0xdad9d2, ZINC = 0xb9bfc0;
const X = 11.2, Z = 7.55, BASE = .28, DADO = 1.35, STRING = 4.5, EAVE = 5.9, BREAK = [4.5, 8.35], RIDGE = 9.75, FLOOR = .55;
const lower = { hex: BRICK, row: .3, run: 1.5, amount: .085 }, upper = { ...lower, hex: UPPER }, tall = (u, w = 1.55) => ({ u, y: 1.5, w, h: 2.95, cols: 2, rows: 3, frame: WOOD, depth: .2, lit: .2 });
const roofLine = u => { const a = Math.abs(u); return a < BREAK[0] ? RIDGE - (RIDGE - BREAK[1]) * a / BREAK[0] : BREAK[1] - (BREAK[1] - EAVE) * (a - BREAK[0]) / (Z - BREAK[0]); };

/** Lower wall up to the string course, with its foot, the course of bricks on end at sill height, and the string itself. */
function storey(f, u0, u1, open) {
  banded(b, f, u0, u1, BASE, STRING, open, lower); slab(b, f, u0, u1, STRING, STRING + .17, .09, PALE, { under: true }); bar(b, f, u0, u1, -3.5, BASE, -.2, .07, PALE);
  const cut = open.filter(o => o.y < DADO).sort((p, q) => p.u - q.u), E = [u0, ...cut.flatMap(o => [o.u - o.w / 2, o.u + o.w / 2]), u1];
  for (let i = 0; i < E.length; i += 2) { slab(b, f, E[i], E[i + 1], DADO - .2, DADO, .045, shade(BRICK, .82), { under: true }); const n = Math.round((E[i + 1] - E[i]) / .3); for (let j = 1; j < n; j++) { const u = E[i] + (E[i + 1] - E[i]) * j / n; panel(b, f, u - .01, u + .01, DADO - .2, DADO, .05, shade(BRICK, .5)); } }
  sills(b, f, open.filter(o => o.y > DADO && o.h > 1), shade(BRICK, .8), { h: .12, out: .08 });
}
const front = wallFrame('front', Z), back = wallFrame('back', Z), entry = { u: 0, y: FLOOR, w: 3, h: 3.2, cols: 1, rows: 1, frame: WOOD, lit: 0, depth: .6 };
storey(front, -X, X, [...[-8, -4.85, 4.85, 8].map(u => tall(u)), entry]); storey(back, -X, X, [-8.4, -5, -1.7, 1.7, 5, 8.4].map(u => tall(u)));
for (const f of [front, back]) {
  courses(b, f, -X, X, STRING + .17, EAVE, upper); dentils(b, f, [[-X, EAVE - .22], [X, EAVE - .22]], shade(UPPER, .8), { step: .5, w: .26, h: .2, drop: 0, out: .07 }); slab(b, f, -X, X, EAVE - .24, EAVE - .02, .12, shade(UPPER, 1.1), { under: true });
  for (const u of [-9.6, -3.5, 3.5, 9.6]) downpipe(b, f, u, .35, EAVE - .15, ZINC);
}

// Gable ends: the upper field follows the broken line of the roof. The west end has its own small entrance.
const attic = { u: 0, y: 6.55, w: 2, h: .95, cols: 3, rows: 1, frame: WOOD, depth: .15, lit: .5 };
for (const s of [-1, 1]) {
  const f = wallFrame(s < 0 ? 'left' : 'right', X), top = [-Z, -BREAK[0], 0, BREAK[0], Z].map(u => [u, roofLine(u)]), west = s < 0;
  const hole = [attic.u - 1, attic.u + 1, attic.y, attic.y + attic.h]; courses(b, f, -Z, Z, STRING + .17, RIDGE, { ...upper, run: 2, top, holes: [hole] }); banded(b, f, 0, 0, 0, 0, [attic], upper);
  slab(b, f, -1.25, 1.25, attic.y - .16, attic.y, .1, PALE); slab(b, f, -1.25, 1.25, attic.y + attic.h, attic.y + attic.h + .16, .1, PALE);
  // Two raised courses of brick that follow the verge.
  for (let i = 1; i < 5; i++) { const [a, ya] = top[i - 1], [c, yc] = top[i], q = (lo, hi, d, tone) => b.pushQuad(0, f(a, ya + lo, d), f(c, yc + lo, d), f(c, yc + hi, d), f(a, ya + hi, d), tone); q(-.5, -.12, .07, shade(UPPER, 1.08)); q(-.72, -.58, .045, shade(UPPER, .78)); }
  const small = u => ({ u, y: 3.55, w: 1.05, h: .82, cols: 2, rows: 1, frame: WOOD, depth: .15, lit: .2 });
  if (west) {
    const doors = [{ u: -2.3, y: FLOOR, w: 1.35, h: 2.3, kind: 'door', leaves: 2, glass: .55, hex: WOOD, depth: .3 }, { u: -5.1, y: FLOOR, w: 1, h: 2.3, kind: 'door', leaves: 1, glass: .4, hex: WOOD, depth: .3 }];
    storey(f, -Z, Z, [tall(3.9), small(-1.9), small(-5.1), ...doors]);
    // Thin arched canopy over both doors, low white cheeks and two steps.
    const n = 8, C = t => [-6.1 + 5.1 * t, 3.02 + .26 * Math.sin(Math.PI * t)];
    for (let i = 0; i < n; i++) { const [u, y] = C(i / n), [v, z] = C((i + 1) / n), P = (p, h, d) => f(p, h, d); b.pushQuad(0, P(u, y, 1), P(v, z, 1), P(v, z + .16, 1), P(u, y + .16, 1), WHITE); b.pushQuad(0, P(u, y + .16, 1), P(v, z + .16, 1), P(v, z + .16, 0), P(u, y + .16, 0), shade(ZINC, 1)); b.pushQuad(0, P(u, y, 0), P(v, z, 0), P(v, z, 1), P(u, y, 1), shade(WHITE, .75)); }
    for (const u of [-6.1, -1]) { const q = [f(u, 3.02, 1), f(u, 3.02, 0), f(u, 3.18, 0), f(u, 3.18, 1)]; b.pushQuad(0, ...(u > -3 ? q : q.reverse()), WHITE); }
    bar(b, f, -5.8, -1.3, -3, FLOOR, 0, .95, PALE); bar(b, f, -5.8, -1.3, -3, FLOOR / 2, .95, 1.3, shade(PALE, .95)); for (const u of [-3.75, -1.15]) bar(b, f, u - .14, u + .14, -3, FLOOR + .45, 0, 1.35, WHITE);
  } else storey(f, -Z, Z, [-4.9, 0, 4.9].map(u => tall(u)));
}
gambrel(b, -X - .35, X + .35, [[0, RIDGE + .24], [BREAK[0], BREAK[1] + .24], [Z + .5, EAVE + .24 - .5 * .8 + .05]], { hex: 0x9fb1ae, step: 1.05 });

// Porch: slab with round corners, two pillars set cornerwise, brick piers against the wall, steps between low white walls.
{
  const D = 2.75, y = 3.95; roundSlab(b, 0, Z, 6, D, y, y + .34, 1.35, WHITE); roundSlab(b, 0, Z, 5.6, D - .2, y - .12, y, 1.2, shade(ZINC, .8), { under: 0xd8d4c4 });
  for (const s of [-1, 1]) {
    diamondPillar(b, s * 2.05, Z + 1.65, .4, FLOOR, y - .12, BRICK); bar(b, front, s * 1.85 - .3, s * 1.85 + .3, BASE, y - .12, 0, .22, jitter(b, BRICK, .05));
    addBox(b, s * 2.75 - .28, s * 2.75 + .28, -3, 1.35, Z, Z + 2.1, WHITE); addBox(b, s * 2.75 - .28, s * 2.75 + .28, -3, .55, Z + 2.1, Z + 4, WHITE);
  }
  deepDoor(b, front, 0, FLOOR, 3, 3.2, { depth: .55, wall: BRICK, frame: 0x8b7a68, leaves: 3, top: .95, floor: 0x9c978c });
  addBox(b, -2.47, 2.47, -3, FLOOR, Z, Z + 2.15, 0xa7a297); for (let i = 1; i < 6; i++) addBox(b, -2.47, 2.47, -3, FLOOR - i * .18, Z + 2.15, Z + 2.15 + i * .36, shade(0xa7a297, 1 - i * .03));
}
// The pine that leans over the drive, azaleas along the wall.
cloudPine(k, 8.6, Z + 4.2, 5.6, { y: -.45, seed: 5 }); cloudPine(k, 4.9, Z + 4.8, 3.4, { y: -.5, seed: 8 });
[[-9.6, .7], [-7.2, .8], [-5, .6], [4.6, .7], [6.6, .8], [9, .7]].forEach(([x, r], i) => shrub(k, x, Z + 1, r, { y: -.25, h: .45, seed: i + 4, sub: 0, hex: i % 2 ? '#5c7440' : '#7d5a4c' }));

await publish(b, {
  id: 'gochang-high-school-auditorium', record: '79-0001760000000-35', name: '구 고창고등보통학교 강당', en: 'Auditorium of the Former Gochang High Common School', gu: '고창', enGu: 'Gochang',
  ...placeAt([35.437383, 126.702259], 0, [-1.65, -.5]), ry: -.135, yOff: -.3,
  footprint: [[-X - 1.6, -Z - .7], [X + .7, -Z - .7], [X + .7, Z + 1.6], [3.4, Z + 4.2], [-3.4, Z + 4.2], [-X - 1.6, Z + 1.6]],
  coll: [[-X, X, -Z, Z, 8], [-2.47, 2.47, Z, Z + 2.15, FLOOR], ...[1, 2, 3, 4, 5].map(i => [-2.47, 2.47, Z + 1.79 + i * .36, Z + 2.15 + i * .36, FLOOR - i * .18]), ...[-1, 1].flatMap(s => [[s * 2.05 - .38, s * 2.05 + .38, Z + 1.27, Z + 2.03, 4], [s * 2.75 - .28, s * 2.75 + .28, Z, Z + 2.1, 1.35], [s * 2.75 - .28, s * 2.75 + .28, Z + 2.1, Z + 4, .55]]), [-X - .95, -X, -5.8, -1.3, FLOOR]],
  documented: 'School hall of 1938 that still keeps its one large room; a gable roof slightly broken towards both eaves like a mansard, an entrance canopy carried by red brick pillars of diamond plan whose heads are formed by projecting bricks; one storey, 317 m2.',
  estimated: 'heights, the east end and the rear (not photographed), the pitch of the two parts of the roof, planting. The inside with its bent roof frames and the stone monument on the drive are left out.',
});
