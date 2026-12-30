#!/usr/bin/env node
/**
 * fit-reserve-training.mjs, takes the city's guesses off the four halls of the reserve forces training site, which bring their own fronts
 *   (public/visit/reserve/grounds): shop fronts and signs, ready-made window fronts, one glass canopy and one awning. The outlines stay.
 *   Idempotent. Usage: node scripts/fit-reserve-training.mjs [--write]   (without it: fails when something is left to do)
 */
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { setUse, bareWalls } from './lib/slab-site.mjs';
import { HALLS } from '../public/visit/reserve/grounds/plan.js';

const TILE = '18_25', raw = fs.readFileSync(`public/chunks/c_${TILE}.bin`), { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const lots = HALLS.map(h => {
  const i = buildings.findIndex(b => b.pts.length === h.pts.length && h.pts.every((v, k) => Math.abs(b.pts[k] - v) < .1));
  if (i < 0) throw Error(`${h.id}: outline not in tile ${TILE}`); return i;
});
setUse(TILE, lots, 4); bareWalls(TILE, lots);
const names = JSON.parse(fs.readFileSync('public/chunks/bake-meta.json', 'utf8')).names;
for (const [name, x, z] of [['building-glass-canopy', 9198.6, 12748.3], ['commercial-awning', 9218, 12722.5]]) for (const f of ['bake.json', 'bake_9_12.json']) {
  const file = 'public/chunks/' + f, text = fs.readFileSync(file, 'utf8'), row = JSON.parse(text).find(([i, u, , v]) => names[i] === name && u === x && v === z);
  if (!row) continue;
  if (!process.argv.includes('--write')) throw Error(`${name} left in ${f}`);
  const key = JSON.stringify(row), next = text.replace(key + ',', '').replace(',' + key, '');
  if (next.length !== text.length - key.length - 1) throw Error('unexpected format of ' + f);
  fs.writeFileSync(file, next);
}
console.log(`[fit-reserve-training] lots ${lots} of ${TILE}`);
