// North-south sorted references. Use the largest radius for an exact candidate
// window, then check squared distance. Stable ties follow the original data order.
// A region outside its own radius can still mask a farther atlas centre.
// Supplemental town centres only participate inside their smaller circles.
const TOWN_RADIUS_M = 2000;

// Each pair holds signed [z, x] in metres with the radius (100 m units)
// in the low four bits of z and the city index in the low byte of x.
// Sorted by z and bounded by the office's township polygon. No decoded
// copies or extra sort at startup. Only called after an ordinary miss.
export function townshipAt(rows, cities, x, z) {
  if (!rows?.length || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  let lo = 0, hi = rows.length / 2;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((rows[mid * 2] >> 4) < z - 1500) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo * 2; i < rows.length && (rows[i] >> 4) <= z + 1500; i += 2) {
    const dz = (rows[i] >> 4) - z, dx = (rows[i + 1] >> 8) - x, radius = (rows[i] & 15) * 100;
    if (dx * dx + dz * dz < radius * radius) return cities[rows[i + 1] & 255];
  }
  return null;
}

export function latitudeIndex(rows, places, owners = rows, fixedRadius) {
  let span = fixedRadius ?? 0;
  if (fixedRadius == null) for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    span = Math.max(span, row.r ?? row.rM);
  }
  // Sort small integer indices so coordinates stay on the original spot objects.
  const Index = rows.length <= 65536 ? Uint16Array : Uint32Array;
  const order = new Index(rows.length);
  for (let i = 0; i < order.length; i++) order[i] = i;
  order.sort((a, b) => rows[a].z - rows[b].z);
  // A photo check runs repeatedly over the same large, fixed-radius
  // catalogue. Split the sorted order into latitude bands once. Each
  // lookup examines only the bands touched by the search circle.
  if (fixedRadius > 0 && rows.length >= 256 && rows.length < 65536) {
    const start = rows[order[0]].z;
    const width = fixedRadius * 2;
    const count = Math.floor((rows[order[rows.length - 1]].z - start) / width) + 1;
    if (count > 0 && count <= rows.length) {
      const offsets = new Uint16Array(count + 1);
      let cursor = 0;
      for (let i = 0; i < count; i++) {
        offsets[i] = cursor;
        while (cursor < rows.length && rows[order[cursor]].z < start + (i + 1) * width) cursor++;
      }
      offsets[count] = rows.length;
      return (x, z) => {
        const band = Math.floor((z - fixedRadius - start) / width);
        if (band < -1 || band >= count) return null;
        const last = Math.floor((z + fixedRadius - start) / width);
        const end = offsets[Math.min(count, last + 1)];
        let best = -1, min = fixedRadius * fixedRadius;
        for (let i = offsets[Math.max(0, band)]; i < end; i++) {
          const j = order[i], p = rows[j];
          const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz;
          if (d < min || (d === min && j < best)) {
            min = d;
            best = j;
          }
        }
        return best < 0 ? null : owners[best];
      };
    }
  }
  return (x, z) => {
    let lo = 0, hi = rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (rows[order[mid]].z < z - span) lo = mid + 1;
      else hi = mid;
    }
    let best = -1, min = Infinity;
    for (let i = lo; i < rows.length; i++) {
      const j = order[i], p = rows[j];
      if (p.z > z + span) break;
      const dx = p.x - x, dz = p.z - z;
      const d = dx * dx + dz * dz;
      if (places && fixedRadius == null && d >= p.r * p.r) continue;
      if (!places && p.rM === TOWN_RADIUS_M && d >= TOWN_RADIUS_M ** 2) continue;
      if (d < min || (d === min && j < best)) {
        min = d;
        best = j;
      }
    }
    if (best < 0) return null;
    const radius = fixedRadius ?? rows[best].r ?? rows[best].rM;
    return min < radius * radius ? owners[best] : null;
  };
}
