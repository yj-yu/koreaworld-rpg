// Shapes that several things at the entrance of a village are made of, on top of sculpt() of public/nature/kit.js.
// What lies on an upright face stands LAYER in front of it, and bars are 5 cm thick or more: thinner things flicker at the distances the near parts are drawn.
import { hash, tint } from '../../nature/kit.js';

const { cos, sin, hypot, PI } = Math;
export const TURN = PI * 2;
/** Distance in metres between two upright faces that must not flicker */
export const LAYER = .045;

/** A flat convex face, wound so that it looks towards `to` */
export function face(S, pts, col, to) {
  const [a, b, c] = pts;
  const u = b.map((v, i) => v - a[i]);
  const v = c.map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const P = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...pts].reverse() : pts;
  for (let i = 1; i < P.length - 1; i++) S.tri(P[0], P[i], P[i + 1], col);
}

/** Bars through points [x, y, z, radius] */
export function limb(S, P, sides, col) {
  for (let i = 1; i < P.length; i++) S.bar(P[i - 1], P[i], P[i - 1][3], P[i][3], sides, col);
}

/** A round patch lying on the ground, r0 to r1 from the middle, 3 cm above it. The frame of S has to stand at 0, 0, 0 */
export function* patch(S, H, x, z, r0, r1, col, seed, sides = 10) {
  const at = (i, r) => {
    const a = i % sides / sides * TURN;
    const k = r * (r === r1 ? .8 + .3 * hash(seed, i % sides, 3) : 1);
    const px = x + cos(a) * k;
    const pz = z + sin(a) * k;
    return [px, H(px, pz) + .03, pz];
  };
  S.mark(1);
  for (let i = 0; i < sides; i++) {
    const c = tint(col, .88 + .24 * hash(seed, i, 4));
    const pts = r0 ? [at(i, r0), at(i, r1), at(i + 1, r1), at(i + 1, r0)] : [[x, H(x, z) + .04, z], at(i, r1), at(i + 1, r1)];
    face(S, pts, c, [0, 1, 0]);
    if (i % 4 === 3) yield;
  }
  S.mark();
}

const STRAW = [.72, .62, .4];
const PAPER = [.94, .93, .88];

/** Straw rope round something of radius r at height y, its ends hanging, with strips of white paper */
export function strawRope(S, r, y, seed, paper) {
  const n = 8;
  const at = i => {
    const a = i / n * TURN;
    return [cos(a) * r, y + .05 * sin(a * 2 + seed), sin(a) * r];
  };
  for (let i = 0; i < n; i++) S.bar(at(i), at(i + 1), .04, .04, 3, STRAW);
  const strips = paper ? 5 : 0;
  for (let i = 0; i < strips; i++) {
    const a = (i + .4) / strips * TURN;
    const p = [cos(a) * (r + .07), y - .02, sin(a) * (r + .07)];
    const w = [-sin(a) * .05, cos(a) * .05];
    const long = .2 + .1 * hash(seed, i, 12);
    const quad = [[p[0] - w[0], p[1], p[2] - w[1]], [p[0] + w[0], p[1], p[2] + w[1]], [p[0] + w[0], p[1] - long, p[2] + w[1]], [p[0] - w[0], p[1] - long, p[2] - w[1]]];
    face(S, quad, PAPER, [cos(a), 0, sin(a)]);
    face(S, quad, tint(PAPER, .85), [-cos(a), 0, -sin(a)]);
  }
  for (const e of [-1, 1]) S.bar([r, y, 0], [r + .05, y - .35, e * .06], .035, .025, 3, STRAW);
}

/** Lowest and highest ground on a ring and in its middle */
export function groundRange(H, x, z, r, n = 8) {
  let low = H(x, z);
  let high = low;
  for (let i = 0; i < n; i++) {
    const h = H(x + cos(i / n * TURN) * r, z + sin(i / n * TURN) * r);
    low = Math.min(low, h);
    high = Math.max(high, h);
  }
  return { low, high };
}

/** Lengthwise text on a face: one sign below the other, from the top down */
export function textDown(out, text, x, z, nx, nz, top, size, col) {
  [...text].forEach((c, i) => out.text(c, x, z, nx, nz, size * .5, top - (i + 1) * size * 1.12, size, col));
}

export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
