// House of the missionary Preston in Suncheon (about 1913): two storeys of squared granite on a basement that shows down the slope,
// a low hipped roof of green glazed Korean tiles, a gabled porch at the head of a long flight of steps.
import { addBox, bar, jitter } from '../../../lib/honam-kit.mjs';
import { GRANITE, boulders } from '../churches-west/parts-stone.mjs';
import { chimney } from '../churches2/parts-brickwork.mjs';
import { COVER, gable, gutter, hip } from '../modern-east/parts-roofs.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { quoins } from '../schools3/parts-masonry.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { casing, climb, fourWalls } from './parts-mission.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(74), b = k.b, X = 5.75, Z = 5.35, FLOOR = 1.3, UP = 4.75, TOP = 8.1, FOOT = -1.3, STONE = 0x928b80, BROWN = 0x4b3a30, coll = [];
const GREEN = { ...COVER.tile, step: .3, rows: 3, round: .85, lo: '#1f5a48', hi: '#3f8c72', ridge: '#1d5241', under: '#8a4f34', edge: '#e4e2da', rw: .32, rh: .3 };
const win = { w: 1, h: 1.95, y: UP + .85, frame: BROWN, cols: 2, rows: 2, depth: .26, lit: .3 }, low = { ...win, y: FLOOR + .8, h: 2.05 }, slit = { ...win, w: .5, cols: 1 }, base = { w: 1, h: .75, y: -.45, frame: BROWN, cols: 2, rows: 1, depth: .26, lit: .1 };

// ---- walls: a window in three lights on the left of the front, belt course between the floors ----
const { S, from } = fourWalls([-X, X, -Z, Z], {
  front: [{ ...slit, x: 1.6 }, { ...win, x: 2.55 }, { ...slit, x: 3.5 }, { ...win, x: 6.1 }, { ...win, x: 9.3 }, { ...low, x: 2.55, w: 1.5, cols: 3 }, { ...low, x: 10.1 }, { ...base, x: 2.55 }, { ...base, x: 10.1 }],
  right: [{ ...win, x: 1.5 }, { ...win, x: 4.4 }, { ...win, x: 8.3 }, { ...low, x: 1.5 }, { ...low, x: 4.4 }, { ...low, x: 8.3 }, { ...base, x: 3 }],
  back: [{ ...win, x: 1.7 }, { ...win, x: 4.7 }, { ...slit, x: 6.6, y: UP + 1.3, h: 1.2 }, { ...win, x: 9.4 }, { ...low, x: 1.7 }, { ...low, x: 9.4 }, { x: 5.6, w: 1.15, y: FLOOR, h: 2.3, kind: 'door', leaves: 1, glass: .45, hex: 0x5b4436, depth: .26, lit: .5 }],
  left: [{ ...win, x: 1.7 }, { ...slit, x: 5, w: .6, h: .6, y: UP + 1.75 }, { ...slit, x: 8.6, y: UP + .6, h: 2 }, { ...low, x: 1.7 }, { ...low, x: 8.4, w: .85, h: 1.3, y: FLOOR + 1.3 }, { x: 5.2, w: 1.1, y: FLOOR, h: 2.2, kind: 'door', leaves: 1, glass: .4, hex: 0x5b4436, depth: .26, lit: .5 }],
}, (f, u0, u1, list, name) => {
  rockWall(b, f, u0, u1, -1.9, TOP, list, { hex: STONE, row: .47, len: .98, tint: .16, warm: 0x988068, amount: .16, rough: .04 });
  bar(b, f, u0 - .04, u1 + .04, -3.6, -1.9, -.2, .02, 0x7d766b);
  bar(b, f, u0 - .07, u1 + .07, UP - .02, UP + .16, 0, .09, 0xa39c90); casing(b, f, list.filter(o => o.kind !== 'door' && o.w > .4), BROWN, { d: -.2 });
  for (const o of list) { const a = o.u - o.w / 2, c = o.u + o.w / 2; if (o.kind !== 'door') bar(b, f, a - .1, c + .1, o.y - .14, o.y, -.1, .07, jitter(b, 0xa59e92, .05)); bar(b, f, a - .16, c + .16, o.y + o.h, o.y + o.h + .24, -.05, .035, jitter(b, 0xa09a8f, .05)); }
  for (const [u, t] of [[u0, 1], [u1 - .5, -1]]) quoins(b, f, u, u + .5, -1.9, TOP - .05, 0x99917f, { h: .44, out: .06, teeth: [t] });
  downpipe(b, f, name === 'front' || name === 'back' ? u0 + .22 : u1 - .3, FOOT, TOP - .2, 0xbfc1bd);
});

