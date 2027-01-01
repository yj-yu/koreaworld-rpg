// A second look at a chosen ground. The map tiles know buildings, roads and water, but not what the game itself draws from other lists: pitches, playgrounds,
// landmarks, substations, ranches, solar parks, works (scripts/lib/grounds/pits/taken.mjs answers for a point). Where one of them lies on the chosen ground,
// the search goes on without that spot.
import { createTaken } from '../grounds/pits/taken.mjs';

export const TRIES = 12;
const STEP = 3; // metres between the points that are asked for
const KEEP = 4; // radius of the spot that is given up

/** The points of the ground { x, z, yaw, w, d }, its edge included */
export function pointsOf({ x, z, yaw, w, d }) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [n, m] = [Math.ceil(w / STEP), Math.ceil(d / STEP)];
  const out = [];
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const [u, v] = [w * (i / n - .5), d * (j / m - .5)];
      out.push([x + c * u + s * v, z - s * u + c * v]);
    }
  }
  return out;
}

/** find(circles) gives a ground beside those [x, z, r]; the first one on which nothing is drawn, or null */
export function clearGround(find, circles, drawn = createTaken()) {
  const given = [...circles];
  for (let k = 0; k < TRIES; k++) {
    const p = find(given);
    if (!p) return null;
    const hits = pointsOf(p).filter(([x, z]) => drawn(x, z));
    if (!hits.length) return p;
    given.push(...hits.map(([x, z]) => [x, z, KEEP]));
  }
  return null;
}
