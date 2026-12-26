// Whether an animal can stand somewhere, how the ground leans there, and how a herd spreads over it.
import { hash } from '../../nature/kit.js';

const { abs, cos, hypot, max, min, PI, sin, sqrt } = Math;
export const GRASS = [2, 5, 11, 12]; // land cover: grass, fields, bare soil
const ROUND = Array.from({ length: 6 }, (_, k) => [cos(k * PI / 3), sin(k * PI / 3)]);

/**
 * The plane under a circle of r metres: { y, sx, sz }, height in the middle and rise per metre to the east and south.
 * null where the ground is not known, steeper than `steep`, or further than `off` metres from a plane
 */
export function lean(env, x, z, r, { steep = .4, off = .12 } = {}) {
  const middle = env.H(x, z);
  let y = middle;
  let sx = 0;
  let sz = 0;
  const rim = ROUND.map(([u, v]) => env.H(x + u * r, z + v * r));
  rim.forEach((h, k) => {
    y += h;
    sx += h * ROUND[k][0] / (3 * r);
    sz += h * ROUND[k][1] / (3 * r);
  });
  y /= 7;
  if (!Number.isFinite(y + sx + sz) || hypot(sx, sz) > steep) return null;
  if (abs(middle - y) > off || rim.some((h, k) => abs(h - y - r * (sx * ROUND[k][0] + sz * ROUND[k][1])) > off)) return null;
  return { y, sx, sz };
}

/** Free ground of the right cover for a circle: the middle and, for wide ones, its rim */
export function open(env, x, z, r, covers = GRASS) {
  if (!covers.includes(env.cover(x, z)) || !env.free(x, z, min(r, 2))) return false;
  if (r <= 2) return true;
  return ROUND.every(([u, v]) => covers.includes(env.cover(x + u * r, z + v * r)));
}

/**
 * Places for n animals in a circle, none nearer to another than `apart`: yields [x, z] one after the other, gathered towards the middle.
 * Always the same for the same seed
 */
export function* scatter(cx, cz, r, n, apart, seed) {
  const taken = [];
  for (let i = 0; i < n * 9 && taken.length < n; i++) {
    const a = hash(seed, i, 11) * 2 * PI;
    const d = r * hash(seed, i, 12) ** .7;
    const [x, z] = [cx + d * cos(a), cz + d * sin(a)];
    if (taken.every(([p, q]) => hypot(p - x, q - z) >= apart)) {
      taken.push([x, z]);
      yield [x, z];
    }
  }
}

/** Radius that n animals need when each keeps `apart` metres to the others */
export const roomFor = (n, apart) => max(apart, sqrt(n) * apart * .85);

/** Rectangle of l by w metres on free and fairly level ground. local(u, v) -> [x, z] */
export function level(env, local, l, w, covers, steep = .1) {
  let [lo, hi] = [1e9, -1e9];
  for (let a = -1; a <= 1; a += .5) {
    for (let b = -1; b <= 1; b += .5) {
      const [x, z] = local(a * l / 2, b * w / 2);
      if (!covers.includes(env.cover(x, z)) || !env.free(x, z, min(1.4, w / 5))) return false;
      const y = env.H(x, z);
      if (!Number.isFinite(y)) return false;
      lo = min(lo, y);
      hi = max(hi, y);
    }
  }
  return hi - lo < steep * hypot(l, w);
}
