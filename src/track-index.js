// Cycle tracks drawn in the pavements of one chunk (public/structs/footways): [ax, az, bx, bz, half width] rows. People and
// street furniture ask whether a point lies on one, so the rows are sorted into 16 m cells at the first question.
const SIZE = 16, key = (x, z) => Math.floor(x / SIZE) * 65536 + Math.floor(z / SIZE);
const cells = new WeakMap();

export function onTrack(rows, x, z, pad = 0) {
  let grid = cells.get(rows);
  if (!grid) {
    cells.set(rows, grid = new Map());
    // A row is about 3 m long. Four corners of its box, widened by the largest pad in use, reach every cell it touches.
    for (let i = 0; i < rows.length; i += 5) {
      const r = rows[i + 4] + 1, x0 = Math.min(rows[i], rows[i + 2]) - r, x1 = Math.max(rows[i], rows[i + 2]) + r, z0 = Math.min(rows[i + 1], rows[i + 3]) - r, z1 = Math.max(rows[i + 1], rows[i + 3]) + r;
      for (const k of new Set([key(x0, z0), key(x1, z0), key(x0, z1), key(x1, z1)])) { const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    }
  }
  for (const i of grid.get(key(x, z)) || []) {
    const ax = rows[i], az = rows[i + 1], dx = rows[i + 2] - ax, dz = rows[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < rows[i + 4] + pad) return true;
  }
  return false;
}
