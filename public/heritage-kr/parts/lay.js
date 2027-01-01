// Laying things out on real ground: the frame of a single stone, the line of a wall along the contour, and the names that are no such thing.
// Local coordinates are those of frame() in place.js: u to the right, v to the front (downhill), heights over at.y.
const { atan2, cos, sin, hypot, max, min, sign } = Math;

/** Moves the sculpture's origin onto the ground at local (u, v); turn is added to the yaw of the site. */
export function put(S, at, u, v, turn = 0, lift = 0) {
  const [x, z] = at.at(u, v);
  return S.at(x, at.y + at.ground(u, v) + lift, z, at.yaw + turn);
}

/** Moves the sculpture's origin back to the site itself, where heights are over at.y. */
export const home = (S, at) => S.at(at.x, at.y, at.z, at.yaw);

/** Blocks walkers in a circle round local (u, v) up to height h over the ground there. */
export function block(out, at, u, v, r, h) {
  const [x, z] = at.at(u, v);
  out.solid(x, z, r, at.y + at.ground(u, v) + h);
}

/** Whether local (u, v) is open ground with r metres round it. Ask before the site adds solids of its own. */
export const open = (env, at, u, v, r) => env.free(...at.at(u, v), r);

const clamp = (v, most) => max(-most, min(most, v));

// Direction of the contour at a point as an angle from +u or -u (side), or null on level ground.
function level(at, u, v, side) {
  const gu = at.ground(u + 2, v) - at.ground(u - 2, v), gv = at.ground(u, v + 2) - at.ground(u, v - 2);
  if (hypot(gu, gv) < .16) return null;
  const s = sign(-gv * side) || 1;
  return atan2(gu * s, -gv * s * side);
}

/**
 * Points from left to right through the site that keep to one height of the ground. bend: curve on level ground (radians a metre).
 * It ends early where the ground is taken; the first `sure` metres are known to be open.
 */
export function contour(at, env, half, { step = 1, bend = 0, clear = 2, sure = 5 } = {}) {
  const arm = side => {
    const points = [];
    let u = 0, v = 0, turn = 0;
    for (let s = step; s <= half; s += step) {
      const want = level(at, u, v, side) ?? turn + bend * step;
      turn += clamp(clamp(want, .7) - turn, .13 * step);
      u += side * cos(turn) * step;
      v += sin(turn) * step;
      if (hypot(u, v) > sure && !open(env, at, u, v, clear)) break;
      points.push([u, v]);
    }
    return points;
  };
  return [...arm(-1).reverse(), [0, 0], ...arm(1)];
}
