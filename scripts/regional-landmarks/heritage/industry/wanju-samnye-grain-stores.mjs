// Former grain stores of Samnye, Wanju: a yard of rice stores of the 1920s that is now a village of arts. Clay plastered and boarded
// timber stores under blue sheet metal, a masonry store with buttresses, a low store across the yard, and the open timber stage.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { toLocal } from '../../../lib/modern-kit.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { gable, gutter } from '../modern-east/parts-roofs.mjs';
import { door, sash } from '../modern-east/parts-openings.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { gableWall, cowl, line, panel, pitched } from './parts-gables.mjs';
import { BLUE, DARK, RUSTY, canopy, highFlap, pier, planks, railDoor } from './parts-stores.mjs';
import { edgeFrame, finish, groundLevel, turnedBlock } from './parts-site.mjs';

const { PI } = Math, k = new Kit({ seed: 580, rough: .88 }), lat = 35.906039, lon = 127.066153, ry = .7;
const CLAY = '#a89878', BASE = '#8a857b', BLOCK = '#b3aa97';
// Mapped outlines, metres east and south of the official point: front edge from left to right, depth behind it.
const lots = { long: [[-20.4, -21.6], [1.8, -40.3], 13.3], wide: [[26.3, 6.8], [7.2, 21.4], 16], low: [[9.9, -17.4], [20.2, -6.5], 7], brick: [[47.8, -24.2], [36.2, -4.4], 15] };
// The ground climbs to the east: every floor lies at the higher end of its front, with a loading platform along the lower end.
const G = Object.values(lots).map(([a, b]) => Math.max(0, ...groundLevel(lat, lon, ry, [toLocal(...a, ry), toLocal(...b, ry)])));
const [A, B, D, C] = Object.values(lots).map(([a, b, d], i) => ({ ...edgeFrame(k, ry, a, b, G[i]), d }));
const ends = (f, x, z) => [f.at(x, z, PI / 2), f.at(-x, z, -PI / 2)];
const coll = [], platform = (f, x, z) => f.box(-x, x, -3, .04, .02, z, '#9c968a', { skip: 'bn' });
platform(B.f, B.w / 2 - .5, 1.7); platform(D.f, D.w / 2, 1.1); platform(C.f, C.w / 2 - .5, 1.5);

// ---- long store: clay plastered body, its boarded aisle towards the yard under a second roof ------------------------------------------
{
  const { f, w, d } = A, X = w / 2 - .3, aisle = 3.2, Z = (d - aisle) / 2, body = f.at(0, -aisle - Z), top = 4.75;
  f.box(-X, X, -3, .25, -d, 0, BASE, { skip: 'b' }); body.box(-X, X, .25, top, -Z, Z, CLAY, { skip: 'btew' });
  const r = gable(body, { X, Z, top, pitch: .5, over: .55, end: .45, cover: BLUE, board: '#51453a' });
  for (const g of ends(body, X, 0)) {
    gableWall(g, -Z, Z, .25, line([-Z, top], [0, r.y - .05], [Z, top]), 0, CLAY, { holes: [[-.55, .55, 5.35, 6.05]] });
    highFlap(g, 0, 5.35, 1.1, .7); planks(g.at(0, .03), -Z, Z * .05, .1, 1.75, { tones: DARK, width: .45 });
    for (const [x, y, u, v] of [[-3.2, 3.3, 1.7, .5], [1.2, 2.2, 1.9, .7], [-1.3, 4.6, 1.3, .35]]) g.poly([[x, y, .008], [x + u, y + .1, .008], [x + u * .85, y + v, .008], [x + .15, y + v * .8, .008]], '#8f8062');
  }
  // The aisle: old upright boards with repairs, two entrances under short canopies.
  const holes = [[-6.4, -4.2, 0, 2.6], [2.6, 5, 0, 2.6]], ya = 3.3;
  planks(f, -X, X, .2, ya, { tones: RUSTY, holes, width: .36 }); f.box(-X, X, ya - .16, ya, 0, .07, '#4e4238', { skip: 'nb' }); f.box(-X, X, 1.5, 1.6, 0, .05, '#4e4238', { skip: 'new' });
  for (const [i, [a, b]] of holes.entries()) { door(f.at(0, -.35), (a + b) / 2, b - a - .2, 2.35, { y: .2, hex: '#54473c', glaze: .35, lit: !i }); for (const [x, s] of [[a, 1], [b, -1]]) { const q = [[x, .2, -.4], [x, .2, 0], [x, 2.6, 0], [x, 2.6, -.4]]; f.poly(s < 0 ? q : q.reverse(), '#3b322b'); } canopy(f, a - .5, b + .5, 2.98, 2.72, 1.2); }
  for (const x of [-11.5, 8.2, 11.6]) sash(f, x, 1.75, 1.3, .8, { cols: 3, rows: 2, hex: '#6d5f50', rail: 0 });
  for (const [g, s] of [[f.at(X, -aisle / 2, PI / 2), -1], [f.at(-X, -aisle / 2, -PI / 2), 1]]) planks(g, -aisle / 2, aisle / 2, .26, x => 3.67 - s * x * .3, { tones: RUSTY });
  canopy(f.at(0, -aisle), -X - .4, X + .4, 4.35, 3.18, aisle + .55, { wood: '#54483c' });
  for (const x of [-9, 0, 9]) { cowl(body, x, r.y + .1, 0, 1.15); highFlap(f.at(0, -aisle), x + 3, 4.36, .9, .26); }
  for (const x of [-11, -5.5, 0, 5.5, 11]) highFlap(body.at(0, -Z, PI), x, 3.55, .95, .6);
  coll.push(turnedBlock(f, -X, X, -d, 0, r.y - 1));
}

