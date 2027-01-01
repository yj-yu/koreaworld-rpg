// Main hall of the former Mokpo Normal School (1954): a long two storey building of honey-coloured local granite on the slope
// below Yangeulsan, a steep gable over a heavy entrance canopy, stone chimneys along the roof, and red autumn creeper.
import { addBox, addStrut, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { courses, raking, wall } from '../modern-west/parts-walls.mjs';
import { cone, downpipe, palm } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { chimney, crossGable, hip } from './parts-roofs.mjs';
import { banded, blockBase, piers, slab, spread } from './parts-walls.mjs';
import { blocks, creeper } from './parts-stonework.mjs';
import { kitOf, placeAt, publish, start } from './parts-site.mjs';

const b = start(54), k = kitOf(b), STONE = 0xb39d72, RENDER = 0xa39a86, PALE = 0xd6d1c2, ROOF = 0x5f5355, WHITE = 0xe4e5e0, DARK = 0x4a4038;
const X = 53, Z = 6.85, FLOOR = .7, EAVE = 8.3, RISE = 4.4, DEEP = -6.4, CX = -8.1, W = 3.9, FRONT = Z + 1.1, APEX = 12.55, SPLIT = 17;
const ashlar = { hex: STONE, row: .55, run: 3, amount: .1 }, sash = { w: 1.05, h: 2.1, cols: 2, rows: 1, meet: .68, frame: WHITE, lit: .3, depth: .24 }, low = 1.6, up = 5.25;
const front = wallFrame('front', Z), rear = wallFrame('back', Z), left = wallFrame('left', X), right = wallFrame('right', X);
const both = U => U.flatMap(u => [{ u, y: low, ...sash }, { u, y: up, ...sash }]), sills = (f, O) => { for (const o of O) slab(b, f, o.u - o.w / 2 - .12, o.u + o.w / 2 + .12, o.y - .16, o.y, .1, shade(STONE, 1.12)); };
const holesOf = O => O.map(o => [o.u - .5, o.u + .5, o.y + .1, o.y + o.h - .1]);
const base = (f, u0, u1) => blockBase(b, f, u0, u1, DEEP + 3.4, FLOOR, shade(STONE, .86), { row: .9, len: 3.6 });

// ---- ashlar part of the front, left and right of the entrance, windows in pairs ----
const pairs = (u0, u1, n) => spread(u0, u1, n).flatMap(m => [m - .85, m + .85]);
const west = both(pairs(-X + 4.6, CX - W, 9)), east = both(pairs(CX + W, SPLIT, 5));
const corner = { u: -X + 2.6, y: FLOOR, w: 1.7, h: 2.5, kind: 'door', leaves: 2, glass: .8, hex: 0x3c3f40, lit: .8 }, high = [-X + 2, -X + 3.4].map(u => ({ u, y: 4.9, ...sash, h: 2.5, w: .8, cols: 1 }));
banded(b, front, -X, CX - W, FLOOR, EAVE, [...west, corner, ...high], { ...ashlar, run: 7, row: 1.2 }); banded(b, front, CX + W, SPLIT, FLOOR, EAVE, east, { ...ashlar, run: 7, row: 1.2 });
sills(front, [...west, ...east]); base(front, -X, CX - W); base(front, CX + W, SPLIT);
// Side entrance near the left corner under a thin concrete hood.
bar(b, front, -X + .7, -X + 5, 3.5, 3.72, 0, 1.6, PALE); addStrut(b, [-X + 1, FLOOR, Z + 1.4], [-X + 1, 3.5, Z + 1.4], .05, DARK);
addBox(b, -X + .8, -X + 4.6, DEEP, FLOOR, Z, Z + 1.7, shade(PALE, .9)); steps(b, { u: -X + 2.7, w: 3.4, edge: Z + 1.7, y0: -2.5, y1: FLOOR, n: 18, tread: .3, hex: PALE, cheek: false, base: DEEP });

// ---- right part: rendered fields with three windows between stone strips, stone base and corner ----
{
  const n = 6, w = (X - 1 - SPLIT) / n, mids = spread(SPLIT, X - 1, n), O = both(mids.flatMap(m => [-1.25, 0, 1.25].map(s => m + s)));
  banded(b, front, SPLIT, X, FLOOR + .55, EAVE, O, { hex: RENDER, row: 2, run: 9, amount: .03 });
  courses(b, front, SPLIT, X, FLOOR, FLOOR + .55, ashlar); base(front, SPLIT, X);
  for (const m of mids) for (const y of [low, up]) slab(b, front, m - 1.9, m + 1.9, y - .18, y, .1, STONE, { under: true });
  for (let i = 0; i <= n; i++) { const u = SPLIT + w * i; if (i % 2 === 0) downpipe(b, front, u, -2, EAVE - .4, 0x7a4a36); }
  blocks(b, front, X - 1, X, FLOOR, EAVE, { hex: STONE, out: .08, len: 1, row: .55 });
}
// ---- right end: windowless ashlar with six upright ribs and two shuttered openings ----
{
  courses(b, right, -Z, Z, FLOOR, EAVE, { ...ashlar, amount: .13 }); base(right, -Z, Z);
  piers(b, right, spread(-2.9, 3.9, 6), .42, FLOOR, EAVE - .3, .3, shade(STONE, .92));
  for (const [u, w] of [[-4.9, 2.6], [5.3, 1.9]]) { panel(b, right, u - w / 2, u + w / 2, -2.4, 2.9, .11, 0xaaa79c); for (let y = -2.1; y < 2.8; y += .45) panel(b, right, u - w / 2, u + w / 2, y, y + .05, .13, 0x85827a); slab(b, right, u - w / 2 - .2, u + w / 2 + .2, 2.9, 3.3, .2, shade(STONE, 1.1), { under: true }); }
}
// ---- left end and rear ----
const endO = both([-3.6, 3.6]).filter(o => o.y === up); banded(b, left, -Z, Z, FLOOR, EAVE, endO, { ...ashlar, run: 2.6 }); sills(left, endO); base(left, -Z, Z);
{
  const O = [...pairs(-X + 1, 3.6, 12), ...pairs(12.6, X - 1, 9)].flatMap(u => [{ u, y: 3.15, ...sash, h: 1, rows: 1, meet: 0 }, { u, y: up, ...sash }]); banded(b, rear, -X, X, FLOOR, EAVE, O, { ...ashlar, run: 12, row: 2.4 }); base(rear, -X, X);
  // Rear entrance, a flight above the front because the yard behind lies higher: canopy on two posts, thicker at the foot than at the head.
  const LAND = 2.7, u = -CX, f = (v, y, d) => rear(u + v, y, d);
  bar(b, f, -1.5, 1.5, LAND, 5, .02, .06, 0x3c4346, 1); for (const v of [-1.5, -.5, .5, 1.5]) panel(b, f, v - .05, v + .05, LAND, 5, .09, WHITE); bar(b, f, -3.4, 3.4, 5.2, 5.65, 0, 3, PALE); for (const v of [-1.6, 0, 1.6]) panel(b, f, v - .5, v + .5, 6, 7.5, .05, 0x46545c, 1);
  for (const s of [-1, 1]) {
    const R = (y, r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [CX + s * 2.7 + p, y, -Z - 2.5 + q]), A = R(LAND - .2, .48), B = R(5.2, .2);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, A[j], A[i], B[i], B[j], shade(PALE, .9 + i * .04)); }
  }
  addBox(b, CX - 3.4, CX + 3.4, DEEP, LAND, -Z - 3.1, -Z, shade(PALE, .85)); addBox(b, CX - 4, CX + 4, DEEP, LAND - .18, -Z - 3.5, -Z, shade(PALE, .8));
}
addBox(b, -X, X, DEEP, FLOOR, -Z, Z, shade(STONE, .7));

