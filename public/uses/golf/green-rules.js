// A putt: a ball that rolls over a sloping green until friction holds it or the hole takes it. Pure.
//   Rolling: a ball that does not slip gets 5/7 of the pull of the slope. Friction from the speed of the green: a ball let go at 1.83 m/s from a stimpmeter rolls so many
//   feet. The hole takes a ball that is slow enough: 1.63 m/s over its middle, less beside it (Holmes, American Journal of Physics 59, 1991; the numbers from memory).
//   Hole 108 mm, ball 42.67 mm wide (Rules of Golf). The slope is that of the terrain in the game. ESTIMATED: green speed of 9 feet, no slope steeper than MOST:
//   greens are built flatter than the ground that the height data of the country knows.
const G = 9.81;
export const BALL = .0213;
const HOLE = .054;
const TAKES = 1.63;
const STIMP = 9 * .3048;
export const FRICTION = 1.83 ** 2 / (2 * G * STIMP);
export const MOST = .045;
export const SPEED = 6.5; // m/s of a full meter
const STEP = 1 / 240;
const { hypot, min, max } = Math;

/** Slope [along x, along z] at a place, at most MOST. high(x, z): height of the ground */
export function slopeAt(high, x, z, reach = 1) {
  const s = [(high(x + reach, z) - high(x - reach, z)) / (2 * reach), (high(x, z + reach) - high(x, z - reach)) / (2 * reach)];
  const l = hypot(...s);
  const k = l > MOST ? MOST / l : 1;
  return [s[0] * k, s[1] * k];
}

/** Metres a ball rolls on level ground */
export const rolls = v => v * v / (2 * G * FRICTION);
/** A meter that is finer for short putts: half of it is a quarter of the way */
export const speedOf = power => max(.25, power * SPEED);

export const putt = (x, z, yaw, power) => ({ x, z, vx: Math.sin(yaw) * speedOf(power), vz: Math.cos(yaw) * speedOf(power), t: 0, state: 'rolls', lip: false, left: 0 });

/** hole: [x, z]. b.state: 'rolls', 'in' or 'still' */
export function step(b, hole, high, dt) {
  if (b.state !== 'rolls') return b.state;
  b.left += dt;
  let slope = slopeAt(high, b.x, b.z);
  for (let n = 0; b.left >= STEP; b.left -= STEP, n++) {
    if (n % 12 === 11) slope = slopeAt(high, b.x, b.z);
    const v = hypot(b.vx, b.vz);
    const [ax, az] = slope.map(s => -5 / 7 * G * s);
    const slows = G * FRICTION * STEP;
    // it stands when friction holds it against the slope
    if (v <= slows && hypot(ax, az) <= G * FRICTION) {
      b.vx = b.vz = 0;
      return (b.state = 'still');
    }
    const k = v ? max(0, 1 - slows / v) : 0;
    b.vx = b.vx * k + ax * STEP;
    b.vz = b.vz * k + az * STEP;
    b.x += b.vx * STEP;
    b.z += b.vz * STEP;
    b.t += STEP;
    const [dx, dz] = [hole[0] - b.x, hole[1] - b.z];
    const d = hypot(dx, dz);
    if (d < HOLE) {
      const now = hypot(b.vx, b.vz);
      const beside = min(1, now ? Math.abs(dx * b.vz - dz * b.vx) / now / HOLE : 0);
      if (now < TAKES * (1 - beside * beside)) {
        b.x = hole[0];
        b.z = hole[1];
        return (b.state = 'in');
      }
      if (!b.lip) { // it runs over the edge and loses some of its speed
        b.lip = true;
        b.vx *= .8;
        b.vz *= .8;
      }
    }
    if (b.t > 40) return (b.state = 'still');
  }
  return b.state;
}

/** Whether a place [u, v] lies in an outline */
export function inside(P, u, v) {
  let yes = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) yes = !yes;
  }
  return yes;
}
