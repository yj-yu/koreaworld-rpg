// Main hall of Muntae High School, Mokpo: a granite school on an E shaped plan, three gables to the field, pairs of narrow windows
// between dressed piers, rock-faced stone everywhere else, and rear piers that end in little capped heads above the eaves.
import { addBox, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flagpole } from '../../../lib/modern-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { deepDoor, storeys } from '../schools-east/parts-fronts.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { gable } from '../schools-west/parts-roofs.mjs';
import { banded, oculus, piers, slab, spread } from '../schools-west/parts-walls.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { backBench, parasolTable, podium, stoutColumn } from './parts-court.mjs';
import { rockFaced, trims } from './parts-masonry.mjs';

const b = start(1941), k = kitOf(b), ROCK = 0xaa9c7f, FINE = 0xb8b0a0, SLATE = 0x4a545e, FRAME = 0x55605f, WHITE = 0xe8e9ea, PIPE = 0x38332f;
const X = 39.35, XE = 30.2, XM = 7.35, ZF = 5.5, ZG = 5.95, ZB = -5.5, ZW = -14.1, ZM = -13, EAVE = 8.1, BASE = .95;
const rows = [[1.35, 2.1], [5.05, 2.1]], sash = { cols: 1, rows: 1, frame: FRAME, meet: .3, depth: .3, lit: .12 };
const rough = { hex: ROCK, sill: .2, row: .53, len: 1.35, rough: .1, amount: .16, tint: .3, warm: 0x8f7a57 }, rear = { ...rough, hex: 0x9f957f, sill: 0, row: 1, len: 2.8 };
const roofing = { hex: SLATE, step: 3.4, rib: .05, over: .3, thick: .16, edge: 0x3a4149, under: 0x7b7468 };
const stoneWall = (f, u0, u1, y1, O, opt, limit) => { rockWall(b, f, u0, u1, -.1, y1, O, { ...opt, limit }); trims(b, f, O, FINE, { lintel: .3, sill: opt.sill, lap: .16, out: .06 }); bar(b, f, u0, u1, -4, .1, -.3, .1, shade(ROCK, .75)); };
// Gable wall with its coping: the wall narrows above the eaves, the shoulders stay level for the width of a stone.
function gableFront(f, half, rise, O, opt) {
  const lim = y => { const v = half * (1 - Math.max(0, y - EAVE) / rise); return [-v, v]; };
  stoneWall(f, -half, half, EAVE + rise, O, opt, lim);
  raking(b, f, [[-half - .25, EAVE - .02], [0, EAVE + rise + .12], [half + .25, EAVE - .02]], FINE, { layers: [[-.04, .16, .14]], back: -.35 });
}
// Pier on the rear walls: rough shaft, and above the eaves a head with two dark slots under a slab.
function headedPier(f, u) {
  const w = .95; bar(b, f, u - w / 2, u + w / 2, -4, EAVE + .1, -.1, .26, jitter(b, 0x9f957f, .05)); for (let y = 2; y < EAVE; y += 2) panel(b, f, u - w / 2, u + w / 2, y - .015, y + .015, .27, 0x5f584a);
  const P = (x, y, d) => f(u + x, y, d), across = d => [P(-w / 2, EAVE + .1, d), P(w / 2, EAVE + .1, d), P(w / 2, EAVE + .75, d), P(-w / 2, EAVE + .75, d)];
  b.pushQuad(0, ...across(.26), 0xa1977f); b.pushQuad(0, ...across(-.5).reverse(), 0xa1977f);
  for (const s of [-1, 1]) { const q = [P(s * w / 2, EAVE + .1, .26), P(s * w / 2, EAVE + .1, -.5), P(s * w / 2, EAVE + .75, -.5), P(s * w / 2, EAVE + .75, .26)]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), 0x8f856f); panel(b, f, u + s * .2 - .09, u + s * .2 + .09, EAVE + .28, EAVE + .66, .275, 0x25221e); }
  bar(b, f, u - w / 2 - .14, u + w / 2 + .14, EAVE + .75, EAVE + .95, -.62, .4, FINE);
}

