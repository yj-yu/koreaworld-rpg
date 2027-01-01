// Former Anseong county office (1928): a long brick hall under green tiles, crossed by a steep brick gable with a white coping,
// an arched doorway in a brick frame before it, and a street fence of twelve brick posts.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { flat, rect } from '../../../lib/modern-kit.mjs';
import { courses, plinth, raking, wall } from '../modern-west/parts-walls.mjs';
import { drawOpening, holeOf, pair } from '../modern-west/parts-openings.mjs';
import { cushionPine, downpipe, planter, plaque, shrub } from '../modern-west/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { chimney } from '../schools-west/parts-roofs.mjs';
import { stoneArch } from '../schools-west/parts-stonework.mjs';
import { brickPost, gateLeaf, ironBay } from './parts-gate.mjs';
import { cutGable } from './parts-roofs.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(28), b = k.b, BRICK = 0x84493c, WHITE = 0xe2ddd0, X = 13.9, Z = 5, FLOOR = .5, TOP = 3.75, W = 3.85;
const S = sides(-X, X, -Z, Z), GREEN = { ...COVER.tile, rows: 2, lo: '#274239', hi: '#3b5e50', ridge: '#1f332c', under: '#cfc8b8', edge: '#c9c2b2' };
const brick = { hex: BRICK, row: .4, run: 2.4, amount: .07 }, win = { y: 1.2, h: 1.95, cols: 3, rows: 4, meet: .5, frame: 0xe4e1d6, depth: .18, lit: .3 };
const twin = u => pair(u, 1.08, .62, win);

/** Brickwork round a window: soldiers over the head, headers standing out in turn down both jambs, a stone sill. */
function dress(f, { u, w, y, h }, jambs = true) {
  const n = 9, step = (w + .3) / n;
  for (let i = 0; i < n; i++) panel(b, f, u - w / 2 - .15 + i * step + .008, u - w / 2 - .15 + (i + 1) * step - .008, y + h, y + h + .26, .02, jitter(b, shade(BRICK, .86), .1));
  if (jambs) for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const a = u + s * w / 2, c = a + s * (j % 2 ? .1 : .2); panel(b, f, Math.min(a, c), Math.max(a, c), y + j * h / 9 + .008, y + (j + 1) * h / 9 - .008, .015, jitter(b, shade(BRICK, 1.15), .08)); }
  bar(b, f, u - w / 2 - .12, u + w / 2 + .12, y - .13, y, 0, .09, WHITE);
}
function run(f, a, c, openings) {
  wall(b, f, a, c, FLOOR, TOP, openings, brick); openings.forEach(o => dress(f, o, f !== S.back));
  bar(b, f, a, c, TOP - .24, TOP - .1, 0, .07, shade(BRICK, .9)); bar(b, f, a, c, TOP - .1, TOP + .03, 0, .16, shade(BRICK, .82));
}

// ---- hall: two pairs of sashes on each side of the gable ----
for (const f of [S.front, S.back]) { run(f, -X, -W, [...twin(-11.2), ...twin(-6.4)]); run(f, W, X, [...twin(6.4), ...twin(11.2)]); }
for (const f of [S.left, S.right]) run(f, -Z, Z, [...twin(-2.3), ...twin(2.3)]);
plinth(b, -X, X, -Z, Z, FLOOR, 0xaaa497, { lip: .07 });
for (const u of [-12.6, -8.8, -4.9, 4.9, 8.8, 12.6]) panel(b, S.front, u - .2, u + .2, .1, .3, .08, 0x24282a);
hip(k, { X, Z, top: TOP, pitch: .47, over: .55, cover: GREEN });
chimney(b, -8.7, -1.4, .7, .7, TOP + .6, TOP + 2.9, BRICK);

