// The script of a game: where everybody and the ball are on each of the BEATS of a loop, in the frame of the court (u along it, v across, metres; a yaw of 0
// looks along v, a quarter turn along u). A game answers a scene:
//   { beat, people: [{ role, at: [[u, v] ...], yaw: [...], act: [...], delay, cycle, glide }], balls: [{ name, at: [[u, v, h] ...], path: [...], delay }],
//     still: [{ role, u, v, yaw }] }     h: height of the middle of the ball over the ground
import { BEATS } from '../../sport/play.js';

const { atan2, cos, hypot, max, min, sin } = Math;
export { BEATS };
export const beats = make => Array.from({ length: BEATS }, (_, k) => make(k));
export const next = k => (k + 1) % BEATS;

/** Where the ball is when an act meets it, from the middle of the body: [to its left, height, ahead]. Compared with the poses by the test */
export const MEETS = {
  kick: [-.09, .11, .42], sidefoot: [-.09, .11, .42], lift: [-.09, .34, .53], highKick: [-.09, .8, .92],
  throwIn: [0, 1.84, .27], gather: [0, .28, .52], clasp: [0, 1.1, .45], hurl: [-.24, 1.8, .26],
  dribble: [-.26, .86, .42], chestPass: [0, 1.15, .56], jumpShot: [0, 2.0, .3], rebound: [0, 2.0, .26],
  dig: [0, .84, .56], setUp: [0, 1.75, .26], spike: [-.2, 2.14, .26], serveHand: [-.18, 1.88, .26],
  forehand: [-.84, .92, .51], backhand: [.49, .92, .67], overhead: [-.25, 2.18, .28],
  gloveCatch: [.08, 1.2, .5], scoop: [.1, .16, .52], crouch: [.08, .6, .6], pitch: [-.3, 1.68, .36], batting: [.1, .95, .98],
  malletHit: [0, .04, .36], drive: [.05, .03, .86], putt: [.03, .03, .8],
};

/** The direction from a place to another as a yaw */
export const toward = ([u, v], [p, q]) => atan2(p - u, q - v);

/** Place of the ball [u, v, h] that a body at [u, v] with this yaw meets with an act */
export function meet([u, v], yaw, act) {
  const [x, h, z] = MEETS[act];
  return [u + cos(yaw) * x + sin(yaw) * z, v - sin(yaw) * x + cos(yaw) * z, h];
}

/** And the other way round: where to stand */
export function stand([u, v], yaw, act) {
  const [p, q] = meet([0, 0], yaw, act);
  return [u - p, v - q];
}

/** Yaw of a right-handed golfer or a bowman whose left side points to the target */
export const sideOn = direction => direction - Math.PI / 2;

/**
 * Makes the ways of all people possible: from beat to beat nobody goes farther than `most` metres, and nobody stands in another. pinned(i, k): this one is at
 * the ball and gives way little. ways: [person][beat] = [u, v], changed in place
 */
export function relax(ways, most, pinned, apart = 1.1, rounds = 24) {
  for (let n = 0; n < rounds; n++) {
    for (const [i, way] of ways.entries()) {
      for (let k = 0; k < BEATS; k++) {
        const [a, b] = [way[k], way[next(k)]];
        const d = hypot(b[0] - a[0], b[1] - a[1]);
        if (d <= most) continue;
        const [fa, fb] = [pinned(i, k) ? .2 : 1, pinned(i, next(k)) ? .2 : 1];
        const pull = (d - most) / d / (fa + fb);
        for (const j of [0, 1]) {
          const step = (b[j] - a[j]) * pull;
          a[j] += step * fa;
          b[j] -= step * fb;
        }
      }
    }
    for (let k = 0; k < BEATS; k++) {
      for (let i = 0; i < ways.length; i++) {
        for (let j = i + 1; j < ways.length; j++) {
          const [a, b] = [ways[i][k], ways[j][k]];
          const [du, dv] = [b[0] - a[0], b[1] - a[1]];
          const d = hypot(du, dv);
          if (d >= apart) continue;
          const [fa, fb] = [pinned(i, k) ? .2 : 1, pinned(j, k) ? .2 : 1];
          const push = (apart - d) / (fa + fb);
          const [p, q] = d > .01 ? [du / d, dv / d] : [i % 2, 1 - i % 2];
          a[0] -= p * push * fa;
          a[1] -= q * push * fa;
          b[0] += p * push * fb;
          b[1] += q * push * fb;
        }
      }
    }
  }
  return ways;
}

export const clamp = (v, a, b) => min(b, max(a, v));