// ---- roof: boarded soffit, white gutter board, short ridge whose ends rise as on a Korean roof ----
const r = hip(k, { X, Z, top: TOP, pitch: .34, over: .85, cover: GREEN }), RX = r.x + 1;
for (const s of [1, -1]) { k.beam([0, r.y + .12, 0], [s * RX * .6, r.y + .17, 0], .3, .42, GREEN.ridge, { ends: '' }); k.beam([s * RX * .6, r.y + .17, 0], [s * RX, r.y + .5, 0], .3, .4, GREEN.ridge); }
for (const [a, L, D] of [[0, X, Z], [Math.PI, X, Z], [Math.PI / 2, Z, X], [-Math.PI / 2, Z, X]]) { const f = k.at(D * Math.sin(a), D * Math.cos(a), a); f.box(-L - .8, L + .8, r.eave - .3, r.eave - .1, .76, .87, '#e9e7df', { skip: 'b' }); f.poly([[-L, TOP - .05, .02], [L, TOP - .05, .02], [L + .78, TOP - .2, .78], [-L - .78, TOP - .2, .78]].reverse(), '#7f4a31'); gutter(f, -L - .85, L + .85, r.eave + .02, .84, [], { hex: '#dcdad2' }); }
const BRICK = { tones: ['#8f4c38', '#a05a43', '#7e4433'], line: '#b8a493' };
chimney(k, -3.7, -2.5, 8, 11, .8, .65, BRICK); chimney(k, 4.2, -2.9, 8, 11.1, 1, .7, BRICK, { pots: 2 });

// ---- porch: stone piers, tiled gable with white boards over brown timber, glazed doors behind ----
{
  const x = 1.25, zf = Z + 2.3, top = 4.2;
  for (const s of [-1, 1]) for (const [f, u0, u1] of [[(u, y, d) => [x + s * 1.75 + u, y, zf + d], -.3, .3], [(u, y, d) => [x + s * 1.75 + .3 + d, y, zf - .3 - u], -.3, .3], [(u, y, d) => [x + s * 1.75 - .3 - d, y, zf - .3 + u], -.3, .3], [(u, y, d) => [x + s * 1.75 - u, y, zf - .6 - d], -.3, .3]]) rockWall(b, f, u0, u1, FLOOR, top, [], { hex: STONE, row: .45, len: .5, rough: .03 });
  addBox(b, x - 2.1, x + 2.1, -3.6, FLOOR, Z, zf + .05, 0x867f74); addBox(b, x - 2.2, x + 2.2, FLOOR - .16, FLOOR, Z, zf + .15, 0xb1aa9d);
  const p = k.at(x, zf - .3), g = k.at(x, zf + .05); for (const s of [-1, 1]) p.box(s * 1.75 - .17, s * 1.75 + .17, top, top + .24, -2, .3, '#5b3c2b', { skip: 'n' }); p.box(-2.1, 2.1, top, top + .26, -.1, .32, '#5b3c2b');
  gable(k.at(x, (Z + zf) / 2, Math.PI / 2), { X: (zf - Z) / 2, Z: 2.05, top: top + .24, pitch: .5, over: .55, end: .5, cover: { ...GREEN, under: '#6b4633' }, board: '#ecebe4' });
  g.poly([[-2.05, top + .25, 0], [2.05, top + .25, 0], [0, top + 1.25, 0]], '#6a4632'); for (let i = -4; i <= 4; i++) g.box(i * .42 - .02, i * .42 + .02, top + .25, top + 1.2 - Math.abs(i) * .205, 0, .03, '#4e3224', { skip: 'nbt' });
  const d = k.at(x - .2, Z); d.box(-1, 1, FLOOR, FLOOR + 2.55, 0, .12, '#4b3a30', { skip: 'n' }); for (const [a, c] of [[-.92, -.48], [-.42, .42], [.48, .92]]) d.poly([[a, FLOOR + .35, .13], [c, FLOOR + .35, .13], [c, FLOOR + 2.45, .13], [a, FLOOR + 2.45, .13]], a === -.42 ? '#c9b98f' : '#46545c', a === -.42 ? 2 : 1); d.box(-.92, .92, FLOOR + 1.98, FLOOR + 2.05, .12, .16, '#4b3a30', { skip: 'n' });
  p.box(-.14, .14, top - .3, top - .12, -1.1, -.82, '#f1e6c8', { bucket: 2, skip: '' });
  coll.push([x - 2.2, x + 2.2, Z, zf + .15, FLOOR]);
  climb(b, coll, x, zf + .15, 2.9, FLOOR, FOOT, { n: 15, tread: .31, hex: '#a7a093', dark: '#827b70' });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z0 = zf + .15 + i * .95; addBox(b, x + s * 1.7 - .25, x + s * 1.7 + .25, -3.6, FLOOR + .1 - i * .53, z0, z0 + .95, jitter(b, 0x8b8478, .08)); }
}
// Side door with its thin concrete canopy, and the low wall beside it.
k.box(-X - 1.15, -X, 3.65, 3.78, -1.3, 1.1, '#c9c6bb', { skip: 'e' }); k.box(-X - 1.2, -X, -3.3, FLOOR - .02, -1.1, .9, '#9d968a', { skip: 'e' }); coll.push([-X - 1.2, -X, -1.1, .9, FLOOR - .02]);
climb(b, coll, -X - 1.2, -.1, 1.6, FLOOR - .02, .3, { n: 6, tread: .3, ry: -Math.PI / 2, hex: '#a7a093' });
k.box(-X / 2, X / 2, -3.3, FLOOR - .02, -Z - 1.1, -Z, '#9d968a', { skip: 's' }); coll.push([-X / 2, X / 2, -Z - 1.1, -Z, FLOOR - .02]);

