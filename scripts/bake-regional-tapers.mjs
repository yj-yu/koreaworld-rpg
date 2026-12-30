#!/usr/bin/env node
// data/roads/regional-tapers.json stores the original geometry from public/korea/r_*.bin.
// Road geometry © OpenStreetMap contributors, ODbL-1.0 (see LICENSE-DATA.md).
// Run after the regional road and coastal repairs, before baking speed limits.
// node scripts/bake-regional-tapers.mjs --write  (default is read-only)
// node scripts/bake-regional-tapers.mjs --check --audit
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readPacks, savePacks } from './lib/regional-packs.mjs';
import { planTapers } from './lib/regional-tapers.mjs';

const root = new URL('../',import.meta.url);
const folder = fileURLToPath(new URL('public/korea/',root));
const records = JSON.parse(readFileSync(new URL('data/roads/regional-tapers.json',root)));
const write = process.argv.includes('--write');
if (write && process.argv.includes('--check')) throw Error('Choose --write or --check');
const { count, pending, groups } = planTapers(root,records);
if (!write && pending) throw Error(pending+' unjoined tapers. Run with --write');
if (write || process.argv.includes('--audit')) {
  const { auditTapers } = await import('./lib/regional-taper-audit.mjs');
  console.log(auditTapers(folder,groups));
}
let changed = 0;
if (write && pending) {
  // Validate every affected neighbourhood before touching any tile.
  for (const name of Object.keys(records)) {
    const index = name.split(',').map(Number);
    const tiles = readPacks(folder,index);
    for (const [key,tile] of tiles) {
      if (groups.has(key)) tile.roads = groups.get(key).after;
    }
    changed += savePacks(folder,folder,index,tiles,true).changed;
  }
}
console.log({ transitions:count, cells:groups.size, pending, changed });
