#!/usr/bin/env node
// Writes a Uint8 mask over the Seoul terrain grid (manifest.grid, 10 m): 1 = within road half width + PAD m of any chunk road
// or within 2 m of a building footprint, or 8 m of a community park prop. Used by paint-worldcover-seoul.py so new woods and lawns do not grow trees on streets.
// Usage: node scripts/lib/seoul-road-cells.mjs out.bin [pad=6] [--no-paths] [--no-houses]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/chunks');
const noPaths = process.argv.includes('--no-paths'); // leave out footpaths and trails (class 6 and 7)
const [out, padArg] = process.argv.slice(2).filter(a => !a.startsWith('--')), PAD = +(padArg || 6);
const { x0, z0, nx, nz, cell } = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')).grid;
const M = new Uint8Array(nx * nz);
const mark = (ax, az, bx, bz, r) => {
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + r - x0) / cell));
  const j0 = Math.max(0, Math.floor((Math.min(az, bz) - r - z0) / cell)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + r - z0) / cell));
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= r) M[j * nx + i] = 1;
  }
};
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(DIR, f)), ch = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (const r of ch.roads) if (!noPaths || (r.c !== 6 && r.c !== 7)) for (let k = 0; k + 3 < r.pts.length; k += 2) mark(r.pts[k], r.pts[k + 1], r.pts[k + 2], r.pts[k + 3], r.w * 0.5 + PAD);
  if (!process.argv.includes('--no-houses')) for (const bl of ch.buildings) { const p = bl.pts, m = p.length; for (let k = 0; k < m; k += 2) mark(p[k], p[k + 1], p[(k + 2) % m], p[(k + 3) % m], 2); }
}
// community park props (seoul-community-props.json) keep their audited ground: no new trees within 8 m
const O = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')).origin;
for (const site of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-community-props.json'), 'utf8')))
  for (const v of Object.values(site)) if (Array.isArray(v)) for (const e of v) if (Array.isArray(e) && typeof e[0] === 'number' && e[0] > 30 && e[0] < 40) {
    const x = (e[1] - O.lon) * O.kx, z = -(e[0] - O.lat) * O.kz; mark(x, z, x, z, 8);
  }
fs.writeFileSync(out, M);
console.error(`[seoul-road-cells] ${nx}x${nz}, masked ${M.reduce((a, v) => a + v, 0)} cells`);
