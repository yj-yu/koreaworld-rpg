// The hand that sets the pieces of one stretch of beach on the ground. A piece asks for its place first and is left out where a road, a building, water or one of
// the models that a beach already has (keep) is in the way, or where the ground is too uneven for it.
import { seaward, spot } from './ground.js';

const { cos, sin, hypot, max, min } = Math;

/** Whether one of the models or structures that a beach has already is within r of a point */
export const taken = (b, px, pz, r) => b.keep.some(([kx, kz, kr]) => hypot(px - kx, pz - kz) < kr + r);

export function createHand(env, out, b, g) {
  const base = seaward(g);
  let [x, y, z, yaw] = [g.x, 0, g.z, base];
  const settle = () => {
    out.far.at(x, y, z, yaw);
    out.near.at(x, y, z, yaw);
  };
  const point = (dx, dz) => [x + cos(yaw) * dx + sin(yaw) * dz, z - sin(yaw) * dx + cos(yaw) * dz];
  /** Whether something runs into a structure within `long` metres to both sides */
  function crossed(a, d, long) {
    for (let q = 4; q <= long; q += 4) if (taken(b, ...spot(g, a - q, d), .5) || taken(b, ...spot(g, a + q, d), .5)) return true;
    return false;
  }
  return {
    far: out.far,
    near: out.near,
    /**
     * Moves to a metres along the shore and d metres from the water, front towards the sea, turned by `turn`. r: free ground round it, rough: metres the
     * ground may differ under it, long: metres that it reaches along the shore to both sides, low: metres over the sea that it has to stand. false: nothing can stand there
     */
    at(a, d, { turn = 0, r = .5, rough = .35, low: least = .15, long = 0 } = {}) {
      const [px, pz] = spot(g, a, d);
      if (crossed(a, d, long) || taken(b, px, pz, r) || !env.free(px, pz, r)) return false;
      const H = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([u, v]) => env.H(px + u, pz + v));
      const low = min(...H);
      if (max(...H) - low > rough || low < least) return false;
      [x, y, z, yaw] = [px, low, pz, base + turn];
      settle();
      return true;
    },
    /** The same out on the water, at sea level: nothing is asked but that it is water */
    afloat(a, d, turn = 0, long = 0) {
      const [px, pz] = spot(g, a, -d);
      if (env.cover(px, pz) !== 3 || taken(b, px, pz, 2) || crossed(a, -d, long)) return false;
      [x, y, z, yaw] = [px, max(0, env.H(px, pz)), pz, base + turn];
      settle();
      return true;
    },
    point,
    /** Height of the ground under a point of the piece, from its foot */
    ground: (dx, dz) => env.H(...point(dx, dz)) - y,
    solid(dx, dz, r, high) { out.solid(...point(dx, dz), r, y + high); },
    text(str, dx, dz, half, h, size, ink) { out.text(str, ...point(dx, dz), sin(yaw), cos(yaw), half, y + h, size, ink); },
    path(dx, dz, h, P, half, rail) { out.path(...point(dx, dz), y + h, yaw, P, half, rail); },
    crown(pool, dx, dz, high, wide, turn, lx = 0, lz = 0) { const [px, pz] = point(dx, dz); out.crown(pool, px, env.H(px, pz), pz, high, wide, turn, lx, lz); },
  };
}