// ---- roof: hipped, brown sheet, with stone chimneys behind the front eave ----
const metal = { hex: ROOF, step: 2.9, rib: .07 }, OV = .85, main = z => EAVE + RISE * (Z + OV - z) / (Z + OV);
hip(b, -X, X, -Z, Z, EAVE, RISE, { ...metal, over: OV, fascia: .3, fasciaHex: DARK });
for (const x of [-42.5, -31, -20, 8, 20.5]) { chimney(b, x, 3.6, 1.05, 1.05, main(3.6) - .6, main(3.6) + 1.7, STONE, { cap: shade(STONE, 1.15) }); bar(b, wallFrame('front', 4.125, x), -.6, .6, main(3.6) + 1.15, main(3.6) + 1.3, 0, .07, shade(STONE, .85)); }

// ---- entrance block: ashlar up into a steep gable, tall middle window, canopy on square posts ----
{
  const f0 = wallFrame('front', FRONT), f = (u, y, d) => f0(CX + u, y, d), top = [[-W, EAVE], [0, APEX], [W, EAVE]], T = [-1.7, 0, 1.7].map(u => ({ u, y: up + .1, ...sash, h: 2.3, w: 1.15 })), slit = { u: 0, y: 9.5, ...sash, w: .7, h: 1.5, cols: 1, meet: 0 };
  const door = { u: 0, y: FLOOR, w: 3.2, h: 2.8, kind: 'door', leaves: 4, glass: .85, hex: 0xd6d8d4, lit: 1, depth: .3 };
  wall(b, f, -W, W, FLOOR, APEX, [...T, slit, door], { ...ashlar, run: 1.7, amount: .15, top }); for (const o of [...T, slit]) slab(b, f, o.u - .75, o.u + .75, o.y - .16, o.y, .12, shade(STONE, 1.12), { under: true });
  for (const s of [-1, 1]) { const g = wallFrame(s > 0 ? 'right' : 'left', W, CX), u = s > 0 ? [-FRONT, -Z] : [Z, FRONT]; courses(b, g, ...u, DEEP, EAVE, ashlar); }
  raking(b, f, top, DARK, { layers: [[-.1, .1, .5]], back: -.2 });
  crossGable(b, CX, W, EAVE, APEX, FRONT, main, { ...metal, over: .55, end: .5, edge: DARK, under: shade(DARK, 1.2) });
  courses(b, f, -W, W, DEEP, FLOOR, { ...ashlar, row: .8 });
  const D = 13.1, w = 4.4;
  addBox(b, CX - w, CX + w, 3.75, 4.55, FRONT, D, 0xa58d80, 0, { bottom: true }); addBox(b, CX - w - .15, CX + w + .15, 4.55, 4.75, FRONT, D + .15, shade(PALE, .95), 0, { bottom: true });
  for (const s of [-1, 1]) for (const z of [D - .7, FRONT + 1]) { addBox(b, CX + s * (w - .7) - .3, CX + s * (w - .7) + .3, FLOOR, 3.75, z - .3, z + .3, WHITE); addBox(b, CX + s * (w - .7) - .42, CX + s * (w - .7) + .42, FLOOR, FLOOR + .5, z - .42, z + .42, PALE); }
  addBox(b, CX - w, CX + w, DEEP, FLOOR, FRONT, D, shade(STONE, .95)); steps(b, { u: CX, w: 6.4, edge: D, y0: -3, y1: FLOOR, n: 21, tread: .32, hex: PALE, cheek: false, base: DEEP });
}

