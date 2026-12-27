// Looks down on a model through a grid and keeps every surface a cell meets, with the side it shows.
const { min, max, floor, ceil, abs, hypot } = Math;

/** Cells of `size` metres over [x0, x1] x [z0, z1]. hits[k] lists [height, flat] of each surface above the middle of cell k; flat marks an
 *  upward face gentle enough to stand on. */
export function lookDown(tri, [x0, x1, z0, z1], size) {
  const nx = ceil((x1 - x0) / size), nz = ceil((z1 - z0) / size), hits = Array.from({ length: nx * nz }, () => []);
  for (let t = 0; t < tri.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri.slice(t, t + 9);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nX = uy * vz - uz * vy, nY = uz * vx - ux * vz, nZ = ux * vy - uy * vx, L = hypot(nX, nY, nZ);
    if (abs(nY) < 1e-7 || !L) continue; // upright faces are walls, a view from above misses them
    const flat = nY / L > .97;
    const i0 = max(0, floor((min(ax, bx, cx) - x0) / size - .5)), i1 = min(nx - 1, ceil((max(ax, bx, cx) - x0) / size));
    const j0 = max(0, floor((min(az, bz, cz) - z0) / size - .5)), j1 = min(nz - 1, ceil((max(az, bz, cz) - z0) / size));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + (i + .5) * size - ax, pz = z0 + (j + .5) * size - az;
      const b = (px * vz - pz * vx) / -nY, c = (pz * ux - px * uz) / -nY; // barycentric, seen from above
      if (b < 0 || c < 0 || b + c > 1) continue;
      hits[j * nx + i].push([ay - (nX * px + nZ * pz) / nY, flat]);
    }
  }
  return { nx, nz, hits, size, x0, z0 };
}

/** Height of the highest floor of a cell a person fits on, or null: a flat surface below `top` with `room` metres of air above it. */
export function floorOf(hits, top, room) {
  let best = null;
  for (const [y, flat] of hits) {
    if (!flat || y > top || y <= (best ?? -Infinity)) continue;
    if (!hits.some(([o]) => o > y + .12 && o < y + room)) best = y;
  }
  return best;
}
