// Main hall of Gimcheon High School (1931, architect Park Gil-ryong): a long two storey brick front with single narrow windows,
// a concrete hood over the three windows of the middle, a stepped brick head beside a chimney, and the stand of the field.
import { addBox, bar, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flagpole, letters, parapet, rect } from '../../../lib/modern-kit.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { chimney, hip } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, blockBase, spread } from '../schools-west/parts-walls.mjs';
import { coping, deepDoor, landing, sills, storeys } from './parts-fronts.mjs';
import { grandstand } from './parts-grandstand.mjs';

const b = start(1931), k = kitOf(b), BRICK = 0x8a4034, CONCRETE = 0xc2b8a2, STONE = 0xa9a69c, FRAME = 0xdfe3e1;
const X = 32.5, Z = 5.3, FLOOR = .5, EAVE = 7.9, TOP = 8.75, rows = [[1.35, 1.85], [5, 2]];
const wall = { hex: BRICK, row: .72, run: 4.2, amount: .075 }, sash = { w: 1.1, cols: 2, rows: 1, meet: .32, frame: FRAME, lit: .3, depth: .24 };
const F = Object.fromEntries([['front', Z], ['back', Z], ['left', X], ['right', X]].map(([s, d]) => [s, wallFrame(s, d)]));

// Side windows stand one by one, the middle has three close together above the door.
const MID = 3.4, wing = [-1, 1].flatMap(s => spread(MID + .3, X - .6, 9).map(u => s * u)), door = { u: 0, w: 4.4, h: 2.75 };
const side = (f, half, openings, holes = []) => {
  banded(b, f, -half, half, FLOOR, TOP, [...openings, ...holes], wall); sills(b, f, openings, STONE);
  // Lintels of brick on end, a darker line of headers under the coping, the stone base and the coping.
  for (const o of openings) panel(b, f, o.u - o.w / 2 - .12, o.u + o.w / 2 + .12, o.y + o.h, o.y + o.h + .24, .015, shade(BRICK, .8));
  bar(b, f, -half, half, TOP - .62, TOP - .5, 0, .06, shade(BRICK, .78));
  blockBase(b, f, -half, half, -.2, FLOOR, STONE, { row: .7, len: 1.6, out: .07 }); coping(b, f, -half, half, TOP, 0x5a5450, { out: .13 });
};
side(F.front, X, [...storeys(wing, rows, sash), ...[-1.35, 0, 1.35].map(u => ({ u, y: 4.7, h: 2.2, ...sash, w: 1 }))], []);
side(F.back, X, storeys(spread(-X + .4, X - .4, 18), rows, { ...sash, w: 1.25 }, (u, r) => !r && Math.abs(u - 1.8) < 1), [{ u: 1.79, y: FLOOR, w: 1.7, h: 2.5, kind: 'door', leaves: 2, glass: .7, hex: 0x5d625f, lit: .6 }]);
side(F.left, Z, storeys([-2.6, 2.6], rows, sash)); side(F.right, Z, storeys([-2.6, 2.6], rows, sash));
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, STONE); parapet(b, rect(-X, X, -Z, Z), EAVE, TOP - EAVE, shade(BRICK, .9), { t: .4 });
hip(b, -X + .45, X - .45, -Z + .45, Z - .45, EAVE + .1, 1.35, { hex: 0x5c6468, step: 2.6, rib: .05, over: 0, fascia: .1, ridgeR: .06 });

