// Speer Hall of the former Speer Girls' School, Gwangju (1911): two storeys of grey-buff brick on a tall basement, segment-headed
// sash windows in pairs, a corbelled brick belt, white boxed eaves with returns, and a gable over the porch in the middle.
import { addBox, addStrut, bar, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { courses, cornice, wall } from '../modern-west/parts-walls.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { crossGable, gable } from './parts-roofs.mjs';
import { piers, slab, spread } from './parts-walls.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(1911), k = kitOf(b), BRICK = 0x9a8f7e, WHITE = 0xdedace, ROOF = 0x93303a, FRAME = 0x3b3a38, STONE = 0x8d8a84;
const X = 16.15, Z = 6.4, DEEP = -5.4, F1 = 1.9, F2 = 5.9, EAVE = 9.6, RIDGE = 13, W = 4.5, FRONT = Z + .95, APEX = 12.6;
const brick = { hex: BRICK, row: .62, run: 3.2, amount: .11 };
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
// Sash window under a shallow brick arch, on a white sill.
const seg = (u, y, h = 2.1, w = 1.12) => ({ u, y, w, h, kind: 'arch', cols: 2, rows: 2, frame: FRAME, trim: shade(BRICK, .82), depth: .2, arch: { rise: .2, seg: 4, band: .2, sill: false, proud: .03, lit: false } });
const plain = (u, y, h = 2.1) => ({ u, y, w: 1.15, h, cols: 2, rows: 1, meet: .52, frame: FRAME, lit: .35 });
const sills = (f, O) => { for (const o of O) slab(b, f, o.u - o.w / 2 - .14, o.u + o.w / 2 + .14, o.y - .14, o.y, .12, WHITE); };
// Three stepped courses that mark the upper floor.
const belt = (f, u0, u1) => { cornice(b, f, u0, u1, F2 - .5, { h: .12, out: .07, hex: shade(BRICK, .85), lap: 0 }); cornice(b, f, u0, u1, F2 - .38, { h: .14, out: .14, hex: shade(BRICK, .75), lap: 0 }); };
const face = (f, u0, u1, y1, O, opt = {}) => { wall(b, f, u0, u1, 0, y1, O, { ...brick, ...opt }); sills(f, O.filter(o => o.kind !== 'door')); belt(f, u0, u1); };
const vents = (f, U) => { for (const u of U) { panel(b, f, u - .5, u + .5, .5, 1.25, .02, 0x2c2b2a); for (const v of [-.25, 0, .25]) panel(b, f, u + v - .02, u + v + .02, .5, 1.25, .04, 0x6c6a66); slab(b, f, u - .65, u + .65, 1.25, 1.42, .05, shade(BRICK, .8)); } };

for (const s of [-1, 1]) {
  const U = [5.9, 8.1, 12.2, 14.3].map(u => s * u), span = s > 0 ? [W, X] : [-X, -W];
  // The outer upper window beside the gable end is missing on the left, as the photograph of the front shows.
  face(front, ...span, EAVE, U.flatMap((u, i) => [seg(u, F1 + .75), ...(s < 0 && i === 3 ? [] : [seg(u, F2 + .75)])]));
  piers(b, front, [s * 10.15], .62, 0, EAVE - .2, .16, shade(BRICK, .95)); piers(b, front, [s * (X - .26)], .52, 0, EAVE - .2, .12, shade(BRICK, .95));
  downpipe(b, front, s * 9.5, 0, EAVE - .6, WHITE); downpipe(b, front, s * (W + .35), 0, EAVE - .6, WHITE); vents(front, [s * 7, s * 13.2]);
}
face(rear, -X, X, EAVE, [...spread(-4.4, X, 8).flatMap(u => [seg(u, F1 + .75), seg(u, F2 + .75)]), seg(-14.6, F2 + .75)], { run: 5 });

// Gable ends: four upper windows with an attic window above, the lower floor blind with one bricked-up opening.
const top = [[-Z, EAVE], [0, RIDGE], [Z, EAVE]];
for (const [f, s] of [[left, -1], [right, 1]]) {
  const lower = s > 0 ? [-4.4, -1.5, 1.5, 4.4].map(u => plain(u, F1 + .75)) : [];
  face(f, -Z, Z, RIDGE, [...[-4.4, -2.1, 1.7, 4].map(u => plain(u, F2 + .6)), { ...plain(-.2, 10, 1.7), w: 1 }, ...lower], { top });
  if (s < 0) { panel(b, f, -1.5, 1.3, F1 - .2, F1 + 2.7, .015, shade(BRICK, 1.12)); piers(b, f, [-1.8, 1.6], .5, 0, F2 - .5, .12, shade(BRICK, .94)); }
  // Eave returns: the boxed cornice turns the corner and stops.
  for (const v of [-1, 1]) bar(b, f, v < 0 ? -Z - .75 : Z - .5, v < 0 ? -Z + .5 : Z + .75, EAVE - .62, EAVE - .22, 0, .62, WHITE);
}
for (const [f, U] of [[front, X], [rear, X], [left, Z], [right, Z]]) courses(b, f, -U, U, DEEP, 0, { ...brick, hex: STONE, row: .9, run: 1.8 });
addBox(b, -X, X, F1 - .3, F1, -Z, Z, STONE);
const tiles = { hex: ROOF, step: .95, rib: .08, amount: .08 }, main = z => RIDGE - (RIDGE - EAVE) / Z * Math.abs(z);
gable(b, -X, X, 0, Z, EAVE, RIDGE, { ...tiles, over: .75, end: .62, thick: .3, edge: WHITE, under: shade(WHITE, .85) });
for (const f of [front, rear]) slab(b, f, -X, X, EAVE - .42, EAVE - .2, .3, WHITE, { under: true });

// Middle of the front: three windows above the porch, a round-headed attic window in the gable.
{
  const f = wallFrame('front', FRONT), line = [[-W, EAVE], [0, APEX], [W, EAVE]];
  const attic = { u: 0, y: 9.75, w: 1.15, h: 1.55, kind: 'arch', cols: 2, rows: 1, frame: FRAME, trim: shade(BRICK, .82), depth: .2, arch: { band: .2, proud: .03, sill: false, lit: true, lite: false } };
  const door = { u: 0, y: F1, w: 2.1, h: 2.75, kind: 'door', leaves: 2, glass: .7, hex: 0x44504a, lit: 1, depth: .3 };
  wall(b, f, -W, W, 0, APEX, [seg(-2.9, F2 + .75), seg(0, F2 + .75), seg(2.9, F2 + .75), door, seg(-2.9, F1 + .75), seg(2.9, F1 + .75), attic], { ...brick, top: line });
  sills(f, [-2.9, 0, 2.9].map(u => seg(u, F2 + .75)).concat([-2.9, 2.9].map(u => seg(u, F1 + .75)), attic)); belt(f, -W, W);
  courses(b, f, -W, W, DEEP, 0, { ...brick, hex: STONE, row: .9, run: 1.8 });
  for (const s of [-1, 1]) courses(b, wallFrame(s > 0 ? 'right' : 'left', W), s > 0 ? -FRONT : Z, s > 0 ? -Z : FRONT, DEEP, EAVE, brick);
  for (const v of [-1, 1]) bar(b, f, v < 0 ? -W - .5 : W - .55, v < 0 ? -W + .55 : W + .5, EAVE - .62, EAVE - .22, 0, .5, WHITE);
  crossGable(b, 0, W, EAVE, APEX, FRONT, main, { ...tiles, over: .5, end: .5, thick: .32, edge: WHITE, under: shade(WHITE, .85) });
}
// Porch: a flat roof on slender paired posts over a brick podium with openings, and a stone flight that widens downwards.
{
  const D = 10.3, w = 2.9;
  for (const [f, u0, u1] of [[wallFrame('front', D), -w, w], [wallFrame('right', w), -D, -FRONT], [wallFrame('left', w), FRONT, D]]) courses(b, f, u0, u1, DEEP, F1 - .15, { ...brick, run: 1.6 });
  addBox(b, -w - .12, w + .12, F1 - .15, F1, FRONT, D + .12, STONE, 0, { bottom: true });
  for (const s of [-1, 1]) {
    panel(b, wallFrame(s > 0 ? 'right' : 'left', w), s > 0 ? -9.6 : 8.4, s > 0 ? -8.4 : 9.6, .2, 1.1, .02, 0x2c2b2a);
    for (const [x, z] of [[w - .2, D - .15], [w - .62, D - .15], [w - .2, D - .57], [w - .2, FRONT + .2]]) { addBox(b, s * x - .11, s * x + .11, F1, 5.35, z - .11, z + .11, WHITE); addBox(b, s * x - .17, s * x + .17, F1, F1 + .3, z - .17, z + .17, WHITE); }
    addStrut(b, [s * (w - .2), F1 + .95, D - .6], [s * (w - .2), F1 + .95, FRONT + .2], .045, WHITE);
    for (let z = FRONT + .5; z < D - .7; z += .32) addStrut(b, [s * (w - .2), F1, z], [s * (w - .2), F1 + .93, z], .025, WHITE);
  }
  addBox(b, -w - .35, w + .35, 5.35, 5.6, FRONT, D + .35, WHITE, 0, { bottom: true }); addBox(b, -w - .5, w + .5, 5.6, 5.74, FRONT, D + .5, shade(ROOF, .9), 0, { bottom: true });
  const n = 17, y0 = -1.35;
  steps(b, { u: 0, w: 2.6, edge: D + .12, y0, y1: F1, n, tread: .3, hex: 0xa7a49c, cheek: false, base: DEEP });
  // Rough stone cheek walls falling with the flight and turning slightly outwards.
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = D + .12 + i * .9, x = s * (1.55 + i * .09), y = F1 + .1 - i * .56; addBox(b, x - .24, x + .24, DEEP, y, z, z + .9, jitter(b, STONE, .12)); addBox(b, x - .3, x + .3, y, y + .12, z, z + .92, 0xb2aea4); }
}
// Rear wing, as mapped, one storey lower. Its openings are estimated.
{
  const x0 = 4.2, z = -11.3, H = 6.1, f = wallFrame('back', -z);
  wall(b, f, -X, -x0, 0, H, spread(-X, -x0, 4).map(u => plain(u, F1 + .75)), brick);
  courses(b, right, Z, -z, DEEP, H, brick); courses(b, wallFrame('left', -x0), z, -Z, DEEP, H, brick); courses(b, f, -X, -x0, DEEP, 0, { ...brick, hex: STONE, row: .9 });
  gable(b, x0, X, -Z, -z - Z, H, H + 1.9, { ...tiles, over: .4, end: .3, only: -1, thick: .2, edge: WHITE });
  b.pushTri(0, [X, H, -Z], [X, H, z], [X, H + 1.88, -Z], BRICK); b.pushTri(0, [x0, H, z], [x0, H, -Z], [x0, H + 1.88, -Z], BRICK);
}
// Shrubs on the bank, which falls about 17 cm a metre to the right.
for (const [x, z, r] of [[-14, 8.2, .8], [-11.4, 8.4, .6], [-7.6, 8.3, .9], [7.4, 8.3, .7], [12, 8.4, .8]]) shrub(k, x, z, r, { y: -1.05 - x * .17, h: r, seed: Math.round(x + 30) });

