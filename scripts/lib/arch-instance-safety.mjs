import { polygonArea } from '../../src/footprint-metrics.js';
import { CONFLICT_CELL_M, conflictCellKey, indexConflictBounds, isAuditedRoad, isBridgeRoad } from './conflict-geometry.mjs';

function bounds(points) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < points.length; i += 2) {
    x0 = Math.min(x0, points[i]); z0 = Math.min(z0, points[i + 1]);
    x1 = Math.max(x1, points[i]); z1 = Math.max(z1, points[i + 1]);
  }
  return { x0, z0, x1, z1 };
}

// Clip the obstacle in the instance's local coordinates. Shared edges have zero area.
export function clip(points, axis, limit, sign) {
  const result = [];
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const a = sign * (points[j + axis] - limit);
    const b = sign * (points[i + axis] - limit);
    if ((a <= 0) !== (b <= 0)) {
      const t = a / (a - b);
      result.push(points[j] + t * (points[i] - points[j]),
        points[j + 1] + t * (points[i + 1] - points[j + 1]));
    }
    if (b <= 0) result.push(points[i], points[i + 1]);
  }
  return result;
}

function intersectionArea(box, points, margin = 0) {
  const local = [];
  for (let i = 0; i < points.length; i += 2) {
    const dx = points[i] - box.x, dz = points[i + 1] - box.z;
    local.push(dx * box.cos + dz * box.sin, -dx * box.sin + dz * box.cos);
  }
  const w = box.hw + margin, d = box.hd + margin;
  return polygonArea(clip(clip(clip(clip(local, 0, w, 1), 0, -w, -1), 1, d, 1), 1, -d, -1));
}

const overlaps = (box, points, margin) => intersectionArea(box, points, margin) > 1e-6;

function corners(x, z, cos, sin, hw, hd) {
  const ux = cos * hw, uz = sin * hw, vx = -sin * hd, vz = cos * hd;
  return [x - ux - vx, z - uz - vz, x + ux - vx, z + uz - vz,
    x + ux + vx, z + uz + vz, x - ux + vx, z - uz + vz];
}

function instanceBox(row) {
  const x = Math.fround(row.x), z = Math.fround(row.z), yaw = Math.fround(row.yaw);
  const cos = Math.cos(yaw), sin = Math.sin(yaw), hw = Math.fround(row.w) / 2, hd = Math.fround(row.d) / 2;
  return { x, z, cos, sin, hw, hd };
}

export function instanceFootprintIoU(row, points, area) {
  const box = instanceBox(row);
  const common = intersectionArea(box, points);
  return common / (area + 4 * box.hw * box.hd - common);
}

function hitsGrid(grid, box, ownId) {
  const seen = new Set();
  for (let i = Math.floor(box.x0 / CONFLICT_CELL_M); i <= Math.floor(box.x1 / CONFLICT_CELL_M); i++) {
    for (let j = Math.floor(box.z0 / CONFLICT_CELL_M); j <= Math.floor(box.z1 / CONFLICT_CELL_M); j++) {
      for (const item of grid.get(conflictCellKey(i, j)) || []) {
        if (item.id === ownId || seen.has(item)) continue;
        seen.add(item);
        if (item.x1 <= box.x0 || item.x0 >= box.x1 || item.z1 <= box.z0 || item.z0 >= box.z1) continue;
        if (overlaps(box, item.points)) return true;
      }
    }
  }
  return false;
}

export function createInstanceSafety(exclusions) {
  const buildings = new Map(), roads = new Map();
  const landmarks = exclusions.map(ex => {
    const radius = ex.r + ex.margin;
    const extents = ex.poly ? bounds(ex.poly) : { x0: ex.x, x1: ex.x, z0: ex.z, z1: ex.z };
    const pad = ex.poly ? Math.SQRT2 * ex.margin : radius;
    return { ...ex, radius, x0: extents.x0 - pad, x1: extents.x1 + pad,
      z0: extents.z0 - pad, z1: extents.z1 + pad };
  });
  function addBuilding(points, id) {
    indexConflictBounds(buildings, { id, points, ...bounds(points) });
  }
  function addRoad(road) {
    if (!isAuditedRoad(road) || isBridgeRoad(road) || !(road.w > 0)) return;
    const p = road.pts, radius = road.w / 2;
    for (let i = 2; i < p.length; i += 2) {
      const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (!length) continue;
      // Use the full pavement width with square caps to cover segment junctions.
      const points = corners((ax + bx) / 2, (az + bz) / 2, dx / length, dz / length, length / 2 + radius, radius);
      indexConflictBounds(roads, { points, ...bounds(points) });
    }
  }
  function obstruction(box, id) {
    const { x, z, cos, sin, hw, hd } = box;
    if (hitsGrid(roads, box, id)) return 'road';
    for (const ex of landmarks) {
      if (ex.x1 <= box.x0 || ex.x0 >= box.x1 || ex.z1 <= box.z0 || ex.z0 >= box.z1) continue;
      if (ex.poly) {
        if (overlaps(box, ex.poly, ex.margin)) return 'landmark';
      } else {
        const dx = ex.x - x, dz = ex.z - z;
        const u = Math.max(0, Math.abs(dx * cos + dz * sin) - hw);
        const v = Math.max(0, Math.abs(-dx * sin + dz * cos) - hd);
        if (u * u + v * v < ex.radius ** 2) return 'landmark';
      }
    }
    if (hitsGrid(buildings, box, id)) return 'building';
    return null;
  }
  function assess(row, rectangles = [[0, 1, 0, 1]]) {
    // Use the archived Float32 transform, then map each occupied rectangle into world space.
    const { x, z, cos, sin, hw, hd } = instanceBox(row);
    const accepted = [];
    for (const [x0, x1, z0, z1] of rectangles) {
      const dx = (x0 + x1 - 1) * hw, dz = (z0 + z1 - 1) * hd;
      const bx = x + dx * cos - dz * sin, bz = z + dx * sin + dz * cos;
      const bw = (x1 - x0) * hw, bd = (z1 - z0) * hd;
      const points = corners(bx, bz, cos, sin, bw, bd);
      const reason = obstruction({ x: bx, z: bz, cos, sin, hw: bw, hd: bd, ...bounds(points) }, row.offset);
      if (reason) return reason;
      accepted.push(points);
    }
    for (const points of accepted) addBuilding(points, row.offset);
    return null;
  }
  return { addBuilding, addRoad, assess };
}
