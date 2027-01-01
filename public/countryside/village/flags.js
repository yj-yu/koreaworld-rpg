// Poles in front of the village hall: the national flag in the middle or on the left as seen from the front, the green flag of the Saemaul movement beside it, and often a pole
// left empty. Sources: size 3 to 2 and place of the national flag, rules of the Ministry of the Interior and Safety (mois.go.kr); disc half as wide as the flag is high,
//   trigrams on the diagonals. The flag may stay out day and night. ESTIMATED: heights of the poles, 1.8 m wide flags, the simplified leaves of the green flag.
import { LAYER, groundRange } from './forms.js';

const { cos, sin, PI, atan2, hypot } = Math;
const W = 1.8;
const H = 1.2;
const STEEL = [.78, .79, .8];
const WHITE = [.95, .95, .94];
const RED = [.8, .16, .22];
const BLUE = [.05, .25, .55];
const BLACK = [.08, .08, .08];
const GREEN = [.05, .45, .25];
const YELLOW = [.95, .8, .15];

/** Draws in the plane of a flag for both of its sides: u to the free end from its middle, v up, k: layer. A sheet hangs a little lower at the free end */
function cloth(S, x, y, z, wind) {
  const c = cos(wind);
  const s = sin(wind);
  return (pts, col, k = 0) => {
    for (const side of [1, -1]) {
      const P = pts.map(([u, v]) => {
        const out = u + W / 2 + .03;
        return [x + c * out + s * side * k * LAYER, y + v - .06 * out, z - s * out + c * side * k * LAYER];
      });
      if (side < 0) P.reverse();
      for (let i = 1; i < P.length - 1; i++) S.tri(P[0], P[i], P[i + 1], col);
    }
  };
}

const disc = (u, v, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + (to - from) * i / n;
  return [u + cos(a) * r, v + sin(a) * r];
});

/** The rows of a trigram from the middle outwards: true for a whole bar */
const TRIGRAMS = [[-1, 1, [1, 1, 1]], [1, 1, [0, 1, 0]], [-1, -1, [1, 0, 1]], [1, -1, [0, 0, 0]]];

function national(draw) {
  const r = H / 4;
  const tilt = atan2(-H, W); // from the upper corner at the pole to the lower one at the free end
  draw([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], WHITE);
  draw(disc(0, 0, r, tilt, tilt + PI, 7), RED, 1);
  draw(disc(0, 0, r, tilt + PI, tilt + 2 * PI, 7), BLUE, 1);
  // the red half swells down on the side of the pole, the blue one up on the other
  const e = [cos(tilt) * r / 2, sin(tilt) * r / 2];
  draw(disc(-e[0], -e[1], r / 2, tilt + PI, tilt + 2 * PI, 5), RED, 2);
  draw(disc(e[0], e[1], r / 2, tilt, tilt + PI, 5), BLUE, 2);
  const l = hypot(W, H);
  for (const [a, b, rows] of TRIGRAMS) {
    const d = [a * W / l, b * H / l];
    const across = [-d[1], d[0]];
    rows.forEach((whole, i) => {
      const q = r * 1.5 + r / 3 * (i + .5) * 1.12;
      const half = r / 2;
      const bar = (from, to) => {
        const p = (o, t) => [d[0] * (q + o) + across[0] * t, d[1] * (q + o) + across[1] * t];
        const t = r / 12;
        draw([p(-t, from), p(t, from), p(t, to), p(-t, to)], BLACK, 1);
      };
      if (whole) bar(-half, half);
      else {
        bar(-half, -half * .1);
        bar(half * .1, half);
      }
    });
  }
}

function saemaul(draw) {
  draw([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], GREEN);
  const r = H * .29;
  draw(disc(0, 0, r, 0, 2 * PI, 12).slice(0, 12), YELLOW, 1);
  // a sprout: a stem with two leaves and a bud
  draw([[-.02, -r * .75], [.02, -r * .75], [.02, r * .2], [-.02, r * .2]], GREEN, 2);
  draw([[0, -r * .3], [r * .62, r * .05], [r * .5, r * .42], [r * .1, r * .1]], GREEN, 2);
  draw([[0, -r * .3], [-r * .1, r * .1], [-r * .5, r * .42], [-r * .62, r * .05]], GREEN, 2);
  draw([[0, r * .12], [r * .16, r * .42], [0, r * .74], [-r * .16, r * .42]], GREEN, 2);
}

/** The order of the poles from the left as seen from the front */
export const flagsOf = three => (three ? ['saemaul', 'national', null] : ['national', 'saemaul']);

/** Direction of the free ends as sculpt() turns +x: east or south, whichever is further from the row of poles, so that no flag lies across its neighbour */
export const streaming = yaw => (Math.abs(cos(yaw)) < Math.SQRT1_2 ? 0 : -PI / 2);

/** three: three poles instead of two */
export function flags(env, out, p, three) {
  const { low, high } = groundRange(env.H, p.x, p.z, .9);
  const F = out.far.at(p.x, high, p.z, p.yaw);
  const N = out.near.at(p.x, high, p.z, p.yaw);
  const list = flagsOf(three);
  const pitch = 1.5 / list.length;
  const foot = low - high - .1;
  F.box(0, foot, 0, 1.75, .28 - foot, .5, [.66, .65, .62]);
  list.forEach((flag, i) => {
    const u = (i - (list.length - 1) / 2) * pitch;
    const h = flag === 'national' && three ? 7 : 6.4;
    F.bar([u, .28, 0], [u, h, 0], .05, .035, 3, STEEL);
    N.rock(u, h, 0, .07, .07, .07, [.8, .68, .3], { rough: 0, sunk: .1, sides: 6, rows: 2, smooth: true });
    if (!flag) return;
    const draw = cloth(N, u, h - .12 - H / 2, 0, streaming(p.yaw) - p.yaw);
    (flag === 'national' ? national : saemaul)(draw);
  });
  const c = cos(p.yaw);
  const s = sin(p.yaw);
  for (const u of [-.6, 0, .6]) out.solid(p.x + c * u, p.z - s * u, .27, high + .28);
}
