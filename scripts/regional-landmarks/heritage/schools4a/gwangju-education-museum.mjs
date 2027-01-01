// Museum of Education, Gwangju National University of Education (1957, architect Kim Han-seop, main hall of the former teachers' college):
// a white concrete frame filled with brick and wide windows, a glazed recess below narrow upright lights, and a fan of a canopy.
import { addBox, addPolyFrustum, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { letters } from '../../../lib/modern-kit.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { clippedJuniper } from '../schools-east/parts-trees.mjs';
import { gable } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { bays, cheek } from './parts-bays.mjs';
import { coolingUnit } from './parts-flat.mjs';

const b = start(1956), k = kitOf(b), BRICK = 0x9a4c38, WHITE = 0xe9e9e4, FRAME = 0x4a332c, TILE = 0xc2542f, TEAL = 0x7fb9ad, PAVE = 0xc3c1b8;
const X = 37, Z = 4.7, BASE = .45, LEDGE = 3.42, HEAD = 6.55, EAVE = 6.95, RIDGE = 8.75, W = 6.3, OUT = Z + .38, POST = .42;
const rows = [[1.25, 1.95], [4.4, 2.15]], step = (X - W) / 10;
const frame = { y0: BASE, y1: HEAD, rows, per: 1, w: step - POST, wall: { hex: BRICK, row: .4, run: step, amount: .09 }, sash: { cols: 2, rows: 1, meet: .62, frame: FRAME, lit: .2, depth: .3, wallHex: WHITE }, sill: { hex: WHITE, h: .13, out: .1, lap: 0 }, pier: { w: POST, out: .16, y0: -.2, hex: WHITE, ends: true } };

// One side of the frame: brick up to each sill, a white ledge between the floors, a beam above the upper windows, a white base.
function side(f, u0, u1, n, opt = {}) {
  bays(b, f, u0, u1, n, { ...frame, ...opt });
  slab(b, f, u0, u1, LEDGE - .2, LEDGE, .1, WHITE); slab(b, f, u0, u1, LEDGE, LEDGE + .1, .24, WHITE, { under: true });
  slab(b, f, u0, u1, HEAD, EAVE, .02, WHITE); slab(b, f, u0, u1, -3.2, BASE, .08, WHITE);
}
const front = wallFrame('front', Z), rear = wallFrame('back', Z);
side(front, -X, -W, 10); side(front, W, X, 10);
side(rear, -X, X, 24, { w: X / 12 - POST, sash: { ...frame.sash, meet: 0 }, skip: (i, r) => !r && (i === 7 || i === 16), extra: [7, 16].map(i => ({ u: -X + (i + .5) * X / 12, y: BASE, w: 1.7, h: 2.5, kind: 'door', leaves: 2, glass: .6, hex: FRAME, lit: .5 })) });
for (const s of [-1, 1]) {
  const f = wallFrame(s > 0 ? 'right' : 'left', X); side(f, -Z, Z, 3, { w: 1.7, skip: i => i !== 1 });
  b.pushTri(0, f(-Z, EAVE, 0), f(Z, EAVE, 0), f(0, RIDGE, 0), WHITE); downpipe(b, front, s * (W + step), 0, HEAD, WHITE, .16); downpipe(b, front, s * (W + step * 6), 0, HEAD, WHITE, .16);
}

// Low roof of orange tiles behind a deep white eaves board.
gable(b, -X, X, 0, Z, EAVE + .12, RIDGE, { hex: TILE, step: 1.05, rib: .07, amount: .045, over: .75, end: .45, thick: .12, edge: shade(TILE, .8), under: WHITE });
for (const f of [front, rear]) { bar(b, f, -X - .45, X + .45, EAVE - .3, EAVE + .02, 0, .8, WHITE); }
addBox(b, 8.2, 9.8, 7.8, 9.2, -1.9, -.8, 0xd5d1c4); addBox(b, 8.1, 9.9, 9.2, 9.32, -2, -.7, WHITE);

// Middle of the front: the upper floor stands out over a recess. Six narrow lights between fins, a wide window at either end.
{
  const f = wallFrame('front', OUT), narrow = [-2.75, -1.65, -.55, .55, 1.65, 2.75], wide = [-4.95, 4.95], lights = [...narrow.map(u => ({ u, y: 3.85, w: .68, h: 2.65 })), ...wide.map(u => ({ u, y: 4.4, w: 2.1, h: 2.1 }))].sort((p, q) => p.u - q.u);
  banded(b, f, -W, W, LEDGE - .1, HEAD, lights.map(o => ({ ...o, cols: o.w > 1 ? 2 : 1, rows: 1, meet: .45, frame: FRAME, lit: .4, depth: .3 })), { hex: WHITE, row: 3, run: 9, amount: .02 });
  for (const u of wide) { panel(b, f, u - 1.05, u + 1.05, 3.62, 4.28, .012, BRICK); for (let i = 1; i < 6; i++) panel(b, f, u - 1.05, u + 1.05, 3.62 + i * .11 - .008, 3.62 + i * .11 + .008, .016, shade(BRICK, 1.5)); slab(b, f, u - 1.1, u + 1.1, 4.28, 4.4, .1, WHITE); }
  for (const u of [-3.45, -2.2, 0, 2.2, 3.45]) bar(b, f, u - .16, u + .16, LEDGE, HEAD, 0, .26, WHITE); for (const u of [-1.1, 1.1]) bar(b, f, u - .1, u + .1, LEDGE, HEAD, 0, .12, WHITE);
  addBox(b, -W - .35, W + .35, HEAD, EAVE + .02, Z, OUT + .85, WHITE, 0, { bottom: true }); addBox(b, -W, W, LEDGE - .22, LEDGE - .1, Z - 1.5, OUT, WHITE, 0, { bottom: true });
  for (const s of [-1, 1]) {
    cheek(b, s * W, Z, OUT, LEDGE - .1, HEAD, s, WHITE); addBox(b, s > 0 ? W - .5 : -W, s > 0 ? W : -W + .5, -.3, LEDGE - .2, Z - 1.5, OUT, BRICK);
    const x = s * (W - .5), inner = wallFrame(s > 0 ? 'left' : 'right', -Math.abs(x)), edge = wallFrame('front', OUT, s * (W - .25)), a = s > 0 ? Z - 1.5 : -OUT, c = s > 0 ? OUT : 1.5 - Z;
    for (let y = .2; y < 3; y += .35) { panel(b, edge, -.25, .25, y, y + .02, .01, shade(BRICK, 1.45)); panel(b, inner, a, c, y, y + .02, .01, shade(BRICK, 1.45)); }
  }
  // Recess: pale green glazing in steel, a pair of clear doors in the middle under a transom.
  const g = wallFrame('front', Z - 1.5), post = (u, w = .05) => bar(b, g, u - w, u + w, .12, LEDGE - .2, 0, .1, 0x8f9698);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * 2.1 + s * i * 1.22, c = a + s * 1.22; panel(b, g, Math.min(a, c), Math.max(a, c), .12, LEDGE - .2, .01, jitter(b, TEAL, .06), 1); post(c); }
  panel(b, g, -2.1, 2.1, .12, LEDGE - .2, .01, 0x2f3a3d, 2); for (const u of [-2.1, -1.05, 0, 1.05, 2.1]) post(u, Math.abs(u) > 2 ? .16 : .04);
  for (const y of [2.3, .2]) bar(b, g, -W + .5, W - .5, y - .04, y + .04, 0, .08, 0x8f9698); for (const u of [-.14, .14]) bar(b, g, u - .02, u + .02, .8, 1.7, .08, .14, 0xc9cccc);
  // Name board as in the photograph, gilt letters on grey.
  const at = OUT + .34; bar(b, f, -1.95, 1.95, 3.72, 4.62, .26, .34, 0xb4b9c0); letters(b, '교육박물관', { x: 0, y: 3.94, z: at, h: .48, hex: '#c9a24a', depth: .02, weight: .15, track: .12 });
}

