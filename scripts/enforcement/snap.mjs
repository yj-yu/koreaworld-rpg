// The rule that stands a surveyed camera on a road of the game. Pure: the roads come in as [half width, [x, z, ...], class, bridge].
//   1. An expressway camera takes expressways and their ramps (classes 0, 1). Any other camera takes classes 1 to 4, never an expressway:
//      a street camera under a viaduct does not end up on it.
//   2. The camera stands on a pole at the kerb or hangs over a lane, so what counts is the distance to the edge of the carriageway:
//      REACH metres at most. Within NEAR of the closest road the bigger road wins, as a pole on a corner is nearly as close to the side street.
//   3. The camera moves to the nearest point of the middle line, and takes the direction, width and bridge flag of the road there.
// A camera with no such road is left out. Cameras of one road within MERGE metres are one site (one unit per lane or direction).
export const REACH = 15, NEAR = 3, MERGE = 25, PARALLEL = .9;
const fits = (road, c) => road === 0 ? c <= 1 : c >= 1 && c <= 4;

export function snap(cam, roads) {
  const found = [];
  for (const [half, P, c, bridge] of roads) {
    if (!fits(cam.road, c)) continue;
    let best = null;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l2 = dx * dx + dz * dz;
      if (l2 < .01) continue;
      const t = Math.max(0, Math.min(1, ((cam.x - P[i]) * dx + (cam.z - P[i + 1]) * dz) / l2)), x = P[i] + dx * t, z = P[i + 1] + dz * t;
      const off = Math.max(0, Math.hypot(x - cam.x, z - cam.z) - half);
      if (off <= REACH && (!best || off < best.off)) best = { off, x, z, yaw: Math.atan2(dx, dz), half, c, deck: !!bridge };
    }
    if (best) found.push(best);
  }
  if (!found.length) return null;
  const least = Math.min(...found.map(f => f.off));
  return found.filter(f => f.off <= least + NEAR).sort((a, b) => a.c - b.c || a.off - b.off)[0];
}

// sites: snapped cameras { x, z, yaw, limit, speed, signal, zone, fast, ... } in a fixed order. When units of a site disagree on the
// limit the higher one stands, in the driver's favour.
export function mergeSites(cams) {
  const grid = new Map(), out = [], cell = v => Math.floor(v / MERGE);
  for (const c of cams) {
    let into = null;
    for (let i = -1; i <= 1 && !into; i++) for (let j = -1; j <= 1 && !into; j++) for (const o of grid.get(cell(c.x) + i + ',' + (cell(c.z) + j)) || []) {
      if (o.fast === c.fast && Math.hypot(o.x - c.x, o.z - c.z) <= MERGE && Math.abs(Math.cos(o.yaw - c.yaw)) >= PARALLEL) { into = o; break; }
    }
    if (into) {
      into.limit = Math.max(into.limit, c.limit); into.speed ||= c.speed; into.signal ||= c.signal; into.zone ||= c.zone; into.units++;
      continue;
    }
    const o = { ...c, units: 1 }, k = cell(c.x) + ',' + cell(c.z);
    out.push(o); if (grid.has(k)) grid.get(k).push(o); else grid.set(k, [o]);
  }
  return out;
}
