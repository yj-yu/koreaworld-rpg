// The ground under one thing of a yard, looked at when it is set: whatever the running game has there that the bake did not know keeps its place.
import { bed, clear, frame, open } from '../field/ground.js';

const FARMLAND = 11;
const HARD = new Set([0, 12]); // built up, bare soil
const LARGE = 60; // square metres
const FALL = { large: 1.5, small: .7 }; // metres of height under one thing that its footing may even out

/** Built or bare land, or farmland that no field of public/nature/farmland.js takes */
export function usable(env, x, z) {
  const cover = env.cover(x, z);
  return HARD.has(cover) || cover === FARMLAND && open(env, x, z);
}

function* allUsable(env, f, w, d) {
  const [nu, nv] = [Math.ceil(w / 8), Math.ceil(d / 8)];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) if (!usable(env, ...f.at((i / nu - .5) * w, (j / nv - .5) * d))) return false;
    yield;
  }
  return true;
}

/** Strips of at most 5 m, so that the collider is not asked for a whole house at once */
function* allClear(env, f, w, d) {
  const n = Math.ceil(d / 5);
  for (let i = 0; i < n; i++) {
    if (!clear(env, f, w, d / n, 0, ((i + .5) / n - .5) * d)) return false;
    yield;
  }
  return true;
}

/**
 * The hand a thing is drawn with, or null where it does not fit: far and near stand in its frame at the highest ground under it, drop is how far its footing goes
 * down, block() is a rectangle nobody walks through, floor(u, v) the height of the ground there, counted from the foot.
 */
export function* stand(site, env, out) {
  const { w, d } = site.piece;
  const f = frame(site.x, site.z, site.yaw);
  if (!(yield* allUsable(env, f, w, d)) || !(yield* allClear(env, f, w, d))) return null;
  const { lo, hi, fall } = bed(env, f, w, d);
  if (!(fall <= (w * d > LARGE ? FALL.large : FALL.small))) return null;
  const y = hi + .02;
  return {
    w, d, y, seed: site.seed, drop: y - lo + .15,
    far: out.far.at(f.x, y, f.z, f.yaw),
    near: out.near.at(f.x, y, f.z, f.yaw),
    floor: (u, v) => env.H(...f.at(u, v)) - y,
    block(u, v, bw, bd, top) {
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => f.at(u + i * bw / 2, v + j * bd / 2));
      const X = P.map(p => p[0]);
      const Z = P.map(p => p[1]);
      out.coll.push({ pts: new Float32Array(P.flat()), x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), top: y + top });
    },
    /** Letters on an upright face that looks to the front */
    text(str, u, v, half, up, tall, col) { out.text(str, ...f.at(u, v), Math.sin(f.yaw), Math.cos(f.yaw), half, y + up, tall, col); },
  };
}
