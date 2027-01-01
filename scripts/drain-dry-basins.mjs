#!/usr/bin/env node
/**
 * drain-dry-basins.mjs, turns mapped "water" that holds no water into ground in Seoul's terrain tiles (cover bytes only, runtime JS 0 B).
 *   The map source files dry storm basins, a sewage works outline and swimming pools (also indoor ones) under water, so the game
 *   drew them as lakes: an 80 m pond at the Sadang crossing, a 180 m lake where the Daechi basin park stands.
 *   Input: data/dry-water-seoul.json, the grid points and the ground each one gets (the file says how they were checked).
 *   Only points that are water now are changed, in every tile that holds them and in the 100 m overview (the far ground, also shown
 *   near the player until a tile has arrived). Heights stay. Idempotent.
 * Usage: node scripts/drain-dry-basins.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainOverview, decodeTerrainTile, encodeTerrainOverview, encodeTerrainTile } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check'), WATER = 3;
const { sites } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dry-water-seoul.json'), 'utf8'));
const { terrain } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const CELL = terrain.cell || 10, dry = new Map();
for (const { cover, runs } of sites) for (const [gz, gx, n] of runs) for (let i = 0; i < n; i++) dry.set(`${gx + i},${gz}`, cover);

const DIR = path.join(ROOT, 'public/chunks');
const read = f => { const b = fs.readFileSync(path.join(DIR, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
let points = 0, files = 0;
function drain(f, t, cols, encode) {
  let n = 0;
  for (let k = 0; k < t.cover.length; k++) {
    if (t.cover[k] !== WATER) continue;
    const to = dry.get(`${Math.round((t.x0 + k % cols * t.cell) / CELL)},${Math.round((t.z0 + Math.floor(k / cols) * t.cell) / CELL)}`);
    if (to !== undefined) { t.cover[k] = to; n++; }
  }
  if (!n) return;
  points += n; files++;
  if (!CHECK) fs.writeFileSync(path.join(DIR, f), Buffer.from(encode(t)));
}
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) { const t = decodeTerrainTile(read(f)); drain(f, t, t.n, encodeTerrainTile); }
const far = decodeTerrainOverview(read('terrain_overview.bin'));
drain('terrain_overview.bin', far, far.nx, encodeTerrainOverview);
console.log(`[drain-dry-basins] ${sites.length} sites, ${points} points of water ${CHECK ? 'still there' : 'turned into ground'} in ${files} files`);
if (CHECK && points) process.exit(1);
