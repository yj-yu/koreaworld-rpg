// Japanese style house at Yeyang-ri, Jangheung: two storeys of timber, the upper one clad with pale blue boards under a hip and gable
// roof with red verges, below it a corridor with sliding glass along the front and a gabled entrance porch in the middle.
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { skirtRoof } from '../civic-west/parts-timber.mjs';
import { GREY, hipGable } from '../houses4/parts-roofs.mjs';
import { ring, shutterBox, storey } from '../houses4/parts-storey.mjs';
import { gable, hip, rafters } from '../modern-east/parts-roofs.mjs';
import { cloudPine, jar, shrub } from '../modern-east/parts-yard.mjs';
import { boulders } from '../churches-west/parts-stone.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { corridorBay } from './parts-corridor.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(130), b = k.b, FLOOR = .62, LOW = 3.05, UP = 3.75, TOP = 6.35, coll = [];
const BLUE = '#98b5c6', RED = '#7a2f28', CREAM = '#e3cf98', WOOD = '#41342b', SAND = '#cdb58e', GUTTER = '#d9cfb8', TILE = { ...GREY, step: .3, rows: 3, lo: '#43484b', hi: '#6d7376', ridge: '#373c3f', under: '#4d3d31', edge: GUTTER };
const at = f => (u, y, d) => f.w([u, y, d]);
const M = { x0: -5.5, x1: 6.9, z0: -1.2, z1: 5.3 }, U = { x0: -4.6, x1: 6, z0: -.6, z1: 4.35 };

// ---- ground floor: raised on short posts, corridor glass in front, cream plaster over blue boards at the ends ----
const low = { tones: ['#859fb0', '#8eaaba', '#7b96a7'], timber: WOOD, plaster: CREAM, frame: WOOD, bar: '#5b4638', row: 1.05, batten: .62, bay: 1.85, deep: 2 };
const E = storey(k, ring(M.x0, M.x1, M.z0, M.z1), FLOOR, 1.65, LOW, [null, [{ x: 4.6, w: 1.4, y: 1.7, h: .9, grid: [2, 2] }], [{ x: 2.2, w: 1.5, y: 1.55, h: 1, lit: true }, { x: 5.6, w: 1.6, y: 1.55, h: 1 }, { x: 9.2, w: .9, y: FLOOR + .05, h: 1.95, leaves: 1, grid: [2, 3], panel: .35 }], []], { ...low, foot: '#9a948a' });
{
  const f = k.at(M.x0, M.z1), L = M.x1 - M.x0, bays = [[.95, 3], [3, 5.05], [7.35, 9.4], [9.4, 11.45]];
  f.box(0, L, 2.72, LOW, -.05, .02, CREAM, { skip: 'n' }); f.box(0, L, 2.62, 2.74, -.05, .1, WOOD, { skip: 'n' }); f.box(0, L, LOW - .12, LOW, 0, .1, WOOD, { skip: 'n' });
  bays.forEach(([a, c], i) => corridorBay(f, a, c, FLOOR, 2.62, { wood: WOOD, lit: i === 1 })); f.poly([[0, FLOOR, -.02], [L, FLOOR, -.02], [L, 2.7, -.02], [0, 2.7, -.02]], CREAM);
  for (let i = 0; i <= 6; i++) { const x = L * i / 6; f.box(x - .07, x + .07, -.6, LOW, -.05, .09, WOOD, { skip: 'nbt' }); f.box(x - .16, x + .16, -.6, .1, -.2, .2, '#a39c90', { skip: 'b' }); }
  f.box(-.05, L + .05, FLOOR - .16, FLOOR, -.05, .16, '#6d5744', { skip: 'n' }); f.box(0, L, -2, FLOOR - .16, -.9, -.8, '#2b2621', { skip: 'nb' });
  shutterBox(f, .02, .92, FLOOR, 2.62, { hex: BLUE, d: .32, n: 5 }); shutterBox(f, L - .92, L - .02, FLOOR, 2.62, { hex: BLUE, d: .32, n: 5 }); shutterBox(f, 6.98, 7.32, FLOOR, 2.62, { hex: BLUE, d: .26, n: 2 });
  k.box(-2.1, -.8, -1, .28, M.z1 + .3, M.z1 + .75, '#a8a296', { skip: 'b' }); k.box(3, 4.4, -1, .28, M.z1 + .3, M.z1 + .75, '#a29b8e', { skip: 'b' }); coll.push([-2.1, -.8, M.z1 + .3, M.z1 + .75, .28], [3, 4.4, M.z1 + .3, M.z1 + .75, .28]);
}
// Tiled skirt from the upper walls out over the corridor, with rafters below, all round.
const drop = [[U.z1, M.z1, 0], [U.x1, M.x1, 1], [-U.z0, -M.z0, 2], [-U.x0, -M.x0, 3]];
for (const [inn, wall, s] of drop) {
  const f = s % 2 ? k.at(s === 1 ? U.x1 : U.x0, 0, s === 1 ? Math.PI / 2 : -Math.PI / 2) : k.at(0, s ? U.z0 : U.z1, s ? Math.PI : 0), d = wall - inn + .85, span = s % 2 ? (s === 1 ? [-U.z1, -U.z0] : [U.z0, U.z1]) : s ? [-U.x1, -U.x0] : [U.x0, U.x1];
  skirtRoof(f, ...span, LOW - .18, UP + .02, d, { cover: TILE, mitre: 'lr' }); f.box(span[0], span[1], UP, UP + .16, 0, .12, TILE.ridge, { skip: 'n' });
  f.box(span[0] - d, span[1] + d, LOW - .34, LOW - .2, d - .1, d + .04, GUTTER, { skip: '' }); if (!s) rafters(f, M.x0 + .1, M.x1 - .1, M.z1 - U.z1, LOW + .2, .8, .42, { step: .46, hex: '#4d3d31', tip: '#6b5643' });
}

