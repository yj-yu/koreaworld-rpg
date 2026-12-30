// Vertical loops in a mapped coaster: seen from above the track runs on, back beneath itself and on again, two sharp turns on one line.
import { even, far } from './way.mjs';

const ARM = 6;     // metres to both sides of a sharp turn at which its legs are still close together
const CLOSE = 4.6; // metres between them
const SHARE = .88; // of the distance between the two turns that the loop is wide: the map draws them a little too far out
const WIDEST = 15; // metres; a larger one would need a higher lift
const LONGEST = 34; // metres of track between the two turns of one loop

/** { points without the folds, loops: [{ x, z, wide }] } */
export function unfold(points, closed) {
  const P = even(points, closed);
  const n = P.length;
  const at = i => P[(i + n) % n];
  const gap = P.map((_, i) => far(at(i - ARM), at(i + ARM)));
  const tips = P.map((_, i) => i).filter(i => gap[i] < CLOSE && [-4, -3, -2, -1, 1, 2, 3, 4].every(d => gap[(i + d + n) % n] >= gap[i] - (d > 0 ? 0 : 1e-9)));
  const loops = [];
  const drop = new Set();
  for (let k = 0; k + 1 < tips.length; k++) {
    const [a, b] = [tips[k], tips[k + 1]];
    if (b - a > LONGEST) continue;
    loops.push({ x: (P[a][0] + P[b][0]) / 2, z: (P[a][1] + P[b][1]) / 2, wide: Math.min(WIDEST, SHARE * far(P[a], P[b])) });
    // from where the track first passes the second turn to where it last passes the first one
    let [from, to] = [a, b];
    while (a - from < 2 * (b - a) && far(at(from), P[b]) > 1.8) from--;
    while (to - b < 2 * (b - a) && far(at(to), P[a]) > 1.8) to++;
    for (let i = from; i <= to; i++) drop.add((i + n) % n);
    k++;
  }
  return { points: P.filter((_, i) => !drop.has(i)), loops };
}
