// Which drawn road a surveyed lane belongs to: the one running the same way whose asphalt is nearest.
const { abs, max } = Math;
const SAME = .95;                 // cosine between lane and road
const REACH = [6, 6, 6, 5];       // metres a lane may lie outside the drawn asphalt, by class

// index: pieces of all ground roads that compete for lanes. Returns per chain [s, metres to the right of the axis, 1 | -1 along or against].
export function claimLanes(points, index) {
  const own = new Map();
  for (const p of points) {
    let best = Infinity, hit;
    for (const e of index.near(p.x, p.z, 24)) {
      const dot = e.ux * p.ux + e.uz * p.uz; if (abs(dot) < SAME || e.ch.oneWay && dot < 0) continue;
      const dx = p.x - e.ax, dz = p.z - e.az, t = dx * e.ux + dz * e.uz; if (t < -3 || t > e.l + 3) continue;
      const d = dz * e.ux - dx * e.uz, out = max(0, abs(d) - e.ch.w / 2);
      if (out > (REACH[e.ch.c] ?? 3)) continue;
      const score = out * 4 + abs(d);
      if (score < best) { best = score; hit = [e.ch, e.s + max(0, Math.min(e.l, t)), d, dot > 0 ? 1 : -1]; }
    }
    if (hit) (own.get(hit[0]) || own.set(hit[0], []).get(hit[0])).push(hit.slice(1));
  }
  return own;
}
