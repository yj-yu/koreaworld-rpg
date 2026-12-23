#!/usr/bin/env node
// Takes the street prop gates and entrances off the walls of buildings that a Bukchon hanok replaces. The rule is in scripts/bake-props.mjs
// (onHanok) and holds for every later bake; this applies it to the rows already baked and leaves the rest of the city alone.
// Run after build.mjs when the list of houses changed. A house that goes back to its ordinary box gets its gate back from bake-street-props.mjs.
// Usage: node scripts/bukchon/clear-gates.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { FILES, ON_WALL, onHanok } from '../bake-props.mjs';

const DIR = path.resolve(import.meta.dirname, '../../public/chunks'), check = process.argv.includes('--check'), slots = new Set([...ON_WALL].map(n => FILES.indexOf(n)));
const files = ['bake.json', ...[-1, 0, 1].flatMap(x => [-3, -2, -1].map(z => `bake_${x}_${z}.json`))].filter(f => fs.existsSync(path.join(DIR, f)));
for (const f of files) {
  const p = path.join(DIR, f), rows = JSON.parse(fs.readFileSync(p, 'utf8')), kept = rows.filter(r => !slots.has(r[0]) || !onHanok(DIR, r[1], r[3])), n = rows.length - kept.length;
  if (!n) continue;
  console.log(`[bukchon gates] ${f}: ${n} ${check ? 'left on replaced walls' : 'removed'}`);
  if (check) process.exitCode = 1; else { fs.writeFileSync(p + '.tmp', JSON.stringify(kept)); fs.renameSync(p + '.tmp', p); }
}
