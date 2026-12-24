// Where a subway pole sign (seoul-subway-totem, slot 20) does not belong: between two carriageways that pass it on opposite sides. That is
//   a median, or the open box in the middle of a junction of divided avenues. The placer starts from the road nearest the station centre,
//   and under a divided avenue the nearest kerb is the median side (at Jamsil the pole stood in the middle of the junction). Used by the
//   placer (street-props-place.mjs) and by trim-median-totems.mjs for the rows already baked. The limits are estimates.
// (x, z): foot of the pole, roads: [{ c, w, pts: [[x, z], ...] }] roads near it, each taken at its nearest point
const STRIP = 14; // widest strip between the two kerbs, the same gap the placer pairs divided carriageways with
const OPPOSITE = -.8; // cosine between the directions to the two roads, so a street corner or a slip lane island does not count
export function totemFits(x, z, roads) {
  const sides = [];
  for (const r of roads) {
    if (r.c > 3 || r.w < 5) continue;
    let d = Infinity, qx = 0, qz = 0;
    for (let P = r.pts, i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, ex = ax + t * dx - x, ez = az + t * dz - z, e = Math.hypot(ex, ez);
      if (e < d) { d = e; qx = ex; qz = ez; }
    }
    const gap = d - r.w / 2;
    if (gap > STRIP || d < .01) continue;
    for (const [ux, uz, g] of sides) if (g + gap <= STRIP && (ux * qx + uz * qz) / d < OPPOSITE) return false;
    sides.push([qx / d, qz / d, gap]);
  }
  return true;
}
