// Former College of Liberal Arts and Sciences of Chungnam National University, Daejeon (1958, architect Yi Cheon-seung), now part of the
// university hospital: a plain white bar of three storeys whose way in lies under the building, between the pillars of its right-hand end.
import { addBox, addStrut, bar, handrail, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { deodar } from '../schools-east/parts-trees.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { sills } from '../schools-east/parts-fronts.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { cheek, joints } from './parts-bays.mjs';
import { coolingUnit, deck, stairHead } from './parts-flat.mjs';

const b = start(1958), WHITE = 0xe3e1db, FRAME = 0x2c2a28, TILE = 0x6d5a5e, RUBBLE = 0x6b6a64, SOFFIT = 0x7d7461, DECK = 0x4b5a50, STEEL = 0xa9adac;
const X = 37.5, Z = 5.5, LOW = 3.65, TOP = 11.2, OPEN = 20.6, FLOOR = .15;
const step = 4.25, narrow = Array.from({ length: 12 }, (_, i) => (i - 5.5) * step), wide = [-32.9, -28.45, 28.45, 32.9], front = wallFrame('front', Z), rear = wallFrame('back', Z);
const wall = { hex: WHITE, row: 4, run: 13, amount: .018 }, tall = { w: 1.45, cols: 1, rows: 1, meet: .3, frame: FRAME, lit: .08, depth: .22 }, broad = { w: 3.6, cols: 4, rows: 1, meet: .74, frame: FRAME, lit: .12, depth: .22 };

// Two upper storeys along the whole length: broad windows in the two end bays, narrow upright ones between them.
const upper = [[4.55, 2.15], [8.05, 2.2]].flatMap(([y, h]) => [...narrow.map(u => ({ u, y, h, ...tall })), ...wide.map(u => ({ u, y, h, ...broad }))]).sort((p, q) => p.u - q.u);
for (const f of [front, rear]) {
  banded(b, f, -X, X, LOW, TOP, upper, wall); sills(b, f, upper, WHITE, { h: .1, out: .1, lap: .05 });
  joints(b, f, -X, X, [LOW + .25, 7.35, TOP - .35], WHITE); slab(b, f, -X, X, TOP - .14, TOP, .07, WHITE, { under: true });
}
for (const s of [-1, 1]) { const f = wallFrame(s > 0 ? 'right' : 'left', X); banded(b, f, -Z, Z, LOW, TOP, [], wall); joints(b, f, -Z, Z, [3.9, 4.9, 6.1, 7.35, 8.5, 9.7, 10.85], WHITE, { step: 5.5 }); slab(b, f, -Z, Z, TOP - .14, TOP, .07, WHITE); }
// Drainpipes with square hoppers, one between every second pair of windows.
for (const u of [-35.3, -26, -17, -8.5, 0, 8.5, 17, 26]) for (const f of [front, rear]) { if (u < OPEN) eavePipe(b, f, f === rear ? -u : u, TOP - .75, 0, .1, STEEL, .06); bar(b, f, (f === rear ? -u : u) - .16, (f === rear ? -u : u) + .16, TOP - .95, TOP - .6, 0, .24, STEEL); }

// Ground floor up to the open bay: a door under a green awning, dark rubble beside it, then windows under the upper ones.
{
  const low = narrow.filter(u => u > -20 && u < OPEN - 1).map(u => ({ u, y: 1, h: 1.7, ...tall })), door = { u: -30.6, y: FLOOR, w: 2, h: 2.35, kind: 'door', leaves: 2, glass: .8, hex: 0x4c5450, lit: 1 };
  banded(b, front, -X, -28.6, 0, LOW, [{ u: -35.4, y: 1.5, w: 1.3, h: .9, cols: 2, rows: 1, frame: STEEL, depth: .15 }, door], wall);
  rockWall(b, front, -28.6, -20.8, 0, 3.05, [], { hex: RUBBLE, row: .42, len: .75, warm: 0x7a7062 }); banded(b, front, -28.6, -20.8, 3.05, LOW, [], wall); slab(b, front, -28.6, -20.8, 3.02, 3.12, .1, WHITE);
  banded(b, front, -20.8, OPEN, 0, LOW, low, wall); sills(b, front, low, WHITE, { h: .1, out: .1, lap: .05 }); slab(b, front, -20.8, OPEN, 3.05, 3.17, .06, WHITE, { under: true });
  const back = narrow.filter(u => u > -OPEN + 1).map(u => ({ u, y: 1, h: 1.7, ...tall })); banded(b, rear, -OPEN, X, 0, LOW, back, wall); sills(b, rear, back, WHITE, { h: .1, out: .1, lap: .05 });
  banded(b, wallFrame('left', X), -Z, Z, 0, LOW, [], wall);
  // Awning: a quarter barrel of green sheet on thin hoops.
  const P = (u, i) => { const a = i / 5 * Math.PI / 2; return front(u, 2.75 + .75 * Math.cos(a), .02 + 1.25 * Math.sin(a)); };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const a = -32 + j * .7, c = a + .7, hex = jitter(b, 0x2f7a5c, .06); b.pushQuad(0, P(a, i + 1), P(c, i + 1), P(c, i), P(a, i), hex); b.pushQuad(0, P(c, i + 1), P(a, i + 1), P(a, i), P(c, i), shade(hex, .6)); }
  for (let j = 0; j <= 4; j += 2) for (let i = 0; i < 5; i++) addStrut(b, P(-32 + j * .7, i), P(-32 + j * .7, i + 1), .025, 0xd5d8d5);
}

