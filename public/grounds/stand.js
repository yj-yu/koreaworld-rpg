// How things with a level foot stand on the sloping ground of the game, for masts and standing things. Places are in the frame of a site.
import { frame } from '../countryside/hill/frame.js';

/** The frame of a site with its yaw, for what turns on its own place */
export const framed = (site, env) => ({ ...frame(site, env), yaw: site.yaw });

/** Lowest and highest ground under a rectangle of half sizes hw, hd round u, v: { low, high } */
export function footing(f, hw, hd = hw, u = 0, v = 0) {
  let [low, high] = [Infinity, -Infinity];
  for (const a of [-1, 0, 1]) {
    for (const b of [-1, 0, 1]) {
      const y = f.ground(u + a * hw, v + b * hd);
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  }
  return { low, high };
}

/** Both sculptures at the middle of a rectangle, level at its highest ground: { far, near, drop, high }. drop: metres from there down into the lowest ground */
export function level(f, out, hw, hd = hw, u = 0, v = 0, turn = 0) {
  const { low, high } = footing(f, hw, hd, u, v);
  const [x, z] = f.world(u, v);
  const [near, far] = [out.near, out.far].map(S => S.at(x, high, z, f.yaw + turn));
  return { far, near, high, drop: high - low + .15 };
}

/** What stops walkers and cars: an outline [[x, z] ...] of the world up to a height */
export function block(out, outline, top) {
  const [xs, zs] = [0, 1].map(k => outline.map(p => p[k]));
  out.coll.push({ pts: new Float32Array(outline.flat()), x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top });
}

/** A rectangle of the frame as such an outline */
export const blockRect = (f, out, u, v, w, d, top) => block(out, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => f.world(u + a * w / 2, v + b * d / 2)), top);

/** A round thing: eight corners */
export const blockRound = (f, out, u, v, r, top) => block(out, Array.from({ length: 8 }, (_, i) => f.world(u + r * Math.cos(i * Math.PI / 4), v + r * Math.sin(i * Math.PI / 4))), top);