// ---- wide store: dark boards, steep roof, a canopy along the whole front ---------------------------------------------------------
{
  const { f, w, d } = B, X = w / 2 - .4, Z = d / 2 - .4, c = f.at(0, -d / 2), top = 4, F = c.at(0, Z);
  c.box(-X, X, -3, .3, -Z - .05, Z + .05, BASE, { skip: 'b' });
  const r = gable(c, { X, Z, top, pitch: .5, over: .6, end: .5, cover: BLUE, board: '#3b352f' }), holes = [[-4.8, -2.2, 0, 2.7], [3.2, 6.2, 0, 2.7]];
  planks(F, -X, X, .3, top, { tones: DARK, holes, width: .48 }); planks(c.at(0, -Z, PI), -X, X, .3, top, { tones: DARK, width: .6, strips: false });
  for (const g of ends(c, X, 0)) { gableWall(g, -Z, Z, .3, line([-Z, top], [0, r.y], [Z, top]), 0, '#8d8068'); planks(g.at(0, .03), -Z, Z, .2, 2.6, { tones: DARK, width: .6, strips: false }); g.box(-Z, Z, 2.55, 2.7, 0, .12, '#3b352f', { skip: 'n' }); highFlap(g, 0, 5.4, 1.4, .9); for (const x of [-4.6, 4.6]) highFlap(g, x, 3.2, 1, .7); }
  for (const [a, b] of holes) sash(F.at(0, -.2), (a + b) / 2, .3, b - a, 2.4, { cols: 4, rows: 2, hex: '#38332f', border: .05, rail: 0, lit: true });
  for (const x of [-8.4, -.4, 9.2]) { sash(F, x, 1.2, 2.2, 1.15, { cols: 2, rows: 1, hex: '#d9d6cc', border: .07, rail: 0 }); }
  railDoor(F, 9.9 - .2, 2.4, 2.3, { y: .3, tones: ['#c9762c', '#bd6c27', '#d08036'] });
  canopy(F, -X, X, 3.72, 3.05, 1.9, { wood: '#3f3832' }); for (const x of [-7, 0, 7]) cowl(c, x, r.y + .1, 0, 1.3);
  gutter(c, -X - .4, X + .4, r.eave, Z + .6, [], { hex: '#2d6791', wall: Z });
  coll.push(turnedBlock(f, -X - .4, X + .4, -d + .4, -.4, r.y - 1.5));
}

