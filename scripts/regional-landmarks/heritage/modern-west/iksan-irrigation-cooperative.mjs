// Office and store of the former Ikok Irrigation Cooperative, Iksan (1930): red brick on two floors under a copper mansard,
// paired tall sashes, petal-edged cast stone round the middle windows, a one-storey front range with a white dentil cornice.
import { addBox, bar, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { cornice, courses, plinth, raking, wall } from './parts-walls.mjs';
import { pair, row } from './parts-openings.mjs';
import { gableRoof, plate } from './parts-roofs.mjs';
import { cone, downpipe, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(30), BRICK = 0x9a4a3c, CAST = 0xd6cfbf, COPPER = 0x8f9670, FRAME = 0x8fa3ae, X = 7.55, Z0 = -5, Z1 = 2.2, FLOOR = .5, TOP = 7.6;
const brick = { hex: BRICK, row: .42, run: 2.2, amount: .06 };
const front = wallFrame('front', Z1), south = wallFrame('right', X), north = wallFrame('left', X), rear = wallFrame('back', -Z0);
const sash = { cols: 1, rows: 4, meet: .34, frame: FRAME, depth: .22, lit: .3 }, low = { y: 1.15, h: 2.35, ...sash }, high = { y: 4.75, h: 2.05, ...sash };
const twin = (u, o, w = .92) => pair(u, w, .22, o);

// ---- main block ----
const bays = [-6, -3, 0, 3, 6], ends = [-.95, 1.4, 3.7];
wall(b, front, -X, X, FLOOR, TOP, [...bays.flatMap(u => twin(u, high)), ...twin(6, low)], brick);
wall(b, south, -Z1, -Z0, FLOOR, TOP, [...ends.flatMap(u => twin(u, high, .7)), ...ends.slice(0, 2).flatMap(u => twin(u, low, .7)), { u: 3.62, y: FLOOR + .15, w: 1, h: 2.5, kind: 'door', leaves: 1, glass: .3, hex: 0x8fa9b8 }], brick);
wall(b, north, Z0, Z1, FLOOR, TOP, [-3.4, -.9].flatMap(u => [...twin(u, high), ...twin(u, low)]), brick);
// The rear has windows only on its southern half and a blue service door at the far end.
wall(b, rear, -X, X, FLOOR, TOP, [...[-5.6, -2.7, .2].flatMap(u => twin(u, high)), ...[-2.7, .2].flatMap(u => twin(u, low)), { u: 6.3, y: FLOOR + .1, w: 1.05, h: 2.15, kind: 'door', leaves: 1, hex: 0x86a9bf }, { u: 4.4, y: 1.7, w: .95, h: .9, cols: 2, rows: 1, frame: 0xb9b39a, depth: .1 }], brick);
for (const s of [-1, 1]) bar(b, rear, 6.3 + s * .66 - .13, 6.3 + s * .66 + .13, FLOOR, 2.95, 0, .05, 0xe0dfda);
bar(b, rear, 5.51, 7.09, 2.75, 3, 0, .06, 0xe0dfda);
plinth(b, -X, X, Z0, Z1, FLOOR, 0x9f988b);
for (const [f, a, c] of [[front, -X, X], [rear, -X, X], [south, -Z1, -Z0], [north, Z0, Z1]]) {
  cornice(b, f, a, c, TOP - .42, { h: .14, out: .07, hex: shade(BRICK, .95) }); cornice(b, f, a, c, TOP - .16, { h: .16, out: .16, hex: shade(BRICK, .88) });
  // Raised corner strips and the basket-work panel between the floors.
  for (const u of [a + .22, c - .22]) bar(b, f, u - .22, u + .22, FLOOR, TOP - .42, 0, .05, jitter(b, BRICK, .05));
}
for (const [f, u] of [[front, 6],  [rear, -2.7], [rear, .2]]) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) panel(b, f, u - 1 + i * .34 + (j % 2) * .09, u - .82 + i * .34 + (j % 2) * .09, 3.85 + j * .2, 3.95 + j * .2, .015, shade(BRICK, .72));

// Cast stone frames with a petal edge round the three middle windows of the upper floor.
for (const u of [-3, 0, 3]) {
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const a = u + s * 1.06, c = u + s * (i % 2 ? 1.3 : 1.42), y = 4.55 + i * .41;
    bar(b, front, Math.min(a, c), Math.max(a, c), y, y + .39, 0, i % 2 ? .06 : .12, jitter(b, CAST, .05));
  }
  bar(b, front, u - .11, u + .11, 4.7, 6.8, -.2, .05, CAST); bar(b, front, u - 1.42, u + 1.42, 6.82, 7.05, 0, .12, CAST);
}