// Open bay under the right-hand end: eight pillars faced with dark stone, beams with haunches between them, a boarded ceiling.
{
  const U = [OPEN + .45, 26, 31.6, X - .45], V = [Z - .45, -Z + .45], r = .43, beam = 2.95;
  const haunch = (x, z, dx, dz) => { // wedge from a pillar up to the beam, .7 m along (dx, dz)
    const w = .28, sx = dz ? w : 0, sz = dx ? w : 0, a = [x + dx * r, z + dz * r], c = [a[0] + dx * .75, a[1] + dz * .75], q = [[a[0] - sx, beam - .75, a[1] - sz], [a[0] + sx, beam - .75, a[1] + sz], [c[0] + sx, beam, c[1] + sz], [c[0] - sx, beam, c[1] - sz]];
    const flip = dx > 0 || dz < 0, tri = (i, j) => { const top = [a[0] + (i ? sx : -sx), beam, a[1] + (i ? sz : -sz)], T = [q[i ? 1 : 0], q[j], top]; b.pushTri(0, ...(flip === !!i ? [T[0], T[1], T[2]] : [T[0], T[2], T[1]]), WHITE); };
    b.pushQuad(0, ...(flip ? [...q].reverse() : q), shade(WHITE, .9)); tri(0, 3); tri(1, 2);
  };
  for (const x of U) for (const z of V) {
    addBox(b, x - r, x + r, FLOOR + 1.55, LOW, z - r, z + r, WHITE); for (let i = 0; i < 3; i++) addBox(b, x - r - .04, x + r + .04, FLOOR + i * .52, FLOOR + .505 + i * .52, z - r - .04, z + r + .04, jitter(b, TILE, .1));
    for (const s of [-1, 1]) if (x !== (s < 0 ? U[0] : U[3])) haunch(x, z, s, 0);
    haunch(x, z, 0, z > 0 ? -1 : 1);
  }
  for (const z of V) addBox(b, OPEN, X, beam, LOW, z > 0 ? z - .3 : -Z, z > 0 ? Z : z + .3, WHITE, 0, { bottom: true }); for (const x of U) addBox(b, x - .3, x + .3, beam, LOW, -Z + .7, Z - .7, WHITE, 0, { bottom: true });
  cheek(b, X, -Z, Z, beam, LOW, 1, WHITE);
  for (let i = 0; i < 18; i++) { const z = -Z + .15 + i * .593; b.pushQuad(0, [OPEN, 3.3, z], [X, 3.3, z], [X, 3.3, z + .57], [OPEN, 3.3, z + .57], jitter(b, SOFFIT, .06)); }
  b.pushQuad(0, [OPEN, 3.33, -Z], [X, 3.33, -Z], [X, 3.33, Z], [OPEN, 3.33, Z], 0x3a352d);
  // Inner wall with the glass doors of the entrance between dark stone and rubble.
  const g = wallFrame('right', OPEN); banded(b, g, -2.6, Z, 0, 3.3, [{ u: -.9, y: FLOOR, w: 2.6, h: 2.6, kind: 'door', leaves: 2, glass: .97, hex: 0x8b9090, lit: 1, depth: .15 }], wall); rockWall(b, g, -Z, -2.6, 0, 3.3, [], { hex: RUBBLE, row: .42, len: .7, warm: 0x7a7062 });
  for (const [a, c] of [[-2.55, -2.25], [.45, Z]]) slab(b, g, a, c, 0, FLOOR + 1.55, .05, TILE);
  addBox(b, OPEN, X, -3.2, FLOOR, -Z, Z, 0x9a948a); for (let i = 1; i < 7; i++) b.pushQuad(0, [OPEN + i * 2.4, FLOOR + .004, Z], [OPEN + i * 2.4 + .03, FLOOR + .004, Z], [OPEN + i * 2.4 + .03, FLOOR + .004, -Z], [OPEN + i * 2.4, FLOOR + .004, -Z], 0x6d685f);
  for (const [x, z] of [[23.6, 0], [28.8, 0], [34.3, 0]]) b.pushQuad(2, [x - .5, 3.28, z - .12], [x + .5, 3.28, z - .12], [x + .5, 3.28, z + .12], [x - .5, 3.28, z + .12], 0xf0ead8);
  // Letter box by the pillar, as in the photograph.
  addBox(b, 24.1, 24.65, .45, 1.6, .7, 1.2, 0xb3332c); addBox(b, 24.25, 24.5, FLOOR, .45, .85, 1.05, 0x6d2320); addBox(b, 24.05, 24.7, 1.6, 1.68, .65, 1.25, 0x8d2722);
}

