// How a ball flies and bounces: gravity without the drag of the air, a floor, posts and rings. Pure. Lengths in metres, y up.
//   ESTIMATED: how much of its speed a ball keeps at each thing it hits.
export const G = 9.81;
const STEP = 1 / 240;

export const ball = (r, p, v) => ({ r, p: [...p], v: [...v], t: 0, bounces: 0 });

/** Turns the speed round at a surface with the unit normal n. keep: share of the speed along n that comes back. Answers how hard it was hit, 0 if the ball was leaving */
export function bounce(b, n, keep, rub = 0) {
  const into = b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2];
  if (into >= 0) return 0;
  for (let k = 0; k < 3; k++) {
    const along = b.v[k] - into * n[k];
    b.v[k] = along * (1 - rub) - keep * into * n[k];
  }
  return -into;
}

/** The ball against the nearest point q of a thing that is `thick` metres from its middle to its skin */
export function touch(b, q, thick, keep) {
  const d = [b.p[0] - q[0], b.p[1] - q[1], b.p[2] - q[2]];
  const l = Math.hypot(...d);
  const least = b.r + thick;
  if (l >= least || l < 1e-9) return 0;
  const n = d.map(v => v / l);
  for (let k = 0; k < 3; k++) b.p[k] = q[k] + n[k] * least;
  return bounce(b, n, keep);
}

/** Point of the bar from a to c that is nearest to p */
export function onBar(p, a, c) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l2));
  return [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
}

/** Point of a level ring round c that is nearest to p */
export function onRing(p, c, radius) {
  const [x, z] = [p[0] - c[0], p[2] - c[2]];
  const l = Math.hypot(x, z);
  return l < 1e-9 ? [c[0] + radius, c[1], c[2]] : [c[0] + x / l * radius, c[1], c[2] + z / l * radius];
}

/** The floor at height y. It rolls on and slows down when it no longer jumps */
export function floor(b, y, keep, roll) {
  if (b.p[1] > y + b.r) return 0;
  b.p[1] = y + b.r;
  if (b.v[1] > -.5) {
    b.v[1] = 0;
    const s = Math.hypot(b.v[0], b.v[2]);
    const k = s ? Math.max(0, s - roll * G * STEP) / s : 0;
    b.v[0] *= k;
    b.v[2] *= k;
    return 0;
  }
  b.bounces++;
  return bounce(b, [0, 1, 0], keep, .12);
}

/** dt seconds in small steps. each(b, before): what the ball meets, asked after every step; before: its place one step earlier */
export function fly(b, dt, each) {
  let left = dt + (b.rest || 0);
  const before = [0, 0, 0];
  for (; left >= STEP; left -= STEP) {
    for (let k = 0; k < 3; k++) before[k] = b.p[k];
    b.p[0] += b.v[0] * STEP;
    b.p[1] += b.v[1] * STEP - G * STEP * STEP / 2;
    b.p[2] += b.v[2] * STEP;
    b.v[1] -= G * STEP;
    b.t += STEP;
    each(b, before);
  }
  b.rest = left;
  return b;
}

/** Speed at which a ball let go at an angle comes down at a place `far` metres away and `up` metres higher, or null */
export function speedTo(far, up, angle) {
  const c = Math.cos(angle);
  const under = 2 * c * c * (far * Math.tan(angle) - up);
  return under > 0 ? Math.sqrt(G * far * far / under) : null;
}