// ---- low store closing the yard on its long side ------------------------------------------------------------------------------------
{
  const { f, w, d } = D, X = w / 2, Z = d / 2, c = f.at(0, -Z), top = 2.75;
  c.box(-X, X, -3, .2, -Z, Z, BASE, { skip: 'b' }); const r = gable(c, { X, Z, top, pitch: .36, over: .45, end: .35, cover: BLUE, board: '#3b352f' });
  planks(f, -X, X, .15, top, { tones: DARK, width: .5, holes: [[-1.2, 1.2, 0, 2.3]] }); door(f.at(0, -.1), 0, 2.4, 2.1, { y: .15, hex: '#4a433c', glaze: .15, lit: true, rows: 2 });
  planks(c.at(0, -Z, PI), -X, X, .15, top, { tones: DARK, width: .6, strips: false });
  for (const g of ends(c, X, 0)) { gableWall(g, -Z, Z, .15, line([-Z, top], [0, r.y], [Z, top]), 0, '#443b35'); sash(g, 0, 1.1, 1, .95, { cols: 2, rows: 2, hex: '#e2dfd6', rail: 0 }); }
  for (const x of [-5, -3, 3, 5]) sash(f, x, 1.05, 1.25, 1, { cols: 2, rows: 2, hex: '#6d6256', rail: 0 });
  coll.push(turnedBlock(f, -X, X, -d, 0, 3));
}

// ---- masonry store: rendered blocks between buttresses, small high windows, two tall plank doors ----------------------------------------
{
  const { f, w, d } = C, X = w / 2 - .4, Z = d / 2 - .4, c = f.at(0, -d / 2), top = 4.6, r = gable(c, { X, Z, top, pitch: .48, over: .5, end: .3, cover: BLUE, board: '#6b6252' });
  c.box(-X, X, -3, top, -Z, Z, BLOCK, { skip: 'btew', low: .86 });
  for (const s of [0, PI]) { const g = c.at(0, s ? -Z : Z, s); range(6, i => pier(g, -X + .35 + i * (2 * X - .7) / 5, .6, 3.9, .55, '#a89e8a')); g.box(-X, X, -.5, .55, 0, .07, '#938b7c', { skip: 'nb' }); }
  const F = c.at(0, Z); for (const x of [-4.2, 4.2]) { railDoor(F, x, 2.1, 2.9, { y: .1, tones: ['#66563f', '#705f47', '#5b4d3a'], leaves: 2 }); canopy(F, x - 1.6, x + 1.6, 3.65, 3.4, 1.1); }
  for (const g of [F, c.at(0, -Z, PI)]) for (const x of [-8.7, 0, 8.7]) highFlap(g, x, 3.35, .9, .6);
  for (const g of ends(c, X, 0)) { gableWall(g, -Z, Z, -3, line([-Z, top], [0, r.y], [Z, top]), 0, BLOCK); pier(g, -Z + .3, .6, 3.9, .5, '#a89e8a'); pier(g, Z - .3, .6, 3.9, .5, '#a89e8a'); highFlap(g, 0, 5.7, 1.1, .8); for (const y of [1.4, 2.7, 4]) g.box(-Z + .6, Z - .6, y, y + .025, 0, .012, '#968d7b', { skip: 'nbt' }); }
  for (const x of [-6, 0, 6]) cowl(c, x, r.y + .1, 0, 1.2);
  coll.push(turnedBlock(f, -X, X, -d + .4, -.4, r.y - 1.4));
}

