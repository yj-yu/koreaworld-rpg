// Old main hall of Pusan National University, a work of Kim Jung-up: a long white bar and an arm that climbs the hill, joined by
// a curved staircase front of glass; deep bays between slanting fins, an open passage on pilotis and a mosaic of small windows.
import { addBox, addPolyFrustum, addStrut, bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { flat } from '../../../lib/modern-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { plaque } from '../modern-west/parts-yard.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { slab } from '../schools-west/parts-walls.mjs';
import { WHITE, arcPoints, bandWindow, between, glassBay, loggias, mosaic } from './parts-modern.mjs';
import { deodar } from './parts-trees.mjs';

const { cos, sin } = Math, b = start(1959), k = kitOf(b);
// Centre line figures: the bar runs along x, the arm turns off by BEND, both meet in an arc of radius R (front) and R - W (rear).
const W = 13, FRONT = 10.2, REAR = FRONT - W, END = 70, R = 31.6, BEND = 1.0145, CX = -30.2, CZ = FRONT - R, ARM = 30.8;
const GROUND = -1.2, L1 = 2.9, FH = 3.55, FLOORS = 3, TOP = L1 + FLOORS * FH, STRIP = 1.9, ROOF = TOP + STRIP, DEEP = -7;
const turn = a => [sin(a), cos(a)], onArc = (a, r) => [CX + r * sin(a), CZ + r * cos(a)], along = [-cos(BEND), -sin(BEND)];
const go = ([x, z], l) => [x + along[0] * l, z + along[1] * l];
const outA = onArc(-BEND, R), inA = onArc(-BEND, R - W), outE = go(outA, ARM), inE = go(inA, ARM);

const N = 12, front = arcPoints(CX, CZ, R, -BEND, 0, N), rear = arcPoints(CX, CZ, R - W, 0, -BEND, 7);
const bar_ = between([CX, FRONT], [END, FRONT]), arm = between(outE, outA), barBack = between([END, REAR], [CX, REAR]), armBack = between(inA, inE), endR = between([END, FRONT], [END, REAR]), endL = between(inE, outE);

// ---- upper storeys ----
for (let i = 0; i < FLOORS; i++) {
  const y = L1 + i * FH;
  loggias(b, bar_.f, bar_.L, y, FH, { bays: 22 }); loggias(b, arm.f, arm.L, y, FH, { bays: 7, blind: j => !i && j < 3 });
  for (let j = 0; j < N; j++) { const { f, L } = between(front[j], front[j + 1]); glassBay(b, f, L, y + .32, y + FH - .2, { rows: 4, lit: .3 }); slab(b, f, -.02, L + .02, y - .2, y + .32, .22, WHITE, { under: true }); }
  bandWindow(b, barBack.f, 1, barBack.L - 5, y + 1.05, y + 3); if (i) bandWindow(b, armBack.f, 5, armBack.L - 1, y + 1.05, y + 3);
}
// Low strip of windows under the roof slab, above a white band that runs round the whole front.
for (const [q, n] of [[bar_, 34], [arm, 10]]) {
  slab(b, q.f, 0, q.L, TOP - .35, TOP + .45, .05, WHITE, { under: true });
  for (let i = 0; i < n; i++) { const w = q.L / n; glassBay(b, (u, y, d) => q.f(u + i * w, y, d), w, TOP + .45, ROOF, { cols: 1, rows: 1, vent: 0, lit: .2 }); }
}
for (let j = 0; j < N; j++) { const { f, L } = between(front[j], front[j + 1]); slab(b, f, -.02, L + .02, TOP - .2, TOP + .45, .22, WHITE, { under: true }); glassBay(b, f, L, TOP + .45, ROOF, { rows: 1, vent: 0 }); }
// Rear and ends: smooth white walls. The staircase end of the bar and the lobby carry the mosaic of small lights.
const PASS = [-26, -12], BACK = FRONT - 2.2;
for (const [q, a, c, y] of [[armBack, 0, ARM, DEEP], [barBack, 0, END - PASS[1], DEEP], [barBack, END - PASS[1], END - PASS[0], L1 - .35], [barBack, END - PASS[0], barBack.L, DEEP]]) panel(b, q.f, a, c, y, ROOF, 0, WHITE);
for (let j = 0; j < 7; j++) { const { f, L } = between(rear[j], rear[j + 1]); mosaic(b, f, L, L1 - 1.4, TOP + .2); panel(b, f, 0, L, TOP + .2, ROOF, 0, WHITE); panel(b, f, 0, L, DEEP, L1 - 1.4, 0, shade(WHITE, .92)); }
for (const q of [endR, endL]) { panel(b, q.f, 0, W, DEEP, ROOF, 0, WHITE); for (let i = 0; i < 4; i++) if (i || q === endR) bandWindow(b, q.f, W / 2 - 1.2, W / 2 + 1.2, L1 + i * FH + (i === 3 ? .6 : 1), L1 + i * FH + (i === 3 ? 1.6 : 2.9), { step: 1.2 }); }
// Roof slab with a thin projecting edge.
const outer = [outE, ...front, [END, FRONT]], ring = [...outer, [END, REAR], ...rear, inE];
const wide = [go(onArc(-BEND, R + .5), ARM + .4), ...arcPoints(CX, CZ, R + .5, -BEND, 0, N), [END + .4, FRONT + .5], [END + .4, REAR - .4], ...arcPoints(CX, CZ, R - W - .4, 0, -BEND, 7), go(onArc(-BEND, R - W - .4), ARM + .4)];
flat(b, wide, ROOF + .32, 0xbfc0ba); flat(b, wide, ROOF, shade(WHITE, .8), { up: false });
wide.forEach((p, i) => { const q = between(p, wide[(i + 1) % wide.length]); panel(b, q.f, 0, q.L, ROOF, ROOF + .32, 0, WHITE); });
for (const [x, w] of [[-22, 8], [38, 7]]) addBox(b, x - w / 2, x + w / 2, ROOF + .3, ROOF + 2.9, REAR + 2.5, REAR + 8.5, shade(WHITE, .96));

// ---- ground floor: set back behind round posts, open right through between PASS[0] and PASS[1] ----
flat(b, ring, L1 - .35, shade(WHITE, .78), { up: false });
const base = (f, L, glass) => { panel(b, f, 0, L, DEEP, GROUND, 0, 0x8d8c84); if (glass) glassBay(b, f, L, GROUND, L1 - .35, { cols: Math.max(1, Math.round(L / 1.6)), rows: 3, vent: 0, lit: .35 }); else panel(b, f, 0, L, GROUND, L1 - .35, 0, shade(WHITE, .9)); };
for (const [x0, x1] of [[CX, PASS[0]], [PASS[1], 14], [14, 40], [40, END]]) { const q = between([x0, BACK], [x1, BACK]); base(q.f, q.L, x0 !== 14); if (x0 === 14) bandWindow(b, q.f, 1, 25, .4, 2.1); }
const lobby = arcPoints(CX, CZ, R - 2.2, -BEND, 0, 8); for (let j = 0; j < 8; j++) { const q = between(lobby[j], lobby[j + 1]); base(q.f, q.L, true); }
{ const q = between(go(onArc(-BEND, R - 2.2), ARM), lobby[0]); base(q.f, q.L, false); }
for (const [x, s] of [[PASS[0], 1], [PASS[1], -1]]) { const P = s > 0 ? [[x, BACK], [x, REAR]] : [[x, REAR], [x, BACK]], q = between(...P); panel(b, q.f, 0, q.L, DEEP, L1 - .35, 0, shade(WHITE, .88)); }
// The passage: its paving rises with the hill to the yard behind, under the storeys above.
b.pushQuad(0, [PASS[0], GROUND - .1, FRONT + .4], [PASS[1], GROUND - .1, FRONT + .4], [PASS[1], .7, REAR - .2], [PASS[0], .7, REAR - .2], 0x9a978d);
const post = (x, z) => addPolyFrustum(b, { cx: x, cz: z, y0: DEEP, y1: L1 - .3, r0: .3, r1: .3, sides: 10, hex: WHITE, capTop: false });
for (let i = 0; i <= 22; i += 2) post(CX + .4 + i * (END - CX - .8) / 22, FRONT - .5); for (const x of [-22.6, -15.4]) for (const z of [5, .4]) post(x, z);
for (let j = 1; j < 6; j++) post(...onArc(-BEND * j / 6, R - .55)); for (const l of [0, 9, 18, 27]) post(...go(onArc(-BEND, R - .5), l));

// ---- entrance canopy: a thin slab that rises outwards on a tapering wall and a pier ----
{
  const A = -BEND * .66, [sx, sz] = turn(A), P = (u, y, d) => [CX + sx * (R + d) + cos(A) * u, y, CZ + sz * (R + d) - sin(A) * u], y = d => 2.05 + d * .09, D = 12.5, w = d => 2.9 + d * .11;
  const T = [[-w(-2), -2], [w(-2), -2], [w(D), D], [-w(D), D]], up = T.map(([u, d]) => P(u, y(d) + .34, d)), lo = T.map(([u, d]) => P(u, y(d), d));
  b.pushQuad(0, up[3], up[2], up[1], up[0], WHITE); b.pushQuad(0, ...lo, shade(WHITE, .8));
  b.pushQuad(0, lo[3], lo[2], up[2], up[3], WHITE); b.pushQuad(0, lo[2], lo[1], up[1], up[2], shade(WHITE, .95)); b.pushQuad(0, lo[0], lo[3], up[3], up[0], shade(WHITE, .95));
  // Wall under the left edge, wider at its foot, with the name in raised strokes that cannot be read in the photographs.
  const wall = (u, d0, d1, e, t) => { const q = [[d0 - e, DEEP], [d1 + e, DEEP], [d1, y(d1) + .02], [d0, y(d0) + .02]], F = s => q.map(([d, h]) => P(u + s * t / 2, h, d)), [l, r] = [F(-1), F(1)];
    b.pushQuad(0, ...l, WHITE); b.pushQuad(0, ...[...r].reverse(), WHITE); b.pushQuad(0, l[1], r[1], r[2], l[2], shade(WHITE, .95)); b.pushQuad(0, r[0], l[0], l[3], r[3], shade(WHITE, .9)); };
  wall(-2.7, 6.2, 10.4, .5, .42); wall(2.75, 6.6, 7.8, .15, .42);
  for (let i = 0; i < 4; i++) for (const [e, h, l, t] of [[0, .24, .34, .06], [0, 0, .34, .06], [.14, 0, .06, .3]]) { const d = 7 + i * .62 + e, Y = .75 + h, q = [P(-2.92, Y, d), P(-2.92, Y, d + l), P(-2.92, Y + t, d + l), P(-2.92, Y + t, d)]; b.pushQuad(0, ...q, 0x42484b); }
  for (const d of [2, 5]) addPolyFrustum(b, { cx: P(0, 0, d)[0], cz: P(0, 0, d)[2], y0: y(d) - .06, y1: y(d), r0: .22, r1: .22, sides: 8, hex: 0xf4ecd0, bucket: 2, capBottom: true });
}

// Bank in front: a low wall with a clipped hedge, shrubs and one old cedar before the bays.
for (const [x0, x1] of [[-11, 18], [22, 66]]) { addBox(b, x0, x1, DEEP, GROUND - .1, 12.2, 14.6, 0x7a6f5c); bar(b, between([x0, 14.6], [x1, 14.6]).f, 0, x1 - x0, DEEP, GROUND + .05, 0, .2, 0xa39f94); addBox(b, x0 + .2, x1 - .2, GROUND - .1, GROUND + .55, 13.5, 14.4, 0x4a6638); }
for (const [i, x] of [-9, -3, 9, 14, 26, 33, 41, 50, 58].entries()) shrub(k, x, 12.9, 1, { y: GROUND - .1, h: .9 + (i % 3) * .3, seed: i + 3, sub: 0, hex: i % 2 ? '#5f7a3d' : '#4d6b39' });
deodar(b, 3, 13.2, 12.5, { seed: 6, y: GROUND, hex: 0x4a6350 }); plaque(b, -29, 13.5, -2);
addStrut(b, [-34.5, -4, 15], [-34.5, 1.4, 15], .05, 0x8a8d8d); panel(b, between([-35.7, 15.06], [-33.3, 15.06]).f, 0, 2.4, -.2, 1.4, 0, 0x8fb0bc);

await publish(b, {
  id: 'busan-pnu-old-main-hall', record: '79-0006410000000-21', name: '부산대학교 구 본관', en: 'Old Main Hall of Pusan National University', gu: '부산 금정구', enGu: 'Geumjeong-gu, Busan',
  ...placeAt([35.232295, 129.081235], 0, [0, 0]), ry: 1.1456,
  footprint: [go(outA, ARM + 1), go(onArc(-BEND, R + 1), 0), onArc(-.5, R + 1.2), [CX, FRONT + 1], [46, 11.4], [46.5, 19.5], [65.4, 23.8], [74.8, 20.6], [74.4, 9], [71, 8.5], [71, REAR - 1], [CX + 8, REAR - 1], [CX - 1.5, -12.5], go(inA, 14), go(inA, ARM + 1)],
  coll: [[PASS[1], END, REAR, BACK, ROOF], [CX, PASS[0], REAR, BACK, ROOF], { pts: [outE, outA, ...front.slice(1, -1).filter((_, i) => i % 3 === 1), front[N], [CX, REAR], inA, inE], h: ROOF }],
  documented: 'Early work of the architect Kim Jung-up (Kim Chung-up), 2,631 m2. Pilotis on the steep site let people pass to the other buildings; plan on a regular module with high storeys, a panoramic staircase front of wide glass and mosaic-like windows at the rear.',
  estimated: 'that the whole mapped bar and arm belong to the registered building (the outline holds more floor than the recorded area), heights, number of bays and storeys, where the passage lies, the place and length of the canopy, the rear apart from the mosaic wall, and the ground floor. A later annex at the north end that the map draws into the same outline is left out.',
});
