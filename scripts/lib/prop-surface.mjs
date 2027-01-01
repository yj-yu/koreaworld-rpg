import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../../src/chunk-decode.js';

// Sample cover exactly as the streamer does. A lamp checks many points
// along its arm, so avoid opening its elevation tile for every point.
// The overview already proves terrain exists inside its exact bounds.
export function propTerrain(overview, load) {
  const tiles = new Map();
  function tileAt(x, z) {
    const tx = Math.floor(x / TERRAIN_TILE_SIZE), tz = Math.floor(z / TERRAIN_TILE_SIZE);
    const key = tx + ',' + tz;
    if (!tiles.has(key)) {
      const buf = load(tx, tz);
      tiles.set(key, buf ? decodeTerrainTile(buf) : null);
    }
    return tiles.get(key);
  }

  const { x0, z0, nx, nz, cell, cover } = overview;
  const x1 = x0 + (nx - 1) * cell, z1 = z0 + (nz - 1) * cell;
  const hasTerrainAt = (x, z) => (x >= x0 && x <= x1 && z >= z0 && z <= z1) || !!tileAt(x, z);
  function coverAt(x, z) {
    const t = tileAt(x, z);
    if (t) {
      const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
      if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
    }
    const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell);
    return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cover[j * nx + i];
  }

  return { hasTerrainAt, coverAt };
}

// Prop heights use the highest upward or downward road face under a foot.
// Keep the original 4 m cells, triangle order and barycentric edge tolerance.
// The bike bake knows which cells could ever be queried. A street worker
// instead builds an unrestricted, short-lived surface for each nearby chunk.
export function roadSurface(anchors, reach) {
  const columns = new Map();
  const cell = x => Math.floor(x / 4);
  if (anchors) for (const [x, z] of anchors) {
    for (let i = cell(x - reach); i <= cell(x + reach); i++) {
      let col = columns.get(i);
      if (!col) columns.set(i, col = new Map());
      for (let j = cell(z - reach); j <= cell(z + reach); j++) col.set(j, null);
    }
  }

  function add(road) {
    if (!road?.pos) return;
    const { pos, idx } = road;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
      const bx = pos[b], by = pos[b + 1], bz = pos[b + 2];
      const cx = pos[c], cy = pos[c + 1], cz = pos[c + 2];
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const ny = uz * vx - ux * vz;
      if (!(Math.abs(ny) > .7 * Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx))) continue;
      const x1 = cell(Math.max(ax, bx, cx)), z0 = cell(Math.min(az, bz, cz)), z1 = cell(Math.max(az, bz, cz));
      let tri;
      for (let i = cell(Math.min(ax, bx, cx)); i <= x1; i++) {
        let col = columns.get(i);
        if (!col) {
          if (anchors) continue;
          columns.set(i, col = new Map());
        }
        for (let j = z0; j <= z1; j++) {
          let faces = col.get(j);
          if (anchors && faces === undefined) continue;
          if (!faces) col.set(j, faces = []);
          faces.push(tri ??= [ax, ay, az, bx, by, bz, cx, cy, cz]);
        }
      }
    }
  }

  function* under(faces, x, z) {
    for (const t of faces) {
      const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]);
      if (!d) continue;
      const l1 = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d;
      const l2 = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      yield l1 * t[1] + l2 * t[4] + l3 * t[7];
    }
  }
  function at(x, z) {
    const faces = columns.get(cell(x))?.get(cell(z));
    if (anchors && faces === undefined) throw RangeError('Foot outside reserved road surface');
    if (!faces) return null;
    let y = null;
    for (const v of under(faces, x, z)) if (y == null || v > y) y = v;
    return y;
  }
  // every face over or under the point, a bridge and the street below it alike
  const all = (x, z) => [...under(columns.get(cell(x))?.get(cell(z)) || [], x, z)];

  return { add, at, faces: all };
}

// Insert once per overlapping cell, in original order. This is a broad
// phase only. The caller still applies the exact distance and class rules.
export function placementCells(radius) {
  const cells = new Map(), all = [];
  const cell = x => Math.floor(x / radius);
  function add(value, ax, az, bx = ax, bz = az) {
    all.push(value);
    const x1 = cell(Math.max(ax, bx) + radius), z1 = cell(Math.max(az, bz) + radius);
    for (let i = cell(Math.min(ax, bx) - radius); i <= x1; i++) {
      let col = cells.get(i);
      if (!col) cells.set(i, col = new Map());
      for (let j = cell(Math.min(az, bz) - radius); j <= z1; j++) {
        let rows = col.get(j);
        if (!rows) col.set(j, rows = []);
        rows.push(value);
      }
    }
  }
  // Preserve larger queries if a caller ever widens its search.
  const at = (x, z, range) => range > radius ? all : cells.get(cell(x))?.get(cell(z)) || [];
  return { add, at };
}
