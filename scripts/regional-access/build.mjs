// node scripts/regional-access/build.mjs [--check]
// Each stop contributes up to three points per category in its district,
// within 2 km straight-line distance. A river, island crossing or restricted
// site may still intervene. No claim of current access, free parking,
// operating hours, accessible facilities, an entrance or a navigable path.
// The district pack is a union for delivery stops only. It is not a complete
// nearby-search service for arbitrary player locations. The report below
// distinguishes stops served by each category from unique retained places.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { districts } from '../regional-relay/districts.mjs';
import { loadBoundaries } from '../regional-relay/geography.mjs';
import { accessSources, KINDS } from './sources.mjs';
import { collect, normalize, tuple } from './points.mjs';

export const root = resolve(import.meta.dirname, '../..');
export const output = 'public/journey/regional-pass/access/packs';
export const maxBytes = 8 * 1024;
const json = path => JSON.parse(readFileSync(join(root, path), 'utf8'));

export function readStops(region, lookup) {
  const routes = json('public/journey/regional-pass/relay/packs/' + region.id + '.json');
  if (region.count !== routes.length) throw Error('Stale relay directory: ' + region.id);
  const ids = new Set(region.districts.map(d => d.id));
  return routes.flatMap(route => route.stops.map(([name, , lat, lon]) => {
    if (!ids.has(route.district) || lookup({ lat, lon })?.id !== route.district) {
      throw Error('Wrong district for ' + name);
    }
    return { district: route.district, lat, lon };
  }));
}

export function serialize(points) {
  return JSON.stringify({ version: 1, rows: points.map(tuple) }) + '\n';
}

export function assemble() {
  const lookup = loadBoundaries(root, districts(json('data/gov/korea-sigungu-2025.json').rows));
  const sources = accessSources(root, lookup);
  const { byDistrict, stats } = normalize(sources, lookup);
  const reports = [];
  const packs = new Map();
  for (const region of REGIONS) {
    const stops = readStops(region, lookup);
    const { points, served, coverage } = collect(stops, byDistrict);
    const areas = new Map(region.districts.map(d => [d.id, []]));
    for (const p of points) areas.get(p.district).push(p);
    let bytes = 0, gzip = 0;
    for (const [id, local] of areas) {
      if (packs.has(id) || !local.length) throw Error('Missing or repeated access district: ' + id);
      const data = serialize(local);
      const compressed = gzipSync(data).length;
      if (compressed > maxBytes) throw Error('Access pack exceeds budget: ' + id + ' (' + compressed + ')');
      packs.set(id, data);
      bytes += Buffer.byteLength(data);
      gzip += compressed;
    }
    reports.push({
      region: region.id, stops: stops.length, served, ...coverage, districts: areas.size,
      rows: points.length, bytes, gzip,
    });
  }
  return { packs, reports, stats, byDistrict, lookup, credits: sources.map(s => s.credit) };
}

export function publish(packs, folder, check) {
  if (!check) mkdirSync(folder, { recursive: true });
  for (const [id, data] of packs) {
    const path = join(folder, id + '.json');
    if (check) {
      const saved = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
      if (data !== saved) throw Error('Stale access pack: ' + id);
    } else writeFileSync(path, data);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { values } = parseArgs({ options: {
    check: { type: 'boolean' },
    output: { type: 'string', default: root },
  } });
  const { packs, reports, stats, credits } = assemble();
  publish(packs, join(resolve(values.output), output), values.check);
  console.table(credits.map(({ kind, dates, url }) => ({ kind, dates: dates.join(' to '), url })));
  console.table(stats);
  console.table(reports);
  const totals = Object.fromEntries(['stops', 'served', ...KINDS, 'districts', 'rows'].map(k =>
    [k, reports.reduce((sum, row) => sum + row[k], 0)]));
  console.log(totals);
}
