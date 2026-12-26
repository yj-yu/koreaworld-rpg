// Former Naju Police Station (1910): two storeys of red painted brick with white lintels, sills and band, a white pylon of three
// fins over the entrance, a porch on two heavy piers, and a long lower wing to the rear.
import { addBox, addTri, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { addTaperedBox } from '../../../lib/heritage-park-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { cornice, courses, raking, wall } from './parts-walls.mjs';
import { drawOpening, row } from './parts-openings.mjs';
import { gableRoof, plate } from './parts-roofs.mjs';
import { bollard, cushionPine, downpipe, plaque, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(10), BRICK = 0x842f2b, WHITE = 0xe6e4dc, GREY = 0x9da3a8, FRAME = 0x4c5357, X = 8.15, Z = 3.25, PLINTH = 1, EAVE = 8.4, RIDGE = 9.95, C = .9;
const brick = { hex: BRICK, row: .43, run: 2.2, amount: .05 }, white = h => ({ h, hex: WHITE, lap: .14, out: .08 });
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
const low = { y: PLINTH, w: 1.4, h: 2.25, cols: 2, rows: 2, frame: FRAME, lit: .35, lintel: white(.22) }, high = { y: 4.6, w: 1.4, h: 1.15, cols: 2, rows: 1, frame: FRAME, lit: .35, lintel: white(.22), sill: white(.24) };
const gable = [[-Z, EAVE], [0, RIDGE], [Z, EAVE]];

// Grey rendered foot, brick, white band below the parapet. top: a gable line.
function face(f, a, c, openings, { top = null, head = EAVE, opt = brick } = {}) {
  courses(b, f, a, c, -.3, PLINTH, { hex: GREY, row: 1.3, run: 4, amount: .03, bond: 0, d: .06, holes: openings.filter(o => o.y < PLINTH).map(o => [o.u - o.w / 2, o.u + o.w / 2, o.y, PLINTH]) });
  bar(b, f, a, c, PLINTH - .05, PLINTH, 0, .1, shade(GREY, 1.1));
  wall(b, f, a, c, PLINTH, top ? RIDGE : head, openings, { ...opt, top });
}
const fronts = [-7, -4.65, -2.3, 4.4, 6.85];
face(front, -X, X, [...fronts.flatMap(u => [{ u, ...low }, { u, ...high }]), { u: C, y: .16, w: 1.9, h: 2.75, kind: 'door', glass: .8, hex: 0x3c4144, lit: 1, depth: .3 }]);
face(rear, -X, -1.2, row([-6.2, -3.4], low).concat(row([-6.2, -3.4], high)));
face(rear, -1.2, X, row([1.2, 3.6, 6], low).concat(row([1.2, 3.6, 6], high)));
face(left, -Z, Z, row([-1.6, 1.6], low).concat(row([-1.6, 1.6], { ...high, w: 1.2 })), { top: gable });
face(right, -Z, Z, row([-1.7, 1.1], low), { top: gable });
for (const [f, a, c, lap] of [[front, -X, X, 0], [rear, -X, X, 0], [left, -Z, Z, .08], [right, -Z, Z, .08]]) bar(b, f, a - lap, c + lap, 6.3, 6.85, 0, .08, WHITE);
for (const f of [front, rear]) cornice(b, f, -X, X, EAVE - .08, { h: .2, out: .16, hex: 0xd6d3c8 });
gableRoof(b, (l, y, s) => [l, y, s], -X, X, Z + .1, { eave: EAVE + .1, ridge: RIDGE + .12, hex: 0x6a6f6c, ribs: .75, thick: 0 });
for (const f of [left, right]) raking(b, f, gable, 0x8d8a70, { layers: [[-.06, .24, .12], [-.2, -.06, .06]], back: -.35 });
for (const u of [-3.45, 5.65]) downpipe(b, front, u, .2, 8.1, 0x6e5a55);
downpipe(b, right, 2.9, .2, 8.1, 0x6e5a55); downpipe(b, left, -2.9, .2, 8.1, 0x6e5a55);

// ---- white pylon: three fins, the middle one taller, narrow lights between them ----
{
  const at = (u, y, d) => front(C + u, y, d), W = 2.15;
  wall(b, at, -W, W, 4.4, 8.65, row([-.78, .78], { y: 4.75, w: .55, h: .6, cols: 1, rows: 1, frame: FRAME, depth: .14, lit: 1 }), { hex: WHITE, row: 2.2, run: 6, amount: .015, bond: 0, d: .24 });
  addBox(b, C - W, C + W, 8.65, 8.72, Z - .5, Z + .26, WHITE);
  for (const s of [-1, 1]) addBox(b, C + s * (W - .02) - .02, C + s * (W - .02) + .02, 4.4, 8.7, Z - .5, Z + .24, shade(WHITE, .94));
  for (const [u, top] of [[-1.62, 9.2], [0, 9.7], [1.62, 9.2]]) {
    addBox(b, C + u - .42, C + u + .42, 4.4, top - .16, Z - .45, Z + .46, WHITE); addBox(b, C + u - .28, C + u + .28, 4.4, top, Z - .45, Z + .56, shade(WHITE, 1.04));
  }
}
// ---- porch: slab with stepped edge on two tapering piers, grey foot and moulded head ----
{
  const D = Z + 3.15;
  for (const s of [-1, 1]) {
    const x = C + s * 2.4, z = D - .1, q = (r0, r1, y0, y1, hex) => addTaperedBox(b, x - r0, x + r0, z - r0, z + r0, x - r1, x + r1, z - r1, z + r1, y0, y1, hex);
    q(.44, .42, -1, 1.05, 0x9aa0a6); q(.4, .33, 1.05, 3.75, WHITE); q(.33, .47, 3.75, 3.98, WHITE); q(.47, .47, 3.98, 4.1, shade(WHITE, .93));
    bar(b, front, x - .3, x + .3, .1, 4.1, 0, .2, WHITE);
  }
  for (const [e, y0, y1, k] of [[0, 4.05, 4.42, .95], [.14, 4.42, 4.58, 1], [.3, 4.58, 4.78, 1.04]]) addBox(b, C - 3.05 - e, C + 3.05 + e, y0, y1, Z, D + .55 + e, shade(WHITE, k), 0, { bottom: true });
  for (const s of [-1, 1]) bar(b, wallFrame('front', D + .55), C + s * 1.55 - 1.3, C + s * 1.55 + 1.3, 4.14, 4.34, 0, .03, WHITE);
  addBox(b, C - 3.1, C + 3.1, -1.5, .16, Z, D + .7, 0xb3ada1); addBox(b, C - .28, C + .28, 3.8, 4.04, Z + 1.4, Z + 1.95, 0xf1e8cf, 2, { bottom: true });
}

// ---- rear wing: lower, the ground floor behind a white cornice with large windows ----
{
  const x0 = 1.2, B = -16.7, H = 6.9, east = right, west = wallFrame('left', -x0), back = wallFrame('back', -B), U = [4.9, 7.3, 9.7, 12.1, 14.6], dull = { hex: 0x7c4038, row: .46, run: 3, amount: .06 };
  const big = { ...low, w: 1.6, h: 2.1 }, narrow = { ...high, y: 4.75, w: .85, h: 1.35 };
  face(east, Z, -B, U.flatMap((u, i) => [{ u, ...big }, { u, ...narrow, ...(i > 1 && { lintel: undefined, sill: undefined }) }]), { head: H, opt: dull });
  face(west, B, -Z, [-14.8, -12, -9.2, -6.2].flatMap(u => [{ u, ...low, h: 1.7 }, { u, ...narrow }]), { head: H, opt: dull });
  face(back, -X, -x0, [{ u: -6.2, ...narrow }, { u: -3, ...narrow }, { u: -4.7, y: .1, w: 1.1, h: 2.2, kind: 'door', leaves: 1, hex: 0xa35a52 }], { head: H, opt: dull });
  cornice(b, east, Z, -B, 3.72, { h: .3, out: .3, hex: 0xd6d3c8, lap: 0 });
  plate(b, [x0 - .25, H - .1, B - .2], [x0 - .25, H - .1, -Z], [X + .25, H + .55, -Z], [X + .25, H + .55, B - .2], { hex: 0x5d6260, ribs: 1.1, thick: .14 });
  courses(b, east, Z, -B, H, H + .5, { ...dull, d: 0 }); addTri(b, back(-X, H - .05, 0), back(-x0, H - .05, 0), back(-X, H + .5, 0), dull.hex);
  // Boiler room and stores in the corner of the two parts, as the rear photograph shows blank painted walls there.
  const y = 2.9, s = { hex: 0x7a2e2b, row: .5, run: 3, amount: .05 };
  wall(b, wallFrame('left', 2.4), -7.9, -Z, -.2, y, [{ u: -5.4, y: .1, w: 1, h: 2, kind: 'door', leaves: 1, hex: 0xb0766e }], s);
  wall(b, wallFrame('back', 7.9), -x0, 2.4, -.2, y, [{ u: .6, y: 2, w: .5, h: .4, cols: 1, rows: 1, frame: 0x2f2b2a, lit: 0 }], s);
  plate(b, [x0, y, -8.15], [-2.65, y, -8.15], [-2.65, y + .75, -Z], [x0, y + .75, -Z], { hex: 0x5d6260, ribs: .9, thick: .12 });
  addTri(b, [-2.4, y, -7.9], [-2.4, y, -Z], [-2.4, y + .7, -Z], s.hex);
  addBox(b, x0 - .04, X + .04, -3.4, 0, B - .04, -Z, 0x8b8f92); addBox(b, -2.44, x0, -3.4, 0, -7.94, -Z, 0x8b8f92);
}
addBox(b, -X - .06, X + .06, -3.4, 0, -Z - .06, Z + .06, 0x8b8f92);

// ---- forecourt: brick paving, granite bollards along the street, a cushion pine between boulders ----
{
  flat(b, rect(-9.4, 10.2, Z + .1, 10.4), .05, 0x9a6d58);
  for (let x = -9.4; x < 10.2; x += 1.96) for (let z = 7.1; z < 10; z += 1.1) panel(b, (u, y) => [u, .058, z + 1.02 - y], x + .04, x + 1.92, .04, 1.02, 0, jitter(b, 0xa27560, .07));
  addBox(b, -9.5, 10.3, -2.5, .04, 10.4, 10.62, 0xb0a898); addBox(b, -9.6, -9.4, -2.5, .04, Z, 10.6, 0xb0a898); addBox(b, 10.2, 10.4, -2.5, .04, Z, 10.6, 0xb0a898);
  for (const x of [-7.6, -2.8, 1.9, 6.7]) bollard(b, x, 12);
  cushionPine(b, -5.6, 7.6, 1.9);
  for (const [x, z, r] of [[-7.6, 8.6, .45], [-6.4, 9.1, .35], [-5.2, 9.2, .42], [-3.9, 8.8, .33]]) shrub(b, x, z, r, -.1, 0x8d877c, Math.round(x * 5 + 90));
  plaque(b, 7.6, 8.8); bar(b, front, C - 1.62, C - 1.3, 1.5, 2.8, 0, .05, 0x3a2c24);
}
drawOpening(b, left, { u: 0, y: 8.75, w: .5, h: .5, cols: 1, rows: 3, frame: 0x3c3836, wallHex: BRICK, lit: 0, depth: .1 });

await publish(b, {
  id: 'naju-police-station', town: 'naju', record: '79-0000340000000-36', name: '구 나주경찰서', en: 'Former Naju Police Station',
  ...placeOn([35.02903, 126.71795], [[-6.6, 13], [9, 8.1]], 3.25),
  footprint: [[-8.4, -3.4], [-2.5, -3.4], [-2.5, -8], [1, -8], [1, -17], [8.4, -17], [8.4, 3.4], [-8.4, 3.4]],
  coll: [[-X, X, -Z, Z, EAVE], [1.2, X, -16.7, -Z, 6.9], [-2.4, 1.2, -7.9, -Z, 3], [-1.95, -1.05, 5.85, 6.75, 4], [2.85, 3.75, 5.85, 6.75, 4]],
  documented: 'Two-storey brick police station of 1910 with 609 m2, openings and entrance painted white, vertical entrance pylon.',
  estimated: 'heights; the plan follows the mapped L, which is smaller than the official floor area; west and rear walls and the forecourt.',
});
