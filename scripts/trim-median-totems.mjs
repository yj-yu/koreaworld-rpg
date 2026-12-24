#!/usr/bin/env node
// Takes the subway pole signs (bake slot 20) out of medians and junction boxes. The placer follows the same rule now
//   (scripts/lib/totem-fit.mjs); this trims the rows already baked so every other row stays as it is.
// Usage: node scripts/trim-median-totems.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { totemFits } from './lib/totem-fit.mjs';

const CD = path.resolve(import.meta.dirname, '../public/chunks'), SLOT = 20, S = 500, read = f => JSON.parse(fs.readFileSync(path.join(CD, f), 'utf8'));
const all = read('bake.json'), rows = all.filter(r => r[0] === SLOT);
const chunks = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (chunks.has(k)) return chunks.get(k);
  const f = path.join(CD, `c_${tx}_${tz}.bin`), b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const d = b ? decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : null; chunks.set(k, d); return d;
};
const drop = new Set();
for (const r of rows) {
  const [, x, , z] = r, roads = [];
  // a road can run on past the tile that stores it, so the eight tiles around are read as well (the window the placer works in)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = chunk(Math.floor(x / S) + i, Math.floor(z / S) + j); if (!c) continue;
    for (const q of c.roads) roads.push({ c: q.c, w: q.w, pts: Array.from({ length: q.pts.length / 2 }, (_, i) => [q.pts[i * 2], q.pts[i * 2 + 1]]) });
  }
  if (!totemFits(x, z, roads)) drop.add(JSON.stringify(r));
}
console.log(`[totems] ${rows.length} rows, ${drop.size} to take out of a median or a junction box`);
if (process.argv.includes('--check')) process.exit(drop.size ? 1 : 0);
// Only these rows leave the source and its 1 km tiles. A tile left empty goes, with its key in the index.
const stay = r => r[0] !== SLOT || !drop.has(JSON.stringify(r)), put = (f, v) => fs.writeFileSync(path.join(CD, f), JSON.stringify(v));
if (drop.size) {
  put('bake.json', all.filter(stay));
  put('bake-tiles.json', read('bake-tiles.json').filter(k => {
    const f = `bake_${k}.json`, old = read(f), now = old.filter(stay);
    if (now.length === old.length) return true;
    if (now.length) put(f, now); else fs.unlinkSync(path.join(CD, f));
    return now.length > 0;
  }));
}
