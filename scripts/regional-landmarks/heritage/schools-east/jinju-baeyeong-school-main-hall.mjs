// Old main hall of Baeyeong Elementary School, Jinju: a long symmetrical brick school of the colonial period. Tall windows are
// tied together over both floors, chimneys break through the eaves, and the middle is a small art deco front over a round arch.
import { addBox, bar, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { flagpole } from '../../../lib/modern-kit.mjs';
import { slab as cut, arc } from '../civic-west/parts-front.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { wall } from '../modern-west/parts-walls.mjs';
import { chimney, hip } from '../schools-west/parts-roofs.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, belts, blockBase, piers, slab, spread } from '../schools-west/parts-walls.mjs';
import { landing, storeys } from './parts-fronts.mjs';
import { clippedJuniper } from './parts-trees.mjs';

const b = start(1937), BRICK = 0x84493c, CREAM = 0xdcc88f, WHITE = 0xe2e0d8, GREY = 0xb9b6ab, FRAME = 0x59605f, ROOF = 0x7b4238;
const X = 46.7, Z = 7, FLOOR = .7, EAVE = 8.1, MID = 5.2, rows = [[1.6, 2.15], [5.15, 2.15]];
const brick = { hex: BRICK, row: 1.15, run: 8, amount: .075 }, sash = { w: 1.15, cols: 2, rows: 1, meet: .62, frame: FRAME, lit: .28, depth: .22 };
const F = Object.fromEntries([['front', Z], ['back', Z], ['left', X], ['right', X]].map(([s, d]) => [s, wallFrame(s, d)]));

// Wall of both floors. Lintel, sill and the panel between the floors are pale, so that two windows read as one tall strip.
function range(f, half, U, { opt = brick, extra = [], skip } = {}) {
  const O = storeys(U, rows, sash, skip); banded(b, f, -half, half, FLOOR, EAVE, [...O, ...extra], opt);
  for (const u of U) {
    slab(b, f, u - .72, u + .72, rows[1][0] + 2.15, rows[1][0] + 2.36, .06, WHITE); slab(b, f, u - .72, u + .72, rows[1][0] - .18, rows[1][0], .12, WHITE, { under: true });
    if (skip?.(u, 0)) continue;
    panel(b, f, u - .575, u + .575, rows[0][0] + 2.15, rows[1][0] - .18, .02, GREY); slab(b, f, u - .72, u + .72, rows[0][0] - .18, rows[0][0], .12, WHITE, { under: true });
  }
  belts(b, f, -half, half, WHITE, [[EAVE - .34, .22, .16]]); belts(b, f, -half, half, shade(BRICK, .8), [[EAVE - .52, .18, .08]]);
  blockBase(b, f, -half, half, -.3, FLOOR, 0xa09c92, { len: 2.8, row: .5 });
}
// Four classrooms on each side of the middle, four windows to a room, a chimney on every second pier.
const room = (X - MID) / 4, U = [-1, 1].flatMap(s => Array.from({ length: 4 }, (_, i) => spread(MID + room * i + .5, MID + room * (i + 1) - .5, 4)).flat().map(u => s * u));
range(F.front, X, U); range(F.back, X, spread(-X + 1, X - 1, 24), { opt: { ...brick, row: 1.5, run: 9 }, skip: (u, r) => !r && Math.abs(Math.abs(u) - 21) < 1, extra: [-1, 1].map(s => ({ u: s * 20.5, y: FLOOR, w: 1.9, h: 2.7, kind: 'door', leaves: 2, glass: .6, hex: 0x5f6b66, lit: .5 })) });
range(F.left, Z, [-3.4, 3.4]); range(F.right, Z, [-3.4, 3.4]);
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, 0x8f8b82);
hip(b, -X, X, -Z, Z, EAVE, 3.3, { hex: ROOF, step: 1.9, rib: 0, amount: .07, over: .65, fascia: .16, fasciaHex: 0x9b8f84, ridgeR: .09 });
for (const s of [-1, 1]) for (const i of [1, 2, 3]) {
  const u = s * (MID + room * i); piers(b, F.front, [u], 1, -.3, EAVE, .26, shade(BRICK, .94));
  chimney(b, u, Z - .42, 1, 1.36, EAVE - .3, 10.2, shade(BRICK, .92), { cap: shade(BRICK, .75) }); addBox(b, u - .56, u + .56, 9.35, 9.5, Z - 1.16, Z + .32, shade(BRICK, .72), 0, { bottom: true });
}
for (const u of [-X + .4, -MID - .3, MID + .3, X - .4]) downpipe(b, F.front, u, .1, EAVE - .5, 0x6d5148);