// ---- middle of the front: brick piers a little before the wall, door slab, hood and the stepped head ----
{
  const g = wallFrame('front', Z + .32), w = 3.1, pier = 0x82392e;
  for (const s of [-1, 1]) banded(b, g, s < 0 ? -w : door.w / 2, s < 0 ? -door.w / 2 : w, FLOOR, 7.2, [], { ...wall, hex: pier, run: 2 });
  banded(b, g, -door.w / 2, door.w / 2, FLOOR + door.h, 7.2, [-1.35, 0, 1.35].map(u => ({ u, y: 4.7, h: 2.2, ...sash, w: 1, depth: .3, lit: .7 })), { ...wall, hex: pier, run: 2 });
  for (const s of [-1, 1]) { const q = [[s * w, FLOOR, Z + .32], [s * w, FLOOR, Z], [s * w, 7.2, Z], [s * w, 7.2, Z + .32]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), shade(pier, .85)); }
  deepDoor(b, g, 0, FLOOR, door.w, door.h, { depth: .27, wall: BRICK, leaves: 4, open: 1, frame: 0x332a27 });
  // Slab over the door with a parapet that serves the windows as a balcony front.
  bar(b, g, -3.05, 3.05, 3.42, 3.62, 0, 1.15, CONCRETE); bar(b, g, -2.95, 2.95, 3.62, 4.45, .95, 1.1, shade(CONCRETE, .97)); bar(b, g, -3.05, 3.05, 4.45, 4.58, .88, 1.17, shade(CONCRETE, 1.05));
  for (const s of [-1, 1]) bar(b, g, s < 0 ? -2.95 : 2.8, s < 0 ? -2.8 : 2.95, 3.62, 4.45, 0, 1, CONCRETE);
  // Hood: a wedge that is thin at its front edge, on short brackets beside the windows.
  const P = (u, y, d) => g(u, y, d), H = 3.7, lo = 7.2;
  b.pushQuad(0, P(-H, lo + .62, 1.45), P(H, lo + .62, 1.45), P(H, lo + .75, 0), P(-H, lo + .75, 0), shade(CONCRETE, 1.05));
  b.pushQuad(0, P(-H, lo + .34, 1.45), P(H, lo + .34, 1.45), P(H, lo + .62, 1.45), P(-H, lo + .62, 1.45), CONCRETE);
  b.pushQuad(0, P(-H, lo - .05, 0), P(H, lo - .05, 0), P(H, lo + .34, 1.45), P(-H, lo + .34, 1.45), shade(CONCRETE, .78));
  for (const s of [-1, 1]) { const q = [P(s * H, lo + .34, 1.45), P(s * H, lo - .05, 0), P(s * H, lo + .75, 0), P(s * H, lo + .62, 1.45)]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), shade(CONCRETE, .9)); }
  // White board of the school leaning out under the hood.
  bar(b, g, -1.35, 1.35, 6.55, 7.45, .95, 1.03, 0xe9e8e2); letters(b, '김천고등학교', { x: 0, y: 6.83, z: Z + .32 + 1.03, h: .32, hex: '#2d3f56', depth: .015 });
  // Stepped head with the chimney on its left.
  const head = (x0, x1, y1, hex = BRICK) => { addBox(b, x0, x1, TOP - .1, y1, Z - 1.6, Z + .1, hex); addBox(b, x0 - .1, x1 + .1, y1, y1 + .14, Z - 1.7, Z + .2, 0x5a5450, 0, { bottom: true }); };
  head(-3, 3.2, 9.5); head(-2.9, 1.6, 10.3, shade(BRICK, .94)); chimney(b, -1.9, Z - .75, 1.9, 1.6, 10.3, 12, BRICK, { cap: 0x6a5b52 });
  for (const y of [10.9, 11.5]) addBox(b, -2.9, -.9, y, y + .1, Z - 1.6, Z + .1, shade(BRICK, .75), 0, { bottom: true });
  landing(b, 0, 6.4, Z + .3, .9, FLOOR, 0xb4b2a8, { n: 3, tread: .4 });
}
for (const u of [-X + .5, -16.6, 16.6, X - .5]) downpipe(b, F.front, u, .2, TOP - .75, 0x6b4a40);
chimney(b, -20, -2.5, 3, 2.2, EAVE, 10.4, 0xcfcfc8, { cap: 0xb9bab4, flue: 0xb9bab4 });

// Clipped pines and low azaleas along the front, the poles, and the stand towards the field.
for (const [x, h, seed] of [[-27, 4.6, 1], [-20.5, 5, 2], [-13.5, 4.4, 3], [-7.6, 5.2, 4], [7.4, 5, 5], [13.8, 4.5, 6], [20.6, 5.1, 7], [27.2, 4.4, 8]]) cloudPine(k, x, Z + 3.6, h, { seed });
for (let i = 0; i < 16; i++) { const x = -29.6 + i * 3.95; if (Math.abs(x) > 4) shrub(k, x, Z + 2 + (i % 2) * .5, .85, { h: .5, seed: i + 1, sub: 0, hex: i % 3 ? '#5b6b3f' : '#a04a5c' }); }
grandstand(b, 1, 26.5, 21.4, 8, 1.5);
for (const x of [-16.4, -14.4, -12.4]) flagpole(b, x, 25.5, 8.5, null);
plaque(b, 5.4, Z + 2.2);

await publish(b, {
  id: 'gimcheon-high-school-main-hall', record: '79-0007780000000-37', name: '김천고등학교 본관', en: 'Gimcheon High School Main Hall', gu: '김천', enGu: 'Gimcheon',
  ...placeAt([36.122422, 128.092711], 0, [.2, -1.1]), ry: .111 + Math.PI,
  footprint: [[-X - .5, -Z - .5], [X + .5, -Z - .5], [X + .5, Z + 5], [13.5, Z + 5], [13.5, 32], [-17, 32], [-17, Z + 5], [-X - .5, Z + 5]],
  coll: [[-X, X, -Z, Z, TOP], [-9.7, 11.7, 22.5, 27.4, 1.5]],
  documented: 'Main hall built when the school opened in 1931, founded by the educator Choe Songseoldang; a work of the architect Park Gil-ryong (1898 to 1943) and the emblem of the school; surveyed area 699 m2.',
  estimated: 'heights, number of windows, the rear and the ends (not photographed), the front facing north to the playing field where the ground is lower, layout of the stand, and the lettering of the board, which is not legible in the photographs.',
});
