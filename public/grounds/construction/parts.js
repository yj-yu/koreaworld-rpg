// What the things of a building site have in common: standing level on uneven ground, solid boxes, lattice, sheets seen from both sides, colours.
export const STEEL = [.47, .49, .5];
export const DARK = [.17, .17, .18];
export const RUST = [.43, .27, .19];
export const CONCRETE = [.64, .63, .6];
export const FRESH = [.52, .52, .5];      // concrete that is not dry yet
export const PLY = [.5, .38, .25];        // coated plywood of formwork
export const EARTH = [.46, .37, .27];
export const DAMP = [.31, .25, .19];
export const YELLOW = [.75, .58, .2];     // machines, dulled by dust
export const ORANGE = [.75, .38, .15];
export const WHITE = [.8, .8, .77];
export const NET = [.3, .42, .43];
export const RED = [.68, .15, .12];

/**
 * How a thing of long by wide metres stands: y of its floor, the highest ground under it, and drop, the metres down to the lowest with a hand more.
 * null on water, or where the ground falls more than `most` metres under it
 */
export function seat(site, f, env, long, wide, most = 3) {
  if (env.cover(site.x, site.z) === 3) return null;
  let [low, high] = [Infinity, -Infinity];
  const [n, m] = [long, wide].map(l => Math.max(1, Math.ceil(l / 12)));
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const y = f.ground((i / n - .5) * long, (j / m - .5) * wide);
      [low, high] = [Math.min(low, y), Math.max(high, y)];
    }
  }
  return high - low > most ? null : { y: high, drop: high - low + .25 };
}

/** Origin of both sculpts in the middle of the site, on its floor */
export function stand({ far, near }, site, y, turn = 0) {
  far.at(site.x, y, site.z, site.yaw + turn);
  near.at(site.x, y, site.z, site.yaw + turn);
}

/** Something that nobody walks through: long by wide round (u, v), up to top (height in the world) */
export function block(out, f, u, v, long, wide, top) {
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => f.world(u + a * long / 2, v + b * wide / 2));
  const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
  out.coll.push({ pts: new Float32Array(P.flat()), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top });
}

/** A flat piece seen from both sides */
export const both = (S, a, b, c, d, col) => S.quad(a, b, c, d, col).quad(d, c, b, a, col);

/** A narrow blade from a to b that tapers out, both sides: a lattice of these costs two triangles a member. wide: [x, y, z] across its foot */
export function blade(S, a, b, wide, col) {
  const c = a.map((v, i) => v + wide[i]);
  return S.tri(a, c, b, col).tri(b, c, a, col);
}

/** A bar with a square section between two points */
export const beam = (S, a, b, r, col) => S.bar(a, b, r, r, 4, col);

/** Handrail with a rail half way, seen from both sides, between two points at the edge of a floor */
export function handrail(S, a, b, { top, middle }, col) {
  for (const h of [top, middle]) {
    const at = (p, up) => [p[0], p[1] + up, p[2]];
    both(S, at(a, h - .04), at(b, h - .04), at(b, h), at(a, h), col);
  }
}
