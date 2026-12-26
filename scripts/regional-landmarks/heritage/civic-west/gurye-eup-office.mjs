// Gurye town office (1936, first the county office): a long symmetrical hall of dark red brick with a white boxed eave under grey
// tiles, a porch block with a white pediment and a slatted light in the middle, star windows beside the entrance, old cedars.
import { addBox, addStrut, bar, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { courses, plinth, raking, wall } from '../modern-west/parts-walls.mjs';
import { pair, row } from '../modern-west/parts-openings.mjs';
import { cushionPine, downpipe, plaque, planter, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, gable, hip } from '../modern-east/parts-roofs.mjs';
import { face, nameBoard, slab } from './parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';
import { cedar, rockEdge } from './parts-yard.mjs';

const k = start(36), b = k.b, BRICK = 0x7e3530, WHITE = 0xe6e2d6, X = 14.5, Z = 4.25, FLOOR = .65, TOP = 4.15, W = 4.4, OUT = 2.2, REAR = 1.95, BAND = 1.2;
const brick = { hex: BRICK, row: .48, run: 2.8, amount: .06 };
const win = { y: 1.45, h: 1.8, cols: 1, rows: 1, meet: .5, frame: 0xeceae2, depth: .16, lit: .3 };
const S = sides(-X, X, -Z, Z), F = wallFrame('front', Z + OUT), R = wallFrame('back', Z + REAR);
const TILE = { ...COVER.tile, step: .34, lo: '#4b535c', hi: '#79828c', ridge: '#3c434b', under: '#ddd8ca', edge: '#e2ddcf' };

/** Brick wall with twin sashes at U: base course standing out, white sill board under each pair, soldier course above. */
function run(f, a, c, U) {
  wall(b, f, a, c, BAND, TOP - .3, U.flatMap(u => pair(u, .92, .14, win)), brick);
  courses(b, f, a, c, FLOOR, BAND, { ...brick, hex: shade(BRICK, .92), d: .07 }); bar(b, f, a, c, BAND - .07, BAND, 0, .1, shade(BRICK, .8));
  for (const u of U) {
    bar(b, f, u - 1.12, u + 1.12, win.y - .12, win.y, 0, .11, WHITE);
    for (let i = 0; i < 8; i++) panel(b, f, u - 1.06 + i * .265, u - 1.06 + (i + .92) * .265, win.y + win.h + .01, win.y + win.h + .25, .012, jitter(b, shade(BRICK, .85), .1));
  }
}
/** White boxed eave: frieze board, soffit and fascia. */
function eave(f, a, c, lapA = .62, lapC = .62) { bar(b, f, a, c, TOP - .45, TOP - .08, 0, .1, WHITE); bar(b, f, a - lapA, c + lapC, TOP - .14, TOP + .06, 0, .62, WHITE); }

// ---- the hall: three twin windows each side of the porch ----
const wing = [6.35, 9.45, 12.55];
run(S.front, -X, -W, wing.map(u => -u)); run(S.front, W, X, wing);
run(S.back, -X, -W, wing.map(u => -u)); run(S.back, W, X, wing);
for (const f of [S.left, S.right]) { run(f, -Z, Z, [-2, 2]); eave(f, -Z, Z); }
for (const f of [S.front, S.back]) { eave(f, -X, -W, .62, 0); eave(f, W, X, 0, .62); }
plinth(b, -X, X, -Z, Z, FLOOR, 0x9d978b, { lip: .1 });
const roof = hip(k, { X, Z, top: TOP, pitch: .5, over: .72, cover: TILE });

// ---- porch block with the pediment, and the shallower block behind the hall ----
const pitch = .6, peak = TOP + .17 + pitch * W;
for (const [f, z, back] of [[F, Z + OUT, false], [R, -Z - REAR, true]]) {
  const z0 = back ? z : Z, z1 = back ? -Z : z, open = back ? .75 : 3.05, head = back ? 2.75 : 3.2;
  courses(b, f, -W, W, FLOOR, TOP - .1, { ...brick, holes: [[-open, open, FLOOR, head]] });
  for (const [side, s] of [['right', 1], ['left', -1]]) {
    const g = wallFrame(side, W), a = s > 0 ? -z1 : z0, c = s > 0 ? -z0 : z1, m = (a + c) / 2 + (back ? 0 : s * -.15);
    courses(b, g, a, c, FLOOR, TOP - .1, brick); bar(b, g, a, c, TOP - .3, TOP + .02, 0, .3, WHITE);
    // Star window in a white rim, on both cheeks of the porch.
    if (!back) { const star = (r, q) => Array.from({ length: 10 }, (_, i) => { const t = Math.PI * (.5 + i / 5), l = i % 2 ? r * q : r; return [m + l * Math.cos(t), 2.35 + l * Math.sin(t)]; }); slab(b, g, star(.62, .5), 0, .05, WHITE); face(b, g, star(.46, .48), .06, 0xc9b98f, { bucket: 2 }); }
  }
  plinth(b, -W, W, z0, z1, FLOOR, 0x9d978b, { lip: .1 });
  // Pediment: white field sunk behind a raking cornice, six slots of the slatted light.
  const tri = [[-W, TOP - .1], [W, TOP - .1], [0, peak - .06]];
  face(b, f, tri, 0, WHITE); bar(b, f, -W - .28, W + .28, TOP - .28, TOP - .02, 0, .3, WHITE);
  face(b, f, [[-W + 1.15, TOP + .16], [W - 1.15, TOP + .16], [0, peak - .62]], .012, shade(WHITE, .93));
  if (!back) for (let j = 0; j < 3; j++) for (const s of [-1, 1]) {
    const y = TOP + .42 + j * .38, u = s * .56;
    panel(b, f, u - .45, u + .45, y, y + .22, .03, j === 1 ? 0xc9b98f : 0x33393d, j === 1 ? 2 : 1); bar(b, f, u - .5, u + .5, y - .07, y, 0, .1, WHITE); bar(b, f, u - .5, u + .5, y + .22, y + .28, 0, .08, WHITE);
  }
  raking(b, f, [[-W - .42, TOP - .06], [0, peak + .02], [W + .42, TOP - .06]], WHITE, { layers: [[-.24, .1, .42], [-.4, -.24, .26]] });
  const za = back ? z - .15 : -.6, zc = back ? .6 : z + .15;
  gable(k.at(0, (za + zc) / 2, -Math.PI / 2), { X: (zc - za) / 2, Z: W, top: TOP, pitch, over: .42, end: .1, cover: TILE, board: '#e6e2d6' });
}

// Entrance: a recess with grey stone jambs and glazed sliding doors; the board of the office hangs on the left pier.
{
  const f = F, D = -1, open = 3.05, head = 3.2, STONE = 0xa9a59b;
  for (const s of [-1, 1]) { const q = [f(s * open, FLOOR, 0), f(s * open, FLOOR, D), f(s * open, head, D), f(s * open, head, 0)]; b.pushQuad(0, ...(s < 0 ? q : q.reverse()), shade(BRICK, .8)); bar(b, f, s < 0 ? -open : open - .22, s < 0 ? -open + .22 : open, FLOOR, head, D, .05, STONE); }
  b.pushQuad(0, f(-open, head, D), f(open, head, D), f(open, head, 0), f(-open, head, 0), WHITE);
  panel(b, f, -open, open, FLOOR, head, D, 0x8f9a92, 2);
  for (const y of [FLOOR + .06, 2.72, head - .05]) bar(b, f, -open, open, y - .05, y + .05, D, D + .08, 0xb9bcba);
  for (const u of [-2.8, -1.4, 0, 1.4, 2.8]) bar(b, f, u - .045, u + .045, FLOOR, head, D, D + .09, 0xb9bcba);
  bar(b, f, -open - .1, open + .1, head, head + .5, 0, .16, WHITE); bar(b, f, -open - .16, open + .16, head + .5, head + .58, 0, .24, shade(WHITE, .9));
  nameBoard(b, f, -3.72, 1.55, 3.05, .3, 0xb59a6c, { marks: 6, d: .02, ink: 0x2b241c });
  panel(b, (u, y, d) => [u, head - .02, Z + OUT - .5 - y], -.35, .35, -.2, .2, 0, 0xf0e8d0, 2);
  steps(b, { u: 0, w: 6.3, edge: Z + OUT + .12, y0: 0, y1: FLOOR, n: 4, tread: .36, hex: 0xa8a49a });
  // Yellow guide strip up the steps, brick planters beside them.
  for (let i = 0; i < 4; i++) { const y = FLOOR - (i + 1) * FLOOR / 5 + .012, z = Z + OUT + .12 + i * .36; flat(b, rect(-.18, .18, z, z + .34), y, 0xc9a63f); }
  for (const s of [-1, 1]) { planter(b, s < 0 ? -5.6 : 3.55, s < 0 ? -3.55 : 5.6, Z + OUT + .3, Z + OUT + 1.75, .62, BRICK); shrub(b, s * 4.5, Z + OUT + 1, .72, .58, 0x465f39, 20 + s); }
}
const R0 = wallFrame('back', Z + REAR - .15); panel(b, R0, -.75, .75, FLOOR, 2.75, 0, 0x5c6a6a); bar(b, R0, -.04, .04, FLOOR, 2.75, 0, .05, 0x3d4646);
steps(b, { u: 0, w: 1.7, edge: -Z - REAR - .12, y0: 0, y1: FLOOR, n: 3, tread: .32, dir: 'z-', hex: 0xa8a49a });
for (const [f, U] of [[S.front, [-14.2, -7.9, 7.9, 14.2]], [S.back, [-14.2, 14.2]]]) for (const u of U) downpipe(b, f, u, .2, TOP - .5, 0xd6d2c6);
addStrut(b, [-3, roof.y, 0], [-3, roof.y + 1.9, 0], .03, 0x777b7d);

// ---- front garden: rock edge, old cedars, a pruned pine ----
for (const s of [-1, 1]) {
  addBox(b, s < 0 ? -X : 6, s < 0 ? -6 : X, -1.6, .16, Z + .3, Z + 2.9, 0x5f6b3f);
  rockEdge(b, [[s * 6.1, Z + 2.95], [s * (X - .2), Z + 2.95]], { h: .5, size: .95, seed: 11 + s });
  for (const u of [7.4, 9.9, 13.6]) shrub(b, s * u, Z + 1.1, .5, .14, 0x4e6539, Math.round(u * 3 + s));
}
cushionPine(b, -11.4, Z + 1.9, 1.9, .1);
cedar(b, -9.2, Z + 5.2, 11.5, { seed: 2 }); cedar(b, 11.2, Z + 2, 9, { seed: 5 });
plaque(b, 6.6, Z + 3.9);

const MAP = -2.6753;
await publish(k, {
  id: 'gurye-eup-office', town: 'gurye', record: '79-0001200000000-36', name: '구례읍사무소', en: 'Gurye Town Office',
  ...anchor([35.208766, 127.463076], MAP, [-.3, .75], MAP + Math.PI),
  footprint: [[-15.3, -6.6], [15.3, -6.6], [15.3, 8.4], [-15.3, 8.4]],
  coll: [[-X, X, -Z, Z, 6.3], [-W, -3.05, Z, Z + OUT, 6.5], [3.05, W, Z, Z + OUT, 6.5], [-3.05, 3.05, Z, Z + OUT - 1, 6.5], [-W, W, -Z - REAR, -Z, 6.5]],
  documented: 'Brick office of 1936, one storey, 284.3 m2, hipped roof with a pedimented gable in the middle, symmetrical, a porch that makes a T with the hall, star-shaped windows beside the entrance and a slatted light under the pediment (heritage wiki of the Academy of Korean Studies, https://dh.aks.ac.kr). Place and heading from the regional map (hall 29 x 8.5 m).',
  estimated: 'the front to the south-south-east (the open yard and the access road), heights, the depth of the porch and of the rear block, which make up the documented area, the exact place of the star windows, planting. The slogan banner of 2004 is left out.',
});
