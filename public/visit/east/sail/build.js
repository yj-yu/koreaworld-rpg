// The shapes of a sailing school by the water: a pontoon with a flag pole, the flag, a dinghy (hull with mast, the boom with the sail,
// the rudder with the tiller, the wind vane at the mast head), dinghies that lie rigged at the pontoon, and the marks of the course.
// Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead. Drawn from general knowledge of single-handed dinghies,
// not from one class or maker: sizes and colours are ESTIMATES.
import { BOAT } from './plan.js';
const WHITE = 0xf2f2ee, GREY = 0x8d969c, DARK = 0x2a3036, WOOD = 0x8a6a48, RED = 0xd8362c, ORANGE = 0xf08a1c, BLUE = 0x2c6e8f;
export const MAST = { z: .75, y: .34, high: 5.6, boom: 2.75, foot: .55 }, STERN = -BOAT.long / 2;
const rgb = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255].map(c => c ** 2.2);

/** the hull on its waterline (y = 0), bow to +z, with the cockpit, the mast and the board case */
export function hull(T, b, stripe = BLUE) {
  const L = BOAT.long / 2;
  T.skin(b, [[0, .2, -L - .02, .02, .03, WHITE], [0, .14, -L, .52, .2], [0, .1, -L * .5, .66, .24], [0, .1, .2, .64, .24], [0, .14, L * .6, .42, .2], [0, .2, L * .9, .14, .13], [0, .26, L, .02, .04]], 10, false);
  T.box(b, stripe, 0, .3, -.1, 1.28, .03, 3.3).box(b, DARK, 0, .33, -.75, .8, .02, 1.5).box(b, WHITE, 0, .36, .1, .12, .08, .5);
  T.box(b, GREY, 0, MAST.y + MAST.high / 2, MAST.z, .06, MAST.high, .06);
}
/** the boom and the sail; the origin is the mast at the height of the boom, the boom runs along -z. Seen from both sides */
export function sail(T, b, stripe = RED) {
  const B = MAST.boom, top = MAST.high - MAST.foot - .15, pos = [], nor = [], col = [], n = 6;
  T.box(b, GREY, 0, 0, -B / 2, .05, .05, B);
  // a triangle with a round leech, in strips from the foot up; a belly of a hand's breadth is left out: the sail changes sides
  const edge = t => -B * (1 - t) ** .8 * (1 + .12 * Math.sin(Math.PI * t));
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y0 = .06 + top * t0, y1 = .06 + top * t1, c = rgb(i === n - 2 ? stripe : WHITE);
    for (const tri of [[[0, y0, -.03], [0, y0, edge(t0)], [0, y1, edge(t1)]], [[0, y0, -.03], [0, y1, edge(t1)], [0, y1, -.03]]]) { for (const p of tri) pos.push(...p); for (let k = 0; k < 3; k++) { nor.push(1, 0, 0); col.push(...c); } } }
  T.raw(b, pos, nor, col);
}
/** the rudder blade and the tiller; the origin is the top of the stern, the tiller runs ahead */
export function rudder(T, b) { T.box(b, WHITE, 0, -.42, -.12, .03, .95, .26, { rx: -.12 }).box(b, WOOD, 0, .12, .55, .035, .035, 1.15).box(b, DARK, 0, .1, -.04, .06, .2, .1); }
/** the vane at the mast head: an arrow along +z that the bone turns into the wind */
export function vane(T, b) { T.box(b, RED, 0, 0, -.12, .02, .1, .34).box(b, DARK, 0, 0, .14, .02, .02, .24); }
/** a pontoon of `long` metres out along +z from the shore, with a pole for the flag at its head and a dinghy without sail on either side */
export function pontoon(T, b, long) {
  T.box(b, WOOD, 0, .32, long / 2, 2.4, .16, long); for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) T.box(b, GREY, s * 1.1, -.2, long * i / 3, .5, .9, .9);
  T.box(b, GREY, .9, 3, long - .6, .07, 5.4, .07);
  for (const s of [-1, 1]) { const x = s * 2.3, z = long * .45, L = BOAT.long / 2;
    T.skin(b, [[x, .2, z - L, .02, .03, WHITE], [x, .14, z - L + .02, .52, .2], [x, .1, z - L * .5, .66, .24], [x, .1, z + .2, .64, .24], [x, .14, z + L * .6, .42, .2], [x, .26, z + L, .02, .04]], 8, false);
    T.box(b, GREY, x, MAST.y + MAST.high / 2, z + MAST.z, .06, MAST.high, .06).box(b, s > 0 ? ORANGE : BLUE, x, .3, z - .1, 1.28, .03, 3.3).box(b, WHITE, x, MAST.y + MAST.foot + .1, z + MAST.z - MAST.boom / 2, .16, .16, MAST.boom); }
}
/** the flag: cloth along +z from the pole (turn the bone down the wind) */
export function flag(T, b) { T.box(b, RED, 0, 0, .55, .02, .6, 1.1).box(b, WHITE, 0, 0, .55, .024, .2, 1.1); }
/** a mark of the course: an orange buoy with a pole and a flag */
export function mark(T, b) { T.skin(b, [[0, -.3, 0, .1, .1, ORANGE], [0, 0, 0, .45, .45], [0, .7, 0, .4, .4], [0, 1.1, 0, .12, .12]], 8).box(b, DARK, 0, 1.8, 0, .04, 1.5, .04).box(b, ORANGE, 0, 2.3, .22, .02, .35, .45); }

const RAD = Math.PI / 180, STEP = 12, { sin, cos, min } = Math;
/** The dinghy as the wind has it, on four bones from b: under the player and under another player (online/gear-shapes.js). boom, helm: degrees; awa: radians the wind comes from */
export function rigged(R, b, x, y, z, yaw, u, heel, boom, helm, awa, flap = 0) {
  R.body(b, x, y, z, yaw, -.02 * min(3, u), heel); R.limb(b + 1, 0, MAST.y + MAST.foot, MAST.z, 0, 0, -boom * RAD + flap);
  R.limb(b + 2, 0, .3, STERN, 0, 0, -helm * RAD); R.limb(b + 3, 0, MAST.y + MAST.high + .1, MAST.z, 0, 0, awa);
}
/** Where the crew sits, from the middle of the hull at the waterline: out on the side the wind comes over (out: -1 to 1), a little aft. over: the boat lies on its side */
export function crewAt(yaw, heel, out, over, at) {
  const side = .45 * out, aft = -.75, sy = sin(yaw), cy = cos(yaw);
  at.x = cy * side + sy * aft; at.y = .05 + side * sin(heel) * .9 - (over ? .5 : 0); at.z = -sy * side + cy * aft; return at;
}
/** the boom for the other players: a number from 0 to 1 in steps of 12 degrees, 8 / 15 is amidships; and back to degrees */
export const boomCode = boom => Math.max(0, min(15, 8 + Math.round(boom / STEP))) / 15, boomFrom = code => (code * 15 - 8) * STEP;
