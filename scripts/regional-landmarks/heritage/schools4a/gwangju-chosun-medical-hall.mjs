// Main hall of the College of Medicine, Chosun University, Gwangju (1957, built for pharmacy): three high storeys of painted red brick
// in a long bar with two end pavilions, tall windows in pairs between brick piers, and a stone temple front over the porch in the middle.
import { addBox, addPolyFrustum, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { deodar } from '../schools-east/parts-trees.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { creeper } from '../schools-west/parts-stonework.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { bays, cheek, joints } from './parts-bays.mjs';
import { arched, balustrade, pediment, tuscan } from './parts-classic.mjs';
import { coolingUnit, deck, stairHead } from './parts-flat.mjs';

const b = start(1957), k = kitOf(b), BRICK = 0xa8453a, STONE = 0xa0a5a2, WHITE = 0xdcdad2, ROOF = 0x7fc4ae, EDGE = 0x3f8f74, FRAME = 0x3a3f3e;
const X = 44.4, IN = 33.6, Z = 3.6, BACK = -12, PAV = 8, REAR = -13.8, C = 12.4, FRONT = 8.6, TOP = 13.1, FLOOR = .35, DEEP = -14;
const rows = [[1.1, 2.75], [5.4, 2.85], [9.6, 2.75]], sash = { cols: 2, rows: 3, frame: FRAME, lit: .14, depth: .24 };
const brick = { hex: BRICK, row: 3, run: 11, amount: .05 }, sill = { hex: WHITE, h: .18, out: .12 }, pier = { w: .5, out: .16, y1: TOP - .35, hex: BRICK };
const common = { y0: FLOOR, y1: TOP, rows, w: 1.22, gap: .34, wall: brick, sash, sill, pier };
const front = wallFrame('front', Z), rear = wallFrame('back', -BACK);

// Ranges between the pavilions and the centre, in six bays each, and the rear along the whole length.
bays(b, front, -IN, -C, 6, { ...common, pipes: 2 }); bays(b, front, C, IN, 6, { ...common, pipes: 2 });
bays(b, rear, -IN, IN, 18, { ...common, per: 1, w: 2.7, wall: { ...brick, run: 20 }, sash: { ...sash, cols: 3, rows: 2 }, pipes: 6, skip: (i, r) => !r && (i === 5 || i === 12), extra: [-1, 1].map(s => ({ u: s * 13.07, y: FLOOR, w: 2, h: 2.7, kind: 'door', leaves: 2, glass: .6, hex: 0x59605d, lit: .6 })) });

// Pavilions: their fronts are blank but for one tall pair of lights, the sides carry bays of windows.
for (const s of [-1, 1]) {
  const m = s * (X + IN) / 2, half = (X - IN) / 2, f = wallFrame('front', PAV, m), r = wallFrame('back', -REAR, m), out = wallFrame(s > 0 ? 'right' : 'left', X), depth = PAV - REAR, mid = (PAV + REAR) / 2, side = (u, y, d) => out(u - s * mid, y, d);
  banded(b, f, -half, half, FLOOR, TOP, rows.flatMap(([y, h]) => [-.62, .62].map(u => ({ u, y, w: .95, h, ...sash }))), brick);
  for (const u of [-1.45, 0, 1.45]) bar(b, f, u - .16, u + .16, FLOOR, TOP - .35, 0, .14, shade(BRICK, .96));
  for (const [y] of rows) slab(b, f, -1.3, 1.3, y - .18, y, .1, WHITE);
  bays(b, side, -depth / 2, depth / 2, 6, { ...common, per: 1, w: 2.7, sash: { ...sash, cols: 4, rows: 2 }, skip: i => s < 0 ? i < 1 || i > 4 : i % 5 === 0, pipes: 3 });
  banded(b, r, -half, half, FLOOR, TOP, rows.map(([y, h]) => ({ u: 0, y, w: 1.6, h, ...sash, cols: 3 })), brick);
  bays(b, wallFrame(s > 0 ? 'left' : 'right', -IN), s > 0 ? Z : -PAV, s > 0 ? PAV : -Z, 1, { ...common, pier: null });
  cheek(b, s * IN, REAR, BACK, FLOOR, TOP, -s, BRICK);
}

// Centre: two bays of paired windows on either side of plain brick and of two stone strips with small arched lights.
{
  const f = wallFrame('front', FRONT), slit = { y: 10.55, w: .74, h: 1.6, kind: 'arch', cols: 2, rows: 2, frame: FRAME, trim: WHITE, depth: .2, arch: { band: .12, sill: true, lit: true, lite: true } };
  for (const s of [-1, 1]) {
    bays(b, f, s < 0 ? -C : 5.1, s < 0 ? -5.1 : C, 2, { ...common, w: 1.3 });
    cheek(b, s * C, Z, FRONT, FLOOR, TOP, s, BRICK); bar(b, f, s * 5.1 - .24, s * 5.1 + .24, FLOOR, TOP - .35, 0, .16, BRICK); bar(b, f, s * (C - .3) - .3, s * (C - .3) + .3, FLOOR, TOP - .35, 0, .16, BRICK);
    banded(b, f, s < 0 ? -5.1 : 3, s < 0 ? -3 : 5.1, FLOOR, TOP, [], brick);
    arched(b, f, s < 0 ? -3 : .42, s < 0 ? -.42 : 3, 4.8, TOP, [{ u: s * 1.7, ...slit }], { hex: STONE, row: 1.1, run: 1.3, amount: .04 });
    joints(b, f, s < 0 ? -3 : .42, s < 0 ? -.42 : 3, [10.2, 12.4], STONE);
  }
  bar(b, f, -.42, .42, 10, TOP, -.05, .16, BRICK);
  // Stone temple front on the porch roof: two stout columns before pilasters, an arched window between them, a pediment.
  const y0 = 4.95, e = wallFrame('front', FRONT + .55);
  arched(b, e, -2.75, 2.75, y0, 8.6, [{ u: 0, y: y0 + .25, w: 2.7, h: 3, kind: 'arch', cols: 2, rows: 3, frame: 0x51605a, trim: shade(STONE, 1.1), depth: .3, arch: { band: .24, sill: false, lit: true, lite: true } }], { hex: STONE, row: .8, run: 1.6, amount: .05 });
  bar(b, e, -.2, .2, y0, y0 + 2.9, -.3, .04, STONE);
  for (const s of [-1, 1]) { cheek(b, s * 2.75, FRONT, FRONT + .55, y0, 8.6, s, STONE); tuscan(b, s * 2.35, FRONT + 1.05, y0, 8.35, .38, STONE); }
  pediment(b, f, 2.95, 9.05, 1.5, 1.45, { field: shade(STONE, .97), trim: shade(STONE, 1.06), out: .3, band: .72 });
  panel(b, f, -.42, .42, 9.2, 9.95, 1.47, 0x3558a8);
}
// Porch: a stone faced block with corner piers, two columns by the arched door, arched windows and a balustrade round its roof.
{
  const w = 5.5, D = 13.2, H = 4.05, f = wallFrame('front', D), hex = { hex: STONE, row: .74, run: 1.7, amount: .05 }, trim = shade(STONE, 1.1), light = { w: 1.05, h: 2.1, kind: 'arch', cols: 2, rows: 3, frame: 0x4a3a30, trim, depth: .25, arch: { band: .17, sill: true, lit: true, lite: true } };
  arched(b, f, -w, w, FLOOR, H, [{ u: 0, y: FLOOR, w: 3.1, h: 3.15, kind: 'arch', cols: 4, rows: 3, frame: 0x9fa6a5, trim, depth: .45, arch: { band: .28, sill: false, lit: true, lite: true } }, ...[-1, 1].map(s => ({ u: s * 3.72, y: 1.2, ...light }))], hex);
  for (const s of [-1, 1]) {
    const g = wallFrame(s > 0 ? 'right' : 'left', w), m = -s * (D + FRONT) / 2, L = (D - FRONT) / 2;
    arched(b, g, m - L, m + L, FLOOR, H, [{ u: m, y: 1.2, ...light }], hex); joints(b, g, m - L, m + L, [1.05, 1.8, 2.55, 3.3], STONE);
    bar(b, g, m - s * (L - .4) - .4, m - s * (L - .4) + .4, FLOOR, H, 0, .14, trim); bar(b, f, s * (w - .3) - .44, s * (w - .3) + .44, FLOOR, H, 0, .16, trim);
    tuscan(b, s * 2.3, D + .4, FLOOR, H, .33, trim); balustrade(b, [s * (w + .1), FRONT + .3], [s * (w + .1), D + .55], H + .85, WHITE, { step: 1 });
  }
  joints(b, f, -w, -2.9, [1.05, 1.8, 2.55, 3.3], STONE); joints(b, f, 2.9, w, [1.05, 1.8, 2.55, 3.3], STONE);
  addBox(b, -w - .22, w + .22, H, H + .55, FRONT, D + .72, STONE, 0, { bottom: true }); addBox(b, -w - .45, w + .45, H + .55, H + .75, FRONT, D + .95, trim, 0, { bottom: true });
  addBox(b, -w - .3, w + .3, H + .75, H + .86, FRONT, D + .8, 0x3f9a5c); balustrade(b, [-w - .1, D + .55], [w + .1, D + .55], H + .85, WHITE, { step: 1 });
  // Gilt letters of the name, too small to read in the photographs.
  for (let i = 0; i < 9; i++) for (const [v, q] of [[-.1, .3], [.06, .12]]) panel(b, wallFrame('front', D + .72), (i - 4) * .46 + v - .04, (i - 4) * .46 + v + .06, H + .14, H + .14 + q, .03, 0xc79a3c);
  addBox(b, -w - .3, w + .3, -4, FLOOR, FRONT, D + 1, 0xa3a29c); steps(b, { u: 0, w: 7, edge: D + 1, y0: 0, y1: FLOOR, n: 1, tread: .4, hex: 0xb4b2ab, cheek: false });
}

// Base, brick course under the roof edge, roof deck with its green upstand, stair heads, cooling units along the rear.
const plan = [[-X, REAR], [-IN, REAR], [-IN, BACK], [IN, BACK], [IN, REAR], [X, REAR], [X, PAV], [IN, PAV], [IN, Z], [C, Z], [C, FRONT], [-C, FRONT], [-C, Z], [-IN, Z], [-IN, PAV], [-X, PAV]];
for (const [x0, x1, z0, z1] of [[-X, -IN, REAR, PAV], [IN, X, REAR, PAV], [-IN, IN, BACK, Z], [-C, C, Z, FRONT]]) {
  addBox(b, x0 - .06, x1 + .06, DEEP, FLOOR, z0 - .06, z1 + .06, 0x8d8983);
}
deck(b, plan, TOP, { hex: ROOF, wall: shade(BRICK, .92), cope: EDGE, h: .45 });
stairHead(b, 0, -8.6, 6, 4.4, TOP, 2.7, { wall: BRICK, cap: ROOF, lights: 2, over: .1 }); stairHead(b, -34.6, -5.2, 3.2, 4.6, TOP, 2.5, { wall: 0xd4d7d5, cap: 0xbfc6c6, over: .1 });
for (const x of [-28.8, -17, 14.4, 26.2]) coolingUnit(b, x, TOP, BACK + 1.1);

// Creeper climbs the piers of the right-hand half and the edges of the centre, as in the view from the air.
for (let i = 0; i < 7; i++) creeper(b, front, C + i * 3.533 - (i ? .42 : 0), C + i * 3.533 + (i < 6 ? .42 : 0), .5, TOP, { w: 1, h: 1.6, d: .17, bulge: .2 });
creeper(b, wallFrame('front', FRONT), 11.6, 12.5, .5, TOP, { w: 1, h: 1.6, d: .17 }); creeper(b, wallFrame('front', FRONT), 8.4, 9.1, .5, 9, { w: .9, h: 1.6, d: .17 });

// Forecourt planting: old cedars, clipped camellias along the wall, round pots by the entrance.
for (const [x, z, h, seed] of [[-15.5, 15, 13.5, 2], [21, 16, 14, 5], [-37, 14, 10.5, 11]]) deodar(b, x, z, h, { seed, tiers: 7, n: 6 });
for (const [i, x] of [-31, -28.5, -25.5, -22, 16, 19, 23.5, 27, 30].entries()) shrub(k, x, Z + 2 + (i % 2) * .5, 1.1 + (i % 3) * .2, { h: 1.1 + (i % 2) * .5, hex: '#3f5636', seed: i + 1, sub: 0 });
for (const x of [-7.4, 7.4]) { addPolyFrustum(b, { cx: x, cz: 13.6, y0: -.3, y1: .55, r0: .4, r1: .7, sides: 10, hex: 0x4b3f38 }); shrub(k, x, 13.6, .6, { y: .4, h: .5, sub: 0, seed: 4 }); }

await publish(b, {
  id: 'gwangju-chosun-medical-hall', record: '79-0005900000000-24', name: '광주 조선대학교 의학대학 본관', en: 'Chosun University College of Medicine Main Hall, Gwangju', gu: '광주 동구', enGu: 'Dong-gu, Gwangju',
  ...placeAt([35.140459, 126.929593], 2.7628, [4.2, 0]),
  footprint: [[-X - .6, -18.6], [-32, -18.6], [-32, -13.6], [X + 1.4, -14.2], [X + 1.4, 9.9], [IN - .4, 8.6], [C + .6, 9.2], [6.2, 14.6], [-6.2, 14.6], [-C - .6, 9.2], [-IN, 8.6], [-X - .6, 8.6]],
  coll: [[-X, -IN, REAR, PAV, TOP], [IN, X, REAR, PAV, TOP], [-IN, IN, BACK, Z, TOP], [-C, C, Z, FRONT, TOP], [-5.5, 5.5, FRONT, 13.2, 5], [-5.8, 5.8, 13.2, 14.2, FLOOR]],
  documented: 'Built in 1957 for the college of pharmacy, main hall of the college of medicine since about 1962; symmetrical about the middle entrance, rooms along a corridor on one side, high storeys with tall upright windows; 1,614 m2, which is the area on the ground.',
  estimated: 'heights, number of bays, the whole rear side, extent of the creeper, trees; the gilt name on the porch is only suggested. The garden steps down to the road and the arches of the rose garden are left out.',
});