// ---- mansard: ribbed copper slope, louvred dormer bands, small triangular vents, flat top ----
{
  const h = 1.5, k = .75, e = .3, T = [X - k, Z0 + k, Z1 - k], y = TOP, skin = { hex: COPPER, ribs: .42, rib: .06, thick: .08, amount: .16, edge: 0x5f7a70 };
  const slope = (f, a, c, inset) => plate(b, f(a - e, y, e), f(c + e, y, e), f(c - inset, y + h, -k), f(a + inset, y + h, -k), skin);
  for (const [f, a, c, mid, w, vents] of [[front, -X, X, 0, 2.6, [-5.6, 5.6]], [rear, -X, X, 0, 2.6, [-5.6, 5.6]], [south, -Z1, -Z0, 1.4, 1.5, []], [north, Z0, Z1, -1.4, 1.5, []]]) {
    slope(f, a, c, k);
    bar(b, f, a - e, c + e, y - .1, y + .06, 0, e + .04, 0x6f8a80);
    bar(b, f, mid - w, mid + w, y + .42, y + 1.28, -.62, .06, 0x74867a);
    const n = Math.round(w / .85) * 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const u = mid - w + (i + .08) * 2 * w / n; b.pushQuad(0, f(u, y + .5 + j * .18, .1), f(u + 1.68 * w / n, y + .5 + j * .18, .1), f(u + 1.68 * w / n, y + .64 + j * .18, .065), f(u, y + .64 + j * .18, .065), 0x4d4a42); }
    for (const u of vents) { const P = [f(u - .62, y + .32, .12), f(u + .62, y + .32, .12), f(u, y + 1.05, .12)], R = f(u, y + 1.05, -.6); b.pushTri(0, ...P, 0x4d4a42); for (const [p, q] of [[P[1], P[2]], [P[2], P[0]]]) b.pushTri(0, p, R, q, 0x7c9084); for (const [p, q] of [[P[0], P[1]], [P[1], P[2]], [P[2], P[0]]]) b.pushQuad(0, p, q, q.map((v, i) => v * .86 + (P[0][i] + P[1][i] + P[2][i]) / 3 * .14 + (i === 2 && f === front ? .02 : 0)), p.map((v, i) => v * .86 + (P[0][i] + P[1][i] + P[2][i]) / 3 * .14 + (i === 2 && f === front ? .02 : 0)), 0x8fa396); }
  }
  flat(b, rect(-T[0], T[0], T[1], T[2]), y + h, 0x6b6f69);
  for (const [f, a, c] of [[front, -T[0], T[0]], [rear, -T[0], T[0]], [south, -T[2], -T[1]], [north, T[1], T[2]]]) bar(b, f, a, c, y + h - .06, y + h + .1, -k - .1, -k + .1, 0x6f8a80);
}

// ---- one-storey front range with the entrance ----
{
  const x0 = -X, x1 = 4.35, D = 4.55, D2 = 5.3, xs = -4.5, H = 3.75, f = wallFrame('front', D), f2 = wallFrame('front', D2), one = { y: 1.35, w: .95, h: 1.75, ...sash, rows: 3, sill: { h: .12, hex: shade(BRICK, .8), out: .09 }, lintel: { h: .2, hex: shade(BRICK, .85), out: .03 } };
  wall(b, f, xs, x1, FLOOR, H, [{ u: -3.2, ...one }, { u: 2.35, ...one }, { u: -.45, y: FLOOR + .1, w: 1.35, h: 2.5, kind: 'door', glass: .45, hex: 0x6a4a3a, lit: 1 }], brick);
  wall(b, f2, x0, xs, FLOOR, H, row([-6.05], one), brick);
  wall(b, wallFrame('left', X), Z1, D2, FLOOR, H, row([3.75], one), brick);
  courses(b, wallFrame('right', x1), -D, -Z1, FLOOR, H, brick); courses(b, wallFrame('right', xs), -D2, -D, FLOOR, H, brick);
  for (const [g, a, c] of [[f, xs, x1], [f2, x0, xs], [wallFrame('left', X), Z1, D2], [wallFrame('right', x1), -D, -Z1]]) { cornice(b, g, a, c, H, { h: .34, out: .14, hex: CAST, block: .3, blockH: .12, lap: .06 }); cornice(b, g, a, c, H - .3, { h: .08, out: .05, hex: shade(BRICK, .85), lap: 0 }); }
  flat(b, rect(x0, x1, Z1, D), H + .3, 0x77766f); flat(b, rect(x0, xs, D, D2), H + .3, 0x77766f);
  plinth(b, xs, x1, Z1, D, FLOOR, 0x9f988b); plinth(b, x0, xs, D, D2, FLOOR, 0x9f988b);
  // Entrance: cast stone jambs and a thin concrete canopy.
  for (const s of [-1, 1]) bar(b, f, -.45 + s * .86 - .18, -.45 + s * .86 + .18, FLOOR, 3.2, 0, .16, CAST);
  addBox(b, -2.3, 1.4, 3.2, 3.48, D, D + 1.15, 0xdedad0, 0, { bottom: true }); addBox(b, -2.4, 1.5, 3.42, 3.56, D, D + 1.25, 0xe6e2d8);
  steps(b, { u: -.45, w: 2.2, edge: D + .1, y0: 0, y1: FLOOR + .06, n: 2, tread: .35, hex: 0x9f988b });
}
addBox(b, X, X + .85, 3.4, 3.55, -4.45, -2.8, 0xb9b5aa, 0, { bottom: true });
steps(b, { u: -3.62, w: 1.5, edge: X + .08, y0: 0, y1: FLOOR + .1, n: 2, tread: .32, dir: 'x+', hex: 0x9f988b });
for (const [f, U] of [[front, [4.5]], [south, [2.55]], [rear, [-4.15, 1.75]], [north, [.8]]]) for (const u of U) downpipe(b, f, u, .2, TOP - .3, 0x7d8a72);

