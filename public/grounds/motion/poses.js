// Where a stiff part is: a pose turns the part from the place it is drawn at, which is that of the still thing, to where it is now, in the frame of its machine.
//   { p: [x, y, z], q: [x, y, z, w] (quaternion), s: length along its own y (1 as drawn, below 0: not there) }
const { cos, hypot, sin, sqrt } = Math;

const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];

export const spin = ([x, y, z], a) => {
  const s = sin(a / 2);
  return [x * s, y * s, z * s, cos(a / 2)];
};
/** Turns about the axes. aroundY as the yaw of sculpt(): from +z to +x. aroundX: from +y to +z. aroundZ: from +x to +y */
export const aroundX = a => spin(X, a);
export const aroundY = a => spin(Y, a);
export const aroundZ = a => spin(Z, a);

/** First b, then a */
export const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];

export function rotate([x, y, z, w], [a, b, c]) {
  const [u, v, t] = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)];
  return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u];
}

const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const NONE = [0, 0, 0, 1];

export const pose = (p = [0, 0, 0], q = NONE, s = 1) => ({ p, q, s });
export const REST = pose();

/** Turned about a point of the machine, then moved */
export function about(pivot, q, shift = [0, 0, 0]) {
  const o = rotate(q, pivot);
  return pose(pivot.map((v, k) => v - o[k] + shift[k]), q);
}

/** A part that hangs on another one: own is its pose as if the other stood still */
export const on = (carrier, own) => pose(plus(carrier.p, rotate(carrier.q, own.p)), times(carrier.q, own.q), own.s);

/** Where a point of a part is */
export const at = ({ p, q, s }, [x, y, z]) => plus(p, rotate(q, [x, y * s, z]));

export const gone = p => ({ ...p, s: -1 });

/** A bar drawn from the origin 1 m up, now from a to b: ropes and stays */
export function between(a, b) {
  const d = b.map((v, k) => v - a[k]);
  const l = hypot(...d) || 1e-6;
  const [x, y, z] = d.map(v => v / l);
  // the shortest turn from up to that way
  const w = sqrt(Math.max(0, (1 + y) / 2));
  return pose(a, w < 1e-4 ? [1, 0, 0, 0] : [z / (2 * w), 0, -x / (2 * w), w], l);
}

/** The pose of a frame { p, right, up, along } (rides/sweep.js): right is the +x, up the +y and against the way the +z of the part, or turned so that +z runs along */
export function ofFrame({ p, right, up, along }) {
  // columns: x to the left, y up, z ahead
  const m = [right.map(v => -v), up, along];
  const [a, b, c] = [m[0][0], m[1][1], m[2][2]];
  const t = a + b + c;
  let q;
  if (t > 0) {
    const s = 2 * sqrt(t + 1);
    q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4];
  } else if (a > b && a > c) {
    const s = 2 * sqrt(1 + a - b - c);
    q = [s / 4, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s];
  } else if (b > c) {
    const s = 2 * sqrt(1 + b - a - c);
    q = [(m[1][0] + m[0][1]) / s, s / 4, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s];
  } else {
    const s = 2 * sqrt(1 + c - a - b);
    q = [(m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4, (m[0][1] - m[1][0]) / s];
  }
  return pose(p, q);
}
