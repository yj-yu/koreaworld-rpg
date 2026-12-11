#!/usr/bin/env node
// Writes a Uint8 mask over the Seoul terrain grid (manifest.grid, 10 m): 1 = inside Seoul's district boundaries or within
// PAD m of them. Used by paint-worldcover-seoul.py to repaint only the Gyeonggi side of the Seoul terrain tiles.
// Usage: node scripts/lib/seoul-inside-mask.mjs out.bin [pad=40]
import fs from 'node:fs';
import path from 'node:path';
import './world-static.mjs';
import { detectSeoulDistrictStrict, setSeoulDistrictBoundaries } from '../../src/districts.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/chunks');
const [out, padArg] = process.argv.slice(2), PAD = +(padArg || 40);
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), { x0, z0, nx, nz, cell } = man.grid, O = man.origin;
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const ins = (x, z) => detectSeoulDistrictStrict(O.lat - z / O.kz, O.lon + x / O.kx) ? 1 : 0;
// coarse 50 m pass, exact 10 m only where the coarse cell or a neighbor differs
const S = 5, cx = Math.ceil(nx / S) + 1, cz = Math.ceil(nz / S) + 1, C = new Uint8Array(cx * cz);
for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) C[j * cx + i] = ins(x0 + i * S * cell, z0 + j * S * cell);
const M = new Uint8Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const ci = Math.floor(i / S), cj = Math.floor(j / S); let a = 0, b = 0;
  for (let dj = -1; dj <= 2; dj++) for (let di = -1; di <= 2; di++) { const v = C[Math.min(cz - 1, Math.max(0, cj + dj)) * cx + Math.min(cx - 1, Math.max(0, ci + di))]; v ? a++ : b++; }
  M[j * nx + i] = !b ? 1 : !a ? 0 : ins(x0 + i * cell, z0 + j * cell);
}
// dilate by PAD
const r = Math.ceil(PAD / cell), D = M.slice();
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (M[j * nx + i]) {
  const e = (i && !M[j * nx + i - 1]) || (i < nx - 1 && !M[j * nx + i + 1]) || (j && !M[(j - 1) * nx + i]) || (j < nz - 1 && !M[(j + 1) * nx + i]);
  if (e) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (di * di + dj * dj <= r * r) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < nz) D[b * nx + a] = 1; }
}
fs.writeFileSync(out, D);
console.error(`[seoul-inside-mask] ${nx}x${nz}, inside ${D.reduce((a, v) => a + v, 0)} cells`);
