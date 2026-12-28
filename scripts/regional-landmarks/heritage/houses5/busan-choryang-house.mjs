// Japanese style house at Choryang-dong, Busan: the single storey of 1925 with its tiled gable and glazed garden front, and at a right angle
// to it the taller house of 1931 with a gable over a boxed window upstairs, both in white plaster and dark timber round a garden of old trees.
import { eavePipe } from '../civic-east/parts-fittings.mjs';
import { shopBay, struts } from '../civic-west/parts-timber.mjs';
import { boulders } from '../churches-west/parts-stone.mjs';
import { GREY, hipGable } from '../houses4/parts-roofs.mjs';
import { ring, storey } from '../houses4/parts-storey.mjs';
import { COVER, gable, gutter, pent } from '../modern-east/parts-roofs.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { sash } from '../works/parts-timber.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(349), b = k.b, FLOOR = .55, MID = 3.45, UP = 3.85, TOP = 6.55, coll = [], BLACK = '#262b2b', WHITE = '#e9e5da', FRAME = '#8d929a';
const TILE = { ...GREY, step: .3, rows: 3, round: .85, lo: '#4a4b48', hi: '#7a7a74', ridge: '#454643', under: '#4a4138', edge: '#3c3630' }, SHEET = { ...COVER.tin, step: .5, rows: 1, lo: '#5f676a', hi: '#747c7e', ridge: '#4b5254', under: '#5a5148', edge: '#3a3f40' }, COPPER = { ...SHEET, lo: '#5c3f34', hi: '#6d4b3d', edge: '#4d342b' }, PALE = { ...SHEET, lo: '#a5aaa9', hi: '#b9bdba', edge: '#8a8f8e' };
const look = { tones: ['#2c3532', '#333d39', '#262e2c'], timber: BLACK, plaster: WHITE, frame: FRAME, bar: FRAME, row: .2, batten: 40, bay: 99, foot: '#a09a8e', deep: 2.4 };
const at = f => (u, y, d) => f.w([u, y, d]);

// ---- house of 1931: left part with the gable to the garden, right part set back a little under a lower ridge ----
const L = { x0: -13.1, x1: -6.3, z0: -6.5, z1: 1.7 }, R = { x0: -6.3, x1: 0, z0: -6.5, z1: .9 }, brown = { bar: '#6b4634', y: FLOOR + .55, h: 1.75, leaves: 2, grid: [1, 1] };
storey(k, ring(L.x0, R.x1, L.z0, L.z1), FLOOR, FLOOR + .3, MID, [null, null, [{ x: 2.2, w: 1.5, y: 1.6, h: 1 }, { x: 6.4, w: 1.6, y: 1.5, h: 1.1, lit: true }, { x: 10.4, w: 1.2, y: 1.6, h: .9 }], [{ x: 2.3, w: 1.6, y: 1.5, h: 1.1 }]], look);
for (const [P, y0, band, y1, o] of [[L, FLOOR, FLOOR + .3, MID, [{ ...brown, x: 1.7, w: 1.4 }, { ...brown, x: 4.6, w: 2.3, lit: true }]], [R, FLOOR, FLOOR + .3, MID, [{ x: 1.4, w: .9, y: FLOOR + .1, h: 2, leaves: 1, grid: [2, 4], bar: '#6b4634', panel: .3 }, { x: 4.2, w: 1.6, y: 1.5, h: 1.1 }]]]) storey(k, ring(P.x0, P.x1, P.z0, P.z1), y0, band, y1, [o, [], null, null], { ...look, frame: '#4d3429' });
const right = storey(k, ring(R.x0, R.x1, R.z0, R.z1), MID, MID + .1, TOP, [[{ x: 3.9, w: 2, y: UP + .85, h: 1.05, leaves: 4, grid: [1, 2] }], [{ x: 2.2, w: 1.3, y: UP + .9, h: 1 }], [{ x: 2, w: 2.6, y: UP + .85, h: 1.1, leaves: 4, grid: [1, 3], lit: true }, { x: 5, w: 1, y: UP + 1, h: .8 }], null], { ...look, foot: null });
const left = storey(k, ring(L.x0, L.x1, L.z0, L.z1), MID, MID + .1, TOP, [[{ x: .75, w: .85, y: UP + .95, h: 1.05, leaves: 1, grid: [2, 2] }], [], [{ x: 3.4, w: 2.8, y: UP + .85, h: 1.1, leaves: 4, grid: [1, 3] }], [{ x: 2.4, w: 2.4, y: UP + .85, h: 1.1, leaves: 4, grid: [1, 3], lit: true }, { x: 6.2, w: 1.2, y: UP + .95, h: .95 }]], { ...look, foot: null });
for (const [f, a, c] of [[left[0], 0, 6.8], [right[0], 0, 6.3], [left[3], 0, 8.2], [left[2], 0, 6.8], [right[2], 0, 6.3], [right[1], 0, 7.4]]) { f.box(a, c, TOP - .72, TOP - .58, 0, .1, BLACK, { skip: 'n' }); for (let i = 1, n = Math.round(c / 1.3); i < n; i++) f.box(c * i / n - .06, c * i / n + .06, TOP - .6, TOP, 0, .1, BLACK, { skip: 'nbt' }); } // plaster band under the eaves with short posts

