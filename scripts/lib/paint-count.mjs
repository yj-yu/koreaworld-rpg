import { RFLAG_ONEWAY } from '../../src/chunk-decode.js';

// Same mapRoads signature as scripts/match-osm-lanes.mjs. A stale file would
// attach every subsequent count to the wrong road after an insertion.
function signature(roads) {
  let hash = 2166136261;
  for (const r of roads) for (let i = 0; i < r.length; i += 7)
    hash = Math.imul(hash ^ Math.round(r[i] * 10), 16777619);
  return (hash >>> 0).toString(36) + ':' + roads.length;
}

const CELL = 40, RADIUS = 3;
const key = (x, z) => x * 100003 + z;

// Return metres of support for each directional count. Bin 0 includes all
// uncertain samples, so a short stretch of known lanes cannot win by default.
export function createLaneMatcher({ mapRoads, mapOW }, j) {
  if (j?.sig !== signature(mapRoads) || typeof j.v !== 'string' ||
      j.v.length !== 2 * mapRoads.length || /[^0-9]/.test(j.v))
    throw Error('road-lanes.json does not match manifest.mapRoads');

  // Index unknowns too. A nearer road without a count should block borrowing
  // from a parallel road. Expand the bins once, then visit one bin per sample.
  const grid = new Map();
  mapRoads.forEach((r, k) => {
    const f = +j.v[k * 2], b = +j.v[k * 2 + 1], dir = Number(mapOW?.[k]);
    for (let i = 2; i + 3 < r.length; i += 2) {
      const x = r[i], z = r[i + 1], X = r[i + 2], Z = r[i + 3];
      const length = Math.hypot(X - x, Z - z);
      if (length < 1) continue;
      const s = { x, z, ux: (X - x) / length, uz: (Z - z) / length, length, c: r[0], f, b, dir };
      const x1 = Math.floor((Math.max(x, X) + RADIUS) / CELL);
      const z1 = Math.floor((Math.max(z, Z) + RADIUS) / CELL);
      for (let gx = Math.floor((Math.min(x, X) - RADIUS) / CELL); gx <= x1; gx++)
        for (let gz = Math.floor((Math.min(z, Z) - RADIUS) / CELL); gz <= z1; gz++) {
          const id = key(gx, gz);
          let cell = grid.get(id);
          if (!cell) grid.set(id, cell = []);
          cell.push(s);
        }
    }
  });

  function sample(x, z, ux, uz, c, one, spanDm) {
    const cell = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!cell) return 0;
    let best = Infinity, other = Infinity, count = 0;
    for (const s of cell) {
      const cos = ux * s.ux + uz * s.uz;
      if (Math.abs(cos) < .95) continue;
      const dx = x - s.x, dz = z - s.z, t = dx * s.ux + dz * s.uz;
      if (t < -.5 || t > s.length + .5) continue;
      const lateral = Math.abs(dx * s.uz - dz * s.ux);
      const d = t < 0 || t > s.length ? Math.hypot(lateral, Math.max(-t, t - s.length)) : lateral;
      if (d > RADIUS) continue;

      // The shader mirrors its lane count on two-way roads. Asymmetric
      // counts have no unambiguous representation on such a ribbon.
      const dir = one ? (cos > 0 ? 1 : 2) : 0;
      let n = one ? (cos > 0 ? s.f : s.b) : (s.f === s.b ? s.f : 0);
      if (Math.abs(c - s.c) > 1 || (Number.isFinite(s.dir) && s.dir !== dir) ||
          !(spanDm > 28 * n && spanDm < 46 * n)) n = 0;
      if (d < best) {
        if (n !== count) other = best;
        best = d;
        count = n;
      } else if (n !== count && d < other) other = d;
    }
    // mapRoads coordinates are rounded to metres. Do not let row order
    // decide between two equally plausible counts at a fork.
    return other - best < 1 ? 0 : count;
  }

  return ({ pts, flags, w, c }) => {
    const votes = Array(10).fill(0), one = !!(flags & RFLAG_ONEWAY);
    // Keep the worker's quantised width in decimetres for the strict rdLn
    // thresholds. Floating point 8.4 / 3 can otherwise exceed 2.8.
    const halfDm = Math.min(200, Math.max(10, Math.round(w * 5)));
    const spanDm = one ? Math.max(28, 2 * halfDm - 10) : Math.max(22, halfDm - 5);
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const x = pts[i], z = pts[i + 1], dx = pts[i + 2] - x, dz = pts[i + 3] - z;
      const length = Math.hypot(dx, dz);
      if (!length) continue;
      const steps = Math.ceil(length / 5);
      for (let k = 0; k < steps; k++) {
        const f = (k + .5) / steps;
        votes[sample(x + dx * f, z + dz * f, dx / length, dz / length, c, one, spanDm)] += length / steps;
      }
    }
    return votes;
  };
}