// ---- the gable across the hall, seen at the front and at the back ----
const reach = Z + .22, cross = cutGable(k.at(0, 0, -Math.PI / 2), { X: reach - .25, Z: W, top: TOP, pitch: .98, over: .32, end: .02, cover: GREEN, board: '#c9c2b2', ridgeScale: .8 });
const apex = cross.y + .12, F = sides(-W, W, -reach, reach);
for (const f of [F.front, F.back]) {
  const front = f === F.front, side = u => ({ ...win, u, w: .92, cols: 2 }), slit = { u: 0, y: 5.05, w: .55, h: 1.15, cols: 1, rows: 2, frame: 0xe4e1d6, depth: .15, lit: 0 };
  const door = { u: 0, y: FLOOR, w: 2.2, h: 2.75 }, holes = [side(-2.75), side(2.75), slit];
  courses(b, f, -W, W, FLOOR, apex, { ...brick, holes: [...holes, door].map(holeOf), top: [[-W, TOP + .05], [0, apex], [W, TOP + .05]] });
  for (const o of holes) drawOpening(b, f, { wallHex: BRICK, ...o });
  holes.slice(0, 2).forEach(o => dress(f, o));
  bar(b, f, -.42, .42, 6.2, 6.38, 0, .08, WHITE); bar(b, f, -.36, .36, 4.94, 5.05, 0, .08, WHITE);
  raking(b, f, [[-W - .34, TOP - .22], [0, apex + .1], [W + .34, TOP - .22]], WHITE, { layers: [[-.2, .12, .16]], back: -.34 });
  bar(b, f, -W - .06, W + .06, -3.4, FLOOR - .12, -.3, .09, 0xaaa497); bar(b, f, -W - .1, W + .1, FLOOR - .12, FLOOR, -.3, .13, 0xb9b3a5);
  if (!front) drawOpening(b, f, { ...door, kind: 'door', glass: .6, hex: 0x5d6a6a, wallHex: BRICK });
  for (const u of [-W + .16, W - .16]) downpipe(b, f, u, .2, TOP - .3, 0x8d918c);
}
for (const s of [-1, 1]) for (const e of [-1, 1]) addBox(b, s < 0 ? -W : W - .02, s < 0 ? -W + .02 : W, FLOOR, TOP, e < 0 ? -reach : Z - .1, e < 0 ? -Z + .1 : reach, shade(BRICK, .8));

// ---- entrance: brick frame a metre deep, arch in a square stone band with a tall keystone ----
{
  const P = 1.65, D = 1, z = reach + D, f = sides(-P, P, -z, z).front, R = sides(-P, P, reach, z), H = 4.15;
  courses(b, f, -P, P, FLOOR, H, { ...brick, holes: [[-1.1, 1.1, FLOOR, 3.25]] });
  for (const g of [[R.right, -z, -reach], [R.left, reach, z]]) courses(b, g[0], g[1], g[2], FLOOR, H, brick);
  stoneArch(b, f, 0, FLOOR, 2.15, 1.1, { hex: shade(BRICK, .85), wall: BRICK, long: .24, n: 17, out: .03, depth: .45, pane: 0xc3b48d, frame: 0xe4e1d6, jamb: 0, leaves: 4 });
  panel(b, f, -1.1, 1.1, FLOOR, 2.05, -.44, 0x4a3a30); for (const u of [-.83, -.28, .28, .83]) { panel(b, f, u - .2, u + .2, 1.15, 1.95, -.43, 0xc3b48d, 2); bar(b, f, u - .2, u + .2, .6, 1.02, -.44, -.41, 0x5d4a3c); }
  for (const s of [-1, 1]) bar(b, f, s < 0 ? -1.55 : 1.37, s < 0 ? -1.37 : 1.55, .8, 3.72, 0, .07, WHITE);
  bar(b, f, -1.55, 1.55, 3.54, 3.72, 0, .075, WHITE); bar(b, f, -.17, .17, 3.3, 4.0, 0, .14, WHITE);
  addBox(b, -P - .1, P + .1, H, H + .14, reach, z + .1, 0xc9c3b4, 0, { bottom: true }); addBox(b, -P - .08, P + .08, -3.4, FLOOR, reach, z + .08, 0xaaa497);
  steps(b, { u: 0, w: 2.8, edge: z + .08, y0: 0, y1: FLOOR, n: 2, tread: .36, hex: 0xa8a297 });
  for (const s of [-1, 1]) { planter(b, s * 2.75 - .4, s * 2.75 + .4, reach + .9, reach + 1.7, .5, 0xcfc9bd, { t: .1, deep: -1 }); shrub(b, s * 2.75, reach + 1.3, .52, .5, 0x36502f, 7 + s); }
  addStrut(b, [0, apex, reach - .3], [0, apex + 2.4, reach - .3], .035, 0xb8bcbd);
}

