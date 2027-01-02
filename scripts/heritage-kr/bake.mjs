#!/usr/bin/env node
// Heritage sites of the whole country and protected old trees outside Seoul, from the public registers in data/heritage to tiles the game reads when near.
//   data/heritage/khs-sites.csv        register of the Korea Heritage Service (open API of www.khs.go.kr, December 2026): class, name, place
//   data/heritage/khs-sites-seoul.csv  the same register for Seoul (January 2027)
//   data/heritage/protected-trees.csv  protected trees of the Korea Forest Service (end of 2025) with the positions of the national standard data
// Run: node scripts/heritage-kr/bake.mjs   (writes public/data/heritage-kr/)
import fs from 'node:fs';
import path from 'node:path';
import { readCsv } from './csv.mjs';
import { modelled } from './ground.mjs';
import { CLASSES, monuments } from './monuments.mjs';
import { FORMS, oldTrees } from './trees.mjs';
import { writeTiles, TILE } from './tiles.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/data/heritage-kr');
const source = f => readCsv(path.join(ROOT, 'data/heritage', f));

const models = modelled(), sites = monuments([...source('khs-sites.csv'), ...source('khs-sites-seoul.csv')], models);
const natural = sites.rows.filter(r => r.kind === 'tree'), stones = sites.rows.filter(r => r.kind !== 'tree');
const trees = oldTrees(source('protected-trees.csv'), natural, models);

const kinds = [...new Set(stones.map(r => r.kind))].sort();
const s = writeTiles(OUT, 's', stones, (r, x, z) => [kinds.indexOf(r.kind), x, z, r.name, r.rank, ...(r.n ? [r.n] : [])]);
const t = writeTiles(OUT, 't', trees.rows, (r, x, z) => [r.form, x, z, r.height, r.girth, r.age, r.count, r.species, r.label, r.rank]);
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, tile: TILE, kinds, classes: CLASSES, forms: FORMS, typical: trees.typical, s: s.keys, t: t.keys }) + '\n');

const count = {}; for (const r of stones) count[r.kind] = (count[r.kind] || 0) + 1;
console.log(`heritage: ${stones.length} sites in ${s.keys.length} tiles, ${(s.bytes / 1024).toFixed(0)} KB, largest ${(s.largest / 1024).toFixed(1)} KB`, sites.left);
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
console.log(`old trees: ${trees.rows.length} in ${t.keys.length} tiles, ${(t.bytes / 1024).toFixed(0)} KB, largest ${(t.largest / 1024).toFixed(1)} KB`, trees.left);
