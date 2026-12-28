// Changyukgwan of Yukminkwan High School, Wonju: a low stone house whose wings bend back like those of an aircraft from a white tower
// room over the porch, thirteen arched windows to a wing, metal hips, on a lawn terrace held by a stone wall.
import { addBox, addStrut, bar, handrail, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, prism, stairs } from '../../../lib/modern-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { clippedJuniper } from '../schools-east/parts-trees.mjs';
import { deepDoor } from '../schools-east/parts-fronts.mjs';
import { between } from '../schools-east/parts-modern.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { hip } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { slab } from '../schools-west/parts-walls.mjs';
import { lowArched, wingRoof } from './parts-bentwing.mjs';
import { whiteSash } from './parts-brick.mjs';

const b = start(1954), k = kitOf(b), STONE = 0x9c9079, WHITE = 0xe9e9e4, ROOF = 0x5d6265, EAVE = 4.15, GROUND = -1.1;
// Front line of the right wing from the porch to its tip, W the depth of the wings. The left wing is its mirror image.
const A = [4.4, 2.4], B = [43.2, -10.5], W = 10.4, right = between(A, B), L = right.L, dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
const mirror = (u, y, d = 0) => { const [x, h, z] = right.f(u, y, d); return [-x, h, z]; }, axis = d => (dz * d - A[0]) / dx, P = (s, u, d) => { const [x, , z] = right.f(u, 0, d); return [s * x, z]; };

