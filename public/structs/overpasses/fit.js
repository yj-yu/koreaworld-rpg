// Resolve elevations from the worker's loaded terrain. A portal point
// carries no deck height. Reject incomplete or steep placements instead
// of floating the stair ends or cutting terrain at a fixed altitude.
import { axis, RUN } from './axis.js';

const terrain = y => Number.isFinite(y) && y > -100 && y < 2100;
const entry = (t, w, p, q, start, end) => ({
  t, w, regionalWalk: true, P: [p, q], Y: [start, end],
  x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]),
  z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]),
});

// A stale survey must not leave stairs in the carriageway after a road
// edit. Require a current, transverse road under the middle of the deck.
export function crossesRoad(row, ways) {
  const { a, b, ux, uz, half, w, at } = axis(row);
  let found = false;
  for (const way of ways) {
    if (way.c > 4) continue;
    for (let i = 1; i < way.pts.length; i++) {
      const [x, z] = way.pts[i - 1], dx = way.pts[i][0] - x, dz = way.pts[i][1] - z;
      const l2 = dx * dx + dz * dz;
      if (l2 < .01) continue;
      const distance = (px, pz) => {
        const t = Math.min(1, Math.max(0, ((px - x) * dx + (pz - z) * dz) / l2));
        return Math.hypot(px - x - dx * t, pz - z - dz * t);
      };
      if (distance(a, b) > half + RUN + way.w) continue;
      if (way.c >= 1 && way.c <= 3 && !way.b && distance(a, b) <= 1 &&
          Math.abs(dx * ux + dz * uz) < .08 * Math.sqrt(l2)) found = true;
      for (const side of [-1, 1]) for (let d = 0; d <= RUN; d += 2) {
        if (distance(...at(side * (half + d))) < (way.w + w) / 2 + .2) return false;
      }
    }
  }
  return found;
}

export function fitOverpass(row, height) {
  const { half, w, at } = axis(row);
  let highest = -Infinity;
  const band = s => [-w / 2, 0, w / 2].map(d => height(...at(s, d)));
  for (let i = 0; i <= Math.ceil(half * 2); i++) {
    const samples = band(Math.min(half, i - half));
    if (!samples.every(terrain)) return;
    highest = Math.max(highest, ...samples);
  }
  const y = highest + 6.2;
  const first = at(-half), last = at(half);
  const items = [entry(0, w, first, last, y, y)];
  for (const side of [-1, 1]) {
    const toe = side * (half + RUN), low = band(toe), bottom = low[1];
    if (!low.every(terrain) || Math.max(...low) - Math.min(...low) > .35) return;
    if (!Number.isFinite(bottom) || y - bottom < 4.5 || y - bottom > 8.4) return;
    for (let s = 0; s < RUN; s += .5) {
      const levels = band(side * (half + s));
      const line = y + (bottom - y) * s / RUN;
      if (!levels.every(terrain) || Math.max(...levels) > line - .04) return;
    }
    items.push(entry(1, w, side === -1 ? first : last, at(toe), y, bottom));
  }
  return items;
}