// ---- upper storey: pale blue lapped boards, tall pairs of sashes in sand coloured frames ----
const tall = { w: 1.15, y: UP + .55, h: 1.6, leaves: 2, grid: [1, 2], bar: SAND, panel: .3 }, u = storey(k, ring(U.x0, U.x1, U.z0, U.z1), UP, TOP - .16, TOP, [
  [{ ...tall, x: 1.5 }, { ...tall, x: 3.6, w: .75 }, { ...tall, x: 5.4, lit: true }, { ...tall, x: 7.2, w: .75 }, { ...tall, x: 9 }], [], [{ ...tall, x: 2.6, h: 1.1, y: UP + 1.05, panel: 0 }, { ...tall, x: 7.2, h: 1.1, y: UP + 1.05, panel: 0, lit: true }], [],
], { tones: ['#9ab5c6', '#a1bccc', '#92adbe'], timber: '#a6c0cf', plaster: '#9ab5c6', frame: SAND, row: .2, batten: 40, bay: 99, corner: .12 });
const cx = (U.x0 + U.x1) / 2, cz = (U.z0 + U.z1) / 2, X = (U.x1 - U.x0) / 2, Z = (U.z1 - U.z0) / 2;
hipGable(k.at(cx, cz), { X, Z, top: TOP, pitch: .5, over: .85, iz: 2.1, end: .5, cover: TILE, board: RED, field: '#dcc58c' });
for (const s of [1, -1]) { const g = k.at(cx + s * (X + .85), cz, s * Math.PI / 2); g.box(-Z - .85, Z + .85, TOP - .38, TOP - .24, -.1, .05, GUTTER, { skip: '' }); const h = k.at(cx, cz + s * (Z + .85), s > 0 ? 0 : Math.PI); h.box(-X - .85, X + .85, TOP - .38, TOP - .24, -.1, .05, GUTTER, { skip: '' }); }
for (const [f, x, y, o, e] of [[u[0], .12, TOP - .3, .8, UP + .1], [u[3], 2.6, TOP - .3, .8, UP + .1], [u[2], .2, TOP - .3, .8, UP + .1], [E[3], 6.2, LOW - .3, .8, .1], [E[2], .3, LOW - .3, .8, .1]]) eavePipe(b, at(f), x, y, o, e, 0xc9d3d6);

// ---- entrance porch: red verge under a low tiled gable, dark sliding doors deep inside ----
{
  const x = .7, zf = M.z1 + 1.55, p = k.at(x, zf), top = 2.95;
  k.box(x - 1.25, x + 1.25, -2, .3, M.z1 - .05, zf + .15, '#a19a8d', { skip: 'bn' }); k.box(x - .8, x + .8, -2, .14, zf + .15, zf + .55, '#aba598', { skip: 'bn' }); coll.push([x - 1.25, x + 1.25, M.z1, zf + .15, .3], [x - .8, x + .8, zf + .15, zf + .55, .14]);
  for (const s of [-1, 1]) { p.box(s * 1.12 - .08, s * 1.12 + .08, .3, top, -.16, 0, WOOD, { skip: 'bt' }); p.box(Math.min(s * 1.12, s * 1.06), Math.max(s * 1.12, s * 1.06), .3, top, -1.6, -.16, CREAM, { skip: 'bt' }); coll.push([x + s * 1.12 - .1, x + s * 1.12 + .1, M.z1, zf, top]); }
  const d = k.at(x, M.z1 + .1); corridorBay(d, -1.02, 1.02, .32, 2.4, { wood: '#33291f', leaves: 2, lit: true }); d.poly([[-1.06, 2.4, .01], [1.06, 2.4, .01], [1.06, top, .01], [-1.06, top, .01]], CREAM);
  p.box(-1.3, 1.3, top - .16, top + .06, -.2, .04, WOOD, { skip: '' }); p.box(-.05, .05, top, top + .6, -.12, -.02, WOOD, { skip: 'bt' }); p.box(-.8, .8, top + .24, top + .36, -.14, -.02, WOOD, { skip: '' });
  gable(k.at(x, M.z1 + .75, Math.PI / 2), { X: 1.05, Z: 1.35, top, pitch: .48, over: .6, end: .35, cover: { ...TILE, edge: RED }, board: RED });
  p.box(-.1, .1, top - .36, top - .17, -.75, -.55, '#f1e3bd', { bucket: 2, skip: 't' });
}

