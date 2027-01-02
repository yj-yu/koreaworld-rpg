#!/usr/bin/env node
// Direction signs before large junctions outside Seoul: public/data/guide-boards/{gx}_{gz}.json (16 km tiles) and index.json.
// In: the regional road packs public/korea/r_*.bin (junctions, routes and where a sign may stand), the building packs m_*.bin,
//     public/data/kr-dong-points.json and gov/korea-gov.json (places), public/data/road-signs/ (boards that are there already),
//     raw/osm/road-signs/box-*.json (scripts/fetch-osm-road-signs.mjs; OpenStreetMap contributors, ODbL-1.0): route numbers and
//     destination tags.
// Real: names, route numbers, and that the named place is reached by the road the arrow shows. Estimated: which of the places a
// sign names, unless a destination tag says so, and where it stands. No survey of sign masts outside Seoul is in the repository.
// Use: node scripts/bake-guide-boards.mjs [--check] [--report]
import fs from 'node:fs';
import path from 'node:path';
import { BOXES } from './fetch-osm-road-signs.mjs';
import { parseOsm } from './lib/road-signs/osm-parse.mjs';
import { gameRoads } from './lib/road-signs/game-roads.mjs';
import { provinceOf } from './lib/road-signs/report.mjs';
import { buildNetwork, readRoads } from './lib/guide-boards/network.mjs';
import { readPlaces } from './lib/guide-boards/places.mjs';
import { osmIndex, routeOf } from './lib/guide-boards/osm.mjs';
import { makeSigns } from './lib/guide-boards/signs.mjs';
import { decodeTile, tileOf, TILE } from '../public/props-ext/road-signs/codec.js';
import { encodeGuides, guideError } from '../public/props-ext/road-signs/guide-codec.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/road-signs'), OUT = path.join(ROOT, 'public/data/guide-boards'), SIGNS = path.join(ROOT, 'public/data/road-signs');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), num = f => +f.match(/\d+/)[0];
const files = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter(f => /^box-\d+\.json$/.test(f)).sort((a, b) => num(a) - num(b)) : [];
if (!files.length) { console.log('[guide-boards] no raw/osm/road-signs, run scripts/fetch-osm-road-signs.mjs first (skipped)'); process.exit(0); }
const { origin: O } = read(path.join(ROOT, 'public/chunks/manifest.json')), boxes = files.map(f => read(path.join(RAW, f)));
const { roads } = parseOsm(boxes);
for (const r of roads) r.xz = r.pts.map(([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz]);
const boards = read(path.join(SIGNS, 'index.json')).tiles.flatMap(id => decodeTile(id, read(path.join(SIGNS, id + '.json'))).boards);

const find = osmIndex(roads), net = buildNetwork(readRoads(ROOT));
const { signs, stats } = makeSigns({ net, find, numbered: routeOf(find), places: readPlaces(ROOT, O), near: gameRoads(ROOT).near, boards });

const tiles = new Map(), out = new Map();
for (const s of signs) { const id = tileOf(s.x, s.z); if (!tiles.has(id)) tiles.set(id, []); tiles.get(id).push(s); }
const ids = [...tiles.keys()].sort((a, b) => { const [p, q] = a.split('_'), [r, s] = b.split('_'); return p - r || q - s; });
for (const id of ids) {
  const t = encodeGuides(id, tiles.get(id)), bad = guideError(t);
  if (bad) throw Error(`tile ${id}: ${bad}`);
  out.set(id + '.json', JSON.stringify(t) + '\n');
}
out.set('index.json', JSON.stringify({
  size: TILE, source: 'OpenStreetMap contributors, Overpass API; Wikidata; roads of the game', license: 'ODbL-1.0', fetched: boxes.map(b => String(b.osm || b.fetched).slice(0, 10)).sort().pop(),
  estimated: 'position, form of the sign, choice of names (bit 1, 2, 4 of the last column: names from a destination tag)',
  // boxes of scripts/fetch-osm-road-signs.mjs that gave no answer: signs there have no route numbers and no signed names
  missing: BOXES.filter((_, i) => !files.includes(`box-${i}.json`)), tiles: ids,
}) + '\n');
const sizes = [...out.values()].map(s => Buffer.byteLength(s));
console.log(JSON.stringify({ ...stats, tiles: ids.length, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes) }));
if (process.argv.includes('--report')) { const of = provinceOf(ROOT, O), n = {}; for (const s of signs) { const p = of(s.x, s.z); n[p] = (n[p] || 0) + 1; } console.log(JSON.stringify(n)); }

if (process.argv.includes('--check')) {
  const old = fs.existsSync(OUT) ? fs.readdirSync(OUT) : [];
  const bad = [...out].filter(([f, s]) => !old.includes(f) || fs.readFileSync(path.join(OUT, f), 'utf8') !== s).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('[guide-boards] out of date: ' + bad.slice(0, 5)); process.exit(1); }
  console.log('[guide-boards] up to date');
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (!out.has(f)) fs.rmSync(path.join(OUT, f));
  for (const [f, s] of out) fs.writeFileSync(path.join(OUT, f), s);
}
