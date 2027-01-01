// Finds the edge of the quay in front of a place: the drawn ground can lie some way off the 40 m land cover the places were baked from. Pure, reads env only.
const SEA = 3;
const FLAT = 9;     // tidal flat
const INLAND = -26; // metres from the place, towards the sea
const FAR = 70;
const OUT = 14;     // the edge is taken no further out or in than this
const LOW = .5;     // metres above the sea
const CLIFF = 6;
const BRINK = .15;

/**
 * { yaw, at(u, v), brink(u) } or null where the ground is no quay or low shore. u: metres along the shore, v: metres towards the sea from the last level ground.
 * brink(u): v where the ground dips into the sea, and where public/props/sea-walls.js stands its wall, or null.
 */
export function footing(spot, env) {
  const s = Math.sin(spot.yaw);
  const c = Math.cos(spot.yaw);
  const point = (u, d) => [spot.x + c * u + s * d, spot.z - s * u + c * d];
  const wet = d => { const k = env.cover(...point(0, d)); return k === SEA || k === FLAT; };
  const H = d => env.H(...point(0, d));
  let water = INLAND;
  if (wet(water)) return null;
  while (water < FAR && !wet(water)) water += 2;
  if (water >= FAR) return null;
  let edge = Math.min(water - 1, OUT);
  const level = d => H(d) > LOW && Math.abs(H(d) - H(d - 4)) < .2 && Math.abs(H(d) - H(d - 9)) < .35;
  while (edge > -OUT && !level(edge)) edge--;
  if (!level(edge) || H(edge) - H(water) > CLIFF) return null;
  const brink = u => {
    for (let d = edge; d < edge + 24; d += .5) if (env.H(...point(u, d)) < BRINK) return d - edge;
    return null;
  };
  return { yaw: spot.yaw, at: (u, v) => point(u, edge + v), brink };
}

/** Height for a thing of radius r, or null where the ground is uneven, taken or under water */
export function stand(env, x, z, r, uneven = .3) {
  if (!env.free(x, z, r)) return null;
  let low = env.H(x, z);
  let high = low;
  for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
    const h = env.H(x + a, z + b);
    low = Math.min(low, h);
    high = Math.max(high, h);
  }
  return high - low > uneven || low < .2 ? null : low + .02;
}
