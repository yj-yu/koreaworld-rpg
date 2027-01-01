// Old main hall of Jeonbuk National University, Jeonju: two storeys of pale stone in a stripped classical order, flat giant
// piers round the whole building, a portico on two stout columns, and creeper that has covered most of the front and the ends.
import { addBox, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { lathe, letters } from '../../../lib/modern-kit.mjs';
import { bollard, planter } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { hip } from './parts-roofs.mjs';
import { banded, blockBase, piers, slab } from './parts-walls.mjs';
import { creeper } from './parts-stonework.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(51), k = kitOf(b), STONE = 0xb3a78d, PALE = 0xc6bca4, FRAME = 0xd3d8d4, X = 20.5, Z = 8.75, FLOOR = .95, EAVE = 9;
const wallOf = { hex: STONE, row: .62, run: 2.6, amount: .06 }, low = 1.75, up = 5.65;
const sash = { w: .95, h: 2.35, cols: 1, rows: 1, meet: .7, frame: FRAME, lit: .35, depth: .3 };
const frames = { front: wallFrame('front', Z), back: wallFrame('back', Z), left: wallFrame('left', X), right: wallFrame('right', X) };

// Bays between giant piers: a pair of narrow windows on each floor in a slightly sunk field, a plain panel between the floors.
const long = [-19.9, -14.3, -9, -3.7, 3.7, 9, 14.3, 19.9], short = [-8.15, -2.75, 2.75, 8.15];
function order(f, half, P, { skip = () => false, extra = [] } = {}) {
  const mid = P.slice(1).map((u, i) => (u + P[i]) / 2), O = mid.flatMap(m => [low, up].filter(y => !skip(m, y)).flatMap(y => [-.8, .8].map(s => ({ u: m + s, y, ...sash }))));
  banded(b, f, -half, half, FLOOR, EAVE, [...O, ...extra], wallOf);
  piers(b, f, P, .85, FLOOR - .1, EAVE - .75, .32, PALE);
  for (const m of mid) {
    if (!skip(m, low)) slab(b, f, m - 1.5, m + 1.5, low - .2, low, .12, PALE, { under: true });
    slab(b, f, m - 1.5, m + 1.5, up - .2, up, .12, PALE, { under: true }); slab(b, f, m - 1.7, m + 1.7, 4.35, 4.55, .08, shade(STONE, .9), { under: true });
  }
  // Architrave and frieze in two flat steps.
  slab(b, f, -half, half, EAVE - .75, EAVE - .42, .36, PALE, { under: true }); slab(b, f, -half, half, EAVE - .42, EAVE - .3, .44, shade(PALE, 1.06), { under: true });
  blockBase(b, f, -half, half, -.3, FLOOR, shade(STONE, .92), { len: 1.7, row: .42, amount: .08 });
  return O.map(o => [o.u - .75, o.u + .75, o.y - .1, o.y + 2.5]);
}
const middle = m => Math.abs(m) < .1;
const holes = {
  front: order(frames.front, X, long, { skip: middle }),
  back: order(frames.back, X, long, { skip: (m, y) => middle(m) && y === low, extra: [{ u: 0, y: FLOOR, w: 1.9, h: 2.5, kind: 'door', leaves: 2, glass: .75, hex: 0x8c9290, lit: 1 }] }),
  left: order(frames.left, Z, short),
  right: order(frames.right, Z, short, { skip: (m, y) => middle(m) && y === low, extra: [{ u: 0, y: FLOOR, w: 1.3, h: 2.4, kind: 'door', leaves: 1, glass: .7, hex: 0x5c6f78, lit: .5 }] }),
};
addBox(b, -X, X, -3.4, FLOOR, -Z, Z, shade(STONE, .8));
hip(b, -X, X, -Z, Z, EAVE + .02, 1.7, { hex: 0xc9ccca, step: 2.2, rib: .05, over: .75, fascia: .32, fasciaHex: 0xb9b9b2, ridgeR: .07 });

// Middle of the front: tall fins before the stair window, over the portico.
{
  const f = frames.front;
  panel(b, f, -2.6, 2.6, 5.4, 8, .03, 0x4a5860, 2);
  for (let i = 0; i < 7; i++) bar(b, f, -2.6 + i * .82, -2.6 + i * .82 + .28, 5.3, 8.1, .03, .42, PALE);
  slab(b, f, -2.9, 2.9, 5.05, 5.3, .45, PALE, { under: true });
  // Doorway: four glazed leaves between splayed, fluted jambs.
  const y1 = FLOOR + 3, P = (u, y, d) => f(u, y, d);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const [u0, d0, u1, d1] = [1.75 + i * .16, .06 + i * .13, 1.75 + (i + 1) * .16, .06 + (i + 1) * .13], q = [P(s * u0, FLOOR, d0), P(s * u1, FLOOR, d1), P(s * u1, y1, d1), P(s * u0, y1, d0)];
    b.pushQuad(0, ...(s > 0 ? q : q.reverse()), shade(PALE, i % 2 ? .82 : 1.02));
  }
  for (const s of [-1, 1]) bar(b, f, s > 0 ? 2.87 : -3.9, s > 0 ? 3.9 : -2.87, FLOOR, y1, 0, .98, PALE);
  panel(b, f, -1.75, 1.75, FLOOR, y1, .06, 0x55666c, 2); for (let i = 0; i <= 4; i++) panel(b, f, -1.75 + i * .875 - .045, -1.75 + i * .875 + .045, FLOOR, y1, .1, FRAME); panel(b, f, -1.75, 1.75, y1 - .12, y1, .1, FRAME);
}
// Portico: stout columns, fluted only at the foot, on pedestals with a flared toe; an entablature of three broad steps.
{
  const D = Z + 3.9, W = 3.75, top = 4.05;
  for (const s of [-1, 1]) {
    const x = s * 3.05, z = D - .75;
    addBox(b, x - .72, x + .72, -3, .95, z - .72, z + .72, PALE); addBox(b, x - .62, x + .62, .95, 1.1, z - .62, z + .62, shade(PALE, 1.05));
    lathe(b, x, z, [[.56, 1.1], [.55, 1.75]], (j, i) => (i % 2 ? '#a89d86' : '#d2c9b4'), { sides: 24, smooth: false });
    lathe(b, x, z, [[.55, 1.75], [.53, 2.6], [.47, top - .12], [.6, top]], '#cdc4b0', { sides: 16 });
    const q = [[x - .45, .45, z + .72], [x + .45, .45, z + .72], [x + .6, -.05, z + 1.35], [x - .6, -.05, z + 1.35]]; b.pushQuad(0, q[3], q[2], q[1], q[0], PALE);
    for (const u of [-1, 1]) { const foot = [x + u * .52, -.6, z + .72]; b.pushTri(0, ...(u < 0 ? [foot, q[3], q[0]] : [foot, q[1], q[2]]), shade(PALE, .85)); }
  }
  [[0, .42, 0], [.42, .8, .14], [.8, 1.2, .3]].forEach(([y0, y1, o], i) => addBox(b, -W - o, W + o, top + y0, top + y1, Z, D + o, shade(PALE, .92 + i * .05), 0, { bottom: true }));
  addBox(b, -W, W, -3, FLOOR, Z, D - 1.45, shade(STONE, .95)); steps(b, { u: 0, w: 4.6, edge: D - 1.45, y0: 0, y1: FLOOR, n: 5, tread: .36, hex: 0x9b9c98, cheek: false });
  // Name boards hung on both jambs, white letters on dark red; the right one is not legible and only hinted at.
  for (const s of [-1, 1]) panel(b, frames.front, s * 3.38 - .24, s * 3.38 + .24, 1.55, 3.6, 1, 0x4c2a2c);
  [...'교수학습개발센터'].forEach((c, i) => letters(b, c, { x: -3.38, y: 3.3 - i * .24, z: Z + 1.01, h: .19, hex: '#e4ded0', depth: .01 }));
  for (let i = 0; i < 7; i++) for (const [a, c, y, h] of [[-.08, .08, .14, .03], [-.08, .08, 0, .03], [-.015, .015, 0, .17]]) panel(b, frames.front, 3.38 + a, 3.38 + c, 3.28 - i * .27 + y, 3.28 - i * .27 + y + h, 1.02, 0xe4ded0);
  const g = wallFrame('front', D + .3); creeper(b, g, -W - .3, W + .3, 3.95, 5.35, { cover: u => .55 + .4 * Math.cos(u * 1.7) ** 2, w: .5, h: .3, d: .03, bulge: .2 });
}