// ---- later flat room at the back, as mapped ----
{
  const [x0, x1, z0] = [-8.6, -W - .05, -7.4], R = sides(x0, x1, z0, -Z);
  for (const [f, a, c, O] of [[R.back, -x1, -x0, pair(-(x0 + x1) / 2, 1.1, .8, win)], [R.right, Z, -z0, []], [R.left, z0, -Z, []]]) wall(b, f, a, c, -3.2, 2.95, O, { ...brick, row: .6 });
  addBox(b, x0 - .25, x1 + .25, 3.2, 3.42, z0 - .25, -Z, 0xbdb8ac, 0, { bottom: true }); addBox(b, x0, x1, 2.95, 3.2, z0, -Z, BRICK);
}

// ---- street fence: six brick posts on each side of the open gate, paved way to the door ----
{
  const z = 17, U = [2.6, 4.9, 7.2, 9.5, 11.8, 14.1];
  for (const s of [-1, 1]) U.forEach((u, i) => {
    brickPost(b, s * u, z, i ? .5 : .95, i ? 1.75 : 2.5, BRICK, i ? { row: .36 } : {});
    if (i) { const a = U[i - 1] + (i === 1 ? .47 : .25), c = u - .25; ironBay(b, s < 0 ? -c : a, s < 0 ? -a : c, z, BRICK); }
  });
  for (const s of [-1, 1]) gateLeaf(b, [s * 2.05, z - .2], [s * 1.75, z - 2.1]);
  bar(b, (u, y, d) => [u, y, z + .475 + d], -2.75, -2.45, 1, 2.05, 0, .05, 0xd9d3c4);
  flat(b, rect(-1.7, 1.7, reach + 2, z - .5), .05, 0x9b9489); flat(b, rect(-.75, .75, reach + 2, z - .5), .065, 0x6d6a64);
  for (const s of [-1, 1]) cushionPine(b, s * 7.4, 9.4, 1.15, .1);
  plaque(b, 4.7, 9.2);
}

await publish(k, {
  id: 'anseong-old-county-office', town: 'anseong', record: '79-0007090000000-31', name: '구 안성군청', en: 'Former Anseong County Office',
  ...anchor([37.005705, 127.274241], 0, [1.8, .2], 0),
  footprint: [[-14.6, -5.05], [-8.9, -5.05], [-8.9, -7.7], [-3.5, -7.7], [-3.5, -5.05], [14.6, -5.05], [14.6, 17.8], [-14.6, 17.8]],
  coll: [[-X, X, -Z, Z, 6], [-W, W, Z, Z + .22, 7.5], [-1.65, 1.65, Z, 6.2, 4.2], [-8.6, -W, -7.4, -Z, 3.4], [-14.4, -2.1, 16.75, 17.25, 1.7], [2.1, 14.4, 16.75, 17.25, 1.7]],
  documented: 'Single storey county office, 322 m2, built in 1928 of fair-faced red brick with stretcher and header courses, strictly symmetrical round a gabled entrance bay, twelve brick posts towards the street, now a community service centre (building report in the Kyeongin Ilbo, https://www.kyeongin.com/article/1711233). Outline and heading from the regional map.',
  estimated: 'heights, roof pitches, the number of windows, the distance of the fence from the hall, the gable at the back, planting. The square stone band round the arch and the keystone follow an old photograph, the green tiles a later one.',
});
