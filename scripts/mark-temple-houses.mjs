#!/usr/bin/env node
// 서울 절 건물(public/props/temple-houses.js)의 용도를 종교 시설(5, 십자가 탑이 섬)에서 중립(0)으로 바꾸고, 기와지붕 전각에는 먹기와색(ROOF_PALETTE 8)을 준다.
// Takes the cross towers off the temple buildings listed in public/props/temple-houses.js. Idempotent.
// Usage: node scripts/mark-temple-houses.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { CHUNK_MAGIC, QUANT, chunkOrigin, BK_HEST, BFLAG_ROOF_SHIFT, BFLAG_ROOF_MASK } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';
import { TILED, PLAIN, PARK } from '../public/props/temple-houses.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const DIR = path.join(ROOT, 'public/chunks'), INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const GIWA = 8 << BFLAG_ROOF_SHIFT & BFLAG_ROOF_MASK;
const byChunk = new Map();
for (const [list, tiled, any] of [[TILED, true], [PLAIN, false], [PARK, null, true]]) for (const [la, lo, t] of list) {
  const x = (lo - O.lon) * O.kx, z = (O.lat - la) * O.kz;
  // A house near a chunk border may be kept by the neighbouring chunk.
  for (const key of new Set([-1, 1].flatMap(a => [-1, 1].map(b => `${Math.floor((x + a * 60) / 500)}_${Math.floor((z + b * 60) / 500)}`)))) {
    if (!byChunk.has(key)) byChunk.set(key, []);
    byChunk.get(key).push({ x, z, tiled: tiled ?? !!t, any });
  }
}
const archTxt = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archTxt), found = new Set();
let changed = 0, files = 0;
for (const [key, rows] of byChunk) {
  const [tx, tz] = key.split('_').map(Number), name = `c_${key}.bin`, file = path.join(DIR, name);
  if (!fs.existsSync(file)) continue;
  const buf = fs.readFileSync(file), dv = new DataView(buf.buffer, buf.byteOffset, buf.length), [ox, oz] = chunkOrigin(tx, tz);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) throw new Error(`${name}: unknown format`);
  let q = 20, dirty = false;
  for (let i = 0, count = dv.getUint16(10, true); i < count; i++) {
    const rec = q, n = dv.getUint16(q + 4, true);
    let x = ox, z = oz;
    for (let j = 0; j < n; j++) { x += dv.getInt16(q + 6 + j * 4, true) / QUANT / n; z += dv.getInt16(q + 8 + j * 4, true) / QUANT / n; }
    q += 6 + n * 4;
    const kind = dv.getUint8(rec + 2), est = kind & BK_HEST, k = kind & ~BK_HEST, flags = dv.getUint8(rec + 3), row = rows.find(r => (k === 5 || k === 0 || r.any) && Math.hypot(r.x - x, r.z - z) < .5);
    if (!row) continue;
    found.add(`${row.x},${row.z}`);
    const next = row.tiled ? flags & ~BFLAG_ROOF_MASK | GIWA : flags;
    if (!k && next === flags) continue;
    dv.setUint8(rec + 2, est); dv.setUint8(rec + 3, next); dirty = true; changed++;
  }
  if (!dirty) continue;
  files++;
  if (CHECK) continue;
  fs.writeFileSync(file, buf);
  // The archetype table names the chunk by its hash (as in scripts/palaces/apply-hanok-roofs.mjs).
  const hash = createHash('sha256').update(buf).digest(), inst = path.join(INST, `${key}.bin`);
  if (fs.existsSync(inst)) { const b = fs.readFileSync(inst); hash.copy(b, 16, 0, 32); fs.writeFileSync(inst, b); }
  if (arch.chunks[name]) arch.chunks[name].chunkSha256 = hash.toString('hex');
}
if (files && !CHECK) fs.writeFileSync(ARCH, JSON.stringify(arch, null, archTxt.startsWith('{\n  ') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
console.log(`[mark-temple-houses] ${found.size} of ${TILED.length + PLAIN.length + PARK.length} houses stand, ${changed} changed in ${files} chunks`);
if (CHECK && changed) { console.error('Run node scripts/mark-temple-houses.mjs'); process.exitCode = 1; }
