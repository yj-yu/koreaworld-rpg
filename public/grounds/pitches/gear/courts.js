// What stands on a court: nets with their posts, posts with a basket, gates and pole of gateball.
import { thread } from './goals.js';
import { NET, STEEL, WHITE, YELLOW } from '../colours.js';
import { BASKET, NETS } from '../marks/courts.js';

const DARK = [.2, .22, .23];

/** Places of a court in the frame of the pitch */
export const placeOf = c => (c.turned ? (a, b) => [c.u - b, c.v + a] : (a, b) => [c.u + a, c.v + b]);
const turnOf = c => (c.turned ? -Math.PI / 2 : 0);
const seat = (S, f, c, a = 0, b = 0, turn = 0) => f.put(S, ...placeOf(c)(a, b), turnOf(c) + turn);

/** The net hangs between posts that stand on the ground, so its ends follow it */
export function buildNet(f, out, c) {
  const [post, middle, foot, outside] = NETS[c.kind];
  const { far, near } = out;
  const half = c.wide / 2 + outside;
  seat(far, f, c);
  seat(near, f, c);
  const base = f.ground(c.u, c.v);
  const y = b => f.ground(...placeOf(c)(0, b)) - base;
  const top = b => y(b) + middle + (post - middle) * (b / half) ** 2;
  const n = half > 4 ? 6 : 4;
  for (const e of [-1, 1]) far.bar([0, y(e * half) - .1, e * half], [0, y(e * half) + post, e * half], .045, .045, 5, DARK, 1);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => -half + 2 * half * k / n);
    const [p, q] = [a, b].map(z => [0, top(z) - .035, z]);
    thread(far, p, q, .035, WHITE);
    for (let j = 1; j < 5; j++) {
      const at = z => [0, top(z) + (y(z) + foot - top(z)) * j / 4, z];
      thread(near, at(a), at(b), .009, NET);
    }
    for (let j = 0; j < 4; j++) {
      const z = a + (b - a) * j / 4;
      thread(near, [0, y(z) + foot, z], [0, top(z), z], .009, NET);
    }
  }
  for (let b = -half; b <= half + .01; b += 2 * half / Math.ceil(2 * half / .8)) f.solid(out, ...placeOf(c)(0, b), .2, post);
}

/** A post behind the end line with its arm, board and ring (FIBA equipment: ring at 3.05 m, board 1.8 x 1.05 m) */
export function buildHoop(f, out, c, way) {
  const { far, near } = out;
  const k = c.wide / 15;
  const foot = way * (c.long / 2 + .6);
  for (const S of [far, near]) seat(S, f, c, foot, 0, way > 0 ? 0 : Math.PI);
  const face = -.6 - (BASKET - .375) * Math.max(.6, k); // the board hangs 1.2 m inside the end line
  far.bar([0, -.1, 0], [0, 2.9, 0], .1, .08, 6, DARK, 1);
  far.bar([0, 2.8, 0], [face + .05, 3.35, 0], .06, .05, 4, DARK);
  far.box(face, 2.9, 0, .05, 1.05, 1.8, WHITE, { bottom: true });
  near.box(face - .03, 3.05, 0, .01, .45, .6, [.75, .3, .2]);
  near.box(face - .04, 3.09, 0, .01, .37, .52, WHITE);
  near.box(0, 0, 0, .34, 1.7, .34, [.25, .4, .6]); // padding round the post
  const [r, x] = [.225, -.6 - BASKET * Math.max(.6, k)]; // the ring 45 cm wide
  const at = (i, y, q) => [x + q * Math.cos(i * Math.PI / 4), y, q * Math.sin(i * Math.PI / 4)];
  for (let i = 0; i < 8; i++) {
    thread(near, at(i, 3.05, r), at(i + 1, 3.05, r), .02, [.85, .35, .12]);
    thread(near, at(i, 3.05, r), at(i + 1, 2.62, r * .6), .008, NET);
  }
  f.solid(out, ...placeOf(c)(foot, 0), .22, 3);
}

/** Three gates 22 cm wide and 20 cm high and the pole in the middle, 20 cm high. Their places are ESTIMATED */
export function buildGates(f, out, c) {
  for (const [a, b, turn] of [[-6, 5, 0], [6, 4, Math.PI / 2], [1.5, -5.5, Math.PI]]) {
    const S = seat(out.near, f, c, a, b, turn);
    for (const e of [-1, 1]) S.bar([0, 0, e * .11], [0, .28, e * .11], .012, .012, 3, WHITE);
    S.bar([0, .28, -.12], [0, .28, .12], .012, .012, 3, WHITE);
  }
  seat(out.near, f, c).bar([0, 0, 0], [0, .3, 0], .012, .012, 4, YELLOW, 1);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) seat(out.near, f, c, a * c.long / 2, b * c.wide / 2).box(0, 0, 0, .12, .25, .12, STEEL);
}
