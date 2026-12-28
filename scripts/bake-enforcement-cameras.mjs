#!/usr/bin/env node
// Real enforcement cameras: data/enforcement-cameras/cameras.json.gz on the roads of the game -> public/data/enforcement/<gx>_<gz>.bin
// (format: public/traffic-ext/enforcement/codec.js), index.json, and data/enforcement-cameras/meta.json (source, terms, counts).
// 'enforcement/index.json' lists the tiles there are and those of a province that has registered few cameras.
// The rule for the road is in scripts/enforcement/snap.mjs. A change of public/korea/r_*.bin or public/chunks needs this again.
// Use: node scripts/bake-enforcement-cameras.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from './enforcement/build.mjs';
import { META, OUT, ROOT, SNAPSHOT } from './enforcement/source.mjs';
import { SIDO, sidoOfUnit } from './lib/power-plants-province.mjs';

const { rows, fields, ...about } = JSON.parse(zlib.gunzipSync(fs.readFileSync(SNAPSHOT)));
const people = SIDO.map(() => 0);
for (const u of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/gov/korea-gov.json'), 'utf8')).units) if (u.pop > 0) people[sidoOfUnit(u)] += u.pop;
const { files, sites, partial, thin, provinces } = build(rows, people);
const sum = k => Object.values(provinces).reduce((n, p) => n + p[k], 0);
files.set('index.json', Buffer.from(JSON.stringify({ source: about.source, license: about.license, fetched: about.fetched, partial: thin, tiles: [...files.keys()].map(f => f.slice(0, -4)) }) + '\n'));
const meta = JSON.stringify({
  ...about, cameras: rows.length, onRoad: sum('onRoad'), noRoad: rows.length - sum('onRoad'), sites: sites.length,
  partial, inferred: 'which way a camera looks is not in the data, so it reads both directions; a signal camera with a posted limit reads speed too', provinces,
}, null, 1) + '\n';

if (process.argv.includes('--check')) {
  const have = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
  const wrong = [...files].filter(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(Buffer.from(b))).map(([f]) => f).concat(have.filter(f => !files.has(f)));
  if (!fs.existsSync(META) || fs.readFileSync(META, 'utf8') !== meta) wrong.push('meta.json');
  console.log(`[bake-enforcement-cameras] --check: ${wrong.length ? 'MISMATCH ' + wrong.slice(0, 8).join(', ') : 'same'}`);
  process.exit(wrong.length ? 1 : 0);
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of files) fs.writeFileSync(path.join(OUT, f), b);
fs.writeFileSync(META, meta);
console.log(`[bake-enforcement-cameras] ${rows.length} cameras, ${sum('onRoad')} on a road, ${sites.length} sites, ${files.size - 1} tiles, incomplete: ${partial.join(', ') || 'none'}`);
