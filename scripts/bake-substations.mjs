#!/usr/bin/env node
// Substations of South Korea outside Seoul -> public/data/country/substations.json, one record per line, read by public/countryside/substation/plan.js decode()
// In: data/energy/substations-osm.json (scripts/reduce-substations.mjs), bus stops named after a substation (data/bus/official/stops.tsv.gz), power stations
//   (data/energy/power-plants-wri.csv), and the game's own pylons, roads, railways, buildings and land cover.
//   scripts/substations/evidence.mjs which places count   ground.mjs free ground   lines.mjs pylons and gantries   fit.mjs size, direction, position
// Usage: node scripts/bake-substations.mjs [--check] [--list]
import fs from 'node:fs';
import zlib from 'node:zlib';
import { xz } from './lib/korea-cells.mjs';
import { parseCsv } from './lib/power-plants-csv.mjs';
import { findSites } from './substations/evidence.mjs';
import { fit } from './substations/fit.mjs';
import { loadGrid } from './substations/lines.mjs';
import { STEP } from '../public/props-ext/power-tiles.js';

const OUT = 'public/data/country/substations.json', check = process.argv.includes('--check');
const HOME = 13000 + 1800; // the countryside modules start 13 km from Seoul City Hall
const osm = JSON.parse(fs.readFileSync('data/energy/substations-osm.json', 'utf8'));
const place = ([lon, lat, kv]) => { const [x, z] = xz(lon, lat); return { x, z, kv }; };
const stops = zlib.gunzipSync(fs.readFileSync('data/bus/official/stops.tsv.gz')).toString('utf8').split('\n').filter(l => l.includes('변전소')).map(l => { const [, name, lat, lon] = l.split('\t'), [x, z] = xz(+lon, +lat); return { x, z, name }; });
const [cols, ...plantRows] = parseCsv(fs.readFileSync('data/energy/power-plants-wri.csv', 'utf8')), col = n => cols.indexOf(n);
const plants = plantRows.filter(p => !['Solar', 'Wind'].includes(p[col('primary_fuel')])).map(p => { const [x, z] = xz(+p[col('longitude')], +p[col('latitude')]); return { x, z }; });
const { sites, left } = findSites({ mapped: osm.mapped.map(place), ends: osm.ends.map(place), plants, stops });
const grid = loadGrid(), out = [], why = {}, lines = { all: 0, met: 0 }, kinds = {};
for (const site of sites) {
  if (Math.hypot(site.x, site.z) < HOME) { why.home = (why.home || 0) + 1; continue; }
  const { s, why: no } = fit(site, grid);
  const apart = s && !out.some(o => Math.hypot(o.x - s.x, o.z - s.z) < (Math.hypot(o.w, o.d) + Math.hypot(s.w, s.d)) / 2 + 5);
  if (!apart) { const k = `${no || 'beside another'} (${site.evidence})`; why[k] = (why[k] || 0) + 1; if (process.argv.includes('--list')) console.log('out', k, site.kv, Math.round(site.x), Math.round(site.z), site.name); continue; }
  out.push(s);
  lines.all += s.last;
  lines.met += s.lines.length;
  const k = `${s.kv} kV, type ${s.type}, evidence ${s.evidence}`;
  kinds[k] = (kinds[k] || 0) + 1;
}
const name = t => [Math.round(t.x / STEP), Math.round(t.z / STEP)];
const rows = out.map(s => [s.x, s.z, Math.round(s.yaw * 1000), s.kv, s.type, s.bays, s.sides, s.flip, s.evidence, s.name, s.lines.map(l => [l.side, l.bay, ...name(l.tower)]), s.gone.flatMap(name)]);
const head = { source: 'OpenStreetMap contributors (ODbL), collected by PyPSA-KR', note: 'Places are mapped or shown by the lines that end there. Size, direction and what stands inside are ESTIMATED. scripts/bake-substations.mjs' };
const text = `${JSON.stringify(head).slice(0, -1)},"sites":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
console.log(`[substations] ${out.length} of ${sites.length} places, ${lines.met} of ${lines.all} lines meet a gantry, ${text.length} bytes`);
console.log(JSON.stringify({ kinds, notPlaced: why, noEvidence: left, named: out.filter(s => s.name).map(s => s.name) }, null, 1));
if (check) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) { console.error('[STALE] node scripts/bake-substations.mjs'); process.exit(1); } } else fs.writeFileSync(OUT, text);