const MAIN = EAVE + 2.2;
gable(b, -(X + XE) / 2, (X + XE) / 2, 0, ZF, EAVE, MAIN, { ...roofing, end: 0 });
for (const s of [-1, 1]) {
  // Wing of the front: seven bays, each a pair of narrow lights with a stone mullion, dressed piers from base to eaves.
  const f = wallFrame('front', ZF), [a, c] = s < 0 ? [-XE, -XM] : [XM, XE], n = 7, w = (c - a) / n, U = spread(a, c, n), O = storeys(U.flatMap(u => [u - .62, u + .62]), rows, { ...sash, w: .82 });
  banded(b, f, a, c, BASE, EAVE, O, { hex: FINE, row: .95, run: 3.2, amount: .09 });
  rockFaced(b, f, a, c, .1, BASE, shade(ROCK, .95), { row: .85, len: 1.3 }); bar(b, f, a, c, -4, .1, -.3, .1, shade(ROCK, .75));
  for (let i = 0; i <= n; i++) { const u = Math.min(c - .3, Math.max(a + .3, a + i * w)); piers(b, f, [u], .6, BASE, EAVE - .35, .14, FINE, { amount: .09 }); }
  for (const [y, h] of [[BASE, .14], [1.21, .14], [4.72, .33], [EAVE - .35, .3]]) for (const [p, q] of y > 7 || y < 1 ? [[a, c]] : U.map(u => [u - w / 2 + .3, u + w / 2 - .3])) slab(b, f, p, q, y, y + h, y > 7 ? .2 : .06, shade(FINE, 1.06), { under: true });
  for (const i of [1, 4]) downpipe(b, f, a + i * w + .42, .1, EAVE - .5, PIPE);

  // Gabled end and the wing behind it, ridge from front to back.
  const cx = s * (XE + X) / 2, half = (X - XE) / 2, rise = 2.2, end = wallFrame(s < 0 ? 'left' : 'right', X), inn = wallFrame(s < 0 ? 'right' : 'left', -XE), one = { ...sash, w: 1.15 };
  gableFront(wallFrame('front', ZG, cx), half, rise, storeys([-2.6, 0, 2.6], rows, one), rough); oculus(b, wallFrame('front', ZG, cx), 0, EAVE + .75, .4, { trim: FINE, ring: .2 });
  gableFront(wallFrame('back', -ZW, cx), half, rise, storeys([-1.9, 1.9], rows, one), rear);
  gable(b, ZW + .3, ZG - .3, cx, half, EAVE, EAVE + rise, { ...roofing, axis: 'z', end: 0 });
  const V = spread(s < 0 ? ZW : -ZG, s < 0 ? ZG : -ZW, 6); stoneWall(end, s < 0 ? ZW : -ZG, s < 0 ? ZG : -ZW, EAVE, storeys(V, rows, one), rear); for (const i of [1, 3]) headedPier(end, V[i] + 1.67);
  stoneWall(inn, s < 0 ? -ZB : ZW, s < 0 ? -ZW : ZB, EAVE, storeys(s < 0 ? [7.1, 11.9] : [-11.9, -7.1], rows, one), rear); headedPier(inn, s < 0 ? 9.6 : -9.6); downpipe(b, inn, s < 0 ? 10.6 : -10.6, .3, EAVE - .4, PIPE);
  // Rear of the main range: single windows, a headed pier at every second bay.
  const r = wallFrame('back', -ZB), [p, q] = s < 0 ? [XM, XE] : [-XE, -XM], R = spread(p, q, 7); stoneWall(r, p, q, EAVE, storeys(R, rows, one), rear);
  for (const i of [1, 3, 5]) { headedPier(r, R[i] + 1.63); downpipe(b, r, R[i] + 2.32, .3, EAVE - .4, PIPE); }
  const side = wallFrame(s < 0 ? 'left' : 'right', XM), [v0, v1] = s < 0 ? [ZM, ZB] : [-ZB, -ZM]; stoneWall(side, v0, v1, EAVE, storeys(spread(v0, v1, 2), rows, one), rear); headedPier(side, (v0 + v1) / 2);
  for (const [g, m] of [[side, s], [inn, -s]]) panel(b, g, m < 0 ? ZF : -ZG, m < 0 ? ZG : -ZF, -4, EAVE, 0, shade(ROCK, .8)); // returns beside the gables
}

