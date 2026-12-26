// The shapes of the square on New Year: the great cauldron with its roof and ladle, bowls, drums, the tiger, stripes of light for the lighthouse.
import { LIGHT, POT } from './place.js';
import { player, HEAD, PLAYER } from '../people.js';

const { sin, cos, PI } = Math, IRON = 0x24262a, WOOD = 0x7a5535, FUR = 0xd98a2b, BLACK = 0x17130f;
/** b: bone at the middle of the pot on the ground; ladle: a bone of its own, its origin over the middle of the soup */
export function cauldron(T, b, ladle, THREE) {
  const r = POT.r;
  T.skin(b, [[0, .32, 0, r * .55, r * .55, IRON], [0, .6, 0, r * .9, r * .9, IRON], [0, .98, 0, r, r, IRON], [0, 1.12, 0, r * 1.06, r * 1.06, 0x32353a], [0, 1.12, 0, r * .95, r * .95, IRON]], 20);
  T.skin(b, [[0, 1.0, 0, r * .95, r * .95, 0xe9e2cf], [0, 1.02, 0, .01, .01, 0xe9e2cf]], 20);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = r * .85 * Math.sqrt(i / 26); T.box(b, i % 6 === 1 ? 0x3f6d33 : i % 7 === 3 ? 0xd9a83a : 0xfbf8ee, cos(a) * d, 1.03, sin(a) * d, .13, .02, .08, { ry: a }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; T.box(b, 0x8e8b84, cos(a) * r * .78, .2, sin(a) * r * .78, .42, .4, .42, { ry: -a }); }
  T.lit = .9; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; T.skin(b, [[cos(a) * .6, .02, sin(a) * .6, .12, .12, 0xff7a1e], [cos(a) * .55, .3, sin(a) * .55, .02, .02, 0xffc04a]], 5); } T.lit = 0;
  // canopy on four posts, table with bowls
  for (const x of [-1, 1]) for (const z of [-1, 1]) T.box(b, 0xd9dcde, x * 2.7, 1.35, z * 2.7, .06, 2.7, .06);
  T.geo(b, new THREE.CylinderGeometry(.05, 4.0, 1.07, 4, 1, true), 0xf2f2ee, 0, 3.2, 0, { ry: PI / 4 }); T.box(b, WOOD, -2.7, .74, 0, .8, .05, 4.2); for (const z of [-1.9, 1.9]) T.box(b, WOOD, -2.7, .36, z, .7, .72, .06);
  for (let i = 0; i < 18; i++) T.skin(b, [[-2.9 + (i % 3) * .2, .77, -1.8 + (i / 3 | 0) * .55, .05, .05, 0xf6f4ee], [-2.9 + (i % 3) * .2, .85, -1.8 + (i / 3 | 0) * .55, .085, .085, 0xf6f4ee]], 7);
  T.skin(ladle, [[0, 0, 0, .045, .045, WOOD], [.9, 1.05, 0, .04, .04, WOOD]], 5, false).box(ladle, WOOD, -.06, -.1, 0, .34, .06, .26, { rz: .5 });
}
/** drummer (0, 1), and the two men in the skin of the tiger (2, 3): the first carries its head */
export function troupe(T, first) {
  for (let i = 0; i < 4; i++) {
    const b = first + i * PLAYER; if (i < 2) { player(T, b, { robe: 0xf0ece0, legs: 0xf0ece0, sash: [0xc2262c, 0x2458a8][i], vest: 0x22303f }); head(T, b + HEAD, 0xf0ece0); drum(T, b); continue; }
    player(T, b, { robe: FUR, legs: FUR, hem: .72, belly: .06 }); for (let k = 0; k < 7; k++) T.box(b, BLACK, (k & 1 ? .1 : -.1), .82 + k * .09, .15 + (k & 1) * .01, .16, .035, .05, { rz: k & 1 ? .35 : -.35 }).box(b, BLACK, (k & 1 ? .1 : -.1), .82 + k * .09, -.15, .16, .035, .05, { rz: k & 1 ? .35 : -.35 });
    if (i === 2) tiger(T, b + HEAD); else { head(T, b + HEAD, FUR); T.skin(b, [[0, .95, -.16, .05, .05, FUR], [0, .8, -.6, .045, .045, FUR], [0, 1.15, -.95, .04, .04, BLACK]], 6, false); }
  }
}
function head(T, b, band) { T.skin(b, [[0, -.02, 0, .055, .055, 0xc99474], [0, .08, .015, .066, .08, 0xc99474], [0, .18, .01, .08, .095, 0xc99474], [0, .27, 0, .06, .075, BLACK]], 7).skin(b, [[0, .2, 0, .087, .1, band], [0, .235, 0, .086, .098, band]], 7); }
function drum(T, b) { T.skin(b, [[-.3, .86, .34, .2, .2, 0xe8dcc0], [-.29, .86, .34, .22, .22, 0x9a3a22], [0, .86, .34, .24, .24, 0x9a3a22], [.29, .86, .34, .22, .22, 0x9a3a22], [.3, .86, .34, .2, .2, 0xe8dcc0]], 10, false).skin(b, [[-.3, .86, .34, .01, .01, 0xe8dcc0], [-.301, .86, .34, .2, .2, 0xe8dcc0]], 10, false); }
function tiger(T, b) {
  T.skin(b, [[0, -.02, .02, .2, .2, FUR], [0, .14, .06, .3, .3, FUR], [0, .32, .05, .29, .27, FUR], [0, .46, 0, .16, .16, FUR]], 10).skin(b, [[0, .1, .3, .14, .1, 0xf6efe0], [0, .1, .44, .1, .07, 0xf6efe0]], 7, false).box(b, 0x2a1414, 0, .15, .45, .08, .05, .03).box(b, 0xb8232a, 0, .02, .36, .2, .04, .12);
  for (const s of [-1, 1]) { T.skin(b, [[s * .2, .44, 0, .09, .05, FUR], [s * .23, .56, 0, .05, .03, BLACK]], 6); T.box(b, 0xf3d23c, s * .12, .28, .315, .1, .07, .03).box(b, BLACK, s * .12, .28, .333, .03, .06, .02); for (const y of [.36, .2]) T.box(b, BLACK, s * .24, y, .17, .1, .03, .12, { rz: s * .4 }); }
  for (const [x, w] of [[0, .16], [0, .12]]) T.box(b, BLACK, x, .4 + w * .3, .24, w, .025, .03); T.box(b, BLACK, 0, .42, .245, .025, .12, .03);
}
/** three sets of lit stripes round the shaft of the lighthouse; one is shown at a time and they turn */
export function lights(T, first) {
  T.lit = 1;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) {
    if ((k === 0 && (i + j) % 3) || (k === 1 && i % 2) || (k === 2 && (j + (i >> 1)) % 4 > 1)) continue;
    const a = (j + .5) / 8 * 2 * PI, y = 1.6 + i / 11 * (LIGHT.high - 3), r = LIGHT.r * (1.16 - .34 * i / 11), c = [[0xff9a2e, 0xffb84d], [0x4fa8ff, 0xff5470], [0xffe07a, 0xffffff]][k][i % 2];
    T.box(first + k, c, sin(a) * r, y + (k === 0 ? .3 * (j % 2) : 0), cos(a) * r, r * .74, k === 0 ? .5 : 1.1, .03, { ry: a, rz: k === 0 ? .25 : 0 });
  }
  T.lit = 0;
}
