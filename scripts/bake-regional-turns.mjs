#!/usr/bin/env node
// Turn restrictions outside Seoul: public/data/regional-turns/<gx>_<gz>.bin (16 km tiles, traffic-ext/turn-rules/codec.js),
// 'regional-turns/index.json' (the tiles there are) and the report data/roads/regional-turns-coverage.json.
// In: data/roads/osm-turns-kr.json.gz (OpenStreetMap restrictions, ODbL; scripts/fetch-osm-turns.mjs then parse-osm-turns.mjs),
//     public/korea/r_*.bin (the game's regional roads, read only).
// A rule is written only when the game's own street graph has the turn it forbids and forbidding it closes no road
// (traffic-ext/turn-rules/resolve.js, the same code the game runs on it).
// Use: node --max-old-space-size=6000 scripts/bake-regional-turns.mjs [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { encodeTurns, tileOf, TILE } from '../public/traffic-ext/turn-rules/codec.js';
import { resolveTurns } from '../public/traffic-ext/turn-rules/resolve.js';
import { decodeSnapshot } from './lib/regional-turns/snapshot.mjs';
import { ruleGraphs } from './lib/regional-turns/graphs.mjs';
import { createCoverage } from './lib/regional-turns/coverage.mjs';
import { validateTile, validateIndex, validateCoverage } from './lib/regional-turns/schema.mjs';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-turns/', root), REPORT = new URL('data/roads/regional-turns-coverage.json', root);
const { note, rules } = decodeSnapshot(readFileSync(new URL('data/roads/osm-turns-kr.json.gz', root)));
const cover = createCoverage(root), byTile = new Map();

for await (const [, list, graph] of ruleGraphs(rules)) {
  const { matched, closed } = resolveTurns(list, graph), hit = new Set(matched), shut = new Set(closed);
  list.forEach((r, i) => {
    const fate = !hit.has(i) ? 'unmatched' : shut.has(i) ? 'closed' : 'kept';
    cover.add(r, fate);
    if (fate !== 'kept') return;
    const id = tileOf(r.x, r.z), a = byTile.get(id);
    a ? a.push(r) : byTile.set(id, [r]);
  });
}

const out = new Map(), tiles = [...byTile.keys()].sort();
for (const id of tiles) { const b = encodeTurns(id, byTile.get(id)); validateTile(id, b); out.set(id + '.bin', Buffer.from(b)); }
const index = { size: TILE, source: note.source, license: note.license, osmBase: note.osmBase, tiles };
out.set('index.json', Buffer.from(JSON.stringify(index) + '\n'));
validateIndex(index, [...out.keys()]);
const sizes = [...out.values()].map(b => b.length);
const report = { ...note, tiles: tiles.length, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes), ...cover.report() };
validateCoverage(report);
const reportText = JSON.stringify(report, null, 1) + '\n';
console.log(reportText);

if (process.argv.includes('--check')) {
  const old = existsSync(OUT) ? readdirSync(OUT) : [];
  const bad = [...out].filter(([f, b]) => !old.includes(f) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (!existsSync(REPORT) || readFileSync(REPORT, 'utf8') !== reportText) bad.push('regional-turns-coverage.json');
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT));
  for (const [f, b] of out) writeFileSync(new URL(f, OUT), b);
  writeFileSync(REPORT, reportText);
}
