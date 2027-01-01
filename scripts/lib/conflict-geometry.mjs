import { RFLAG_BRIDGE } from '../../src/chunk-format.js';
import { heroLandmarkExclusion } from '../../src/districts.js';

export const CONFLICT_CELL_M = 30;
export const conflictCellKey = (i, j) => i * 100003 + j;
export const isAuditedRoad = road => road.c <= 4;
export const isBridgeRoad = road => Boolean(road.flags & RFLAG_BRIDGE);

export function indexConflictBounds(grid, item) {
  for (let i = Math.floor(item.x0 / CONFLICT_CELL_M); i <= Math.floor(item.x1 / CONFLICT_CELL_M); i++) {
    for (let j = Math.floor(item.z0 / CONFLICT_CELL_M); j <= Math.floor(item.z1 / CONFLICT_CELL_M); j++) {
      const key = conflictCellKey(i, j);
      let cell = grid.get(key);
      if (!cell) grid.set(key, cell = []);
      cell.push(item);
    }
  }
}

export function heroConflictExclusions(origin, landmarks) {
  return landmarks.filter(l => !l.zone).map(l => heroLandmarkExclusion(l,
    lon => (lon - origin.lon) * origin.kx, lat => -(lat - origin.lat) * origin.kz));
}
