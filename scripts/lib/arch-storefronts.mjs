import fs from 'node:fs';
import path from 'node:path';
import { rnd } from '../../src/chunk-format.js';
import { conflictCellKey, CONFLICT_CELL_M, indexConflictBounds } from './conflict-geometry.mjs';

const SIGN_REACH = 16; // Match planChunkSigns' maximum source-anchor-to-face distance.

function segmentDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function loadArchSigns(chunkDir, origin, community = []) {
  const grid = new Map();
  const add = (x, z) => indexConflictBounds(grid, {
    x, z, x0: x - SIGN_REACH, x1: x + SIGN_REACH, z0: z - SIGN_REACH, z1: z + SIGN_REACH,
  });
  for (const name of fs.readdirSync(chunkDir)) {
    if (!/^s_-?\d+_-?\d+\.json$/.test(name)) continue;
    for (const [x, z, , , label] of JSON.parse(fs.readFileSync(path.join(chunkDir, name), 'utf8'))) {
      if (label) add(x, z);
    }
  }
  for (const [, lat, lon, , label] of community) {
    if (label) add((lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz);
  }
  return grid;
}

export function archStorefrontReasons(chunk, signs = new Map()) {
  const roads = new Map();
  for (const { c, w, pts } of chunk.roads) {
    if (c > 4 || !(w > 0)) continue;
    const pad = w / 2 + 2;
    for (let i = 2; i < pts.length; i += 2) {
      const ax = pts[i - 2], az = pts[i - 1], bx = pts[i], bz = pts[i + 1];
      indexConflictBounds(roads, { c, w, ax, az, bx, bz,
        x0: Math.min(ax, bx) - pad, x1: Math.max(ax, bx) + pad,
        z0: Math.min(az, bz) - pad, z1: Math.max(az, bz) + pad,
      });
    }
  }
  const cell = v => Math.floor(v / CONFLICT_CELL_M);
  const onRoad = (x, z, pad, maxClass) => roads.get(conflictCellKey(cell(x), cell(z)))?.some(
    r => r.c <= maxClass && segmentDistance(x, z, r.ax, r.az, r.bx, r.bz) < r.w / 2 + pad,
  );

  return chunk.buildings.map(({ k, h, pts }) => {
    if (k === 3) return 'commercial';
    let cx = 0, cz = 0, winding = 0;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const x = pts[i], z = pts[i + 1];
      cx += x; cz += z;
      winding += pts[j] * z - x * pts[j + 1];
      for (let a = cell(Math.min(x, pts[j])); a <= cell(Math.max(x, pts[j])); a++) {
        for (let b = cell(Math.min(z, pts[j + 1])); b <= cell(Math.max(z, pts[j + 1])); b++) {
          if (signs.get(conflictCellKey(a, b))?.some(s => segmentDistance(s.x, s.z, pts[j], pts[j + 1], x, z) <= SIGN_REACH)) return 'sign';
        }
      }
    }

    // Match Near's shop eligibility and outward road probes, conservatively including party-wall
    // and water-mask candidates. Industrial k=6 uses opaque shutters, not the shop strip.
    if (h < 6.5 || (k !== 2 && k !== 7)) return null;
    const count = pts.length / 2, facing = Math.sign(winding);
    const allowSideStreet = k !== 2 || rnd(Math.round(cx / count * 11), Math.round(cz / count * 11)) < 0.22;
    for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const dx = pts[i] - pts[j], dz = pts[i + 1] - pts[j + 1], len = Math.hypot(dx, dz);
      if (len < 3) continue;
      const nx = facing * dz / len, nz = -facing * dx / len;
      const x = (pts[j] + pts[i]) / 2, z = (pts[j + 1] + pts[i + 1]) / 2;
      const probe = (d, pad, c) => onRoad(x + nx * d, z + nz * d, pad, c);
      if ((allowSideStreet || probe(4, 2, 3) || probe(10, 2, 3)) &&
          (probe(4, 2, 4) || probe(10, 2, 4) || probe(16, 1, 4))) return 'storefront';
    }
    return null;
  });
}

export function updateArchStorefrontCoverage(catalog, counts, removed, records, files, bytes) {
  const pct = n => Number((100 * n / catalog.total).toFixed(2));
  const coverage = catalog.storefrontProtection ?? { removed: 0, byReason: {} };
  for (const [reason, count] of Object.entries(removed)) {
    coverage.removed += count;
    coverage.byReason[reason] = (coverage.byReason[reason] ?? 0) + count;
  }
  coverage.percentagePoints = pct(coverage.removed);
  catalog.storefrontProtection = coverage;
  const active = { residual: 0, tall: 0, compound: 0 };
  for (const a of catalog.archetypes) {
    if (a.id < 21) continue;
    const count = counts.get(a.id) ?? 0;
    a.activatedAdditional = count;
    if (a.id < 31) active.residual += count;
    else {
      a.safetyAccepted = count;
      active[a.id < 39 ? 'tall' : 'compound'] += count;
    }
  }
  Object.assign(catalog.activation, { additional: active.residual, additionalPercentagePoints: pct(active.residual), combined: records, combinedPercent: pct(records) });
  Object.assign(catalog.tallCoverage, { activated: active.tall, additionalPercentagePoints: pct(active.tall) });
  Object.assign(catalog.compoundCoverage, { accepted: active.compound, activated: active.compound, additionalPercentagePoints: pct(active.compound) });
  Object.assign(catalog.instanceData, { files, records, bytes });
}