// Base, roof deck in its white upstand, two stair heads with three small lights, cooling units.
addBox(b, -X - .04, OPEN, -3.4, .12, -Z - .04, Z + .04, 0x98968f);
deck(b, rect(-X, X, -Z, Z), TOP, { hex: DECK, wall: WHITE, cope: shade(WHITE, 1.05), h: .45, t: .3 });
for (const x of [-20.5, 21.5]) stairHead(b, x, -.6, 6.4, 3.6, TOP, 1.75, { wall: WHITE, cap: 0x53685a, lights: 3, over: .5 });
for (const x of [-34.6, -33.4, -9.4, -5.4, 5.2, 6.4, 7.6, 8.8, 16.5, 29.4]) coolingUnit(b, x, TOP, -Z + 1);

// Clipped hedge along the road, a fir and a railing by the lower door.
for (let u = -27.6; u < OPEN - 1.5; u += 2.4) addBox(b, u, u + 2.36, -.4, .72 + b.rng() * .1, Z + .7, Z + 1.7, jitter(b, 0x4f6b33, .1));
deodar(b, -38.9, 8.3, 5, { r: 1.7, seed: 6, tiers: 6, n: 7, hex: 0x4a6847 });
handrail(b, [[-37.4, 0, 9.2], [-28.2, 0, 9.2]], { h: 1.05, step: 1.3, hex: 0x8f8d86, r: .03, rails: 2 });
steps(b, { u: -30.6, w: 2.8, edge: Z, y0: 0, y1: FLOOR, n: 1, hex: 0xa9a59b, cheek: false }); panel(b, front, 22.4, 25.6, 3.1, 3.5, .012, 0x3a4a55);

await publish(b, {
  id: 'daejeon-cnu-old-liberal-arts', record: '79-0007360000000-25', name: '대전 충남대학교 구 문리과대학', en: 'Former College of Liberal Arts and Sciences, Chungnam National University, Daejeon', gu: '대전 중구', enGu: 'Jung-gu, Daejeon',
  ...placeAt([36.317106, 127.416921], 3.1293, [.7, 5.2]),
  footprint: [[-X - .7, -6.8], [X + .7, -6.8], [X + .7, 6.8], [-X - .7, 6.8]],
  coll: [[-X, OPEN, -Z, Z, TOP], [OPEN, X, -Z, Z, FLOOR], ...[OPEN + .45, 26, 31.6, X - .45].flatMap(x => [Z - .45, .45 - Z].map(z => [x - .47, x + .47, z - .47, z + .47, LOW]))],
  documented: 'Oldest building left of the university, designed by Yi Cheon-seung and built in 1958 in the modernist manner of its time; the way in is not in the middle but through an open ground floor with pillars at the right-hand side; surveyed area 838 m2, which is the area on the ground.',
  estimated: 'heights, level ground where the road really climbs, the rear side and right-hand end, number and distance of the pillars, the entrance side of the inner wall. The glazed bridge of the hospital that now meets the front at the right is left out.',
});
