// House of Methodist missionaries at Junghak-dong, Gongju (1921): red brick on a high cellar, floors at half levels round the stairs,
// a hipped sheet roof with shingled dormers, a canopy over the front door and a raised porch in the angle of the plan.
import { shade } from '../../../lib/honam-kit.mjs';
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { wall } from '../modern-west/parts-walls.mjs';
import { pots } from '../civic-east/parts-allotment.mjs';
import { ledge, forkedTree } from '../schools3/parts-verandah.mjs';
import { railFence } from '../civic-west/parts-yard.mjs';
import { jar } from '../houses2/parts-garden.mjs';
import { canopy, climb, hipDormer } from './parts-mission.mjs';
import { edges } from './parts-storey.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(75), b = k.b, YARD = .3, FIRST = 1.95, SECOND = 5.1, TOP = 8.05, BRICK = 0x98574a, STONE = 0xa8a599, coll = [];
const RED = { ...COVER.tin, step: .55, rows: 2, round: .12, lo: '#94504c', hi: '#a9625c', ridge: '#8c3f40', under: '#a9b8ab', edge: '#9c3a3f', rw: .18, rh: .1 };
const PLAN = [[-5.6, 6], [3.5, 6], [3.5, .5], [5.6, .5], [5.6, -6], [-5.6, -6]]; // front left, front right, the angle, right side, back

// Double hung windows with nine panes a sash; cellar lights; all under heavy cast lintels.
const dress = { lintel: { h: .3, hex: STONE, lap: .14, out: .05 }, sill: { h: .16, hex: STONE, lap: .1, out: .1 } }, hung = { w: .95, h: 1.7, cols: 3, rows: 6, meet: .5, frame: 0xecebe5, depth: .14, lit: .3, ...dress };
const up = { ...hung, y: SECOND + .85 }, first = { ...hung, y: FIRST + .8, h: 1.65 }, cellar = { w: .85, h: .75, y: YARD + .35, cols: 2, rows: 2, frame: 0x34463f, depth: .2, lit: .1, lintel: dress.lintel }, wide = { ...first, w: 2.3, cols: 6 };
const LIST = [
  [{ ...up, u: 1.1 }, { ...up, u: 7.8 }, { ...up, u: 4.45, y: 3.75, h: 1.6 }, { ...first, u: 1.1 }, { ...first, u: 2.65, w: .75, cols: 2 }, { ...first, u: 6.2 }, { ...first, u: 7.8 }, ...[1.1, 2.65, 6.2, 7.8].map(u => ({ ...cellar, u }))],
  [{ ...up, u: 1.5 }, { ...up, u: 3.7 }, { ...first, u: 4.2 }, { ...cellar, u: 4.6, y: -.2 }],
  [{ ...up, u: 1.05, w: .6, cols: 2, h: 1.3, y: SECOND + 1.2 }, { ...first, u: 1.05, w: .6, cols: 2 }],
  [{ ...up, u: 1.6, w: 1.2 }, { ...up, u: 4.9 }, { ...first, u: 1.6, w: 1.2, h: 1.1, y: FIRST + 1.3, rows: 3 }, { ...first, u: 4.9 }, { ...cellar, u: 1.6, y: -.2 }, { ...cellar, u: 4.9, y: -.2 }],
  [{ ...up, u: 1.6 }, { ...up, u: 4.4 }, { ...up, u: 9.3 }, { ...wide, u: 2.6 }, { ...wide, u: 8.4 }, { ...first, u: 5.6, w: .75, cols: 2 }, { ...cellar, u: 2.6, y: -.6 }, { ...cellar, u: 8.4, y: -.6 }],
  [{ ...up, u: 2.2 }, { ...up, u: 5.4 }, { ...up, u: 9.6 }, { ...wide, u: 2.8 }, { ...wide, u: 8.6 }, { ...cellar, u: 2.8, y: -.3 }, { ...cellar, u: 8.6, y: -.3 }],
];
const E = edges(k, PLAN), F = E.map(f => (u, y, d) => f.w([u, y, d]));
F.forEach((f, i) => {
  const L = E[i].L;
  wall(b, f, 0, L, -1.2, FIRST - .1, LIST[i].filter(o => o.y < FIRST - .5), { hex: 0x8f4f40, row: .26, run: 1.7, amount: .12, bond: .1 });
  wall(b, f, 0, L, FIRST - .1, TOP, LIST[i].filter(o => o.y > FIRST), { hex: BRICK, row: .3, run: 1.9, amount: .07, bond: .06 });
  E[i].box(-.05, L + .05, -4.5, -1.2, -.2, .05, '#8f8a7e', { skip: 'n' }); ledge(b, f, 0, L, FIRST - .05, shade(BRICK, .88));
  E[i].box(0, L, TOP - .16, TOP + .02, 0, .1, '#a9b8ab', { skip: 'new' });
});

// ---- roof: two hips that meet over the angle, dormers with shingled cheeks ----
hip(k.at(-1.05, 0, Math.PI / 2), { X: 6, Z: 4.55, top: TOP, pitch: .5, over: .75, cover: RED });
hip(k.at(1, -2.75), { X: 4.6, Z: 3.25, top: TOP, pitch: .5, over: .75, cover: RED });
for (const [x, z, ry, w, panes] of [[-1.05, 4.6, 0, 2.1, 2], [-4.2, .4, -Math.PI / 2, 2.6, 2], [-1.05, -4.6, Math.PI, 2.1, 2], [4.2, -2.75, Math.PI / 2, 1.7, 1]]) hipDormer(k.at(x, z, ry, TOP + .62), w, 1.45, 2.6, { cover: RED, panes, lit: ry === 0 });
for (const [i, u] of [[0, .12], [0, 8.95], [1, 5.35], [3, 6.35], [5, .15]]) eavePipe(b, F[i], u, TOP - .1, .7, -.5, 0x7a3a35);
k.box(1.6, 2.3, TOP, TOP + 3.1, -4.6, -4, '#94503d'); k.box(1.52, 2.38, TOP + 3.1, TOP + 3.26, -4.68, -3.92, '#a8a599', { skip: '' });

