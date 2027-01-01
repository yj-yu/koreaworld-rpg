// A conservative rejection for flat [x,z,...] rings and road lines.
// All vertices must lie on the same outside half-plane. In particular,
// a long edge can pass through the square with both ends outside it.
// Keep boundary contact for the exact tests, including zero-length lines.
export function outsidePad(points, x, z, extent) {
  const left = x - extent, right = x + extent, top = z - extent, bottom = z + extent;
  let sides = 15;
  for (let i = 0; i < points.length; i += 2) {
    const u = points[i], v = points[i + 1];
    sides &= (u < left ? 1 : u > right ? 2 : 0) | (v < top ? 4 : v > bottom ? 8 : 0);
    if (!sides) return false;
  }
  return true;
}