// ---- creeper: red where the sun reaches it, green and brown below, nothing on the rendered part ----
const AUTUMN = [0x6c2b24, 0x82372a, 0x5e3826, 0x4c5130, 0x73452e], big = { w: 1.1, h: .98, d: .12, tones: AUTUMN };
creeper(b, front, -X + .2, CX - W, FLOOR - .2, EAVE - .1, { ...big, cover: u => .86 + .16 * Math.sin(u * .8), holes: [...holesOf([...west, ...high]), [-X, -X + 5.4, 0, 4.6]] });
creeper(b, front, CX + W, SPLIT + 1.5, FLOOR, EAVE - .1, { ...big, cover: u => .95 - Math.max(0, u - 8) * .06, holes: holesOf(east) });
creeper(b, left, -1.5, Z, 1.2, EAVE - .1, { ...big, cover: u => .25 + (u + 1.5) * .09, holes: holesOf(endO) });
creeper(b, (u, y, d) => [CX + u, y, FRONT + d], -W, W, 7.7, 11.4, { ...big, w: .7, h: .6, cover: u => .75, holes: [[-.45, .45, 9.4, 11.1], ...[-1, 1].flatMap(s => [[1, 9], [2, 10]].map(([v, y]) => (s < 0 ? [-W, v - W, y, 13] : [W - v, W, y, 13])))] });

// Palms at the entrance, clipped cypresses and shrubs along the wall, on a bank that falls towards both ends.
const bank = x => -1.6 - Math.abs(x + 5) * .02;
for (const [x, h] of [[-1.6, 5.2], [-15.4, 4.4]]) palm(b, x, Z + 5.4, h, -2.4);
for (const [x, h] of [[-38, 3.4], [-24, 3.8], [5, 3], [13, 2.6]]) cone(b, x, Z + 2, .95, h, bank(x));
for (const x of [-44, -30, -18, 1.5, 9]) shrub(k, x, Z + 1.9, .85, { y: bank(x), seed: Math.round(x + 60) });

await publish(b, {
  id: 'mokpo-normal-school-hall', record: '79-0002390000000-36', name: '구 목포사범학교 본관', en: 'Main Hall of the Former Mokpo Normal School', gu: '목포', enGu: 'Mokpo',
  ...placeAt([34.809017, 126.403952], -.5414, [2.2, 2.8]), yOff: -.6,
  footprint: [[-53.8, -7.7], [CX - 4.2, -7.7], [CX - 4.2, -10.5], [CX + 4.2, -10.5], [CX + 4.2, -7.7], [53.8, -7.7], [53.8, 7.8], [-3, 7.8], [-3, 13.6], [-13.2, 13.6], [-13.2, 7.8], [-53.8, 8.8]],
  coll: [[-X, X, -Z, Z, EAVE], [CX - W, CX + W, Z, FRONT, 11], [CX - 4.1, CX - 3.3, 12, 12.8, 4.7], [CX + 3.3, CX + 4.1, 12, 12.8, 4.7]],
  documented: 'Built in 1954 as the main hall of the normal school with granite quarried around Mokpo, two storeys, 955 m2 built over, 2,042 m2 in all, gable and heavy canopy at the front entrance, rear canopy on posts that are larger at the foot than at the head.',
  estimated: 'heights, number of windows, the middle of the entrance front (seen only from the side), the rear wall, where the rear entrance stands, the autumn colour of the creeper as in the photographs.',
});
