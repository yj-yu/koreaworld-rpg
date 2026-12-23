#!/usr/bin/env node
// Industrial buildings that really hold a restaurant or a shop get shop fronts on the street, the others keep their plain wall.
// Source: the shop list of each Seoul chunk (s_*.json), rows of kind 0 (food) and 1 (retail) that lie inside the outline.
// Many shop points stand on the street face, just outside: those go to the nearest wall within 2 m, whatever kind of building it belongs to.
// Writes data/factory-shops.json: { "tx,tz": [buildings in the chunk, index, index, ...] }. The first number drops a stale row after a chunk rebuild.
// Usage: node scripts/bake-factory-shops.mjs [--check], then node scripts/gen-worker-tables.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHUNKS = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'data/factory-shops.json');
const { chunks } = JSON.parse(fs.readFileSync(path.join(CHUNKS, 'manifest.json'), 'utf8')), INDUSTRIAL = 6, cache = new Map();
const shops = key => {
  if (!cache.has(key)) cache.set(key, chunks[key]?.sFile ? JSON.parse(fs.readFileSync(path.join(CHUNKS, chunks[key].sFile), 'utf8')).filter(s => s[3] === 0 || s[3] === 1) : []);
  return cache.get(key);
};
const inside = (x, z, p) => {
  let odd = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) odd = !odd;
  return odd;
};
const toWall = (x, z, p) => {
  let best = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz));
  }
  return best;
};

const table = {};
let found = 0, total = 0;
for (const [key, c] of Object.entries(chunks)) {
  if (!c.b) continue;
  const raw = fs.readFileSync(path.join(CHUNKS, c.file)), { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  // A building may reach over the edge of its chunk.
  const near = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => shops(`${c.tx + i},${c.tz + j}`)));
  const boxes = buildings.map(({ pts }) => pts.reduce((b, v, i) => { const a = i & 1; b[a] = Math.min(b[a], v); b[a + 2] = Math.max(b[a + 2], v); return b; }, [Infinity, Infinity, -Infinity, -Infinity]));
  const holds = new Set();
  for (const [x, z] of near) {
    let best = -1, reach = 2;
    for (let i = 0; i < buildings.length; i++) {
      const b = boxes[i];
      if (x < b[0] - 2 || x > b[2] + 2 || z < b[1] - 2 || z > b[3] + 2) continue;
      const d = inside(x, z, buildings[i].pts) ? 0 : toWall(x, z, buildings[i].pts);
      if (d < reach) { best = i; reach = d; }
    }
    if (best >= 0) holds.add(best);
  }
  const row = buildings.flatMap((b, i) => b.k === INDUSTRIAL && holds.has(i) ? [i] : []);
  total += buildings.filter(b => b.k === INDUSTRIAL).length;
  if (row.length) { table[key] = [buildings.length, ...row]; found += row.length; }
}
const text = JSON.stringify(table) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('data/factory-shops.json is out of date: run node scripts/bake-factory-shops.mjs, then node scripts/gen-worker-tables.mjs'); process.exit(1); }
} else fs.writeFileSync(OUT, text);
console.log(`[factory shops] ${found} of ${total} industrial buildings in Seoul hold a restaurant or shop`);