// ---- open stage of heavy new timber, facing the yard ---------------------------------------------------------------------------------
{
  const f = k.at(-15, -5, PI / 2), WOOD = '#b87a3e', X = 6.4, Z = 4, eave = 4.1, peak = 7, t = { L: [-X - .8, eave - .34], R: [0, peak], E: [X + .8, eave - .34] };
  f.box(-X - 2.2, X, -2.5, .7, -Z, Z + .5, '#4a3429', { skip: 'b' }); f.box(-X - 1.8, X - .4, -2.5, .35, Z + .5, Z + .95, '#5a4033', { skip: 'bn' });
  for (const z of [-Z + .3, 0, Z - .1]) {
    for (const x of [-X + .3, X - .3]) f.box(x - .19, x + .19, .7, eave, z - .19, z + .19, WOOD, { skip: 'bt', amt: .1 });
    f.beam([-X, eave, z], [X, eave, z], .24, .34, WOOD, { ends: 'both' }); f.box(-.1, .1, eave, peak - .2, z - .1, z + .1, WOOD, { skip: 'bt' });
    for (const s of [-1, 1]) { f.beam([0, peak - .22, z], [s * (X + .7), eave - .02, z], .2, .28, WOOD, { ends: 'q' }); for (const [a, b] of [[0, .32], [.32, .62]]) strut(f, [s * X * (a + .02), eave + .15, z], [s * X * b, eave + (peak - eave) * (1 - b) - .15, z], .13, WOOD); f.box(s * X * .32 - .07, s * X * .32 + .07, eave, eave + (peak - eave) * .66, z - .07, z + .07, WOOD, { skip: 'bt' }); }
  }
  const SHEET = { ...BLUE, lo: '#8d8577', hi: '#a0978a', ridge: '#7d7568', under: '#c08a52', edge: '#8a5a30' };
  pitched(f, { ...t, zf: Z + .5, zb: -Z - .3, cover: SHEET, barge: '#8f5c31', thick: .1 });
  for (const z of [-Z + .3, Z - .1]) f.box(-X - 2, -X - 1.75, .7, 3.05, z - .12, z + .12, WOOD, { skip: 'bt' }); // side aisle on the left
  f.poly([[-X - 2.3, 3.1, -Z], [-X - 2.3, 3.1, Z + .3], [-X + .2, 3.95, Z + .3], [-X + .2, 3.95, -Z]], SHEET.lo); f.poly([[-X + .2, 3.87, -Z], [-X + .2, 3.87, Z + .3], [-X - 2.3, 3.02, Z + .3], [-X - 2.3, 3.02, -Z]], SHEET.under); f.beam([-X - 2.3, 3.04, Z + .32], [-X + .2, 3.89, Z + .32], .07, .22, '#8f5c31');
  panel(f.at(0, -Z + .5), -X + .5, X - .5, .7, 3.4, '#cfc8ba'); f.poly([[-2.6, 1, -Z + .52], [2.6, 1, -Z + .52], [2.6, 3.1, -Z + .52], [-2.6, 3.1, -Z + .52]], '#a83a63'); panel(f.at(0, -Z + .3, PI), -X, X, .7, 3.6, '#7d5a3a');
  coll.push(turnedBlock(f, -X - 2.2, X, -Z, Z + .5, .7));
}

// Yard: slabs laid flush in front of the stage, a lamp, trees by the drive.
range(5, i => range(7, j => { const x = -7.4 + i * 2.2, z = -11.5 + j * 2.2; k.box(x, x + 2.16, -1, .06 + Math.max(0, G[2]) * Math.max(0, (x + 2) / 22), z, z + 2.16, '#b0aca2', { amt: .06 }); }));
for (const [x, z] of [[-3.4, -26.5], [9, 14.5]]) { k.cyl(x, z, -1, 4.6, .07, .05, 6, '#c9c9c4'); strut(k, [x, 4.6, z], [x + .8, 4.75, z], .06, '#c9c9c4'); k.box(x + .55, x + 1.05, 4.62, 4.74, z - .14, z + .14, '#d5d2c6'); k.poly([[x + .58, 4.61, z - .12], [x + 1.02, 4.61, z - .12], [x + 1.02, 4.61, z + .12], [x + .58, 4.61, z + .12]], '#e8dfc4', 2); }
for (const [x, z, r] of [[-5, -25.5, .7], [14.5, 14.8, .6], [16, 14.4, .5]]) shrub(k, x, z, r, { seed: x + 9 | 0 });

const ring = [[-29.6, -32], [-6.9, -51.2], [2.6, -40.4], [15.2, -23], [26, -11.4], [35, -5.4], [47.6, -25], [61.6, -16.8], [49.4, 4], [36, -3.6], [26.6, 6], [36.6, 19.6], [16.9, 34.8], [-16, 24], [-30, 0]];
await finish(k, { id: 'wanju-samnye-grain-stores', name: '완주 구 삼례 양곡창고', en: 'Former Samnye Grain Stores, Wanju', gu: '완주', lat, lon, ry, code: '79-580, Wanju',
  footprint: ring.map(p => toLocal(...p, ry)), coll, near: 1500,
  known: 'group of rice stores built in the 1920s near Samnye station, listed as four timber and two masonry stores with high openings in the side walls and ventilators on the ridges, now an arts village. The clay gable with its boarded aisle, the dark store with the long canopy, the low store beside it and the timber stage follow the photographs.',
  guess: 'four stores stand on mapped outlines (392, 384, 345 and 105 m2). Two larger stores of the listing are missing on the map and are not modelled. Which photograph belongs to which outline, the look of the masonry store, all heights and the place of the stage are estimates.' });