const wall = (f, u0, u1, U, o = {}) => {
  const open = U.map(u => ({ u, y: 1.2, w: 1.5, h: 2.05 })); rockWall(b, f, u0, u1, .4, EAVE - .1, open.map(w => ({ ...w, cols: 1, rows: 1, lit: 0, depth: .15, frame: WHITE })), { hex: STONE, warm: 0xaa9670, tint: .2, amount: .1, rough: .0, row: .44, len: 1.05, ...o });
  slab(b, f, u0, u1, -3.5, .4, .1, 0x8d877b); for (const w of open) lowArched(b, f, w, { wall: STONE });
};
const triple = [2.4, ...[6.7, 15.9, 25.1, 34.2].flatMap(u => [u, u + 2.35, u + 4.7])];
for (const s of [-1, 1]) {
  const f = s > 0 ? right.f : mirror, face = (p, q) => between(...(s > 0 ? [p, q] : [q, p])), inner = axis(-W) - .03;
  const front = face(P(s, 0, 0), P(s, L, 0)), rear = face(P(s, L, -W), P(s, inner, -W)), tip = face(P(s, L, 0), P(s, L, -W));
  wall(front.f, 0, L, triple.map(u => (s > 0 ? u : L - u))); const R = rear.L; wall(rear.f, 0, R, [2.6, 5.4, 10.4, 13.2, 18.2, 21, 26, 28.8, 34, 36.8].map(u => (s > 0 ? u : R - u)), { row: .59, len: 1.5 }); wall(tip.f, 0, W, []);
  wingRoof(b, f, L, W, axis, EAVE, 2.5, { hex: ROOF, flip: s < 0 });
  // Side entrance on the rear half of the left tip: glazed door below a thin white slab, steps down the bank.
  if (s < 0) {
    const g = tip.f; panel(b, g, .9, 2.9, .4, 2.75, .02, 0x2b3134, 1); for (const u of [.9, 1.9, 2.9]) bar(b, g, u - .06, u + .06, .4, 2.75, 0, .08, 0xb9bdbc); panel(b, g, 1.05, 2.75, .45, .75, .05, 0x3d7fb0);
    bar(b, g, .6, 3.3, 2.85, 3, 0, 1.3, WHITE); bar(b, g, .7, 3.1, -3, .38, .1, 1.5, 0xa9a59b); for (let i = 1; i < 6; i++) bar(b, g, .9, 2.9, -3.5, .38 - i * .19, 1.5 + (i - 1) * .32, 1.5 + i * .32, i % 2 ? 0xa39f95 : 0xb1ada2);
  }
}
// Middle: stone walls of the porch, doors, white posts and the balcony that the tower room stands behind.
{
  const f = wallFrame('front', 2.2), top = 3.55; for (const [a, c] of [[-4.4, -1.8], [1.8, 4.4]]) rockWall(b, f, a, c, -.1, top, [], { hex: STONE, row: .44, len: .9, rough: 0 });
  deepDoor(b, f, 0, .1, 3.6, 3, { depth: 1, wall: STONE, leaves: 4, frame: 0x6b4a3a, open: 1 }); bar(b, f, -1.8, 1.8, 3.1, top, -.2, .04, WHITE);
  flat(b, [[-4.4, 1.2], [4.4, 1.2], [4.4, 6.3], [-4.4, 6.3]], .1, 0x9a7a66); addBox(b, -4.4, 4.4, -3.5, .09, 1.2, 6.3, 0x9a9488);
  for (const x of [-2.85, 2.85]) { addBox(b, x - .28, x + .28, GROUND - 2, top, 5.7, 6.26, WHITE); addBox(b, x - .25, x + .25, .1, top, 2.2, 2.7, WHITE); }
  addBox(b, -4.35, 4.35, top, 4.7, 1.8, 6.5, WHITE, 0, { bottom: true }); addBox(b, -4.5, 4.5, 4.5, 4.7, 1.8, 6.65, shade(WHITE, 1.02), 0, { bottom: true }); handrail(b, [[-4.3, 4.7, 2.6], [-4.3, 4.7, 6.45], [4.3, 4.7, 6.45], [4.3, 4.7, 2.6]], { h: .75, rails: 2, hex: 0xd5d8d6, step: 1.45 });
}
{
  const x = 3.45, z0 = -3.6, z1 = 3.6, top = 8.75, f = wallFrame('front', z1), o = [-2.1, 0, 2.1].map(u => ({ u, y: 5.35, w: 1.62, h: 1.55 }));
  addBox(b, -x, x, 4, top, z0, z1, WHITE, 0, { top: false }); for (const w of o) whiteSash(b, f, w, { d: .03, low: .52, frame: 0x4a5052 }); for (const u of [-3.2, -1.05, 1.05, 3.2]) bar(b, f, u - .14, u + .14, 4.7, 7.05, 0, .16, WHITE);
  for (const s of [-1, 1]) { whiteSash(b, wallFrame(s < 0 ? 'left' : 'right', x), { u: s * -1.9, y: 5.35, w: 1.5, h: 1.5 }, { d: .03, low: .52, frame: 0x4a5052 }); addBox(b, s < 0 ? -x - .55 : x, s < 0 ? -x : x + .55, 7.05, 7.25, .8, z1 + .7, WHITE, 0, { bottom: true }); }
  addBox(b, -x, x, 7.05, 7.25, z1, z1 + .7, WHITE, 0, { bottom: true }); whiteSash(b, wallFrame('back', -z0), { u: 0, y: 7.1, w: 2.4, h: .9 }, { d: .03, frame: 0x4a5052 });
  hip(b, -x, x, z0, z1, top + .2, 1.25, { hex: ROOF, step: .8, rib: .05, over: .75, fascia: .22, fasciaHex: 0x3f4346 });
}
// Terrace: lawn in front of both wings behind a stone retaining wall, steps down from the porch between low cheeks.
{
  for (const s of [-1, 1]) {
    const Q = [[s * 4.4, 7.4], P(s, L + 3, 4.8), P(s, L + 3, -W - 1.6), P(s, axis(-W - 1.6), -W - 1.6), [0, 1.2], [s * 4.4, 1.2]]; prism(b, Q, -5.5, 0, '#8a8478', { roofHex: '#758a4c' });
    const edge = (s > 0 ? [[4.4, 7.4], P(1, L + 3, 4.8)] : [P(-1, L + 3, 4.8), [-4.4, 7.4]]), g = between(...edge); slab(b, g.f, 0, g.L, -.02, .22, .06, 0xb0a99b); b.pushQuad(0, g.f(g.L, 0, -.3), g.f(0, 0, -.3), g.f(0, .22, -.3), g.f(g.L, .22, -.3), 0x9a9488); b.pushQuad(0, g.f(0, .22, .06), g.f(g.L, .22, .06), g.f(g.L, .22, -.3), g.f(0, .22, -.3), 0xb0a99b);
    rockWall(b, g.f, 0, g.L, -2.6, -.02, [], { hex: 0x958d7d, row: .85, len: 2, rough: 0, amount: .12 });
    for (let i = 0; i < 8; i++) { const [x, z] = P(s, 3 + i * 5.1, 2.6 + (i % 2) * .5); if (i % 3 === 1) clippedJuniper(b, x, z, 2, { r: 1.05, tiers: 2, seed: i + 4, hex: 0x5a7a3a }); else shrub(k, x, z, 1.05, { h: .65, seed: i + 3, sub: 0, hex: i % 2 ? '#55743a' : '#6c8a44' }); }
    for (const u of [9.4, 31]) { const [x, z] = P(s, u, 4); addStrut(b, [x, -.5, z], [x, 4.4, z], .07, 0x5a3a2e); addStrut(b, [x - .7, 4.5, z], [x + .7, 4.5, z], .05, 0x3b3f42); for (const e of [-.75, .75]) addBox(b, x + e - .2, x + e + .2, 4.42, 4.52, z - .1, z + .1, 0xe8dcb8, 2, { bottom: true }); }
  }
  stairs(b, -2.5, 2.5, 6.3, GROUND, .1, '#aaa397', { n: 7, tread: .34 }); addBox(b, -4.4, 4.4, -5, GROUND - .02, 6.3, 9, 0x8a8478); for (const s of [-1, 1]) { const [p, q] = s < 0 ? [-4.4, -2.5] : [2.5, 4.4]; addBox(b, p, q, -5, .05, 6.3, 7.5, 0x958d7d); addBox(b, s < 0 ? -2.95 : 2.5, s < 0 ? -2.5 : 2.95, -5, -.45, 7.5, 8.7, 0x958d7d); }
}