// Boxed window of the gable part: boarded apron, four sashes, fan lights, sheet hood on struts.
{
  const f = k.at(L.x0 + 3.55, L.z1), y = UP + .7, w = 1.75, d = .55;
  f.box(-w, w, UP - .12, y, 0, d, look.tones[1], { skip: 'n' }); for (let i = 1; i < 14; i++) f.box(-w + i * w / 7 - .012, -w + i * w / 7 + .012, UP - .1, y - .05, d, d + .015, BLACK, { skip: 'nbt' });
  f.box(-w, w, y, y + 1.65, 0, d - .06, WHITE, { skip: 'n' }); sash(f.at(0, d - .05), -w + .08, w - .08, y + .05, y + 1.32, { leaves: 4, grid: [2, 3], bar: '#a9adb4', frame: FRAME, lit: true }); f.box(-w + .05, w - .05, y + 1.42, y + 1.62, d - .06, d - .03, '#3d484c', { skip: 'n' });
  for (const s of [-1, 1]) { const g = f.at(s * w, d / 2 - .03, s * Math.PI / 2); g.box(-.2, .2, y + .1, y + 1.3, 0, .03, '#3d484c', { skip: 'n' }); g.box(-.02, .02, y + .1, y + 1.3, .02, .05, '#a9adb4', { skip: 'n' }); }
  pent(f, -w - .35, w + .35, y + 1.68, y + 1.92, d + .5, { cover: SHEET }); struts(f, [-w - .2, w + .2], y + 1.3, y + 1.66, .85, BLACK, .06);
}
pent(right[0], 2.6, 5.2, UP + 2.02, UP + 2.22, .6, { cover: SHEET }); pent(left[3], .9, 7.2, UP + 2.02, UP + 2.22, .6, { cover: SHEET }); pent(right[2], .4, 5.8, UP + 2.02, UP + 2.22, .6, { cover: SHEET }); pent(left[2], 1.8, 5, UP + 2.02, UP + 2.22, .6, { cover: SHEET });
// Copper covered roof between the storeys on carved brackets.
{ const f = k.at(L.x0, L.z1); pent(f, -1.1, 7.6, MID - .3, MID + .08, 1.35, { cover: COPPER }); pent(k.at(L.x0, -2.4, -Math.PI / 2), -4.1, 4.1, MID - .3, MID + .08, 1.1, { cover: COPPER }); for (const x of [.4, 2.9, 5.9]) { f.beam([x, MID - .72, .03], [x, MID - .34, .85], .14, .2, '#8b7f70'); f.box(x - .07, x + .07, MID - .95, MID - .55, 0, .16, '#8b7f70', { skip: 'n' }); } }
const mid = (P, a) => (P[a + 0] + P[a + 1]) / 2, lx = mid(Object.values(L), 0), lz = mid(Object.values(L), 2), rz = mid(Object.values(R), 2);
const top = hipGable(k.at(lx, lz, Math.PI / 2), { X: 4.1, Z: 3.4, top: TOP, pitch: .5, over: .9, iz: 2.75, end: .45, cover: TILE, board: BLACK, field: WHITE });
gable(k.at(-3.65, rz), { X: 3.65, Z: 3.7, top: TOP, pitch: .42, over: .8, end: .7, cover: TILE, board: BLACK });
k.at(0, rz, Math.PI / 2).poly([[-3.7, TOP - .02, 0], [3.7, TOP - .02, 0], [0, TOP + 1.52, 0]], WHITE);
{ const f = k.at(lx, lz + 3.5); f.box(-.22, .22, top - 1.3, top - .78, -.3, .08, BLACK, { skip: 'n' }); for (let i = 0; i < 3; i++) f.box(-.17, .17, top - 1.24 + i * .15, top - 1.16 + i * .15, .08, .1, '#5a5f5c', { skip: 'n' }); f.at(0, .4).box(-.2, .2, top + .05, top + .62, -.18, .1, TILE.ridge); f.at(0, .4).box(-.32, .32, top + .15, top + .4, -.12, .06, TILE.ridge); }
for (const [f, u, y, o] of [[left[0], 6.6, TOP - .3, .9], [left[0], .15, TOP - .3, .9], [right[0], 6.1, TOP - .3, .8]]) eavePipe(b, at(f), u, y, o, .2, 0xb9b6ab);