// ---- brick store north of the office, 59.5 m2 ----
{
  const cx = -14.6, x0 = cx - 2.7, x1 = cx + 2.7, z0 = -8, z1 = 3, H = 2.9, R = 4.3, gable = [[-2.7, H], [0, R], [2.7, H]], store = { ...brick, hex: 0x8d4b3d, run: 2.8 };
  wall(b, wallFrame('right', x1), -z1, -z0, .2, H, [...row([-1.6, 5.9], { y: 1.2, w: 1, h: 1.2, cols: 2, rows: 2, frame: 0xb9b39a }), { u: 2.2, y: .2, w: 1.9, h: 2.2, kind: 'door', hex: 0xa59f7c }], store);
  wall(b, wallFrame('left', -x0), z0, z1, .2, H, row([-5.6, -2.5, .6], { y: 1.4, w: .9, h: .9, cols: 2, rows: 1, frame: 0xb9b39a }), store);
  for (const f of [wallFrame('front', z1, cx), wallFrame('back', -z0, cx)]) { wall(b, f, -2.7, 2.7, .2, R, [{ u: 0, y: 2.9, w: .7, h: .5, cols: 1, rows: 3, frame: 0x57524a, lit: 0 }], { ...store, top: gable }); raking(b, f, gable, 0x7e5140, { layers: [[-.16, .1, .12]], back: 0 }); }
  gableRoof(b, (l, y, s) => [cx + s, y, l], z0 - .2, z1 + .2, 3.05, { eave: H - .08, ridge: R + .14, hex: 0x5c6367, ribs: .9, thick: .12 });
  plinth(b, x0, x1, z0, z1, .2, 0x948d80);
}
// Two tall conifers and rough shrubs before the front, as in 2004.
for (const [x, z, h] of [[-10.6, 7.8, 9], [-9.9, -8.2, 8]]) { addBox(b, x - .2, x + .2, -1, 1.4, z - .2, z + .2, 0x5a4636); [[2.1, .1, .5], [1.6, .32, .74], [1.05, .55, 1]].forEach(([r, p, q]) => cone(b, x, z, r, h * (q - p), h * p + .5, 0x3c5236)); }
for (const x of [-6.8, -5.2, -3.2, 2.2, 3.7, 5.4, 6.8]) shrub(b, x, x > 4.5 ? 3 : x < -4.5 ? 6 : 5.3, .5, 0, 0x5c6f3c, Math.round(x * 11 + 99));

await publish(b, {
  id: 'iksan-irrigation-cooperative', town: 'iksan', record: '79-0001810000000-35', name: '익산 구 익옥수리조합 사무소와 창고', en: 'Former Ikok Irrigation Cooperative Office and Store, Iksan',
  ...placeOn([35.93516, 126.94669], [[-2.7, -6.1], [-9.8, 8.8]], 5.45),
  footprint: [[-17.6, -8.3], [8.4, -8.3], [8.4, 5.7], [-17.6, 5.7]],
  coll: [[-X, X, Z0, Z1, 9], [-X, 4.35, Z1, 4.6, 3.8], [-X, -4.5, 4.6, 5.3, 3.8], [-17.3, -11.9, -8, 3, 3]],
  documented: 'Office of 1930 on two floors with 237 m2 and a one-storey store of 60 m2, red brick, cast stone petals round the entrance side windows, mansard roof.',
  estimated: 'heights, the front to the west (the access lane, light on the photographs), the exact place of the store, which the map does not show.',
});
