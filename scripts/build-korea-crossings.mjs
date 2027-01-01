#!/usr/bin/env node
// Bake national OSM crossing nodes onto the existing regional road geometry.
// Output: public/korea/xw_{gx}_{gz}.bin, deflate-raw 16 km macro packs, indexed by korea-atlas.json.
// Input: raw/osm/<dated extract>/korea-crossings.jsonl.gz from extract-korea-crossings.py.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { restoreSurvey } from './lib/municipal-crossings/packs.mjs';
import { fileURLToPath } from 'node:url';
import { createKoreaTiles } from './lib/korea-tiles.mjs';
import { fitRegionalCrossings, encodeCrossingMacros } from './lib/korea-crossings.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.resolve(process.argv[2] || path.join(ROOT, 'raw/osm/2026-12-19/korea-crossings.jsonl.gz'));
if (!fs.existsSync(src)) { console.log(`[skip] ${path.relative(ROOT, src)} 없음 (scripts/extract-korea-crossings.py)`); process.exit(0); }
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8'));
const atlasPath = path.join(ROOT, 'public/data/korea-atlas.json'), atlas = JSON.parse(fs.readFileSync(atlasPath, 'utf8'));
const tileSet = new Set(); for (let i = 0; i < atlas.rTiles.length; i += 2) tileSet.add(`${atlas.rTiles[i]}_${atlas.rTiles[i + 1]}`);
const seoul = new Set(Object.keys(manifest.chunks || {}).map(k => k.split(',').map(Number).join(',')));
const tiles = createKoreaTiles(ROOT), rows = zlib.gunzipSync(fs.readFileSync(src)).toString('utf8').split('\n').filter(Boolean).map(s => JSON.parse(s));
const fit = fitRegionalCrossings(rows, {
  toXZ: tiles.xz,
  segsNear: (x, z, r) => { tiles.roadsAround(x, z); return tiles.segsNear(x, z, r); },
  excluded: (tx, tz) => seoul.has(`${tx},${tz}`),
});
const files = encodeCrossingMacros(fit.rows);
restoreSurvey(files);
const outDir = path.join(ROOT, 'public/korea'); fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(outDir).filter(f => /^xw_-?\d+_-?\d+\.bin$/.test(f))) if (!files.has(name)) fs.unlinkSync(path.join(outDir, name));
for (const [name, bytes] of files) {
  const key = name.slice(3, -4);
  if (!tileSet.has(key)) throw new Error(`Crossings reference absent road tile ${key}`);
  const dest = path.join(outDir, name), part = `${dest}.part`;
  fs.writeFileSync(part, bytes); fs.renameSync(part, dest);
}
atlas.xwTiles = [...files.keys()].flatMap(name => name.slice(3, -4).split('_').map(Number));
fs.writeFileSync(atlasPath, JSON.stringify(atlas));
const bytes = [...files.values()].reduce((n, b) => n + b.length, 0);
console.log(JSON.stringify({ source: path.relative(ROOT, src), ...fit.counts, macroTiles: files.size, compressedBytes: bytes }, null, 2));
