#!/usr/bin/env node
/**
 * paint-korea-overview-cover.mjs, data step (runtime JS 0 B).
 * public/data/korea-overview.bin (2 km) colours the far Korea horizon. Its land cover came from a rough rule
 * (inside a city 0, steep or high 1, else 2), so farm plains near cities were concrete and lowland woods were lawn.
 * Rule: each land vertex (cover not 3 water, not 6) takes the majority of the ESA WorldCover 2021 (CC BY 4.0) 40 m cells
 *   (public/korea/lc_*.bin) within 1 km: tree -> 1 forest, built-up or bare -> 0, grass, shrub, cropland, wetland -> 2.
 *   Cropland stays lawn green here because groundMottle's 60 m field noise would alias on 2 km vertices.
 *   Vertices with no WorldCover data keep their cover. Idempotent. Usage: node scripts/paint-korea-overview-cover.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeTerrainOverview, encodeTerrainOverview } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const fp = path.join(ROOT, 'public/data/korea-overview.bin'), raw = fs.readFileSync(fp);
const ov = decodeTerrainOverview(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const lcC = new Map();
const lcTile = (gx, gz) => {
  const k = gx + '_' + gz;
  if (!lcC.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); lcC.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); }
  return lcC.get(k);
};
const MAP = { 0: 0, 12: 0, 1: 1, 2: 2, 10: 2, 11: 2 };
const C = Uint8Array.from(ov.cover); let n = 0;
for (let j = 0; j < ov.nz; j++) for (let i = 0; i < ov.nx; i++) {
  const q = j * ov.nx + i; if (C[q] === 3 || C[q] === 6) continue;
  const x = ov.x0 + i * ov.cell, z = ov.z0 + j * ov.cell, cnt = [0, 0, 0];
  for (let sz = z - 1000; sz < z + 1000; sz += 40) for (let sx = x - 1000; sx < x + 1000; sx += 40) {
    const gx = Math.floor(sx / 16000), gz = Math.floor(sz / 16000), b = lcTile(gx, gz); if (!b) continue;
    const v = b[8 + Math.floor((sz - gz * 16000) / 40) * 400 + Math.floor((sx - gx * 16000) / 40)];
    if (v in MAP) cnt[MAP[v]]++;
  }
  const tot = cnt[0] + cnt[1] + cnt[2]; if (tot < 100) continue;
  const c = cnt[0] >= cnt[1] && cnt[0] >= cnt[2] ? 0 : cnt[1] >= cnt[2] ? 1 : 2;
  if (c !== C[q]) { C[q] = c; n++; }
}
console.log(`[paint-korea-overview-cover] ${n} vertices changed` + (CHECK ? ' (check)' : ''));
if (CHECK) process.exit(n ? 1 : 0);
fs.writeFileSync(fp, Buffer.from(encodeTerrainOverview({ ...ov, cover: C })));
