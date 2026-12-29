// Build one set of survey points for the island. A point on a shared edge can
// have two or four backing arrays. At the edge of the survey, the 1 m rows
// interpolate between the two 10 m DEM endpoints instead of moving independently.
import { fineHeight, quadFlip } from '../../src/chunk-decode.js';
import { coarse, surface } from './han-meter.mjs';

export const keyOf = (x, z) => x * 16384 + z;
export function inBounds(x, z, pad = 0) {
  return x >= -1991 - pad && x <= -1700 + pad && z >= 5220 - pad && z <= 5490 + pad ||
    x >= -1630 - pad && x <= -1460 + pad && z >= 5320 - pad && z <= 5490 + pad;
}

export function makeLattice(tile) {
  const { n, cell, x0, z0, heights, cover, fine } = tile;
  const index = (x, z) => (x - x0) / cell + n * ((z - z0) / cell);
  const points = [], ids = new Map(), joins = new Map(), rim = [];
  const wet = h => h <= 3.555;

  function add(x, z, h, base, grid, i) {
    const key = keyOf(x, z);
    if (!ids.has(key)) {
      // Leave the surveyed control point just north of the west lawn untouched.
      const fixed = !inBounds(x, z) || wet(h) || Math.hypot(x + 1823.7829, z - 5279.73276) < 2;
      ids.set(key, points.length);
      points.push({ x, z, h, y: h, fixed, base, fine: !!grid, copies: [] });
    }
    const p = points[ids.get(key)];
    if (grid) p.copies.push([grid, i]);
    if (base >= 0) p.base = base;
  }

  for (const [key, grid] of fine) {
    const a = Math.floor(key / 2048), b = key - 2048 * a;
    if (!inBounds(50 * a + 25, 50 * b + 25, 39)) continue;
    for (let i = 0; i <= 50; i++) for (let j = 0; j <= 50; j++) {
      const x = a * 50 + i, z = b * 50 + j, k = j * 51 + i;
      const alongZ = (!i && !fine.has(key - 2048)) || (i === 50 && !fine.has(key + 2048));
      const alongX = (!j && !fine.has(key - 1)) || (j === 50 && !fine.has(key + 1));
      if ((alongZ && j % 10) || (alongX && i % 10)) {
        const d = (alongZ ? j : i) % cell;
        const r = { x, z, grid, k, t: d / cell, stride: alongZ ? 1 : 16384, d };
        joins.set(keyOf(x, z), r);
        rim.push(r);
      } else add(x, z, grid[k] * .01, alongZ || alongX ? index(x, z) : -1, grid, k);
    }
  }
  for (let k = 0; k < heights.length; k++) {
    const x = x0 + k % n * cell, z = z0 + Math.floor(k / n) * cell;
    if (inBounds(x, z, 60) && fineHeight(tile, x, z) == null) add(x, z, heights[k], k);
  }
  for (const r of rim) {
    const k = keyOf(r.x, r.z) - r.d * r.stride;
    r.a = ids.get(k);
    r.b = ids.get(k + cell * r.stride);
    const a = points[r.a], b = points[r.b];
    if (wet(a.h) || wet(b.h) || wet(r.grid[r.k] / 100)) a.fixed = b.fixed = true;
  }
  for (const p of points) {
    const i = p.base;
    if (i >= 0 && (cover[i] === 3 || wet(heights[i]) || Math.abs(p.h - heights[i]) > .007)) p.fixed = true;
  }

  // Represent a point on a triangle as a weighted sum of movable vertices and
  // a fixed part. Use the same diagonal as the render and walking surfaces.
  function weights(x, z) {
    const patch = fine.has(Math.floor(x / 50) * 2048 + Math.floor(z / 50));
    const side = patch ? 1 : cell;
    const a = Math.floor(x / side) * side, b = Math.floor(z / side) * side;
    const u = (x - a) / side, v = (z - b) / side;
    const w = { fixed: 0, terms: [] };
    function put(i, t) {
      if (points[i].fixed) w.fixed += points[i].h * t;
      else w.terms.push([i, t]);
    }
    function addCorner(X, Z, t) {
      if (!t) return;
      const k = keyOf(X, Z), r = joins.get(k);
      if (ids.has(k)) put(ids.get(k), t);
      else if (r) {
        put(r.a, t * (1 - r.t));
        put(r.b, t * r.t);
      } else w.fixed += surface(tile, X, Z) * t;
    }
    if (!patch && quadFlip(heights, cover, index(a, b), n)) {
      addCorner(a, b, 1 - Math.max(u, v));
      if (u >= v) addCorner(a + side, b, u - v);
      else addCorner(a, b + side, v - u);
      addCorner(a + side, b + side, Math.min(u, v));
    } else {
      if (u + v <= 1) {
        addCorner(a, b, 1 - u - v);
        addCorner(a + side, b, u);
        addCorner(a, b + side, v);
      } else {
        addCorner(a + side, b + side, u + v - 1);
        addCorner(a + side, b, 1 - v);
        addCorner(a, b + side, 1 - u);
      }
    }
    return w;
  }

  function commit() {
    for (const p of points) {
      const cm = Math.round(100 * p.y);
      if (p.fixed || cm === Math.round(p.h * 100)) continue;
      if (!Number.isFinite(cm) || cm <= 355 || wet(p.h) || !inBounds(p.x, p.z)) throw Error('Invalid bank height');
      for (const [grid, i] of p.copies) grid[i] = cm;
      if (p.base >= 0) heights[p.base] = cm / 100;
    }
    for (const { x, z, grid, k, a, b } of rim) {
      const cm = Math.round(100 * coarse(tile, x, z));
      if (cm <= 355 || grid[k] <= 355 || !inBounds(x, z) || (points[a].fixed && points[b].fixed)) continue;
      grid[k] = cm;
    }
  }
  return { points, ids, joins, weights, commit };
}
