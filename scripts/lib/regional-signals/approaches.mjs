// Lamps to signalled approaches. A lamp names the leftmost lane it controls (LinkID), which gives the direction of travel. The place is
// the painted stop line of that direction, because a lamp may hang before the junction, over it or beyond it.
import { buckets, union } from './grid.mjs';
import { hasArrow, isFlashing, isVehicle } from './lamps.mjs';
import { THROUGH_JUNCTION } from './rows.mjs';
const { hypot, abs, min, max } = Math;

const BEHIND = 75;    // a lamp hangs at most this far beyond its stop line (m)
const LEFT = 5, RIGHT = 14; // the middle of the line from the controlled lane, sideways. The lane is the leftmost one the lamp controls,
                      // so a line whose middle lies further left belongs to the oncoming traffic
const SAME = .85;     // cosine: a stop line square to the lane, one direction of travel
const MERGE = 14;     // stop lines of one approach: a pocket's bar is often set back from the others

// Where the lane runs and the point its traffic waits at, as seen from the lamp.
export function laneAt(link, x, z) {
  let best = null;
  for (const P of link.paths) {
    if (P.length < 2) continue;
    // A path through the junction starts at the stop line. A lane that ends before the lamp ends there.
    if (link.kind === THROUGH_JUNCTION) {
      const d = hypot(P[0][0] - x, P[0][1] - z), q = P.find(p => hypot(p[0] - P[0][0], p[1] - P[0][1]) > 1) || P.at(-1);
      if (!best || d < best.d) best = { d, x: P[0][0], z: P[0][1], X: q[0] - P[0][0], Z: q[1] - P[0][1], passes: false };
      continue;
    }
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], X = P[i][0] - ax, Z = P[i][1] - az, l = X * X + Z * Z;
      if (!l) continue;
      const t = max(0, min(1, ((x - ax) * X + (z - az) * Z) / l)), d = hypot(ax + X * t - x, az + Z * t - z);
      if (!best || d < best.d) best = { d, x: ax + X * t, z: az + Z * t, X, Z, passes: t < 1 || i < P.length - 1 };
    }
  }
  if (!best) return null;
  const l = hypot(best.X, best.Z);
  return l ? { d: best.d, x: best.x, z: best.z, ux: best.X / l, uz: best.Z / l, passes: best.passes } : null;
}

// stops: buckets of [x, z, x', z'] put at their middle
function stopLine(stops, lane, lamp) {
  let line = null, score = Infinity;
  for (const [x, z, X, Z] of stops.near(lamp.x, lamp.z, BEHIND + 5)) {
    const L = hypot(X - x, Z - z), mx = (x + X) / 2, mz = (z + Z) / 2;
    if (L < 1 || abs((X - x) * lane.uz - (Z - z) * lane.ux) < SAME * L) continue;
    const before = (lamp.x - mx) * lane.ux + (lamp.z - mz) * lane.uz;
    if (before < -4 || before > BEHIND) continue;
    const right = (mz - lane.z) * lane.ux - (mx - lane.x) * lane.uz;
    if (right < -LEFT || right > RIGHT + L / 2) continue;
    // A lane cut at the line knows its own. One that runs on under the lamp takes the last line before the lamp.
    const s = lane.passes ? abs(before) : hypot(mx - lane.x, mz - lane.z);
    if (s < score) { score = s; line = [mx, mz, L]; }
  }
  return line;
}

// links: Map of A2 id to the links that carry it (numbers repeat between places)
export function approaches(lamps, links, stops) {
  const heads = [], lost = [];
  for (const lamp of lamps) {
    if (!isVehicle(lamp.type) && !isFlashing(lamp.type)) continue;
    let lane = null;
    for (const link of links.get(lamp.link) || []) { const q = laneAt(link, lamp.x, lamp.z); if (q && (!lane || q.d < lane.d)) { lane = q; lamp.on = link; } }
    if (!lane || lane.d > 120) { lost.push(lamp); continue; }
    const line = stopLine(stops, lane, lamp), far = !line && hypot(lane.x - lamp.x, lane.z - lamp.z) > BEHIND;
    const [x, z] = line || (far ? [lamp.x - lane.ux * 10, lamp.z - lane.uz * 10] : [lane.x, lane.z]);
    heads.push({ x, z, ux: lane.ux, uz: lane.uz, lined: !!line, lamp });
  }
  const at = buckets(40), one = union(heads.length);
  heads.forEach((h, i) => at.add(h.x, h.z, i));
  heads.forEach((h, i) => {
    for (const j of at.near(h.x, h.z, MERGE + 10)) {
      if (j <= i) continue;
      const o = heads[j], dx = o.x - h.x, dz = o.z - h.z;
      if (h.ux * o.ux + h.uz * o.uz > .9 && abs(dx * h.ux + dz * h.uz) < MERGE && abs(dz * h.ux - dx * h.uz) < MERGE + 8) one.join(i, j);
    }
  });
  const list = one.groups().map(g => {
    const H = g.map(i => heads[i]), L = H.map(h => h.lamp), ux = H.reduce((s, h) => s + h.ux, 0), uz = H.reduce((s, h) => s + h.uz, 0), l = hypot(ux, uz);
    // Lines that were read, before places only worked out
    const P = H.some(h => h.lined) ? H.filter(h => h.lined) : H, mean = k => P.reduce((s, h) => s + h[k], 0) / P.length;
    return {
      x: mean('x'), z: mean('z'), ux: ux / l, uz: uz / l, lined: P[0].lined, lamps: L,
      lanes: max(...L.map(q => q.lanes < 10 ? q.lanes : 0)), arrow: L.some(q => hasArrow(q.type)), flash: L.every(q => isFlashing(q.type)),
    };
  });
  return { list, lost };
}
