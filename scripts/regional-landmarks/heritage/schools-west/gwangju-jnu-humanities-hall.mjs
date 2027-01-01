// Humanities Building 1 of Chonnam National University, Gwangju (1955): a three storey bar of dark brick with a gabled centre,
// pointed doorway and blind lancets, and a single storey lecture hall like a wing at each end.
import { addBox, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { courses, cornice, raking, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { crossGable, gable, hip } from './parts-roofs.mjs';
import { banded, belts, blockBase, oculus, piers, slab, spread } from './parts-walls.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(55), k = kitOf(b), BRICK = 0x6f4840, STONE = 0xcfc8b8, BASE = 0xa79f90, FRAME = 0x3a3634, ROOF = 0x8a5570;
const X = 25.2, Z = 11.3, FLOOR = .7, H = 3.75, EAVE = 12.2, RIDGE = 17.6, W = 4, FRONT = Z + .8, APEX = 17.2, COPE = 0x5d4c4a;
const brick = { hex: BRICK, row: 1.05, run: 9, amount: .08 };
const sash = { w: 1.65, h: 2.1, cols: 2, rows: 2, frame: FRAME, lit: .3, depth: .24 };
const floors = [0, 1, 2].map(i => FLOOR + H * i + 1);
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);

// Long sides: windows between brick piers, pale panels below the windows of the top floor.
function bays(f, u0, u1, n, window = sash) {
  const U = spread(u0, u1, n), step = (u1 - u0) / n;
  banded(b, f, u0, u1, FLOOR, EAVE, U.flatMap(u => floors.map(y => ({ u, y, ...window }))), brick);
  piers(b, f, Array.from({ length: n + 1 }, (_, i) => u0 + step * i), .5, FLOOR, EAVE - .55, .16, shade(BRICK, .93));
  for (const u of U) {
    slab(b, f, u - .9, u + .9, floors[2] - 1.05, floors[2] - .06, .06, STONE);
    for (const y of floors.slice(0, 2)) slab(b, f, u - .92, u + .92, y - .14, y, .1, STONE);
  }
  cornice(b, f, u0, u1, EAVE - .55, { h: .32, out: .3, hex: STONE, lap: 0 });
}
bays(front, -X, -W, 8); bays(front, W, X, 8); bays(rear, -X, X, 17, { ...sash, cols: 2, rows: 1 });

// Gable ends: a pair of narrow windows in the attic, a dark raking coping.
const end = [[-Z, EAVE], [0, RIDGE], [Z, EAVE]];
for (const f of [left, right]) {
  wall(b, f, -Z, Z, FLOOR, RIDGE, [{ u: -.55, y: 13.5, ...sash, w: .75, h: 1.6, cols: 1 }, { u: .55, y: 13.5, ...sash, w: .75, h: 1.6, cols: 1 }, ...row([-7, -5.3, 5.3, 7], { y: floors[2], ...sash, w: 1.1 }), ...row([-2.4, 2.4], { y: floors[2] + .6, ...sash, w: .7, h: .9, cols: 1, rows: 1 })], { ...brick, top: end });
  raking(b, f, end, COPE, { layers: [[-.16, .3, .22]], back: -.3 });
}
for (const f of [front, rear]) blockBase(b, f, -X, X, -.3, FLOOR, BASE);
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, shade(BASE, .8));
const main = z => RIDGE - (RIDGE - EAVE) / Z * Math.abs(z), sheet = { hex: ROOF, step: 1.7, rib: .08 };
gable(b, -X, X, 0, Z, EAVE, RIDGE, { ...sheet, over: .55, end: -.05, edge: STONE });

// The gabled centre: pointed doorway below three pale window strips that end in blind lancets under the apex.
{
  const f = wallFrame('front', FRONT), U = [-1.35, 0, 1.35], top = [[-W, EAVE], [0, APEX], [W, EAVE]];
  const door = { u: 0, y: FLOOR, w: 2.5, h: 3.6, kind: 'arch', cols: 2, rows: 2, frame: FRAME, trim: STONE, depth: .5, arch: { pointed: true, rise: 1.8, lit: true, band: .4, proud: .16, sill: false } };
  const blind = U.map(u => ({ u, y: 11.4, w: 1, h: u ? 2.7 : 4.2, kind: 'arch', cols: 1, rows: 1, frame: STONE, trim: STONE, depth: .1, arch: { pointed: true, rise: .95, pane: 0xe2dcc6, band: .15, proud: .1, sill: false } }));
  wall(b, f, -W, W, FLOOR, APEX, [door, ...blind, ...U.flatMap(u => floors.slice(1).map(y => ({ u, y, ...sash, w: 1 })))], { ...brick, run: 4, top });
  for (const [y0, y1] of [[4.85, floors[1]], [floors[1] + sash.h, floors[2]], [floors[2] + sash.h, 11.4]]) for (const u of U) slab(b, f, u - .5, u + .5, y0, y1, .06, STONE);
  piers(b, f, [-2.02, -.675, .675, 2.02], .35, 4.85, 11.4, .12, STONE);
  slab(b, f, -2.4, 2.4, 4.6, 4.85, .24, STONE, { under: true });
  for (const s of [-1, 1]) {
    courses(b, wallFrame(s > 0 ? 'right' : 'left', W), s > 0 ? -FRONT : Z, s > 0 ? -Z : FRONT, FLOOR, EAVE, brick);
    piers(b, f, [s * (W - .3)], .6, FLOOR, EAVE - .4, .14, shade(BRICK, .93), { cap: .3, capHex: STONE });
  }
  raking(b, f, top, COPE, { layers: [[-.18, .28, .2]], back: -.3 });
  addBox(b, -W, W, -3.4, FLOOR, Z, FRONT, shade(BASE, .85)); blockBase(b, f, -W, W, -.3, FLOOR, BASE);
  crossGable(b, 0, W, EAVE, APEX, FRONT, main, { ...sheet, over: .1, end: -.1, edge: STONE });
  steps(b, { u: 0, w: 4.4, edge: FRONT, y0: 0, y1: FLOOR, n: 4, hex: BASE });
}

