// Former Honam Bank, Mokpo (1929): two storeys of dark red brick on a street corner, giant pilasters with granite caps between
// deeply stepped window bays, a brick drum over the middle of the front, a brick porch and a granite side portal.
import { addBox, bar, jitter, panel, shade, steps, stoneBase, wallFrame } from '../../../lib/honam-kit.mjs';
import { courses, cornice, plinth, wall } from './parts-walls.mjs';
import { drawOpening } from './parts-openings.mjs';
import { hipped } from './parts-roofs.mjs';
import { cone, downpipe, globe, palm, planter, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(29), BRICK = 0x7c4a3c, GRANITE = 0xb9b1a2, FRAME = 0x3c4246, X = 9.2, Z = 7.05, FLOOR = .8, CAP = 8.9, TOP = 10.5, BAY = 1.9, BACK = -11;
const brick = { hex: BRICK, row: .43, run: 2.4 };
const front = wallFrame('front', Z), left = wallFrame('left', X), right = wallFrame('right', X), rear = wallFrame('back', Z);
const lower = { y: 1.3, w: 1.3, h: 3.05, rows: 4, frame: FRAME, grille: 9, sill: { h: .12, hex: GRANITE } }, upper = { y: 6.2, w: 1.3, h: 2.4, rows: 1, meet: .3, frame: FRAME, lit: .4, sill: { h: .14, hex: BRICK } };

// One side with giant bays at the centres U: pilasters in the wall plane, two steps back to the windows, frieze above.
function giantOrder(f, half, U, ground = () => [lower]) {
  const edges = [-half, ...U.flatMap(u => [u - BAY / 2, u + BAY / 2]), half];
  for (let i = 0; i < edges.length; i += 2) {
    courses(b, f, edges[i], edges[i + 1], FLOOR, CAP, brick);
    bar(b, f, edges[i] - .04, edges[i + 1] + .04, CAP - .24, CAP, 0, .07, jitter(b, GRANITE, .05));
  }
  for (const u of U) {
    const at = (v, y, d) => f(u + v, y, d);
    for (const s of [-1, 1]) for (const [w, d0, d1] of [[BAY / 2, 0, -.13], [BAY / 2 - .16, -.13, -.26]]) {
      const e = w - .16, q = [at(s * w, FLOOR, d0), at(s * w, FLOOR, d1), at(s * w, CAP, d1), at(s * w, CAP, d0)];
      b.pushQuad(0, ...(s < 0 ? q : q.reverse()), shade(BRICK, .7));
      if (d1 > -.2) panel(b, at, Math.min(s * w, s * e), Math.max(s * w, s * e), FLOOR, CAP, d1, shade(BRICK, .92));
    }
    wall(b, f, u - BAY / 2 + .16, u + BAY / 2 - .16, FLOOR, CAP, [...ground(u), upper].map(o => ({ u, ...o })), { ...brick, run: 1, d: -.26 });
    b.pushQuad(0, at(-BAY / 2, CAP, -.26), at(BAY / 2, CAP, -.26), at(BAY / 2, CAP, 0), at(-BAY / 2, CAP, 0), shade(BRICK, .6));
    // Raised brick panel between the storeys, with a small lamp bracket above it.
    bar(b, f, u - .5, u + .5, 4.75, 5.75, -.26, -.2, shade(BRICK, 1.08));
    panel(b, f, u - .07, u + .07, 9.55, 9.69, .012, 0x2e2523);
  }
  courses(b, f, -half, half, CAP, TOP, brick);
  cornice(b, f, -half, half, 10.05, { h: .1, out: .06, hex: shade(BRICK, .9) });
  cornice(b, f, -half, half, TOP, { h: .12, out: .2, hex: 0x4d4a48 });
}
const portalBay = u => (u ? [lower] : []);
giantOrder(front, X, [-6.5, -3.25, 0, 3.25, 6.5], portalBay);
giantOrder(left, Z, [-4.3, 0, 4.3], portalBay);
giantOrder(right, Z, [-4.3, 0, 4.3]);
courses(b, rear, -X, X, FLOOR, TOP, brick);
cornice(b, rear, -X, X, TOP, { h: .12, out: .2, hex: 0x4d4a48 });
plinth(b, -X, X, -Z, Z, FLOOR, GRANITE);
hipped(b, -X, X, -Z, Z, TOP - .05, TOP + .7, 3.6, { hex: 0x5c5f60, ribs: 1.4 });

// Brick drum over the middle of the front, its top a flat arc.
{
  const n = 10, W = 1.95, arc = Array.from({ length: n + 1 }, (_, i) => { const t = -1 + 2 * i / n; return [t * W, TOP + .55 + .72 * Math.sqrt(1 - .8 * t * t)]; });
  courses(b, wallFrame('front', Z - .5), -W, W, TOP, TOP + 1.3, { ...brick, run: 1, top: arc });
  courses(b, wallFrame('back', 2.1 - Z), -W, W, TOP, TOP + 1.3, { ...brick, run: 2, top: arc });
  arc.slice(1).forEach(([x, y], i) => b.pushQuad(0, [arc[i][0], arc[i][1], Z - .5], [x, y, Z - .5], [x, y, Z - 2.1], [arc[i][0], arc[i][1], Z - 2.1], jitter(b, BRICK, .08)));
  for (const s of [-1, 1]) addBox(b, s * W - .02, s * W + .02, TOP, arc[0][1], Z - 2.1, Z - .5, shade(BRICK, .85));
}

// Porch: a brick block with granite foot and lintel, two globe lamps and a flight of granite steps.
{
  const D = Z + 1.05, f = wallFrame('front', D), W = 2.2, door = { u: 0, y: FLOOR, w: 1.95, h: 3.1 };
  stoneBase(b, -W - .06, W + .06, -3, FLOOR + .25, Z - .1, D + .06, { hex: GRANITE, course: .5, cap: .12 });
  courses(b, f, -W, W, FLOOR + .25, 4.5, { ...brick, run: 1.2, holes: [[-door.w / 2, door.w / 2, FLOOR, FLOOR + door.h]] });
  for (const [side, s] of [['right', 1], ['left', -1]]) courses(b, wallFrame(side, W, 0, 0), s > 0 ? -D : Z, s > 0 ? -Z : D, FLOOR + .25, 4.5, { ...brick, run: 1.2 });
  drawOpening(b, f, { ...door, kind: 'door', glass: .75, hex: FRAME, depth: .5, wallHex: BRICK, lit: 1 });
  addBox(b, -W - .12, W + .12, 4.5, 5.1, Z, D + .14, GRANITE); addBox(b, -W - .24, W + .24, 5.1, 5.28, Z, D + .26, shade(GRANITE, 1.1));
  panel(b, f, -1.9, 1.9, 4.6, 5, .15, 0x4a4038);
  for (const s of [-1, 1]) globe(b, s * 1.6, 4.1, D + .25);
  steps(b, { u: 0, w: 3.3, edge: D + .06, y0: 0, y1: FLOOR, n: 4, tread: .3, hex: GRANITE });
}

// Granite portal of the side street: three mouldings stepping back to a rolled shutter.
{
  const f = left, w = 1.15, h = 3.2;
  for (const [k, out] of [[0, .12], [1, .2], [2, .3]]) {
    const a = w + k * .28, c = a + .3, y = FLOOR + h + k * .28, hex = shade(GRANITE, 1.02 + k * .05);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bar(b, f, s < 0 ? -c : a, s < 0 ? -a : c, FLOOR - .4 + (y - FLOOR + .4) * i / 4, FLOOR - .4 + (y - FLOOR + .4) * (i + 1) / 4 - .01, -.26, out, jitter(b, hex, .05));
    for (let i = -1; i < 2; i++) bar(b, f, i * c * 2 / 3 - c / 3, i * c * 2 / 3 + c / 3 - .01, y, y + .3, -.26, out, jitter(b, hex, .05));
  }
  panel(b, f, -w, w, FLOOR, FLOOR + h, -.2, 0x9a9c9c);
  for (let y = FLOOR + .16; y < FLOOR + h; y += .2) panel(b, f, -w, w, y, y + .03, -.19, 0x777b7c);
  for (const [out, y] of [[.95, .4], [.6, .8]]) bar(b, f, -1.7, 1.7, -3, y, 0, out, shade(GRANITE, .95));
}

// Lower rear wing on the side street, as the mapped outline has it.
{
  const x1 = 1.5, H = 8.3, side = { ...upper, y: 5.6, h: 1.4, w: .9 };
  wall(b, left, BACK, -Z, FLOOR, H, [{ ...side, u: -8.9 }, { ...lower, u: -8.9, h: 2 }], brick);
  wall(b, wallFrame('back', -BACK), -x1, X, FLOOR, H, [-.2, 3, 6.2].flatMap(u => [{ ...side, u }, { ...lower, u, w: 1, h: 1.8 }]), { ...brick, run: 3 });
  courses(b, wallFrame('right', x1), Z, -BACK, FLOOR, H, brick);
  addBox(b, -X - .1, x1 + .1, H, H + .14, BACK - .1, -Z, 0x5c5f60); plinth(b, -X, x1, BACK, -Z, FLOOR, GRANITE);
}
for (const [f, u] of [[left, -6.9], [left, 6.75], [right, 6.75]]) downpipe(b, f, u, .3, TOP - .1, 0x9a9890);

// Planted strip behind a low granite kerb along both streets.
for (const s of [-1, 1]) planter(b, s < 0 ? -X - .1 : 2.6, s < 0 ? -2.6 : X + .1, Z + .1, Z + 1.75, .55, GRANITE);
planter(b, -X - 1.3, -X - .1, 2.4, Z + 1.75, .55, GRANITE);
palm(b, -5.1, Z + .95, 3.1, .5);
for (const [x, h] of [[-7.6, 1.9], [4, 1.9], [6.1, 2.2], [8.1, 2.4]]) cone(b, x, Z + .95, .55, h, .45);
for (const x of [-8.7, -6.4, -3.6, 3.2, 5.1, 7.1]) shrub(b, x, Z + 1, .45, .45, 0x4c5f3c, Math.round(x * 7 + 80));

await publish(b, {
  id: 'mokpo-honam-bank', town: 'mokpo', record: '79-0000290000000-36', name: '구 호남은행 목포지점', en: 'Former Honam Bank Mokpo Branch',
  ...placeOn([34.78879, 126.38613], [[-11.3, .6], [2.1, 13.3]], Z + .05),
  footprint: [[-9.3, -10.6], [1.3, -10.6], [1.3, -6.9], [9.3, -6.9], [9.3, 7.3], [-9.6, 7.3]],
  coll: [[-X, X, -Z, Z, TOP], [-X, 1.5, BACK, -Z, 8.3], [-2.3, 2.3, Z, Z + 1.1, 5]],
  documented: 'Brick bank of 1929 on two floors with 516 m2, five giant bays to the front and three to the side street, raised panels, granite caps, corner site.',
  estimated: 'all heights, the lower rear wing, planting. Company signs on the photographs are left out.',
});
