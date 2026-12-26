// Ground and placement helpers of the works group: raw elevation in a model's own frame, extra fields of the placement.
import fs from 'node:fs';
import path from 'node:path';
import { latLonToXZ, xzToLatLon } from '../../../lib/heritage-park-kit.mjs';
import { groundAt, toWorld } from '../../../lib/modern-kit.mjs';
import { BESPOKE_DIR } from '../../../lib/bespoke-sites.mjs';

const { floor, max, min } = Math;
export const KHS = 'Korea Heritage Service open API, https://www.khs.go.kr , record ';
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Point x, z metres (local, frame ry) away from lat, lon.
export function shifted(lat, lon, x, z, ry = 0) {
  const [X, Z] = latLonToXZ(lat, lon), [a, c] = toWorld(x, z, ry), [la, lo] = xzToLatLon(X + a, Z + c);
  return { lat: la, lon: lo };
}

// Height of the raw ground over the ground at the origin, read once on a grid and interpolated.
export function groundGrid(lat, lon, ry, [x0, x1, z0, z1], step = 3) {
  const [X, Z] = latLonToXZ(lat, lon), nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
  const pts = range(nx * nz, q => { const [a, c] = toWorld(x0 + q % nx * step, z0 + floor(q / nx) * step, ry); return [X + a, Z + c]; });
  const [h0, ...H] = groundAt([[X, Z], ...pts], false);
  return (x, z) => {
    const u = max(0, min(nx - 1.001, (x - x0) / step)), v = max(0, min(nz - 1.001, (z - z0) / step)), i = floor(u), j = floor(v), q = j * nx + i;
    return lerp(lerp(H[q], H[q + 1], u - i), lerp(H[q + nx], H[q + nx + 1], u - i), v - j) - h0;
  };
}

// Adds fields that finishSite does not write. plat: floors to stand on, { pts, h } or { pts, slope: [y at x0 z0, x0, z0, dy/dx, dy/dz] },
// local. reference: a point of firm ground { x, z, y } that carries the model where the game digs out the river under its origin.
// roofs: the tops of the collision blocks carry people too.
export function extendSite(entry, { plat = [], reference, roofs = false } = {}) {
  const { id, ry } = entry.meta, r = v => +v.toFixed(3), slopeOf = v => +v.toFixed(5);
  if (plat.length) entry.meta.plat = plat.map(({ pts, h, slope }) => {
    const P = pts.map(p => toWorld(...p, ry).map(r));
    if (!slope) return { pts: P, h };
    const [y, x0, z0, sx, sz] = slope, [X, Z] = toWorld(x0, z0, ry), [a, c] = toWorld(sx, sz, ry);
    return { pts: P, slope: [r(y), slopeOf(c), r(-Z), slopeOf(a), r(-X)] };
  });
  if (roofs) entry.meta.walkableRoof = true;
  if (reference) entry.meta.groundOffset = [...toWorld(reference.x, reference.z, ry), reference.y].map(r);
  fs.writeFileSync(path.join(BESPOKE_DIR, id + '.json'), JSON.stringify(entry, null, 1) + '\n');
}
