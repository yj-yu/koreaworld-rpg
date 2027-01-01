import { xz } from '../lib/korea-cells.mjs';

// The nearest segment can be in a different part of the district.
export function edgeDistance(x, z, polygons) {
  let minimum = Infinity;
  for (const rings of polygons) for (const row of rings) {
    const pts = [];
    let lon = 0, lat = 0;
    for (let i = 0; i < row.length; i += 2) {
      lon += row[i];
      lat += row[i + 1];
      pts.push(xz(lon / 1e6, lat / 1e6));
    }
    let [a, b] = pts.at(-1);
    for (const [c, d] of pts) {
      const dx = c - a, dz = d - b;
      const u = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
      minimum = Math.min(minimum, Math.hypot(x - a - u * dx, z - b - u * dz));
      a = c;
      b = d;
    }
  }
  return minimum;
}