// ---- low wing behind the left end: cream walls, a glazed door of blue metal, its own hipped roof ----
{
  const W = { x0: -7.3, x1: -2.6, z0: -6.4, z1: M.z0 }; storey(k, ring(W.x0, W.x1, W.z0, W.z1), .3, .5, 2.85, [[{ x: .95, w: 1.5, y: .34, h: 2, leaves: 2, grid: [1, 2], bar: '#7fa9c6', frame: '#7fa9c6', panel: .28 }], [{ x: 2.6, w: 1.6, y: 1.2, h: 1 }], [{ x: 2.4, w: 1.8, y: 1.3, h: .9, lit: true }], [{ x: 2.6, w: 1.6, y: 1.2, h: 1 }]], { ...low, tones: ['#b9b2a4'], foot: '#9a948a', bay: 2.4 });
  hip(k.at((W.x0 + W.x1) / 2, (W.z0 + W.z1) / 2, Math.PI / 2), { X: (W.z1 - W.z0) / 2, Z: (W.x1 - W.x0) / 2, top: 2.85, pitch: .45, over: .6, cover: TILE }); coll.push([W.x0, W.x1, W.z0, W.z1, 4.2]);
}

// ---- garden: leaning old pine on the left, a broad leaved tree on the right, red azalea by the porch, rocks and a jar ----
cloudPine(k, -5, 8.7, 5.4, { seed: 3, y: 0 }); forkedTree(b, 5.6, 0, 8.6, [[.4, 1, 4], [2.4, 1.2, 4.6], [4.3, 1, 4.2]], { r: .14, crown: 1.5, leaf: 0x7fa03c, seed: 4 });
[[-2.6, 7.7, .8, '#5f8a3c'], [-1.1, 8.8, .55, '#6e9440'], [2.5, 7.8, .85, '#c8463c'], [3.4, 8.3, .6, '#d25a48'], [-3.6, 9.4, .5, '#4f7434'], [6.9, 7.2, .8, '#5d8440'], [-6.8, 6.8, .7, '#587a39']].forEach(([x, z, r, hex], i) => shrub(k, x, z, r, { hex, y: -.05, seed: i + 5 }));
boulders(b, [[-6.4, 9.6], [-3.2, 10.2], [-.6, 9.8]], -.3, .3, { size: .8 }); boulders(b, [[3.6, 9.4], [6.6, 9.1]], -.3, .35, { size: .8 }); jar(k, -7.2, 4.2, .7, 0);

coll.push([M.x0, M.x1, M.z0, M.z1, UP], [U.x0, U.x1, U.z0, U.z1, 7.8]);
await publish(k, {
  id: 'jangheung-yeyang-house', place: 'jangheung', record: '79-0001300000000-36', name: '장흥 예양리 일본식 가옥', en: 'Japanese Style House, Yeyang-ri, Jangheung',
  ...anchor([34.677532, 126.902025], 0, [-4.4, -.9], .012),
  footprint: ring(-7.9, 7.9, -7.1, 6.4), coll,
  documented: 'Typical Japanese house from the colonial period, a timber building of two storeys under a hip and gable roof, 157.02 m2 in all. A corridor runs along the front, a porch with a gabled roof stands out in the middle, and the record names the board walls, the patterns of the window bars and the boxes that take the shutters, all of which are modelled. The pale blue boards, cream plaster, red verges, sand coloured sashes and the wing with its own roof follow the photographs of the record. Place and size from the regional map.',
  estimated: 'that the front looks south, the plan inside the outline, heights, the back, the wing behind the left end, the planting. The rubble wall and the green gate at the lane are left out because their place is not recorded.',
});
