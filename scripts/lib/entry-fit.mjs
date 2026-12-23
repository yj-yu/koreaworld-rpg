// Where a walk-up stair entrance (villa-stair-entry, slot 17) belongs: villas and small shop houses on back streets. On a main road the
//   same tower of brick and stone stood in the middle of shop and office fronts (Eulji-ro, 2026-12), so it is left out there. Used by the
//   placer (street-props-place.mjs) and by trim-shop-entrances.mjs for the rows already baked. The limits are estimates.
// k: building kind (1 apartment, 2 villa, 3 shop, 4 school, 5 place of worship, 6 workshop, 7 office)
// (x, z): middle of the wall edge, (fx, fz): unit vector out of the wall, segs: [{ ax, az, bx, bz, w, c }] road segments near it
const REACH = 12; // metres from the wall to the kerb of the road it faces
const segD = (x, z, s) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
  return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
};
export function stairEntryFits(k, x, z, fx, fz, segs) {
  if (k > 3) return false;
  const shop = k === 3;
  return !segs.some(s => {
    if (s.c > 4 || !(s.w >= 10 || shop && (s.c <= 2 || s.w >= 8))) return false;
    const d = segD(x, z, s);
    return d - s.w / 2 < REACH && segD(x + fx * 3, z + fz * 3, s) < d - .5; // the wall faces that road
  });
}
