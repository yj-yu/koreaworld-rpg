const CELL = 32;

function pointIndex() {
  const cells = new Map();
  return {
    add(x0, z0, x1, z1, value) {
      for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
        for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++) {
          const key = `${ix},${iz}`;
          let cell = cells.get(key);
          if (!cell) cells.set(key, cell = []);
          cell.push(value);
        }
      }
    },
    at(x, z) { return cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`); },
  };
}

function inside(x, z, pts) {
  let hit = false;
  for (let i = 0, j = (pts.length >> 1) - 1; i < pts.length / 2; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

export function buildingQuery(collisions, pad = 0.3) {
  const grid = pointIndex();
  for (const { pts, x0, z0, x1, z1 } of collisions) {
    const box = { pts, x0: x0 - pad, z0: z0 - pad, x1: x1 + pad, z1: z1 + pad };
    grid.add(box.x0, box.z0, box.x1, box.z1, box);
  }
  return (x, z) => grid.at(x, z)?.some(b =>
    x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && inside(x, z, b.pts)) ?? false;
}

// Only reject segments whose padded AABB provably cannot contain the point.
// Keep each test's original segment distance and strict width comparison.
export function roadQuery(segments, distance, limit = s => s.w / 2) {
  const grid = pointIndex();
  for (const s of segments) {
    const radius = limit(s);
    if (radius <= 0) continue;
    grid.add(Math.min(s.ax, s.bx) - radius, Math.min(s.az, s.bz) - radius,
      Math.max(s.ax, s.bx) + radius, Math.max(s.az, s.bz) + radius, { s, radius });
  }
  return (x, z) => grid.at(x, z)?.some(({ s, radius }) => distance(x, z, s)[0] < radius) ?? false;
}
