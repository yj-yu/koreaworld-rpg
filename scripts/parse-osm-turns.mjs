#!/usr/bin/env node
// Cached Overpass boxes (scripts/fetch-osm-turns.mjs, raw/osm/turns/) -> data/roads/osm-turns-kr.json.gz: the forbidden
// movements the bake reads. OpenStreetMap contributors, ODbL. Rules and what is left out: scripts/lib/regional-turns/parse.mjs.
// Junctions inside the Seoul map are left out: Seoul has its own (scripts/build-turn-bans.mjs).
// Next: node scripts/bake-regional-turns.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { seoulChunk, xz } from './lib/korea-cells.mjs';
import { BOXES, boxFile } from './lib/regional-turns/boxes.mjs';
import { readTurns } from './lib/regional-turns/parse.mjs';
import { encodeSnapshot } from './lib/regional-turns/snapshot.mjs';

const root = new URL('../', import.meta.url), raw = new URL('raw/osm/turns/', root), OUT = new URL('data/roads/osm-turns-kr.json.gz', root);
const missing = BOXES.map(boxFile).filter(f => !existsSync(new URL(f, raw)));
if (missing.length) { console.error('Not fetched yet: ' + missing.join(' ') + ' (node scripts/fetch-osm-turns.mjs)'); process.exit(1); }
const elements = [];
let osmBase = '';
for (const box of BOXES) {
  const j = JSON.parse(readFileSync(new URL(boxFile(box), raw), 'utf8')), at = j.osm3s?.timestamp_osm_base || '';
  if (!/ODbL/.test(j.osm3s?.copyright || '')) throw Error(boxFile(box) + ': no ODbL notice in the reply');
  if (at && (!osmBase || at < osmBase)) osmBase = at;
  for (const el of j.elements) elements.push(el);
}
const { rules, relations, used, skipped } = readTurns(elements, xz);
const outside = rules.filter(r => !seoulChunk(Math.floor(r.x / 500), Math.floor(r.z / 500)));
const note = { source: 'OpenStreetMap contributors, relations type=restriction, through the Overpass API', license: 'ODbL-1.0', osmBase, relations, used, skipped };
const bytes = encodeSnapshot(note, outside);
writeFileSync(OUT, bytes);
console.log(JSON.stringify(note, null, 1), `${rules.length} movements, ${outside.length} outside the Seoul map, ${bytes.length} bytes`);
