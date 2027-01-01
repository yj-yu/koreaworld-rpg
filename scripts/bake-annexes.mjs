#!/usr/bin/env node
// Stair towers, lifts and side wings of Seoul schools, churches and public offices are lots of their own in the building data, most without a
//   use. The game took them for small villas, so a brick villa with parked cars stood in the middle of a school front.
// A lot without a shop of its own that shares a wall with a larger school (4), church (5) or office (7), so close that no gap is left,
//   counts as a part of it. That is an estimate from the outlines, no register was asked.
// Writes data/annexes.json: { "tx,tz": [step, parent, step, parent, ...] }. The running sum of the steps, starting at -1, gives the index of the
//   lot, parent the distance from there to the index of its building. public/structs/annexes.js gives the lot the kind, age and colours of that
//   building. Runs at the end of bake-real-shops.mjs. tests/annexes.mjs checks that it follows the chunks.
// Usage: node scripts/bake-annexes.mjs [--check], then node scripts/gen-worker-tables.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url)), OUT = new URL('../data/annexes.json', import.meta.url);
const PARENTS = [4, 5, 7], GAP = .4, WALL = 3, SHARE = .12;
const area = p => { let a = 0; for (let i = 0; i < p.length; i += 2) a += p[i] * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1]; return Math.abs(a) / 2; };
const box = p => { const X = p.filter((_, i) => i % 2 === 0), Z = p.filter((_, i) => i % 2); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
function toRing(x, z, p) {
  let best = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - p[i] - t * dx, z - p[i + 1] - t * dz));
  }
  return best;
}
// Does lot p lean on building q with a whole wall?
export function leans(p, q) {
  let on = 0, all = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = Math.hypot(dx, dz);
    all += L;
    if ([.1, .5, .9].every(t => toRing(p[i] + dx * t, p[i + 1] + dz * t, q) < GAP)) on += L;
  }
  return on >= WALL && on / all > SHARE;
}
// Index of the larger building each lot belongs to, or -1. shops: indices of lots with a real shop.
export function annexes(buildings, shops = new Set()) {
  const big = buildings.map((b, i) => ({ i, k: b.k, p: b.pts, a: area(b.pts), b: box(b.pts) })).filter(b => PARENTS.includes(b.k));
  return buildings.map(({ k, pts }, i) => {
    if (k !== 2 && k !== 0 || shops.has(i) || !big.length || pts.length < 6) return -1;
    const [x0, z0, x1, z1] = box(pts), a = area(pts);
    return big.find(q => q.a > a && q.b[0] < x1 + 1 && q.b[2] > x0 - 1 && q.b[1] < z1 + 1 && q.b[3] > z0 - 1 && leans(pts, q.p))?.i ?? -1;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chunks } = JSON.parse(read('public/chunks/manifest.json')), shops = JSON.parse(read('data/real-shops.json')), table = {}, count = {};
  for (const [key, c] of Object.entries(chunks)) {
    if (!c.file) continue;
    const raw = read('public/chunks/' + c.file), { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), own = new Set(), row = [];
    let s = -1, last = -1;
    for (const d of shops[key] || []) if (d >= 0) own.add(s += d);
    annexes(buildings, own).forEach((q, i) => { if (q >= 0) { const { k } = buildings[q]; row.push(i - last, q - i); last = i; count[k] = (count[k] || 0) + 1; } });
    if (row.length) table[key] = row;
  }
  const text = '{\n' + Object.entries(table).map(([k, r]) => JSON.stringify(k) + ':' + JSON.stringify(r)).join(',\n') + '\n}\n';
  if (process.argv.includes('--check')) {
    if (read('data/annexes.json').toString() !== text) { console.error('Run node scripts/bake-annexes.mjs, then node scripts/gen-worker-tables.mjs'); process.exit(1); }
  } else fs.writeFileSync(OUT, text);
  console.log(`[annexes] ${count[4]} lots belong to a school, ${count[5]} to a church, ${count[7]} to a public office`);
}
