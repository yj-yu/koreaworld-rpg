// Ground that is laid over the terrain: gravel, concrete, asphalt and the lines on it. It follows the height of the terrain at every corner, and leaves out the
// squares where something of the running game stands.
import { frame } from '../field/ground.js';
import { hash, tint } from '../../nature/kit.js';

const STEP = 4;
const LIFT = .06;
const LINE = .1;
const CLEAR = .35; // metres round a corner that have to be free

export const GRAVEL = [.55, .53, .48];
export const CONCRETE = [.62, .61, .58];
export const ASPHALT = [.24, .24, .25];
export const WHITE = [.86, .86, .83];

/** The frame of a laid thing and its sculpts, their origin on the ground in the middle of it */
export function lay(site, env, out) {
  const f = frame(site.x, site.z, site.yaw);
  const y = env.H(f.x, f.z);
  if (!Number.isFinite(y)) return null;
  const S = out.far.at(f.x, y, f.z, f.yaw);
  const at = (u, v, up) => [u, env.H(...f.at(u, v)) - y + up, v];
  return { S, f, at };
}

/** A rectangle from u0, v0 to u1, v1. free: whether its squares are asked for things in the way; the way in from the street is known to be open */
export function* sheet({ S, f, at }, env, [u0, v0, u1, v1], col, seed, free = true) {
  const nu = Math.max(1, Math.round((u1 - u0) / STEP));
  const nv = Math.max(1, Math.round((v1 - v0) / STEP));
  const P = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const [u, v] = [u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv];
      P.push({ p: at(u, v, LIFT), ok: !free || env.free(...f.at(u, v), CLEAR) });
    }
    yield;
  }
  S.mark(1);
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const Q = [P[(j + 1) * (nu + 1) + i], P[(j + 1) * (nu + 1) + i + 1], P[j * (nu + 1) + i + 1], P[j * (nu + 1) + i]];
      if (Q.every(q => q.ok)) S.quad(...Q.map(q => q.p), tint(col, .98 + .04 * hash(seed, i, j)));
    }
  }
  S.mark();
}

/** A line of points [u, v] painted or worn into the ground, w metres wide */
export function stripe({ S, at }, L, w, col) {
  S.mark(1);
  for (let i = 1; i < L.length; i++) {
    const [[a, b], [c, d]] = [L[i - 1], L[i]];
    const l = Math.hypot(c - a, d - b);
    const [nu, nv] = [(d - b) / l * w / 2, -(c - a) / l * w / 2];
    S.quad(at(a - nu, b - nv, LINE), at(a + nu, b + nv, LINE), at(c + nu, d + nv, LINE), at(c - nu, d - nv, LINE), col);
  }
  S.mark();
}

/** Points of an arc round u, v from the angle a0 to a1, both from the front */
export const arc = (u, v, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * i / n;
  return [u + r * Math.sin(a), v + r * Math.cos(a)];
});
