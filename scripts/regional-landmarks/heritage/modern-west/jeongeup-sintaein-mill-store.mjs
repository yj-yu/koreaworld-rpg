// Store of the former rice mill at Sintaein, Jeongeup (1924): a brick shed 67 m long with stepped gable mouldings and kneelers,
// a row of small clerestory windows, ventilators on the ridge and a lean-to aisle with piers and loading doors along the yard.
import { addBox, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { cornice, courses, raking, wall } from './parts-walls.mjs';
import { drawOpening, row } from './parts-openings.mjs';
import { gableRoof, plate } from './parts-roofs.mjs';
import { downpipe, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(24), BRICK = 0x8d4e3e, EDGE = 0x7c4a3b, X = 33.6, BACK = -7.65, MID = 1.6, FRONT = 7.55, EAVE = 5.6, RIDGE = 8.5, AISLE = 3.15, JOIN = 4.45, N = 17, BAY = 2 * X / N;
const brick = { hex: BRICK, row: .46, run: 3.2, amount: .08, bond: .08 }, cx = (BACK + MID) / 2, half = (MID - BACK) / 2;
const centres = Array.from({ length: N }, (_, i) => -X + (i + .5) * BAY);
const yard = wallFrame('front', FRONT), clere = wallFrame('front', MID), rear = wallFrame('back', -BACK);
const vent = { w: .95, h: .6, cols: 2, rows: 1, frame: 0x7d9a78, depth: .16, lit: .5, lintel: { h: .14, hex: shade(BRICK, .7), lap: .12, out: .03 }, sill: { h: .1, hex: shade(BRICK, .8) } };

// ---- long sides ----
// Yard side of the aisle: every third bay has a loading door, the others a small light high in the wall.
wall(b, yard, -X, X, .15, AISLE, centres.map((u, i) => (i % 3 === 1 ? { u, y: .2, w: 1.5, h: 2.35, kind: 'door', leaves: i === 7 ? 1 : 2, hex: i === 7 ? 0x9fb0b4 : 0x3d3a36, depth: .28 } : { u, ...vent, y: 1.95 })), brick);
wall(b, clere, -X, X, JOIN - .3, EAVE, row(centres, { ...vent, y: 4.72 }), brick);
wall(b, rear, -X, X, .15, EAVE, centres.map((u, i) => (i === 4 || i === 12 ? { u, y: .2, w: 1.9, h: 2.6, kind: 'door', hex: 0x55483d } : { u, ...vent, y: 3.9, frame: 0x6f6a5e })), brick);
for (let i = 0; i <= N; i++) {
  const u = Math.max(-X + .26, Math.min(X - .26, -X + i * BAY));
  bar(b, yard, u - .24, u + .24, .15, AISLE - .1, 0, .22, jitter(b, BRICK, .08));
  bar(b, rear, u - .26, u + .26, .15, EAVE - .35, 0, .2, jitter(b, BRICK, .08));
  if (i % 4 === 2) { downpipe(b, clere, u, JOIN + .1, EAVE - .1, 0x8d8f8a); downpipe(b, rear, u, .2, EAVE - .1, 0x8d8f8a, .2); }
}
cornice(b, rear, -X, X, EAVE - .35, { h: .3, out: .2, hex: EDGE, lap: 0, block: .56, blockH: .12 });
cornice(b, clere, -X, X, EAVE - .22, { h: .2, out: .14, hex: EDGE, lap: 0 });
for (const [y, d] of [[.62, .05], [AISLE - .24, .12]]) for (let i = 0; i < N; i++) {
  const u = centres[i], open = y < 1 && i % 3 === 1, parts = open ? [[u - BAY / 2, u - .78], [u + .78, u + BAY / 2]] : [[u - BAY / 2, u + BAY / 2]];
  for (const [a, c] of parts) bar(b, yard, a, c, y, y + .1, 0, d, EDGE);
}

// ---- gable ends: three sunk panels between piers with corbelled heads, double raking mouldings, kneelers ----
for (const [side, s] of [['right', -1], ['left', 1]]) {
  const main = wallFrame(side, X, 0, cx), line = [[-half, EAVE], [0, RIDGE], [half, EAVE]], tops = [4.35, 4.85, 4.35], panelW = (2 * half - .5 * 4) / 3;
  const holes = [-1, 0, 1].map(k => [k * (panelW + .5) - panelW / 2, k * (panelW + .5) + panelW / 2, .15, tops[k + 1]]);
  courses(b, main, -half, half, .15, RIDGE, { ...brick, run: 1.7, top: line, holes: [...holes, [-.5, .5, 6.45, 7]] });
  holes.forEach(([a, c, y0, y1], k) => {
    courses(b, main, a, c, y0, y1, { ...brick, run: 1.7, d: -.13 });
    for (const [h, d] of [[.16, -.04], [.08, 0]]) bar(b, main, a, c, y1 - h, y1 - h + .08, -.13, d, shade(BRICK, .78));
    for (const [u, dir] of [[a, 1], [c, -1]]) { const q = [main(u, y0, 0), main(u, y0, -.13), main(u, y1, -.13), main(u, y1, 0)]; b.pushQuad(0, ...(dir > 0 ? q : q.reverse()), shade(BRICK, .7)); }
    if (k) drawOpening(b, main, { u: (a + c) / 2 - .2, y: .35, w: .55, h: .32, cols: 3, rows: 1, frame: 0x55514a, wallHex: BRICK, d: -.12, depth: .02, lit: 0 });
  });
  drawOpening(b, main, { ...vent, u: 0, y: 6.45, w: 1, h: .55, wallHex: BRICK, cols: 3, rows: 2, frame: 0x4a4640, lit: 0 });
  raking(b, main, line, EDGE, { layers: [[-.04, .3, .2], [-.2, -.04, .12], [-.52, -.4, .07]], back: -.4 });
  for (const k of [-1, 1]) for (const [y, w, d] of [[EAVE - .55, .32, .1], [EAVE - .35, .42, .17], [EAVE - .15, .56, .24]]) bar(b, main, Math.min(k * half, k * (half - w)) - (k > 0 ? 0 : .12), Math.max(k * half, k * (half - w)) + (k > 0 ? .12 : 0), y, y + .2, -.4, d, jitter(b, EDGE, .06));
  // End wall of the aisle under its own sloping coping, a pier at the outer corner.
  const u = z => s * z, f = wallFrame(side, X), a = Math.min(u(MID), u(FRONT)), c = Math.max(u(MID), u(FRONT)), slope = s > 0 ? [[a, JOIN], [c, AISLE]] : [[a, AISLE], [c, JOIN]];
  courses(b, f, a, c, .15, JOIN, { ...brick, run: 1.8, top: slope });
  raking(b, f, slope, EDGE, { layers: [[-.02, .3, .18], [-.16, -.02, .1]], back: -.4 });
  const o = u(FRONT), i = o - s * .7; bar(b, f, Math.min(o, i), Math.max(o, i), .15, AISLE - .1, 0, .2, jitter(b, BRICK, .06));
  bar(b, f, Math.min(o, i) - (s < 0 ? .25 : 0), Math.max(o, i) + (s > 0 ? .25 : 0), AISLE - .1, AISLE + .28, -.4, .26, EDGE);
}

// ---- roofs: weathered corrugated cement on the shed, white sheet on the aisle ----
gableRoof(b, (l, y, s) => [l, y, cx + s], -X + .3, X - .3, half + .35, { eave: EAVE - .03, ridge: RIDGE + .1, hex: 0x7b7a72, ribs: 1.05, rib: .05, thick: .08, amount: .13, cap: .15 });
plate(b, [-X + .3, AISLE + .05, FRONT + .55], [X - .3, AISLE + .05, FRONT + .55], [X - .3, JOIN + .14, MID], [-X + .3, JOIN + .14, MID], { hex: 0xd9dcda, ribs: 1.4, rib: .05, thick: .08, amount: .03 });
for (let i = 0; i < 6; i++) {
  const x = -25 + i * 10;
  addBox(b, x - .4, x + .4, RIDGE - .15, RIDGE + .55, cx - .35, cx + .35, 0x4b4742); addBox(b, x - .52, x + .52, RIDGE + .55, RIDGE + .64, cx - .47, cx + .47, 0x5d5953);
  for (const k of [0, 1, 2]) panel(b, wallFrame('front', cx + .35), x - .34, x + .34, RIDGE + .08 + k * .15, RIDGE + .15 + k * .15, .012, 0x26231f);
}

// ---- foot of the walls, loading kerbs, grass along the yard side ----
addBox(b, -X - .1, X + .1, -3.2, .15, BACK - .1, FRONT + .1, 0x8a8479);
centres.forEach((u, i) => { if (i % 3 === 1) { addBox(b, u - 1.1, u + 1.1, -1.5, .17, FRONT, FRONT + 1, 0xa5a198); bar(b, yard, u - .95, u + .95, 2.6, 2.74, 0, .12, 0x9a958a); } else if (i % 2) shrub(b, u + 1, FRONT + .6, .38, 0, 0x7d8449, 200 + i); });
for (const i of [4, 10, 16]) { const p = yard(centres[i] - 1.15, 2.75, .3); addBox(b, p[0] - .14, p[0] + .14, p[1], p[1] + .16, p[2] - .3, p[2] + .1, 0xf0e2bd, 2, { bottom: true }); }

await publish(b, {
  id: 'jeongeup-sintaein-mill-store', town: 'jeongeup', record: '79-0001750000000-35', name: '정읍 신태인 구 도정공장 창고', en: 'Former Rice Mill Store at Sintaein, Jeongeup',
  ...placeOn([35.68894, 126.88612], [[43.7, -2.4], [-15.9, 29.4]], 7.75),
  footprint: [[-34, -8], [34, -8], [34, 7.9], [-34, 7.9]],
  coll: [[-X, X, BACK, FRONT, EAVE]],
  documented: 'Red brick rice store of 1924 with 625 m2, today a community culture centre. The 67.6 m of the mapped outline by 9.25 m give the official area for the high shed, the lean-to is extra.',
  estimated: 'heights, bay count, which bays have doors, the south wall, the lean-to on the north side towards the yard.',
});
