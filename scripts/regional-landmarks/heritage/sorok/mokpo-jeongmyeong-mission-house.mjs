// Missionary house at Jeongmyeong girls' school, Mokpo (1912): a plain block of rock-faced local granite, two storeys over a cellar that
// comes out of the ground where the yard falls, a flat roof behind a cement parapet, a porch with paired posts under a deep cement fascia.
import { addBox, bar, jitter, panel } from '../../../lib/honam-kit.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { flat } from '../../../lib/modern-kit.mjs';
import { board } from '../churches-east/parts-yard.mjs';
import { casing, climb, fourWalls } from '../houses4/parts-mission.mjs';
import { anchor, start } from '../houses4/parts-site.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { quoins } from '../schools3/parts-masonry.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { publish } from '../stations/parts-site.mjs';

const k = start(1912), b = k.b, X = 6.3, Z = 5.5, FLOOR = 1.75, BELT = 5.1, TOP = 7.75, ROOF = 8.75, YARD = 1.2, coll = [];
const STONE = 0x85775f, CEMENT = '#aaa29c', WHITE = 0xe9eaea, PIPE = 0x6b4335;
const win = { w: .95, h: 1.55, frame: WHITE, cols: 2, rows: 1, depth: .16, lit: .3 }, wide = { ...win, w: 1.75, cols: 3 };
const up = { y: BELT + .7 }, low = { y: FLOOR + .95, h: 1.7 }, cellar = { ...win, w: .75, h: .95, y: .15, lit: .1 };

// ---- four walls: tall white casements, wide ones on the east and over the porch, cellar lights and the grey cellar door on the east ----
fourWalls([-X, X, -Z, Z], {
  front: [1.25, 3.45, 8.75, 11.2].map(x => ({ ...win, ...up, x })).concat([{ ...wide, ...up, x: 6 }], [1.25, 8.75, 11.2].map(x => ({ ...win, ...low, x })), [{ ...cellar, x: 10.7, y: -.1 }, { x: 4.9, w: 1.7, y: FLOOR, h: 2.3, kind: 'door', leaves: 2, glass: .8, hex: 0xd9dbd9, depth: .2, lit: 1 }]),
  right: [{ ...wide, ...up, x: 2.9 }, { ...win, ...up, x: 6.6 }, { ...win, ...up, x: 9.2 }, { ...wide, ...low, x: 2.9 }, { ...win, ...low, x: 6.6 }, { ...win, ...low, x: 9.2 }, { ...cellar, x: 2.3 }, { x: 6.9, w: 1, y: -.55, h: 1.95, kind: 'door', leaves: 1, hex: 0xb9babb, depth: .14, lit: 0 }],
  back: [1.6, 4.6, 8, 11].flatMap(x => [{ ...win, ...up, x }, { ...win, ...low, x }]),
  left: [1.9, 5.5, 9.1].flatMap(x => [{ ...win, ...up, x }, { ...win, ...low, x }]),
}, (f, u0, u1, list, name) => {
  rockWall(b, f, u0, u1, -1.5, TOP, list, { hex: STONE, row: .39, len: .76, tint: .3, warm: 0x9a8767, amount: .2, rough: .045 });
  bar(b, f, u0, u1, -3.6, -1.5, -.2, .02, 0x6f6658);
  for (const [u, t] of [[u0, 1], [u1 - .5, -1]]) quoins(b, f, u, u + .5, -1.5, TOP - .02, 0x8f8167, { h: .37, out: .05, teeth: [t] });
  bar(b, f, u0 - .07, u1 + .07, BELT, BELT + .2, 0, .08, 0x837661);
  const glazed = list.filter(o => o.kind !== 'door'); casing(b, f, glazed, WHITE, { d: -.1, t: .09, meet: false });
  for (const o of glazed) {
    const a = o.u - o.w / 2, c = o.u + o.w / 2; bar(b, f, a, c, o.y + o.h * .52 - .04, o.y + o.h * .52 + .04, -.15, -.07, WHITE);
    bar(b, f, a - .14, c + .14, o.y - .17, o.y, -.06, .08, jitter(b, 0x918470, .06)); bar(b, f, a - .16, c + .16, o.y + o.h, o.y + o.h + .24, -.05, .04, jitter(b, 0x8b7e69, .06));
  }
  // Cement parapet with stains, a blue sheet strip on its edge, brown pipes.
  const n = 9; for (let i = 0; i < n; i++) { const a = u0 - .05 + (u1 - u0 + .1) * i / n; panel(b, f, a, a + (u1 - u0 + .1) / n, TOP, ROOF, .05, jitter(b, 0xa39b97, .05)); }
  bar(b, f, u0 - .12, u1 + .12, TOP - .02, TOP + .12, 0, .12, 0x938b84); bar(b, f, u0 - .1, u1 + .1, ROOF - .07, ROOF + .03, -.3, .1, 0x4f7fa6);
  for (const u of name === 'front' ? [u0 + .2, 1.75, u1 - .25] : [u0 + .25]) { downpipe(b, f, u, -.8, TOP - .05, PIPE); bar(b, f, u - .13, u + .13, TOP - .12, TOP + .16, .02, .24, PIPE); }
});
flat(b, [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], ROOF - .06, '#8b8a86');

