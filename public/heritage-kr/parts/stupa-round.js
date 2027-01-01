// The plain stupas of Goryeo and Joseon: the bell type (seokjong), a stone bell on a low base with a bud on top, and the round jar or ball
// type, a drum shaped or round body on a lotus seat under a heavy roof stone with a tall finial. Typical whole height 1.5 to 2.4 m.
import { hash, tint } from '../../nature/kit.js';
import { lotus, steps, turned, worn } from '../stone.js';
import { faceOf, facePlane, finial, flatOf, groundStone, plate, prism, rect, roofStone, round, stack } from './polygon.js';
const { PI, cos, sin } = Math;

/** Stone bell with its foot at y. seat: a lotus seat below it, wide: on a broad platform with steps, nipples: the framed knobs of a bronze bell, plain: fewer corners for one of many. Returns the top. */
export function bell(far, near, { y, k = 1, seat = false, wide = false, nipples = false, plain = false, col, seed }) {
  let v = y;
  if (wide) {
    groundStone(far, 1.6 * k, v, .3 * k, worn(col, seed, 1, .4));
    groundStone(far, 1.15 * k, v + .3 * k, .28 * k, worn(col, seed, 2, .2));
    steps(far, .7 * k, v, v + .3 * k, 1.6 * k, tint(col, .95), { rise: .16 * k, tread: .24 * k });
    v += .58 * k;
  } else { groundStone(far, .66 * k, v, .2 * k, worn(col, seed, 1, .5)); v += .2 * k; }
  if (seat) {
    stack(far, 8, [[.6 * k, v], [.6 * k, v + .1 * k], [.46 * k, v + .2 * k]], worn(col, seed, 3, .2));
    lotus(near, v + .2 * k, .44 * k, 12, -.12 * k, .13 * k, col); v += .2 * k;
  }
  const h = (1.15 + .3 * hash(seed, 31)) * k, r = .44 * k, belly = .02 + .05 * hash(seed, 32), c = worn(col, seed, 5), sides = plain ? 8 : 12;
  const part = L => L.map(([a, b]) => [a * r, v + b * h]);
  turned(far, part([[1.01, 0], [1.02, .09], [.96, .1]]), sides, tint(c, 1.05));
  round(far, part([[.96, .1], [.96 + belly, .35], [.91 + belly, .6], [.84, .75], [.7, .87], [.45, .96], [.2, 1]]), sides, c);
  if (nipples) for (let f = 0; f < 4; f++) knobs(near, facePlane(4, f, r * .93), v + h * .5, r * .56, c);
  v += h - .01;
  turned(near, [[.09 * k, v], [.2 * k, v + .07 * k], [.1 * k, v + .1 * k]], 8, tint(c, 1.04));
  turned(far, [[.09 * k, v + .06 * k], [.16 * k, v + .17 * k], [.12 * k, v + .27 * k], [0, v + .42 * k]], 8, c);
  return v + .42 * k;
}

// A square frame with nine knobs, like on the shoulder of a temple bell.
function knobs(S, plane, y, w, col) {
  plate(S, plane, rect(0, y, w, w * .8), .012, tint(col, .95));
  for (let i = 0; i < 9; i++) plate(S, plane, rect((i % 3 - 1) * w * .28, y + w * (.1 + .24 * Math.floor(i / 3)), w * .13, w * .13), .03, tint(col, 1.1));
}

/** Jar or ball under a roof stone, foot at y. ball: share of roundness 0 (drum) to 1, rail: with a stone railing round it. Generator, returns the top. */
export function* jar(far, near, { y, k = 1, sides = 8, ball = .4, rail = false, plain = false, col, seed }) {
  let v = y;
  if (rail) { yield* railing(far, near, y, 1.62 * k, col, seed); v += .22 * k; }
  groundStone(far, .72 * k, v, .16 * k, worn(col, seed, 1, .5)); v += .16 * k;
  // base stone with panels, lotus seat
  prism(far, sides, .64 * k, v, .2 * k, worn(col, seed, 2, .3));
  if (!plain) for (let i = 0; i < sides; i++) plate(near, facePlane(sides, i, flatOf(sides, .64 * k)), rect(0, v + .04 * k, faceOf(sides, .64 * k) * .7, .12 * k), .006, tint(col, .76), false);
  v += .2 * k;
  stack(far, sides, [[.6 * k, v], [.42 * k, v + .13 * k], [.42 * k, v + .2 * k], [.56 * k, v + .33 * k], [.56 * k, v + .37 * k]], worn(col, seed, 3));
  lotus(near, v + .13 * k, .42 * k, 12, -.12 * k, .15 * k, col);
  lotus(near, v + .2 * k, .43 * k, 12, .13 * k, .12 * k, col); v += .37 * k;
  yield;
  // the body: narrow at foot and mouth, widest a little over the middle
  const h = (.72 + .12 * hash(seed, 33)) * k, rows = plain ? 5 : 7, wide = .5 * k, end = .8 - .32 * ball;
  const shape = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [wide * (end + (1 - end) * sin(PI * t ** .92) ** .8), v + t * h]; });
  round(far, shape, plain ? 9 : 12, worn(tint(col, 1.04), seed, 4)); v += h;
  yield;
  stack(far, sides, [[wide * end, v - .06 * k], [.42 * k, v + .02 * k]], tint(col, .9));
  v = roofStone(far, { sides, y: v + .02 * k, r: .76 * k, inner: .2 * k, h: .36 * k, lip: .12 * k, lift: .07 * k, neck: .4 * k, div: 2, ridge: plain ? 0 : .1 * k, curl: .14 * k, col, seed });
  return finial(far, v, .17 * k, col, { rich: !plain, sides: plain ? 6 : 8 });
}

// Eight sided terrace with posts, slabs and a rail, open in front.
function* railing(far, near, y, r, col, seed) {
  groundStone(far, r * cos(PI / 8), y, .22, worn(col, seed, 11, .3), 8);
  yield;
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * 2 * PI, q = r * .93, x = sin(a) * q, z = cos(a) * q;
    far.box(x, y + .2, z, .16, .78, .16, worn(col, seed, 20 + i), { yaw: a });
    near.box(x, y + .98, z, .12, .12, .12, tint(col, 1.05), { yaw: a, taper: .4 });
    if (!i) continue;
    const f = i / 8 * 2 * PI, d = q * cos(PI / 8), w = 2 * q * sin(PI / 8) - .14;
    far.box(sin(f) * d, y + .2, cos(f) * d, w, .4, .08, worn(col, seed, 30 + i), { yaw: f });
    near.box(sin(f) * d, y + .74, cos(f) * d, w, .1, .1, worn(col, seed, 40 + i), { yaw: f, bottom: true });
  }
}
