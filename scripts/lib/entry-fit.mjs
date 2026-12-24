// Where a walk-up stair entrance (villa-stair-entry, slot 17) belongs: homes on back streets. On shop buildings the red brick tower
//   stood 40 cm proud of a stone or metal front and cut through the signs (Hongdae, 2026-12), while the shop front already draws its own
//   way up in the plane of the wall (stairOf in public/props-ext/shop-frames.js). So shops never get one, nor does a home on a main road.
//   Used by the placer (street-props-place.mjs) and by trim-shop-entrances.mjs for the rows already baked. The limits are estimates.
// k: building kind (1 apartment, 2 villa, 3 shop, 4 school, 5 place of worship, 6 workshop, 7 office)
// (x, z): middle of the wall edge, (fx, fz): unit vector out of the wall, segs: [{ ax, az, bx, bz, w, c }] road segments near it
const REACH = 12; // metres from the wall to the kerb of the road it faces
const segD = (x, z, s) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)) : 0;
  return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
};
export function stairEntryFits(k, x, z, fx, fz, segs) {
  if (k > 2) return false;
  return !segs.some(s => {
    if (s.c > 4 || s.w < 10) return false;
    const d = segD(x, z, s);
    return d - s.w / 2 < REACH && segD(x + fx * 3, z + fz * 3, s) < d - .5; // the wall faces that road
  });
}