// Middle: five windows over the entrance, a round one in the gable, and a rear wing under the same roof line.
const RISE = 3;
{
  const f = wallFrame('front', ZG), one = { ...sash, w: 1.15 };
  gableFront(f, XM, RISE, [...storeys([-5.3, -2.65, 0, 2.65, 5.3], rows.slice(1), one), ...storeys([-5.3, 5.3], rows.slice(0, 1), { ...one, w: 1.35 }), { u: 0, y: .75, w: 3, h: 3, ...sash, lit: 0, depth: .9 }], rough);
  oculus(b, f, 0, EAVE + 1.35, .5, { trim: FINE, ring: .24, out: .1 });
  gableFront(wallFrame('back', -ZM), XM, RISE, storeys(spread(-XM, XM, 4), rows, one), rear);
  gable(b, ZM + .3, ZG - .3, 0, XM, EAVE, EAVE + RISE, { ...roofing, axis: 'z', end: 0 });
}
// Entrance: dark podium, four stout white columns, a white beam and a glazed canopy on a grid that leans out towards the steps.
{
  const y = .75, z0 = ZG, dark = 0x5d5a58, f = wallFrame('front', z0); podium(b, -4.1, 4.1, z0 - 1, 10.6, y, dark, { n: 10, rise: .15, tread: .36, deep: 3.5 });
  deepDoor(b, wallFrame('front', z0 + .02), 0, y, 3, 3, { depth: .85, wall: 0x6f6a62, frame: 0x25282a, leaves: 4, top: .75, open: 1, floor: dark });
  for (const s of [-1, 1]) { stoutColumn(b, s * 2.75, 9.55, y, 4.05, .52, WHITE); stoutColumn(b, s * 2.75, 7, y, 4.05, .42, WHITE); }
  bar(b, f, -3.5, 3.5, 4.05, 4.6, 0, 1.35, WHITE);
  const P = (x, t) => [x, 4.55 - .25 * t, z0 + 1.3 + 3.5 * t], g = 0x93a7ad;
  for (const u of [0, 1, 2, 3, 4, 5, 6]) addStrut(b, P(-3.3 + u * 1.1, 0), P(-3.3 + u * 1.1, 1), .06, WHITE); for (const t of [0, .33, .66, 1]) addStrut(b, P(-3.3, t), P(3.3, t), .06, WHITE);
  const q = [P(-3.3, 1), P(3.3, 1), P(3.3, 0), P(-3.3, 0)].map(([x, h, z]) => [x, h + .07, z]); b.pushQuad(1, ...q, g); b.pushQuad(1, ...[...q].reverse(), g);
  for (const s of [-1, 1]) { addBox(b, s * 1.95 - .22, s * 1.95 + .22, y, y + .6, 7.4, 7.84, 0xe0ddd5); shrub(k, s * 1.95, 7.62, .32, { y: y + .55, h: .5, sub: 0, seed: 4 }); }
}
flagpole(b, -10.6, 9.5, 10, null);

// Court between the middle and the right wing: deck, white wall and flat canopy by the door in the corner, tables, benches, gravel.
{
  const y = .3, deck = 0x7a675d; addBox(b, XM + .3, XE - .3, -3, y, ZW, ZB - .1, deck); for (const [x0, x1, z0, z1] of [[13, 18.5, -13.4, -10.8], [20, 27.5, -13.4, -11.6]]) addBox(b, x0, x1, y - .1, y + .03, z0, z1, 0xc9c8c2);
  for (let i = 1; i < 6; i++) b.pushQuad(0, [XM + .3 + i * 3.7, y + .004, ZB - .1], [XM + .33 + i * 3.7, y + .004, ZB - .1], [XM + .33 + i * 3.7, y + .004, ZW], [XM + .3 + i * 3.7, y + .004, ZW], shade(deck, .7));
  addBox(b, 21.4, 21.65, y, 3.7, -8.9, ZB - .3, 0xcfd4dc); addBox(b, 21.4, XE - .1, 3.55, 3.75, -8.4, ZB - .3, 0xdfe2e6, 0, { bottom: true });
  parasolTable(b, 25, -10, y); for (const x of [17.2, 19.4]) backBench(b, x, -9.6, y, { dir: -1 });
}
// Shrubs under the windows. The tall trees of the field are left to the game.
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) shrub(k, s * (10 + i * 3.5), ZF + 1.1, .75, { y: -.1 - s * (10 + i * 3.5) * .019, h: .45, seed: i + 7, sub: 0, hex: i % 3 ? '#5d7a3a' : '#8fa049' });

await publish(b, {
  id: 'mokpo-muntae-high-school-main-hall', record: '79-0006400000000-36', name: '목포 문태고등학교 본관', en: 'Muntae High School Main Hall, Mokpo', gu: '목포', enGu: 'Mokpo',
  ...placeAt([34.800591, 126.403081], 0, [-3.29, 3.07]), ry: -.8204, yOff: .5,
  footprint: [[-X - .5, ZW - .5], [X + .5, ZW - .5], [X + .5, ZG + 1.6], [7.5, ZG + 1.6], [7.5, 14], [-7.5, 14], [-7.5, ZG + 1.6], [-X - .5, ZG + 1.6]],
  coll: [[-X, X, ZB, ZG, EAVE], [-X, -XE, ZW, ZB, EAVE], [XE, X, ZW, ZB, EAVE], [-XM, XM, ZM, ZB, EAVE], [-4.1, 4.1, ZG, 10.6, .75], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [-4.1 - i * .36, 4.1 + i * .36, ZG, 10.6 + i * .36, .75 - i * .15]), [XM, XE, ZW, ZB, .3], ...[-1, 1].flatMap(s => [[s * 2.75 - .5, s * 2.75 + .5, 9.05, 10.05, 4]])],
  documented: 'E shaped plan whose middle and both ends run back, each with a triangular gable on the front; walls of stone quarried nearby, large rock-faced blocks below and finely tooled ones above; 1,182 m2.',
  estimated: 'heights, the number of bays and windows, the shape of the roof behind the gables, the number of entrance steps (as the terrain of the game needs), the rear outside the photographed court, and the round windows of the end gables. The entrance canopy with white columns and the court furniture are recent additions seen in the photographs.',
});
