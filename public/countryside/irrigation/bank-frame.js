// A frame on a bank for the stations: u along the shore, v towards the water, 0 at the water line, as bankAt() of ../stream/bank.js measures it.
import { bed, clear, frame } from '../field/ground.js';

const FALL = 1.2; // metres the ground may fall under a building

export function bankFrame({ bank }, env, out) {
  const f = frame(bank.x, bank.z, bank.yaw);
  const ground = (u, v) => env.H(...f.at(u, v));
  const put = (u, v, y, turn = 0) => {
    const [x, z] = f.at(u, v);
    out.far.at(x, y, z, f.yaw + turn);
    out.near.at(x, y, z, f.yaw + turn);
    return y;
  };
  return {
    f, ground, put,
    /** Ground for a building of w by d metres: { lo, hi } or null where it falls too much or something stands */
    lot(u, v, w, d) {
      const b = bed(env, f, w, d, u, v);
      return b.fall <= FALL && clear(env, f, w, d, u, v) ? b : null;
    },
    /** Free ground for a small thing */
    spot: (u, v, r) => env.free(...f.at(u, v), r),
    /** Words on a face that looks along +v turned by `turn` */
    words(str, u, v, turn, half, y, size, col) {
      out.text(str, ...f.at(u, v), Math.sin(f.yaw + turn), Math.cos(f.yaw + turn), half, y, size, col);
    },
    /** Fill a rectangle with solids. Those are squares along the axes of the world, so they stay inside whatever the direction */
    block(u, v, w, d, top) {
      const r = Math.min(w, d, 3) / 2.9;
      const steps = l => Math.max(1, Math.ceil((l - 2.8 * r) / (2 * r)) + 1);
      const [nu, nv] = [steps(w), steps(d)];
      const at = (l, n, k) => (n === 1 ? 0 : (k / (n - 1) - .5) * (l - 2.8 * r));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) out.solid(...f.at(u + at(w, nu, i), v + at(d, nv, j)), r, top);
    },
  };
}