await publish(b, {
  id: 'gwangju-speer-hall', record: '79-0001580000000-24', name: '광주 구 수피아여학교 수피아 홀', en: 'Speer Hall of the Former Speer Girls\' School, Gwangju', gu: '광주 남구', enGu: 'Nam-gu, Gwangju',
  ...placeAt([35.137886, 126.910147], 1.6306 + Math.PI, [-.9, .8]), yOff: 1,
  footprint: [[-16.8, -7], [3.6, -7], [3.6, -11.9], [16.8, -11.9], [16.8, 7.6], [3.2, 7.6], [3.2, 10.6], [-3.2, 10.6], [-3.2, 7.6], [-16.8, 7.6]],
  coll: [[-X, X, -Z, FRONT, EAVE], [4.2, X, -11.3, -Z, 6], [-2.9, 2.9, FRONT, 10.4, F1]],
  documented: 'Oldest building of the school, 1911, given in memory of Jennie Speer; grey instead of the usual red brick, basement and two storeys, 342.43 m2 built over, 1,027.29 m2 in all, gable above the entrance porch, a string course between the floors, tall windows in rows.',
  estimated: 'heights, the west side as the front (the ground falls to the right along it as in the photograph), the right half as a mirror of the left, the rear and the lower rear wing, gabled ends as in three of the photographs (the fourth shows hipped ends).',
});