// ---- front door half a floor below the first storey, canopy of red sheet on thin posts, garden table corner ----
{
  const f = E[0]; f.box(3.92, 4.98, YARD + .1, YARD + 2.35, 0, .07, '#e2e0d8', { skip: 'n' });
  f.box(4, 4.9, YARD + .1, YARD + 2.25, .02, .1, '#6f8a92', { skip: 'n' });
  f.poly([[4.2, YARD + 1.15, .11], [4.7, YARD + 1.15, .11], [4.7, YARD + 2.1, .11], [4.2, YARD + 2.1, .11]], '#c9b98f', 2); for (const y of [1.45, 1.78]) f.box(4.2, 4.7, YARD + y, YARD + y + .03, .1, .125, '#eeeee8', { skip: 'new' }); f.box(4.435, 4.465, YARD + 1.15, YARD + 2.1, .1, .125, '#eeeee8', { skip: 'nbt' });
  canopy(k, -2.75, .55, 6.05, 7.95, YARD + 2.5, { cover: RED, foot: YARD - .3 });
  f.poly([[4.33, YARD + 2.42, .7], [4.57, YARD + 2.42, .7], [4.57, YARD + 2.42, .95], [4.33, YARD + 2.42, .95]], '#f3e7c4', 2);
  k.box(-2.9, .7, -3, YARD + .1, 6, 8.1, '#a59f92', { skip: 'n' }); coll.push([-2.9, .7, 6, 8.1, YARD + .1]); pots(b, -2.5, -1.9, 7.6, 2, { seed: 3 });
}

// ---- porch in the angle: concrete deck at the level of the first storey, steps to the front ----
{
  const x0 = 3.5, x1 = 6.05, z0 = .9, z1 = 5.2, f = E[1];
  k.box(x0, x1, -4, FIRST - .12, z0, z1, '#a39b8b', { skip: 'w', amt: .03 }); k.box(x0, x1 + .06, FIRST - .12, FIRST, z0, z1 + .06, '#b5ae9f', { skip: 'w' }); coll.push([x0, x1, z0, z1, FIRST]);
  k.box(x1 - .16, x1, FIRST, FIRST + .85, z0, z1, '#a89f8e'); k.box(x0 + 1.55, x1, FIRST, FIRST + .85, z1 - .16, z1, '#a89f8e'); coll.push([x1 - .16, x1, z0, z1, FIRST + .85]);
  climb(b, coll, x0 + .85, z1 + .06, 1.3, FIRST, .1, { n: 11, tread: .27, hex: '#aaa496', dark: '#858073' });
  canopy(k, x0 + .1, x1, z0 + .1, z1 - .05, FIRST + 2.65, { cover: RED, foot: FIRST });
  f.box(2.35, 3.35, FIRST, FIRST + 2.2, .0, .06, '#e2e0d8', { skip: 'n' }); f.box(2.42, 3.28, FIRST, FIRST + 2.12, .02, .09, '#cfc6ab', { skip: 'n' }); f.poly([[2.62, FIRST + 1, .1], [3.08, FIRST + 1, .1], [3.08, FIRST + 1.95, .1], [2.62, FIRST + 1.95, .1]], '#46545c', 1);
}

// ---- clearing between trees on the hill ----
[[-7.6, 8.6, 1.1], [-8.4, 6.2, .9], [-6.9, 10, .8], [7.6, 7.2, .7]].forEach(([x, z, r], i) => shrub(k, x, z, r, { y: YARD - .2, hex: ['#3f6630', '#4d7436', '#5d8440', '#4d7436'][i], seed: i + 5 }));
railFence(b, [[-9, 11], [-9, 3]], { h: 1.15, hex: 0x3c4540 }); jar(k, 1.6, 6.6, YARD, .32, '#3f5a72');
forkedTree(b, 8.6, -.6, 2.2, [[.4, 1.6, 6.4], [2.5, 1.5, 6.9], [4.4, 1.4, 5.9]], { r: .24, crown: 1.55, leaf: 0x5d7d35, seed: 5 }); forkedTree(b, -8.8, 0, -1.6, [[1.2, 1.5, 6.6], [3.6, 1.6, 7]], { r: .24, crown: 1.7, leaf: 0x486b2f, seed: 9 });

coll.push([-5.6, 3.5, .5, 6, 9.4], [-5.6, 5.6, -6, .5, 9.4]);
await publish(k, {
  id: 'gongju-junghak-mission-house', place: 'gongju', record: '79-0002330000000-34', name: '공주 중학동 구 선교사 가옥', en: 'Former Missionary House, Junghak-dong, Gongju',
  ...anchor([36.449473, 127.126514], 0, [0, 0], -2.3194 - Math.PI / 2), town: false,
  footprint: [[-6.5, -6.8], [6.5, -6.8], [6.5, 8.2], [-6.5, 8.2]], coll,
  documented: 'House of missionaries of the American Methodist Church, 1921, red brick, cellar and three storeys (the top one under the roof), 121.7 m2 on the ground and 395.4 m2 in all. The front door lies half a floor below the first storey, with the stair window above it between the floors. Canopy, corner porch on its deck, cast lintels and the shingled dormers follow the photographs of the record. Place, heading and size from the regional map.',
  estimated: 'which side faces which way (read from the slope), the angle of the plan (sized after the recorded area), heights, the windows of the back and left side, the chimney, planting.',
});