// ---- house of 1925: its glazed side looks at the garden from the right, tiled skirt and gable above a sheet pent roof ----
const S = { x0: 3.9, x1: 12.8, z0: -3.7, z1: 6.4 }, TOPS = 3.3, len = S.z1 - S.z0;
const one = storey(k, ring(S.x0, S.x1, S.z0, S.z1), FLOOR, FLOOR + .35, TOPS, [
  [{ x: 2.2, w: 2.4, y: 1.35, h: 1.25, leaves: 4, grid: [1, 2] }, { x: 6.4, w: 2.2, y: 1.35, h: 1.25, leaves: 4, grid: [1, 2], lit: true }], [{ x: 2.6, w: 2, y: 1.4, h: 1.15 }, { x: 7, w: 2, y: 1.4, h: 1.15 }],
  [{ x: 3, w: 1.8, y: 1.45, h: 1.1 }, { x: 6.6, w: 1.4, y: 1.5, h: 1 }], null,
], { ...look, frame: '#5d3d2c', bar: '#7a4f38' });
{
  const f = k.at(S.x0, S.z0, -Math.PI / 2), wood = '#7b4a30'; f.poly([[0, FLOOR - .1, 0], [len, FLOOR - .1, 0], [len, TOPS, 0], [0, TOPS, 0]], WHITE);
  for (let i = 0; i < 4; i++) shopBay(f, 2.4 + i * 1.9, 2.4 + (i + 1) * 1.9, FLOOR, 2.62, { leaves: 2, grid: [1, 1], wood, paper: 0, foot: .16, lit: i === 1 }); f.box(2.3, len, 2.62, 2.74, 0, .1, '#3a2a21', { skip: 'n' });
  for (let i = 0; i <= 4; i++) f.box(2.4 + i * 1.9 - .06, 2.4 + i * 1.9 + .06, FLOOR - .1, TOPS, 0, .12, '#4a3226', { skip: 'nb' }); f.box(0, len, -2.4, FLOOR - .1, -.1, .04, '#8b867b', { skip: 'n' }); f.box(2.4, len, .3, .42, .04, .9, '#8f877a', { skip: 'nb' }); f.box(2.6, len - .1, -.5, .3, .1, .8, '#7d776c', { skip: 'nb' }); coll.push([S.x0 - .9, S.x0, S.z0 + 2.4, S.z1, .42]);
  pent(f, 1.7, len + .4, 2.72, 3.12, 1.5, { cover: PALE }); struts(f, [2.4, 4.3, 6.2, 8.1, 10], 2.2, 2.72, 1.2, '#3a2a21', .06);
}
const low1 = hipGable(k.at(mid(Object.values(S), 0), mid(Object.values(S), 2)), { X: 4.45, Z: 5.05, top: TOPS, pitch: .5, over: .85, iz: 3.5, end: .55, cover: TILE, board: '#4d5355', field: WHITE });
gutter(k.at(S.x0, S.z0, -Math.PI / 2), -.7, len + .7, TOPS - .22, .85, [], { hex: '#5a625f' }); eavePipe(b, at(one[0]), .2, TOPS - .25, .85, .2, 0xb9b6ab);
k.box(5.2, 5.6, low1 - .1, low1 + .55, 1.15, 1.55, TILE.ridge);
// Passage that joins the two houses.
storey(k, ring(0, S.x0, -3.4, -.9), FLOOR, FLOOR + .35, 2.6, [[{ x: 1.95, w: 1.7, y: FLOOR + .05, h: 1.95, leaves: 2, grid: [2, 4], panel: .3, lit: true }], null, [{ x: 1.95, w: 1.5, y: 1.4, h: .95 }], null], { ...look, frame: '#4d3429', bar: '#6b4634' });
gable(k.at(1.95, -2.15), { X: 1.95, Z: 1.25, top: 2.6, pitch: .4, over: .5, end: 0, cover: { ...TILE, rows: 2 } }); k.box(1.1, 2.8, -1, .35, -.9, -.2, '#a39d91', { skip: 'bn' }); coll.push([1.1, 2.8, -.9, -.2, .35]);