// Lecture hall wings, one tall storey: four windows with their transoms between two pairs of round windows on the short front,
// tall windows between piers along the sides, a pale entablature and a hipped roof.
const Z0 = -17.2, Z1 = 15.7, TOP = 5.7, HW = 6.4;
for (const s of [-1, 1]) {
  const cx = s * (X + .15 + HW), zc = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2, hall = { ...sash, w: 1.35, h: 3.2, y: 1.5, rows: 1, meet: .66 };
  const sides = { front: [HW, half], back: [HW, half], out: [half, HW] };
  for (const [name, [u, dist]] of Object.entries(sides)) {
    const f = wallFrame(name === 'out' ? (s > 0 ? 'right' : 'left') : name, dist, cx, zc), long = name === 'out', U = long ? spread(-half + 1.2, half - 1.2, 8) : [-2.7, -.9, .9, 2.7];
    banded(b, f, -u, u, FLOOR + .3, TOP, row(U, hall), { ...brick, run: 3 });
    for (const v of U) slab(b, f, v - .72, v + .72, 1.36, 1.5, .1, STONE);
    piers(b, f, long ? U.slice(1).map((v, i) => (v + U[i]) / 2) : [-3.6, -1.8, 0, 1.8, 3.6], .34, FLOOR + .3, TOP - .55, .14, shade(BRICK, .92));
    if (!long) for (const v of [-5, 5]) for (const y of [2.1, 4.2]) oculus(b, f, v, y, .42, { trim: shade(BRICK, .8), ring: .2 });
    belts(b, f, -u, u, STONE, [[TOP - .55, .22, .16]]);
    blockBase(b, f, -u, u, -.3, FLOOR + .3, BASE);
  }
  // The part of the inner side that stands clear of the main building.
  for (const [z0, z1] of [[Z0, -Z], [Z, Z1]]) {
    const f = wallFrame(s > 0 ? 'left' : 'right', HW, cx, 0), u = s > 0 ? [z0, z1] : [-z1, -z0];
    courses(b, f, ...u, FLOOR + .3, TOP, brick); belts(b, f, ...u, STONE, [[TOP - .55, .22, .16]]);
  }
  addBox(b, cx - HW, cx + HW, -3.4, FLOOR + .3, Z0, Z1, shade(BASE, .85));
  hip(b, cx - HW, cx + HW, Z0, Z1, TOP + .32, 3.3, { ...sheet, step: 2.4, over: .5, fascia: .34, fasciaHex: STONE });
}

// Stair block behind, as mapped. Its height and windows are estimated.
{
  const x0 = -23, x1 = -13.4, z = -24.4, f = wallFrame('back', -z);
  banded(b, f, -x1, -x0, 0, 11.4, spread(-x1, -x0, 3).flatMap(u => floors.map(y => ({ u, y, ...sash }))), brick);
  for (const [side, x] of [['left', x0], ['right', x1]]) courses(b, wallFrame(side, Math.abs(x) * (side === 'left' ? 1 : -1)), side === 'left' ? z : Z, side === 'left' ? -Z : -z, 0, 11.4, brick);
  addBox(b, x0 - .25, x1 + .25, 11.4, 11.75, z - .25, -Z, STONE, 0, { bottom: true });
  addBox(b, x0, x1, -3.4, 0, z, -Z, BASE);
}

// Clipped pines of the front garden, round shrubs.
[[-14.4, 4.2], [14.4, 4.4]].forEach(([x, h], i) => cloudPine(k, x, Z + 2.9, h, { seed: i + 2 }));
for (const x of [-22.6, -14, 14, 22.8]) shrub(k, x, Z + 2.2, .75, { seed: Math.round(x + 40) });
for (const x of [-35, -28.4, 28.4, 35]) shrub(k, x, Z1 + 1.4, .8, { h: 1.1, seed: Math.round(x + 40) });
panel(b, wallFrame('front', FRONT), -2.8, -2.2, 1.6, 2, .03, 0x4b4038);

await publish(b, {
  id: 'gwangju-jnu-humanities-hall', record: '79-0000960000000-24', name: '광주 전남대학교 인문대학 1호관', en: 'Chonnam National University Humanities Building 1', gu: '광주 북구', enGu: 'Buk-gu, Gwangju',
  ...placeAt([35.177376, 126.904637], .7443, [1.2, -1]),
  footprint: [[-39.4, -18.6], [-24.6, -18.6], [-24.6, -24.8], [-12.6, -24.8], [-12.6, -18.6], [39.6, -18.6], [39.6, 17], [-39.4, 17]],
  coll: [[-X, X, -Z, FRONT, EAVE], [X, 38.2, Z0, Z1, 6.5], [-38.2, -X, Z0, Z1, 6.5], [-23, -13.4, -24.4, -Z, 11.4]],
  documented: 'First building of the university, 1955, designed by a Gwangju architect and built with bricks from a kiln set up for it: three storeys in the middle, single storey lecture halls at both ends, 4,342.9 m2, pointed arch at the entrance, rectangular, round and arched windows.',
  estimated: 'heights, number of window bays, the south-east side as the front, the drawing of the central gable (small in the photographs), the rear stair block, planting.',
});
