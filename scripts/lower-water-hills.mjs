#!/usr/bin/env node
/**
 * lower-water-hills.mjs, ponds back down to their banks (heights only, runtime JS 0 B).
 *
 * The elevation source raises some ponds, fountains and dark roofs that the land cover reads as water
 * up to 16 m above the dry ground around them: a blue pyramid in the middle of a street. Water runs down,
 * so a small body of water that stands more than 2 m over its own banks goes 30 cm under them.
 * Bank heights stay. The level of these ponds is an estimate.
 *
 * Usage: node scripts/lower-water-hills.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, encodeTerrainTile } from '../src/chunk-format.js';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const WATER = 3, OVER = 2, UNDER = .3, SMALL = 60; // metres, metres, nodes of 10 m
const { terrain } = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8'));
const load = (file, decode) => { const b = fs.readFileSync(file); return { file, t: decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }; };
const tiles = terrain.tiles.map(k => { const [x, z] = k.split(','); return load(path.join(PUB, terrain.template.replace('{tx}', x).replace('{tz}', z)), decodeTerrainTile); });

const nodes = new Map(), id = (x, z) => x + ',' + z;
for (const { t } of tiles) for (let k = 0; k < t.n * t.n; k++) nodes.set(id(t.x0 + k % t.n * t.cell, t.z0 + Math.floor(k / t.n) * t.cell), [t.heights[k], t.cover[k]]);

const seen = new Set(), lower = new Map();
let bodies = 0;
for (const [start, [, cover]] of nodes) {
  if (cover !== WATER || seen.has(start)) continue;
  const stack = [start], body = [], bank = new Map();
  seen.add(start);
  while (stack.length) {
    const at = stack.pop(), [x, z] = at.split(',').map(Number);
    body.push(at);
    for (const u of [-10, 0, 10]) for (const v of [-10, 0, 10]) {
      const next = id(x + u, z + v), n = nodes.get(next);
      if (!n) continue;
      if (n[1] !== WATER) bank.set(next, n[0]);
      else if (!seen.has(next)) { seen.add(next); stack.push(next); }
    }
  }
  if (body.length > SMALL || !bank.size) continue;
  const mid = a => a.sort((p, q) => p - q)[a.length >> 1], banks = [...bank.values()];
  // measured from the high side, so that a stream on a hillside is left alone
  banks.sort((p, q) => p - q);
  if (mid(body.map(k => nodes.get(k)[0])) - banks[Math.floor(banks.length * .9)] <= OVER) continue;
  bodies++;
  const level = Math.round((banks[banks.length >> 2] - UNDER) * 10) / 10; // the lower quarter: one stray low node does not dig a hole
  for (const k of body) if (nodes.get(k)[0] > level) lower.set(k, level);
}

let files = 0;
const apply = ({ file, t }, w, h, encode) => {
  const heights = t.heights.slice();
  let hit = false;
  for (let k = 0; k < w * h; k++) { const level = lower.get(id(t.x0 + k % w * t.cell, t.z0 + Math.floor(k / w) * t.cell)); if (level !== undefined) { heights[k] = level; hit = true; } }
  if (!hit) return;
  files++;
  if (!CHECK) fs.writeFileSync(file, Buffer.from(encode({ ...t, heights })));
};
for (const one of tiles) apply(one, one.t.n, one.t.n, encodeTerrainTile);
if (lower.size) { const o = load(path.join(PUB, terrain.overview), decodeTerrainOverview); apply(o, o.t.nx, o.t.nz, encodeTerrainOverview); }
console.log(`[lower-water-hills] ${bodies} ponds, ${lower.size} points, ${files} files` + (CHECK ? ' (check)' : ''));
if (CHECK && bodies) process.exit(1);
