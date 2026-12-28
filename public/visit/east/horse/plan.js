// Riding a Jeju horse: the place and its day, the build of the horse, how a rider's asking becomes speed and turning, and how a leg of
// two parts folds so that the hoof comes to stand where the gait (gait.js) puts it. No page and no drawing here: the test
// (tests/visit-east-horse.mjs) runs these rules alone.
// REAL: the place (조랑말체험공원, Gasi-ri, Pyoseon, Seogwipo), that it is open all year from 9 to 18, and the two prices used here from
//   its public listing (a short course 12,000 won, the pasture and track 50,000 won). The Jeju horse stands about 1.2 m at the withers.
// ESTIMATES: where the horses stand inside the park, how far each ticket lets one ride, that it closes in rain and storm, the speeds of
//   the gaits of a Jeju horse, its acceleration, the lengths of its limbs. On a real experience ride a guide leads the horse; here the
//   rider holds the reins.
import { turnAt, damp, clamp } from './gait.js';
export const SITE = { name: '조랑말체험공원', at: [33.38364, 126.73655] };
export const OPEN = 9, CLOSE = 18;
/** won: price; gait: the fastest gait it allows (2 trot, 3 canter); reach: metres from the horses that the horse will go */
export const COURSES = { track: { won: 12000, gait: 2, reach: 110 }, field: { won: 50000, gait: 3, reach: 420 } };
export const running = (hour, wet, storm) => hour >= OPEN && hour < CLOSE && !wet && !storm;

// The horse in its own frame: y up from the ground, z ahead. fore and hind: where the limb hangs (elbow, stifle), the lengths of its upper
// and lower part. neck: where it leaves the chest, and where the head sits on it while the neck is carried as at a stand.
export const PONY = { H: 1.2, speeds: [1.4, 3, 5.5, 10], up: 1.5, slow: 2.6, agility: 1.1, seat: 1.19,
  fore: { x: .13, y: .7, z: .36, a: .35, b: .37 }, hind: { x: .13, y: .74, z: -.4, a: .4, b: .37 },
  neck: { y: 1, z: .42, end: [.36, .34] }, tail: { y: 1.04, z: -.6 } };
const { sin, cos, acos, atan2, hypot, min, max, abs, PI } = Math;

/** A limb of two parts that hangs from a joint: (ty, tz) is the hoof from that joint (ty below zero). fore: the knee folds ahead, else the
    hock folds back. Returns the angles of both parts from straight down (above zero: the lower end swings back) and where the knee is. */
export function bend(a, b, ty, tz, fore, out = [0, 0, 0, 0]) {
  const d = clamp(hypot(ty, tz), abs(a - b) + 1e-3, a + b - 1e-4), line = atan2(-tz, -ty), A = acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), B = acos(clamp((b * b + d * d - a * a) / (2 * b * d), -1, 1));
  out[0] = fore ? line - A : line + A; out[1] = fore ? line + B : line - B; out[2] = -a * cos(out[0]); out[3] = -a * sin(out[0]); return out;
}

/** A horse with somebody on it, or one that goes home by itself. home: [x, z] where the horses stand */
export function createMount(x, z, yaw, home, P = PONY) {
  const m = { x, z, yaw, v: 0, want: 0, rate: 0, held: 0, last: 0, far: 0, top: 0, note: '', auto: false, stuck: false,
    /** turn: 1 left to -1 right; ask: 1 faster, -1 slower, 0 as it is; free(x, z): may a horse stand there; course: what the ticket allows */
    step(dt, turn, ask, free, course) {
      m.note = '';
      if (m.auto) {          // home by itself at a walk
        const dx = home[0] - m.x, dz = home[1] - m.z, d = hypot(dx, dz), a = atan2(dx, dz) - m.yaw; turn = clamp(atan2(sin(a), cos(a)) * 2, -1, 1); m.want = d > 2.5 ? 1 : 0; ask = 0; if (d <= 2.5 && m.v < .05) { m.auto = false; m.note = 'home'; }
      }
      // asking once changes the gait by one; holding on asks again after a while
      if (ask !== m.last) { m.last = ask; m.held = 0; if (ask) m.want = clamp(m.want + ask, 0, course.gait); } else if (ask) { m.held += dt; if (m.held > .9) { m.held = 0; m.want = clamp(m.want + ask, 0, course.gait); } }
      const goal = m.want ? P.speeds[m.want - 1] : 0; m.v = goal > m.v ? min(goal, m.v + P.up * dt) : max(goal, m.v - P.slow * dt);
      m.rate = damp(m.rate, turn * turnAt(m.v, P.agility), 5, dt); m.yaw += m.rate * dt;
      if (m.v > 0) {
        const fx = sin(m.yaw), fz = cos(m.yaw), nx = m.x + fx * m.v * dt, nz = m.z + fz * m.v * dt, lead = .9 + m.v * .35;
        // a horse does not walk into a wall, a road or water, and this one does not leave the ground of its ticket
        const out = hypot(nx - home[0], nz - home[1]), away = out > hypot(m.x - home[0], m.z - home[1]);
        if (!m.auto && out > course.reach && away) m.note = 'far'; else if (!free(nx + fx * lead, nz + fz * lead) || !free(nx + fx * .5, nz + fz * .5)) m.note = 'balk';
        if (m.note) { m.v = 0; m.want = 0; m.rate = 0; if (m.auto) { m.auto = false; m.stuck = true; } } else { m.far += m.v * dt; m.x = nx; m.z = nz; m.top = max(m.top, m.v); }
      }
      return m;
    } };
  return m;
}
export { PI };