// ---- garden in the angle: stepping stones, clipped shrubs, camellias, an old plane with cut limbs, a tall cedar behind ----
for (let i = 0; i < 7; i++) { const f = k.at(1.9 - i * .9 + Math.sin(i) * .3, .8 + i * .85, i * 1.1); f.box(-.38, .38, -.3, .07, -.3, .28, ['#a09a8e', '#8f897d', '#aca69a'][i % 3], { amt: .06 }); }
[[-11.6, 3.6, 1.1], [-9.4, 3.9, .95], [-7.4, 3.7, .7], [-12.6, 5.4, 1.2], [-5.4, 2.6, .55], [-3.4, 2.3, .6], [1.8, 5.6, .8], [.4, 7, .9], [-8.6, 6.4, .8], [-5.8, 7.4, .95]].forEach(([x, z, r], i) => shrub(k, x, z, r, { y: -.1, h: r * .85, hex: ['#3d5a2e', '#4f7036', '#5d7f3c', '#38522c'][i % 4], seed: i + 21, sub: r > .9 ? 1 : 0 }));
boulders(b, [[-10.5, 5.2], [-7.4, 5.4], [-4.6, 5]], -.3, .3, { size: .9 }); cloudPine(k, -3, 5.6, 3.6, { seed: 6 });
forkedTree(b, -.6, 0, 8.4, [[.3, 1.3, 5.2], [2.4, 1.6, 6], [4.4, 1.3, 5.4]], { r: .26, crown: 1.5, leaf: 0x3f6330, seed: 6 }); forkedTree(b, -14.6, 0, -1.5, [[.6, 1.1, 7.4], [2.8, 1.2, 6.2], [4.8, 1, 8.4]], { r: .26, crown: 1.7, leaf: 0x2f4d33, seed: 9 });

coll.push([L.x0, L.x1, L.z0, L.z1, 8.2], [R.x0, R.x1, R.z0, R.z1, 8], [S.x0, S.x1, S.z0, S.z1, 5.2], [0, S.x0, -3.4, -.9, 3.2]);
await publish(k, {
  id: 'busan-choryang-house', place: 'busan', record: '79-0003490000000-21', name: '부산 초량동 일본식 가옥', en: 'Japanese Style House, Choryang-dong, Busan',
  ...anchor([35.121881, 129.041874], -.41, [0, -3.5], 1.161),
  footprint: [[-14.2, -7.4], [.9, -7.4], [.9, -4.8], [13.8, -4.8], [13.8, 7.4], [2.9, 7.4], [2.9, 2.8], [-14.2, 2.8]], coll,
  documented: 'House of 1925 of one storey with a passage along its rooms, enlarged in June 1931 by a timber house of two storeys and again after 1945 by a concrete part of two storeys; one basement, 221.45 m2 on the ground and 341.52 m2 in all. The two timber houses are modelled. The gable with its small vent, the boxed window with boarded apron, sheet hoods, the copper roof on brackets, the tiled gable of the single storey over glazed doors and the garden follow the photographs of the record. Place, heading and size from two mapped outlines.',
  estimated: 'which outline belongs to which part (read from how the two houses stand to each other in the photographs), heights, the sides that no photograph shows, the passage between the houses and the planting. The concrete part, the basement and the entrance from the street are left out.',
});
