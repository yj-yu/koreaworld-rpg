#!/usr/bin/env node
// Power plants of South Korea out of the Global Power Plant Database v1.3.0 (June 2021, World Resources Institute and partners, CC BY 4.0)
//   https://github.com/wri/global-power-plant-database at the commit in scripts/lib/power-plants-csv.mjs (the project is no longer updated).
// Downloads the world file to raw/power-plants/ (not in git), checks its SHA-256 and copies the header and the KOR lines,
// unchanged, to data/energy/power-plants-wri.csv. Next: node scripts/bake-power-plants.mjs
// Usage: node scripts/fetch-power-plants.mjs [--check]   (--check: the kept lines still equal the download, no network when it is on disk)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SOURCE, sourceUrl, extractCountry } from './lib/power-plants-csv.mjs';

const root = path.resolve(import.meta.dirname, '..'), RAW = path.join(root, 'raw/power-plants/global_power_plant_database.csv');
const OUT = path.join(root, 'data/energy/power-plants-wri.csv'), check = process.argv.includes('--check');
const sha = buf => createHash('sha256').update(buf).digest('hex');

let world = fs.existsSync(RAW) ? fs.readFileSync(RAW) : null;
if (world && sha(world) !== SOURCE.sha256) world = null; // a broken or older download: get it again
if (!world) {
  if (check) { console.log(`[power-plants] ${path.relative(root, RAW)} missing, nothing to compare (skipped)`); process.exit(0); }
  const res = await fetch(sourceUrl(), { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`${sourceUrl()} answered ${res.status}`);
  world = Buffer.from(await res.arrayBuffer());
  if (sha(world) !== SOURCE.sha256) throw new Error(`download has SHA-256 ${sha(world)}, expected ${SOURCE.sha256}`);
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, world);
}

const kept = extractCountry(world.toString('utf8'), 'KOR'), lines = kept.trimEnd().split('\n').length - 1;
if (check) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== kept) { console.error('[STALE] node scripts/fetch-power-plants.mjs'); process.exit(1); }
  console.log(`[OK] ${lines} KOR lines equal ${SOURCE.file} at ${SOURCE.commit.slice(0, 7)}`);
} else {
  fs.writeFileSync(OUT, kept);
  console.log(`${lines} KOR lines -> ${path.relative(root, OUT)} (${Buffer.byteLength(kept)} bytes)`);
}
