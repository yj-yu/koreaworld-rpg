// What the game itself has at a plaza: the carriageways of its national road tiles across the booth line.
import { cellOf } from '../korea-cells.mjs';

const { floor, hypot, min, max, abs } = Math;
const SHOULDER = .3; // the traffic keeps its bodies this far inside the drawn edge (src/traffic/lanes.js)

// Carriageways of classes 0 to 5 that cross v of the frame lengthwise: [{ o, half, c, bridge, skew }], within r of the frame origin.
export function carriageways(f, r = 70, vs = [0]) {
  const tx = floor(f.x / 500), tz = floor(f.z / 500), out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [half, P, c, bridge] of cellOf(tx + a, tz + b).r) {
    if (c > 5) continue;
    for (let i = 2; i + 1 < P.length; i += 2) {
      const p = f.to(P[i - 2], P[i - 1]), q = f.to(P[i], P[i + 1]), l = hypot(q[0] - p[0], q[1] - p[1]);
      if (l < .1 || abs(q[0] - p[0]) < .8 * l) continue;
      for (const v of vs) if ((p[0] < v) !== (q[0] < v)) { const o = p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0]); if (abs(o) < r) out.push({ v, o, half, c, bridge: !!bridge, cos: (q[0] - p[0]) / l }); }
    }
  }
  return out;
}

// The part of an island that stays clear of every lane the traffic drives, or null. It may be cut down, never moved.
export function clearOf(island, roads, least = .6) {
  let parts = [[island.a, island.b]];
  for (const r of roads) if (r.v >= -island.back - 3 && r.v <= island.front + 3) {
    const lo = r.o - r.half + SHOULDER, hi = r.o + r.half - SHOULDER;
    parts = parts.flatMap(([a, b]) => [[a, min(b, lo)], [max(a, hi), b]].filter(([p, q]) => q - p >= least));
  }
  parts.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
  return parts.length ? { ...island, a: parts[0][0], b: parts[0][1] } : null;
}