// Creeper: thick on the ends, in hanging curtains on the front, only at the corner of the rear.
const curtain = u => .74 + .3 * Math.sin(u * 1.9 + 1) * Math.sin(u * .7), big = { w: .8, h: .72, d: .38 };
const portal = [[-3.9, 3.9, 0, 5.6], [-2.9, 2.9, 5, 8.2]];
creeper(b, frames.front, -X - .2, X + .2, .8, EAVE - .1, { ...big, cover: curtain, holes: [...holes.front.filter((_, i) => i % 5 !== 2), ...portal] });
creeper(b, frames.left, -Z - .3, Z + .3, .5, EAVE - .1, { ...big, cover: u => .85 + .15 * Math.sin(u * 2), holes: holes.left.filter((_, i) => i % 3) });
creeper(b, frames.right, -Z - .3, Z + .3, 1.2, EAVE - .1, { ...big, cover: u => .78 + .14 * Math.sin(u * 1.3), holes: [...holes.right.filter((_, i) => i % 4), [-1.2, 1.2, 0, 4]] });
creeper(b, frames.back, -X - .2, -13.6, 3.4, EAVE - .1, { ...big, cover: u => .95 - (u + X) * .06, holes: holes.back.slice(0, 4) });

// Rear and side entrances, planted beds with clipped shrubs, bollards of the car park behind.
bar(b, frames.back, -2.2, 2.2, 3.75, 4.05, 0, 1.7, PALE);
steps(b, { u: 0, w: 3, edge: -Z, y0: 0, y1: FLOOR, n: 5, dir: 'z-', hex: 0x9b9c98 }); steps(b, { u: 0, w: 2, edge: X, y0: 0, y1: FLOOR, n: 5, dir: 'x+', hex: 0xaaa79c });
for (const s of [-1, 1]) {
  planter(b, s < 0 ? -X : 5.4, s < 0 ? -5.4 : X, Z + .5, Z + 3, .32, 0xb9b6ab);
  for (const [x, r] of [[7.4, 1], [10.4, 1.15], [13.6, 1.3], [17.4, 1.2]]) shrub(k, s * x, Z + 1.75, r, { y: .2, h: r * .9, seed: Math.round(x * 3 + s * 7 + 20) });
}
for (let x = 5; x < 20; x += 3) bollard(b, x, -Z - 4.2, .8, .12);

await publish(b, {
  id: 'jeonju-jbnu-old-main-hall', record: '79-0007650000000-35', name: '전북대학교 구 본관', en: 'Old Main Hall of Jeonbuk National University', gu: '전주', enGu: 'Jeonju',
  ...placeAt([35.844858, 127.127023], .2332, [-4.3, -1.25]),
  footprint: [[-21.4, -10.6], [22.4, -10.6], [22.4, 9.6], [21, 12], [-21, 12], [-21.4, 9.6]],
  coll: [[-X, X, -Z, Z, EAVE], [-3.8, -2.3, 11.1, 12.7, 5.2], [2.3, 3.8, 11.1, 12.7, 5.2]],
  documented: 'Symbolic building of the university, stone faced and symmetrical with a row of giant piers and columns, a simplified classicism on the way to modernism, two storeys.',
  estimated: 'heights, number of bays, the south side as the front, which windows the creeper leaves free, year of construction (not given in the record).',
});
