// The flight of a golf ball with drag and the lift of its backspin. Pure.
//   Ball of 45.93 g and 42.67 mm (Rules of Golf). Drag and lift grow with the share of the spin in the speed. Their numbers are fitted so that the average shots of the
//   PGA Tour that TrackMan publishes come out (from memory: driver 74.7 m/s, 10.9 degrees, 2,686 turns a minute, carry 251 m; iron 7 53.6 m/s, 16.3 degrees, 7,097, 157 m).
//   ESTIMATED: speeds of the meter, how far a ball runs on after it comes down.
const [G, AIR, MASS, R] = [9.81, 1.225, .04593, .02134];
const FACE = Math.PI * R * R;
const STEP = 1 / 200;
const { cos, exp, hypot, min, sin, PI } = Math;

/** speed: of the ball at an empty and a full meter, m/s; up: degrees; spin: turns a minute at full speed; runs: share of the carry it rolls on */
export const CLUBS = [
  { id: 'driver', speed: [38, 72], up: 11, spin: 2700, runs: .1 },
  { id: 'iron', speed: [28, 53], up: 16.5, spin: 7000, runs: .03 },
  { id: 'wedge', speed: [16, 44], up: 25, spin: 9200, runs: .01 },
];

export function strike(club, yaw, power, at = [0, 0, 0]) {
  const v = club.speed[0] + (club.speed[1] - club.speed[0]) * power;
  const up = club.up * PI / 180;
  return { p: [...at], v: [sin(yaw) * cos(up) * v, sin(up) * v, cos(yaw) * cos(up) * v], w: club.spin * PI / 30 * v / club.speed[1], t: 0, top: at[1], left: 0 };
}

export function step(b, dt) {
  b.left += dt;
  for (; b.left >= STEP; b.left -= STEP) {
    const [x, y, z] = b.v;
    const v = hypot(x, y, z);
    const share = b.w * R / v;
    const drag = .21 + .29 * share;
    const lift = min(.33, .07 + 1.05 * share - .9 * share * share);
    const k = .5 * AIR * FACE * v / MASS;
    const flat = hypot(x, z) || 1e-9;
    // lift stands across the way of the ball, in the upright plane through it
    const L = [-x * y / flat / v, flat / v, -z * y / flat / v];
    b.v = [x - k * (drag * x - lift * v * L[0]) * STEP, y - (k * (drag * y - lift * v * L[1]) + G) * STEP, z - k * (drag * z - lift * v * L[2]) * STEP];
    for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * STEP;
    b.w *= exp(-STEP / 24);
    b.t += STEP;
    b.top = Math.max(b.top, b.p[1]);
  }
  return b;
}

/** The whole flight over level ground: { carry, top, t, total } */
export function carryOf(club, power) {
  const b = strike(club, 0, power);
  do step(b, STEP); while (b.p[1] > 0);
  return { carry: b.p[2], top: b.top, t: b.t, total: b.p[2] * (1 + club.runs) };
}
