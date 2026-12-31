// node scripts/regional-access/journeys.mjs [--check]
// Reuse the published mail packs. Only the additional points required
// by the district outings and regional journeys are shipped here.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { sourceRoutes } from '../regional-pass/atlas-build.mjs';
import { provinces, unpack } from '../../public/journey/regional-pass/outings-data.js';
import { assemble, maxBytes, publish, root, serialize } from './build.mjs';
import { shortlist, tuple, order } from './points.mjs';

const base = join(root, 'public/journey/regional-pass');
export const folder = join(base, 'access/journeys');

export function journeys() {
  return [...sourceRoutes(), ...provinces.flatMap(({id}) => {
    const rows = JSON.parse(readFileSync(join(base, 'outings', id + '.json'), 'utf8'));
    return unpack(id, rows).routes;
  })];
}

export function buildJourneys({lookup, byDistrict, packs} = assemble()) {
  const existing = new Set();
  for (const text of packs.values()) {
    for (const row of JSON.parse(text).rows) existing.add(JSON.stringify(row));
  }
  const added = new Map(), routes = Object.create(null);
  for (const {id, stops} of journeys()) {
    if (routes[id]) throw Error('Repeated route ' + id);
    routes[id] = stops.map(([, , lat, lon]) => {
      const district = lookup({lat, lon})?.id;
      const hits = shortlist({district, lat, lon}, byDistrict.get(district) || []);
      if (!hits.length) return null;
      if (!packs.has(district)) throw Error('Unknown area ' + district);
      if (!added.has(district)) added.set(district, new Set());
      for (const p of hits) if (!existing.has(JSON.stringify(tuple(p)))) added.get(district).add(p);
      return district;
    });
  }

  // Keep each district together, without publishing hundreds of small files.
  const files = new Map(), parts = Object.create(null);
  let rows = [];
  function flush() {
    const data = serialize(rows.sort(order));
    if (gzipSync(data).length > maxBytes) throw Error('Oversized journey pack');
    files.set(String(files.size), data);
    rows = [];
  }
  for (const district of [...added.keys()].sort()) {
    const extra = added.get(district);
    if (!extra.size) continue;
    if (rows.length && rows.length + extra.size > 235) flush();
    parts[district] = files.size;
    rows.push(...extra);
  }
  if (rows.length) flush();
  // Match the service worker's six-character content keys without adding to the startup table.
  const keys = [...files.values()].map(data => createHash('sha256').update(data).digest('base64url').slice(0, 6)).join('');
  const index = JSON.stringify({version:1, parts, routes, keys}) + '\n';
  if (gzipSync(index).length > maxBytes) throw Error('Oversized journey index');
  files.set('index', index);
  return files;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const files = buildJourneys();
  publish(files, folder, process.argv.includes('--check'));
  console.log('Regional access supplements', files.size - 1, 'packs');
}