// ---- slope before the house: boulders, clipped round trees, azaleas, cedars behind ----
boulders(b, [[-7.2, 9.4], [-4, 10.4], [-.8, 10.2]], -2, -.95, { size: .75, tones: GRANITE }); boulders(b, [[3.4, 10.3], [6, 10.2], [8.2, 9.2]], -2.1, -1, { size: .7, tones: GRANITE });
forkedTree(b, -2.6, -.9, 8.4, [[.3, .9, 2.9], [2.2, 1, 3.1], [4.2, .8, 2.7]], { r: .14, crown: 1.45, leaf: 0x86a53c, fork: .5, seed: 2 }); forkedTree(b, 5, -1, 8.6, [[.9, .8, 2.7], [2.9, .9, 3], [5, .8, 2.6]], { r: .15, crown: 1.4, leaf: 0x4d7432, fork: .5, seed: 4 });
[[-6, 8.4, .85, '#6e9440'], [-4.9, 9.6, .45, '#7b9f45'], [-.9, 9.4, .5, '#5c7d3a'], [3.7, 9.6, .42, '#c0506a'], [4.4, 9.9, .36, '#c95a70'], [6.4, 9.2, .45, '#b8485f'], [7, 6.4, .7, '#587a39'], [-7.4, 5.4, .8, '#587a39']].forEach(([x, z, s, hex], i) => shrub(k, x, z, s, { y: -1.05 + (i > 5 ? .4 : 0), hex, seed: i + 3 }));
cloudPine(k, 8.4, 2.4, 3.4, { seed: 6, y: -.4 });

coll.push([-X, X, -Z, Z, 9.4]);
await publish(k, {
  id: 'suncheon-preston-house', place: 'suncheon', record: '79-0001260000000-36', name: '순천 구 선교사 프레스턴 가옥', en: 'Former House of the Missionary Preston, Suncheon',
  ...anchor([34.959341, 127.480873], 0, [0, 0], Math.PI - 2.4176), town: false,
  footprint: [[-7.6, -6.6], [6.6, -6.6], [8.6, 3], [8.6, 10.6], [-7.6, 10.6]], coll,
  documented: 'House of a missionary of the Southern Presbyterian Church, about 1913, basement and two storeys, 368.33 m2, granite walls under Korean roof tiles, about as wide as it is high. The porch with its tiled gable, the long steps, the window in three lights, the belt course, the green tiles, brick chimneys and the side door under a thin canopy follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'floor heights, the back, the window grid of the sides, the course pattern of the stones, planting.',
});