const quad = (s, u0, u1, d0, d1, h) => ({ pts: [P(s, u0, d0), P(s, u1, d0), P(s, u1, d1), P(s, u0, d1)], h });
await publish(b, {
  id: 'wonju-yukminkwan-changyukgwan', record: '79-0007020000000-32', name: '원주 육민관고등학교 창육관', en: 'Changyukgwan Hall of Yukminkwan High School, Wonju', gu: '원주', enGu: 'Wonju',
  ...placeAt([37.308708, 127.918379], -.932, [-.9, 0]), yOff: -GROUND,
  footprint: [P(-1, L + 3.2, 5), [-4.4, 9], [4.4, 9], P(1, L + 3.2, 5), P(1, L + 3.2, -W - 1.8), P(1, axis(-W - 1.8), -W - 1.8), P(-1, L + 3.2, -W - 1.8)],
  coll: [quad(1, 0, L, 0, -W, EAVE), quad(-1, 0, L, 0, -W, EAVE), [-4.4, 4.4, -7.5, 2.2, EAVE], [-3.13, -2.57, 5.7, 6.26, 3.55], [2.57, 3.13, 5.7, 6.26, 3.55],
    ...[-1, 1].flatMap(s => [quad(s, 0, L + 3, 4.8, 0, 0), quad(s, L, L + 3, 0, -W - 1.6, 0), quad(s, 0, L, -W, -W - 1.6, 0)]), quad(-1, L, L + 1.5, -W + .7, -W + 3.1, .38), [-4.4, 4.4, 2.2, 6.3, .1], ...Array.from({ length: 7 }, (_, i) => [-2.5, 2.5, 6.3 + i * .34, 6.64 + i * .34, .1 - (i + 1) * 1.2 / 7 + .001])],
  documented: 'One storey school hall built with UNKRA aid and the help of the First Field Army after the school came here in 1954; porch in the middle, both wings bent back by about 16 degrees so that the plan resembles the wings of an aircraft (the map gives 18, which the model follows); surveyed area 983 m2.',
  estimated: 'heights, the windows of the rear, the inside of the porch, the height of the terrace (the ground data fall by some 4 m along the front) and the plants. The lettering over the tower windows and the later classroom block behind are left out.',
});
