// Finds the corner behind home plate of a mapped ball park: the quarter circle that covers the ring best
import { inside, hull, smallestRect } from '../shapes.mjs';

const { PI } = Math;
/** Official Baseball Rules 2.01: the line from home through second base should run east northeast; decides between equal corners */
const RULE = Math.atan2(-Math.sin(PI / 8), Math.cos(PI / 8));
const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Share of the quarter circle and the ring that both have, out of all that either has */
function alike(ring, x, z, axis, radius, box) {
  const step = radius / 14;
  let [both, any] = [0, 0];
  for (let a = box[0] - step / 2; a < box[2] + step; a += step) {
    for (let b = box[1] - step / 2; b < box[3] + step; b += step) {
      const [dx, dz] = [a - x, b - z];
      const own = Math.hypot(dx, dz) <= radius && apart(Math.atan2(dz, dx), axis) <= PI / 4;
      const mapped = inside(a, b, ring);
      if (own && mapped) both++;
      if (own || mapped) any++;
    }
  }
  return both / any;
}

/** { x, z (corner), axis (angle from home to the centre of the outfield, x to z), radius, like } */
export function ballpark(ring) {
  const H = hull(ring);
  const r = smallestRect(ring);
  if (!r) return null;
  const box = [Math.min(...H.map(p => p[0])), Math.min(...H.map(p => p[1])), Math.max(...H.map(p => p[0])), Math.max(...H.map(p => p[1]))];
  let best = null;
  for (let k = 0; k < 4; k++) {
    const axis = -r.yaw + PI / 4 + k * PI / 2;
    const [ux, uz] = [Math.cos(axis - PI / 4), Math.sin(axis - PI / 4)];
    const [vx, vz] = [Math.cos(axis + PI / 4), Math.sin(axis + PI / 4)];
    const x0 = Math.min(...H.map(p => p[0] * ux + p[1] * uz));
    const z0 = Math.min(...H.map(p => p[0] * vx + p[1] * vz));
    const [x, z] = [x0 * ux + z0 * vx, x0 * uz + z0 * vz];
    for (const share of [1, .94, .88]) {
      const radius = share * (r.long + r.wide) / 2;
      const like = alike(ring, x, z, axis, radius, box);
      const score = like - .02 * apart(axis, RULE) / PI;
      if (!best || score > best.score) best = { x, z, axis, radius, like, score };
    }
  }
  return best;
}