// ---- porch on a stone base, entered from the higher yard on its left ----
{
  const x0 = -3.75, x1 = 1.45, zf = Z + 2.9, head = 4.4, m = (x0 + x1) / 2, P = k.at(m, zf), w = (x1 - x0) / 2, front = (u, y, d) => [m + u, y, zf + d], right = (u, y, d) => [x1 + d, y, zf - u], left = (u, y, d) => [x0 - d, y, Z + u];
  for (const [f, a, c] of [[front, -w, w], [right, 0, 2.9], [left, 0, 2.9]]) { rockWall(b, f, a, c, -1.5, FLOOR - .14, [], { hex: STONE, row: .37, len: .68, tint: .3, warm: 0x9a8767, amount: .2 }); bar(b, f, a, c, -3.6, -1.5, -.2, .02, 0x6f6658); }
  addBox(b, x0 - .06, x1 + .06, FLOOR - .14, FLOOR, Z, zf + .06, 0xb3aea6); coll.push([x0, x1, Z, zf, FLOOR]);
  k.box(x0 - .18, x1 + .18, head, BELT + .72, Z, zf + .18, CEMENT, { skip: 'nb', amt: .02 }); k.poly([[x0 - .18, head, Z], [x1 + .18, head, Z], [x1 + .18, head, zf + .18], [x0 - .18, head, zf + .18]], '#8d8782');
  for (const s of [-1, 1]) {
    for (const [u, z] of [[s * (w - .16), -.16], [s * (w - .68), -.16], [s * (w - .16), -.68], [s * (w - .16), -2.75]]) P.box(u - .13, u + .13, FLOOR, head, z - .13, z + .13, '#a19a94', { skip: 'bt' });
    P.box(s * (w - .42) - .13, s * (w - .42) + .13, FLOOR, FLOOR + .42, -.2, -.06, '#e4e4e0', { skip: 'b' });
  }
  P.box(-w + .8, w - .8, FLOOR, FLOOR + .5, -.24, -.1, '#dcdcd6', { skip: 'b' }); P.box(-w + .7, w - .7, FLOOR + .5, FLOOR + .58, -.29, -.05, '#b7b3ab', { skip: '' });
  k.box(x1 - .24, x1 - .1, FLOOR, FLOOR + .5, Z, zf - .8, '#dcdcd6', { skip: 'bn' }); coll.push([x0 + .9, x1, zf - .3, zf, FLOOR + .55], [x1 - .26, x1, Z, zf, FLOOR + .55]);
  P.box(-.16, .16, head - .1, head - .01, -1.6, -1.28, '#f3e7c6', { bucket: 2, skip: 't' });
  climb(b, coll, x0, (Z + zf) / 2, 1.7, FLOOR, YARD, { n: 3, tread: .32, ry: -Math.PI / 2, hex: '#aaa59b' });
  // Upper yard paved with small red blocks, long shallow concrete steps down to the lower one, rough stones along the falling edge.
  const yx = -8.6, yz = 11.2; k.box(yx, x0, -3, YARD, Z + .1, yz, '#a58d84', { amt: .02, low: .8 }); for (let z = Z + .8; z < yz; z += .7) k.poly([[yx, YARD + .006, z + .02], [x0, YARD + .006, z + .02], [x0, YARD + .006, z - .02], [yx, YARD + .006, z - .02]], '#8b746c');
  k.box(x0, .9, -3, YARD, zf + .06, yz, '#a58d84', { amt: .02, skip: 'bw' }); coll.push([yx, x0, Z, yz, YARD], [x0, .9, zf, yz, YARD]);
  for (let i = 0; i < 4; i++) { const y = YARD - .3 * (i + 1) + .06, z = yz + i * .95; k.box(yx, 1.5 + i * .35, -3, y, z, z + .95, i % 2 ? '#a9a7a2' : '#b1afa9', { skip: 'bn', low: .8 }); coll.push([yx, 1.5 + i * .35, z, z + .95, y]); }
  for (let i = 0; i < 9; i++) { const u = x1 + .3 + i * .52, r = .2 + (i % 3) * .04; k.box(u, u + .44, -1.2, .52 - i * .1, Z + .55, Z + .55 + r * 1.6, ['#8f8470', '#a0957f', '#7f7564'][i % 3], { amt: .1 }); }
}

