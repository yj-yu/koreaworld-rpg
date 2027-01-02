// Buildings of the national tiles that stand where a circuit has something else: the plain blocks on the outlines of stands and garages, which public/raceways builds as
// what they are, and small ones in the middle of the asphalt. scripts/clear-raceway-blocks.mjs takes them out and keeps their heights in data/raceways/blocks.json.
import { xz } from '../korea-cells.mjs';
import { fromSegment, inside } from '../grounds/shapes.mjs';

const ring = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);
export const outlines = (ways, ids) => ids.map(id => ways[id].points.slice(0, -1).map(([lat, lon]) => xz(lon, lat)));

/** Share of a shape that lies in another, from a grid of points */
function share(a, b) {
  const [xs, zs] = [0, 1].map(k => a.map(p => p[k]));
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  let [all, both] = [0, 0];
  for (let i = .5; i < 24; i++) {
    for (let j = .5; j < 24; j++) {
      const [x, z] = [x0 + (x1 - x0) * i / 24, z0 + (z1 - z0) * j / 24];
      if (!inside(x, z, a)) continue;
      all++;
      if (inside(x, z, b)) both++;
    }
  }
  return all ? both / all : 0;
}

/** Whether a building of the game (x, z, ...) is the same thing as one of these outlines */
export const standsFor = (P, rings) => { const a = ring(P); return rings.some(r => share(a, r) > .5 || share(r, a) > .5); };

/** Whether it reaches onto the asphalt of a course. lines: [{ points closed, half }] */
export function onAsphalt(P, lines) {
  const a = ring(P);
  const near = (p, points, r) => points.some((q, i) => fromSegment(...p, points.at(i - 1), q) < r);
  return lines.some(({ points, half }) => a.some(p => near(p, points, half + .5)) || points.some(p => inside(...p, a)));
}