// Canopy: a thin slab that widens and rises like a fan away from the wall, on two round posts and one flat tapering pier in front.
{
  const N = 10, M = 5, D = 5.6, z0 = OUT - .2, half = t => 2.75 + 1.75 * t ** 2.4, top = t => 3.32 + .42 * t ** 1.5, thick = t => .16 + .05 * t;
  const P = (i, j, low) => { const t = j / M, s = i / N * 2 - 1; return [s * half(t), top(t) - (low ? thick(t) + .26 * (1 - Math.abs(s) ** 3) * t * .6 : 0), z0 + D * t + .3 * (1 - s * s) * t]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    b.pushQuad(0, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), 0x6e5a50); b.pushQuad(0, P(i, j, 1), P(i + 1, j, 1), P(i + 1, j + 1, 1), P(i, j + 1, 1), WHITE);
  }
  for (let i = 0; i < N; i++) b.pushQuad(0, P(i, M, 1), P(i + 1, M, 1), P(i + 1, M), P(i, M), FRAME);
  for (let j = 0; j < M; j++) { b.pushQuad(0, P(N, j + 1, 1), P(N, j, 1), P(N, j), P(N, j + 1), FRAME); b.pushQuad(0, P(0, j, 1), P(0, j + 1, 1), P(0, j + 1), P(0, j), FRAME); }
  for (const x of [-2.1, 2.1]) { addPolyFrustum(b, { cx: x, cz: OUT + .75, y0: .1, y1: .28, r0: .19, r1: .19, sides: 10, hex: 0x3a302c }); addPolyFrustum(b, { cx: x, cz: OUT + .75, y0: .28, y1: 3.2, r0: .18, r1: .18, sides: 10, hex: WHITE }); }
  const z = OUT + 3.9, q = (y, w, d) => [[-w, y, z + d], [w, y, z + d], [w, y, z - d], [-w, y, z - d]], lo = q(.1, .2, .26), hi = q(3.36, .27, .5);
  for (let i = 0; i < 4; i++) b.pushQuad(0, lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i], WHITE);
  addBox(b, -.22, .22, .1, .24, z - .28, z + .28, 0x3a302c); addPolyFrustum(b, { cx: 0, cz: OUT + 2.2, y0: 3.16, y1: 3.24, r0: .2, r1: .2, sides: 8, hex: 0xf3e6c0, bucket: 2, capBot: true });
}
// Paved floor under the canopy.
addBox(b, -W, W, -3, .12, Z - 1.5, OUT + 1.6, PAVE); addBox(b, -4.4, 4.4, -3, .1, OUT + 1.6, OUT + 5.4, shade(PAVE, .96));
for (let x = -4; x <= 4; x++) b.pushQuad(0, [x - .012, .125, OUT + 5.4], [x + .012, .125, OUT + 5.4], [x + .012, .125, Z - 1.4], [x - .012, .125, Z - 1.4], shade(PAVE, .7));

