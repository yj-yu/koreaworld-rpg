// Whether a place on a building site is free of all that the site holds, by the numbers of its rows: the solids of what has not been built yet are not known to the game.
import { LINES, footprint } from '../../../../grounds/construction/format.js';
import { store } from '../../../../grounds/construction/real.js';

const { abs, cos, hypot, max, min, sin } = Math;
const STRUTS = 1.3;  // metres that the struts of a hoarding take on its inner side
const NETS = 1.5;    // scaffold round a building that goes up

function toLine(points, x, z) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [[a, b], [c, d]] = [points[i - 1], points[i]];
    const [dx, dz] = [c - a, d - b];
    const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    best = min(best, hypot(a + dx * t - x, b + dz * t - z));
  }
  return best;
}

/** free(x, z, margin) for the surroundings of a thing, which itself is not asked */
export function clearRound(own, r = 14) {
  const others = store.near(own.x, own.z, r).filter(s => s !== own).map(s => (LINES.has(s.kind) ? { line: s.points } : { s, half: footprint(s).map(v => v / 2), more: s.kind === 'tower' || s.kind === 'frame' ? NETS : 0 }));
  return (x, z, margin = .5) => others.every(({ line, s, half, more }) => {
    if (line) return toLine(line, x, z) > max(margin, STRUTS);
    const [c, q, dx, dz] = [cos(s.yaw), sin(s.yaw), x - s.x, z - s.z];
    return abs(c * dx - q * dz) > half[0] + more + margin || abs(q * dx + c * dz) > half[1] + more + margin;
  });
}
