// What moves of one machine, and the same sums that the shader does, for the script: a plan is
//   { x, y, z, yaw      the frame that its parts are drawn in
//     cycle, once       seconds of a round, which begins and ends at rest; once: it is gone through one time and stays at its end
//     tracks: [{ path: [pose ...], loop, clock }]   poses that a part goes through. clock: how far along the path it is at equal steps of the round, in keys;
//                       without one the keys of the path are the steps themselves. loop: the path comes back to its first pose
//     parts: [{ draw(far, near), track, ahead, shift, turn, at }] }   ahead: keys further on along the path than the clock says, shift: share of the round that it is ahead
//                       in time, turn and at: the part and its path turned about the middle of the machine and moved, so that parts can share a path
import { slopes } from './clock.js';
import { aroundY, on, pose } from './poses.js';

const { floor, max, min } = Math;
export const EVER = 1e15; // seconds of the world: no beginning or no end. It lies far beyond the present, some 1.8e9

/** The plan with all that is not said */
export function planOf({ cycle, once = false, tracks, parts, ...more }) {
  return {
    cycle, once, ...more,
    tracks: tracks.map(({ path, loop = false, clock = null, steady = false }) => ({ path, loop, clock, slope: clock && slopes(clock, steady) })),
    parts: parts.map(({ track = 0, ahead = 0, shift = 0, turn = 0, at = [0, 0, 0], ...part }) => ({ track, ahead, shift, turn, at, ...part })),
  };
}

/** What a plan needs of the place that the build of a site hands over */
export const frameOf = ({ x, y, z, yaw }) => ({ x, y, z, yaw });

const fract = v => v - floor(v);

/** Share of its round that a part has done at the second T of the world. Rounds that would begin before `begin` or after `until` are not begun */
export function phaseAt({ cycle, once }, { shift }, T, begin = -EVER, until = EVER) {
  if (once) return max(0, min(1, (T - begin) / cycle));
  const f = fract(fract(T / cycle) + shift);
  const from = T - f * cycle;
  return from < begin || from > until ? 0 : f;
}

/** Keys along the path at a share of the round */
export function placeAt({ path, loop, clock, slope }, ahead, f) {
  let u;
  if (clock) {
    const n = clock.length - 1;
    const i = min(n - 1, floor(f * n));
    const t = f * n - i;
    const [a, b, m, k] = [clock[i], clock[i + 1], slope[i], slope[i + 1]];
    const d = b - a;
    u = a + t * (m + t * (3 * d - 2 * m - k + t * (m + k - 2 * d)));
  } else u = f * (loop ? path.length : path.length - 1);
  u += ahead;
  const n = path.length;
  return loop ? u - n * floor(u / n) : max(0, min(n - 1, u));
}

export function poseOn({ path, loop }, u) {
  const n = path.length;
  const i = min(floor(u), loop ? n - 1 : max(0, n - 2));
  const t = u - i;
  const key = k => path[loop ? (k + n) % n : max(0, min(n - 1, k))];
  const [a, b, c, d] = [-1, 0, 1, 2].map(k => key(i + k));
  const s = b.s < 0 || c.s < 0 ? -1 : b.s + (c.s - b.s) * t;
  const p = b.p.map((v, k) => {
    const [o, w, e] = [a.p[k], c.p[k], d.p[k]];
    return v + .5 * t * (w - o + t * (2 * o - 5 * v + 4 * w - e + t * (3 * (v - w) + e - o)));
  });
  const side = b.q.reduce((m, v, k) => m + v * c.q[k], 0) < 0 ? -1 : 1;
  const q = b.q.map((v, k) => v + (side * c.q[k] - v) * t);
  const l = Math.hypot(...q) || 1;
  return pose(p, q.map(v => v / l), s);
}

/** Pose of a part in the frame of its machine */
export function where(plan, part, T, begin, until) {
  const track = plan.tracks[part.track];
  const own = poseOn(track, placeAt(track, part.ahead, phaseAt(plan, part, T, begin, until)));
  return on(pose(part.at, aroundY(part.turn)), own);
}

/** and in the world */
export const inWorld = (plan, own) => on(pose([plan.x, plan.y, plan.z], aroundY(plan.yaw)), own);

/** Texels of the table that a plan takes besides its parts */
export const texelsOf = plan => plan.tracks.reduce((n, t) => n + 2 * t.path.length + (t.clock ? t.clock.length - 1 : 0), 0);