// ---- middle: four toothed brick piers around three tall windows, white blocks below, cream relief panels above ----
{
  const D = Z + .55, f = wallFrame('front', D), W = 2.85, P = [-2.4, -.8, .8, 2.4], pw = .62, y0 = 3.75, sill = 4.75, head = 7.25, top = 9.95, U3 = [-1.6, 0, 1.6];
  addBox(b, -MID + .1, MID - .1, FLOOR, 8.55, Z - 2.4, D - .12, BRICK); banded(b, wallFrame('front', D - .11), -MID + .1, MID - .1, FLOOR, 8.55, [], { ...brick, run: 2.6, row: .7 });
  addBox(b, -W, W, y0, top, Z - 1.6, D, shade(BRICK, .92)); addBox(b, -MID, MID, 8.55, 8.75, Z - 2.5, D, GREY, 0, { bottom: true });
  for (const u of U3) {
    panel(b, f, u - .49, u + .49, sill, head, .02, 0x46545c, 2); for (const v of [-.45, 0, .45]) bar(b, f, u + v - .035, u + v + .035, sill, head, .02, .07, FRAME); for (const y of [sill + .04, sill + .85, sill + 1.7, head - .04]) panel(b, f, u - .49, u + .49, y - .035, y + .035, .06, FRAME);
    panel(b, f, u - .49, u + .49, head, top, .05, CREAM); bar(b, f, u - .3, u + .3, head + .12, head + .22, .05, .11, 0x8e4d3c);
    // Relief: three upright strokes with a comb on top, a stem with cross bars below.
    for (const v of [-.27, 0, .27]) slab(b, f, u + v - .035, u + v + .035, top - 1.02, top - .3, .11, shade(CREAM, .78)); for (const y of [top - .36, top - .68]) slab(b, f, u - .3, u + .3, y, y + .06, .12, shade(CREAM, .74));
    slab(b, f, u - .04, u + .04, head + .3, top - 1.15, .1, shade(CREAM, .76)); for (let i = 0; i < 4; i++) slab(b, f, u - .2, u + .2, head + .42 + i * .26, head + .5 + i * .26, .13, shade(CREAM, 1.08));
  }
  for (const u of P) {
    bar(b, f, u - pw / 2, u + pw / 2, y0, 6.1, 0, .22, WHITE); bar(b, f, u - pw / 2, u + pw / 2, 6.1, top - .1, 0, .22, shade(BRICK, .9)); bar(b, f, u - pw / 2 - .08, u + pw / 2 + .08, top - .1, top + .42, -.5, .34, CREAM);
    for (let i = 0; i < 13; i++) { const y = 4 + i * .44; slab(b, f, u - .4, u + .4, y, y + .17, .27, y < 6 ? shade(WHITE, .92) : shade(BRICK, .7), { under: true }); }
  }
  panel(b, f, -W, W, y0, sill, .04, WHITE); bar(b, f, -W, W, sill - .1, sill, 0, .16, GREY);
  // Cream shoulders that swing down from the piers to the parapet on both sides.
  for (const s of [-1, 1]) {
    const Q = [[W - .1, 8.75], [MID - .55, 8.75], ...arc(MID - .55, 9.65, .9, 1.5, 1, 6).slice(1), [MID - 1.45, 9.95], [W - .1, 9.95]].map(([u, y]) => [s * u, y]); cut(b, f, s > 0 ? Q : Q.reverse(), -.5, .02, CREAM, { back: true });
  }
  for (const u of U3) flagpole(b, u, D + 1.5, 11.6, null);
}
// ---- porch: a brick box with a round arch in white blocks, white bands on its jambs and a grey slab on top ----
{
  const D = Z + 2.9, W = 3.1, H = 3.6, f = wallFrame('front', D), R = 1.5;
  wall(b, f, -W, W, FLOOR, H, [{ u: 0, y: FLOOR, w: R * 2, h: 2.6, kind: 'arch', cols: 4, rows: 2, frame: 0x35302c, trim: WHITE, depth: .7, arch: { seg: 12, band: .34, proud: .1, blockwork: true } }], { ...brick, run: 1.6, row: .32 });
  for (const s of [-1, 1]) {
    for (const y of [.95, 1.45, 1.95]) bar(b, f, s < 0 ? -W : R + .02, s < 0 ? -R - .02 : W, y, y + .26, 0, .07, WHITE);
    const g = wallFrame(s < 0 ? 'left' : 'right', W), [a, c] = s < 0 ? [Z, D] : [-D, -Z]; banded(b, g, a, c, FLOOR, H, [], { ...brick, run: 1.6, row: .5 }); for (const y of [.95, 1.45, 1.95]) slab(b, g, a, c, y, y + .26, .06, WHITE);
  }
  addBox(b, -W - .22, W + .22, H, H + .28, Z, D + .25, GREY, 0, { bottom: true }); addBox(b, -W, W, -3.2, FLOOR, Z, D, 0x9c988e); addBox(b, -.2, .2, 2.95, 3.1, D + .1, D + .3, 0xf0e4c0, 2, { bottom: true });
  landing(b, 0, 4.2, D, .7, FLOOR, 0xaeaaa0, { n: 4, tread: .32 });
}
// Lawn behind a white kerb with a row of clipped junipers, open in the middle.
for (const s of [-1, 1]) {
  const [a, c] = s < 0 ? [-X + 1, -4.6] : [4.6, X - 1]; addBox(b, a, c, -2.5, .04, Z + .8, Z + 6.2, 0x7f9a55); addBox(b, a, c, -2.5, .16, Z + 6.2, Z + 6.4, 0xd5d3ca);
  for (let i = 0; i < 6; i++) clippedJuniper(b, s * (8.2 + i * 6.9), Z + 4.1, 5.2 + ((i * 7) % 3) * .5, { r: 1.45, seed: i + (s > 0 ? 10 : 1), tiers: 4 });
}
plaque(b, 6.2, Z + 5.4);

await publish(b, {
  id: 'jinju-baeyeong-school-main-hall', record: '79-0005820000000-38', name: '진주 배영초등학교 구 본관', en: 'Old Main Hall of Baeyeong Elementary School, Jinju', gu: '진주', enGu: 'Jinju',
  ...placeAt([35.193145, 128.079601], 0, [2.6, -1]), ry: .2453,
  footprint: [[-X - .8, -Z - .8], [X + .8, -Z - .8], [X + .8, Z + 6.6], [-X - .8, Z + 6.6]],
  coll: [[-X, X, -Z, Z, EAVE], [-3.1, 3.1, Z, Z + 2.9, 3.8]],
  documented: 'School house of the former Jinju public primary school (Simsang school), the oldest surviving elementary school building of the city, 990 m2. Symmetrical about the entrance in the middle, with a string course below the eaves as the level line and tall windows and chimneys as the upright ones.',
  estimated: 'heights, number of windows and chimneys, the hipped ends of the roof, the rear, and the front facing the yard to the south. The creeper that covered the middle in one of the photographs is left out to show the relief.',
});
