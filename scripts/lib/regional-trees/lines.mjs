// Surveyed trees -> the two lines of a road on which the game plants its street trees (src/props/sidewalk-props-placement.js).
// The survey is placed to a few metres and the game's kerbs are not the real ones, so a line takes the species of the trees near it.
import { BV_OFF } from '../../../src/props/sidewalk-props-placement.js';

export const REACH = 16;      // m from a point of the line to a surveyed tree. Trees of a row stand 6 to 10 m apart
export const STEP = 5;        // m between points of the line
const KEPT = .5;              // a side with trees along this much of it was surveyed: its gaps are real gaps
export const NONE = 7;        // code of such a gap

// trees { x, z, code } -> near(x, z): the code most frequent within REACH, the nearest tree breaking a tie. 0: no tree
export function treeField(trees) {
  const grid = new Map(), id = (i, j) => (j + 5e4) * 1e5 + i + 5e4;
  for (const t of trees) { const k = id(Math.floor(t.x / REACH), Math.floor(t.z / REACH)); (grid.get(k) || grid.set(k, []).get(k)).push(t); }
  return (x, z) => {
    const i = Math.floor(x / REACH), j = Math.floor(z / REACH), votes = [0, 0, 0, 0, 0, 0];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of grid.get(id(i + a, j + b)) || []) {
      const d = Math.hypot(t.x - x, t.z - z);
      if (d <= REACH) votes[t.code] += 1 + (REACH - d) / 1000;
    }
    const most = Math.max(...votes);
    return most ? votes.indexOf(most) : 0;
  };
}

// one road { half, line, c, bridge } -> [{ x, z, code }] for the points whose tree or gap is known
export function roadTrees({ half, line, c, bridge }, near) {
  if (bridge || c < 1 || c > 3) return []; // the roads the game plants
  const out = [], off = half + BV_OFF[c];
  for (const side of [1, -1]) {
    const points = [];
    for (let i = 0; i + 3 < line.length; i += 2) {
      const dx = line[i + 2] - line[i], dz = line[i + 3] - line[i + 1], l = Math.hypot(dx, dz);
      if (l < .5) continue;
      const n = Math.max(1, Math.ceil(l / STEP));
      for (let k = 0; k <= n; k++) {
        const x = line[i] + dx * k / n - dz / l * side * off, z = line[i + 1] + dz * k / n + dx / l * side * off;
        points.push({ x, z, code: near(x, z) });
      }
    }
    const hit = points.filter(p => p.code).length;
    if (!hit) continue;
    for (const p of points) if (p.code) out.push(p); else if (hit >= points.length * KEPT) out.push({ ...p, code: NONE });
  }
  return out;
}
