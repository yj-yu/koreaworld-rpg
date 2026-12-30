#!/usr/bin/env node
// Cached Overpass boxes (scripts/fetch-osm-maxspeed.mjs, raw/osm/maxspeed/) -> data/roads/osm-maxspeed-kr.bin.gz and its
// note data/roads/osm-maxspeed-kr.json: the posted limits the bake reads. OpenStreetMap contributors, ODbL.
// Kept: ways a car drives with a plain km/h limit a Korean sign carries (scripts/lib/regional-speed/parse.mjs).
// Left out: ways wholly inside the Seoul map, which has its own limits (scripts/build-speed-limits.mjs).
// Next: node scripts/bake-regional-speed.mjs
import { writeFileSync } from 'node:fs';
import { seoulChunk, xz } from './lib/korea-cells.mjs';
import { readWays } from './lib/regional-speed/parse.mjs';
import { encodeSnapshot, decodeSnapshot } from './lib/regional-speed/snapshot.mjs';

const root = new URL('../', import.meta.url);
const { ways, seen, boxes, missing, base } = readWays(new URL('raw/osm/maxspeed/', root), xz);
if (missing.length) { console.error('Not fetched yet: ' + missing.join(' ') + ' (node scripts/fetch-osm-maxspeed.mjs)'); process.exit(1); }
const inSeoul = new Map(), seoul = (x, z) => { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); if (!inSeoul.has(k)) inSeoul.set(k, seoulChunk(...k.split(',').map(Number))); return inSeoul.get(k); };
const outside = ways.filter(w => { for (let i = 0; i < w.pts.length; i += 2) if (!seoul(w.pts[i], w.pts[i + 1])) return true; return false; });
const bytes = encodeSnapshot(outside), kept = decodeSnapshot(bytes), byLimit = {};
for (const w of kept) byLimit[w.kmh] = (byLimit[w.kmh] || 0) + 1;
writeFileSync(new URL('data/roads/osm-maxspeed-kr.bin.gz', root), bytes);
writeFileSync(new URL('data/roads/osm-maxspeed-kr.json', root), JSON.stringify({
  source: 'OpenStreetMap contributors, ways with highway and maxspeed, through the Overpass API', license: 'ODbL-1.0',
  osmBase: base, boxes, waysRead: seen, waysWithLimit: ways.length, waysKept: kept.length, waysByLimit: byLimit,
}, null, 1) + '\n');
console.log(`[parse-osm-maxspeed] ${seen} ways read in ${boxes} boxes, ${ways.length} with a usable limit, ${kept.length} kept outside Seoul, ${bytes.length} bytes`);