// Lawn in front: pads of clipped juniper in a row, a red maple, boulders, flower bowls and a stone mortar.
for (const [x, z, h, seed] of [[-8.6, 8.8, 4.6, 1], [8.8, 9.4, 4.4, 2], [15, 9, 4.8, 3], [21.5, 9.2, 4.2, 4], [-19, 9, 4.6, 5]]) clippedJuniper(b, x, z, h, { r: h * .33, seed, tiers: 6 });
addStrut(b, [-12, -.4, 10.5], [-11.8, 1.9, 10.4], .1, 0x5d4a3e); for (const [x, y, z, r] of [[-12.3, 2.4, 10.4, 1.4], [-11, 2.8, 10.9, 1.1]]) shrub(k, x, z, r, { y: y - .5, h: 1.1, hex: '#7c3a2c', seed: r * 10 | 0 });
rockEdge(b, [[10.6, 11.6], [13.4, 12]], { h: .8, size: 1.3, hex: 0x9b9486, seed: 4 });
for (const [x, z, r] of [[0, 14.1, .85], [0, 12.7, .6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: -.2, y1: .5, r0: r * .55, r1: r, sides: 12, hex: 0x2f2c2b }); shrub(k, x, z, r * .85, { y: .42, h: .22, hex: '#b5323c', seed: 8, sub: 1 }); }
for (const x of [-30, -4.9, 5.1, 33]) shrub(k, x, 7.6, .7, { h: .7, hex: '#4b6b33', seed: x + 40, sub: 0 });
coolingUnit(b, -24.4, 0, -Z - .8); coolingUnit(b, 12.6, 0, -Z - .8);

await publish(b, {
  id: 'gwangju-education-museum', record: '79-0006440000000-24', name: '광주교육대학교 교육박물관', en: 'Museum of Education, Gwangju National University of Education', gu: '광주 북구', enGu: 'Buk-gu, Gwangju',
  ...placeAt([35.165866, 126.928918], -.5277, [-1.8, -1.55]),
  footprint: [[-X - .7, -5.6], [X + .7, -5.6], [X + .7, 5.7], [5, 6], [5, 11.6], [-5, 11.6], [-5, 6], [-X - .7, 5.7]],
  coll: [[-X, -W, -Z, Z, EAVE], [W, X, -Z, Z, EAVE], [-W, W, -Z, Z - 1.5, EAVE], [-W, W, Z - 1.5, OUT + 1.6, .12], [-4.4, 4.4, OUT + 1.6, OUT + 5.4, .1], [-W, -W + .5, Z - 1.5, OUT, 3.3], [W - .5, W, Z - 1.5, OUT, 3.3], [-.27, .27, 8.6, 9.4, 3.3]],
  documented: 'Built as the main hall of the Gwangju teachers\' college to a design by Kim Han-seop; windows and brick alternate in the module of the classrooms, brick walls and a timber roof frame, stiffened against sideways forces by concrete columns cast in a formwork of brick; 695 m2.',
  estimated: 'heights, number of bays (ten on either side of the entrance), the entrance in the exact middle, the rear side and both ends, gabled roof, planting.',
});