// ---- yard: bare zelkova by the east side, bushes at the wall, the board of the registered building ----
forkedTree(b, 9.4, -.8, 1.2, [[.5, 1.4, 6.6], [2.6, 1.3, 7.4], [4.5, 1.2, 6.2]], { r: .3, crown: 1.7, leaf: 0x6f8a3f, seed: 3 });
for (const [x, z, r, y] of [[-7.4, 6.4, .5, YARD], [-7.6, 4.2, .7, 0], [-7.6, 1.8, .6, 0], [7.2, -4.6, .55, -.6]]) shrub(k, x, z, r, { y: y - .1, hex: '#58783a', seed: 4 + r * 10 });
board(k, 3.6, 7.4, -.2, -.15);

coll.push([-X, X, -Z, Z, ROOF], [9.15, 9.65, .95, 1.45, 3]);
await publish(k, {
  id: 'mokpo-jeongmyeong-mission-house', name: '목포 정명여자중학교 구 선교사 사택', en: 'Former Missionary House at Jeongmyeong Girls\' Middle School, Mokpo', gu: '목포', enGu: 'Mokpo', code: '79/0000620000000/36',
  ...anchor([34.795595, 126.384241], 0, [2.4, -4], 0), footprint: [[-8.8, -6], [7, -6], [7, 8.7], [3, 15.1], [-8.8, 15.1]], coll,
  documented: 'house of the American Southern Presbyterian mission, 1912, one cellar and two storeys, 156.9 m2 as surveyed. It is built of worked granite from the quarries beside the town instead of the usual red brick, was the residence of the headmaster until 1990, and is now memorial hall and music room of the school. Rock-faced courses, the belt course, white windows with a wide one on the side, the cellar door, the cement parapet and the porch with paired posts follow the photographs.',
  estimated: 'the regional map has no outline of the house. It stands at the official point beside the mapped school block, parallel to it; the front to the south is read from the school seen left of it on the photograph. Plan (about 12.6 x 11 m and the porch, after the surveyed area), heights, the north and west sides, the upper yard and its steps, planting.',
});
