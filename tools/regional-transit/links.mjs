// Offline only. Count distinct directed platform pairs once, regardless of
// how many routes share each platform or how often a loop revisits it.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createWalkIndex, platformX, platformZ } from '../../public/app-ext/regional-transit/planner-walk.js';
import { keyForArea, samePlatform } from '../../public/phone/transit/identity.js';
import { nationalStops } from '../../scripts/bus/lib.mjs';

const BOARD = 1, EXIT = 2;

function calls(pack) {
  const flags = new Uint8Array(pack.stops.length);
  for (const route of pack.routes) {
    if (route.departures?.length === 0) continue;
    const sequence = route.stops;
    for (let i = 0; i < sequence.length; i++) {
      const stop = sequence[i];
      if (!Number.isInteger(stop) || !pack.stops[stop]) throw Error('Unknown platform in ' + pack.id);
      if (i > 0) flags[stop] |= EXIT;
      if (i + 1 < sequence.length) flags[stop] |= BOARD;
    }
  }
  return flags;
}

// Only the compiler reads the national registry. Require exactly one
// authoritative row for each platform shared between municipal feeds.
// A changed name, position or extra bay is never resolved by proximity.
export function verifySharedStops(shared, records = nationalStops()) {
  const found = new Set();
  for (const row of records) {
    const stops = shared.get(row.id);
    if (!stops) continue;
    if (found.has(row.id)) throw Error('Ambiguous national stop ' + row.id);
    found.add(row.id);
    for (const stop of stops) {
      if (row.name !== stop.name || row.lat !== stop.lat || row.lon !== stop.lon) {
        throw Error('Conflicting national stop ' + row.id);
      }
    }
  }
  for (const code of shared.keys()) {
    if (!found.has(code)) throw Error('Unknown national stop ' + code);
  }
}

function platforms(packs) {
  const osm = new Map();
  const profiles = new Map(), shared = new Map();
  const flat = [];
  for (const pack of packs) {
    const flags = calls(pack);
    const platformKey = keyForArea(pack.id);
    const ids = new Set();
    for (const [i, stop] of pack.stops.entries()) {
      const { id, name, lat, lon } = stop;
      if (id == null || ids.has(id) || !Number.isFinite(lat) || !Number.isFinite(lon)) {
        throw Error('Invalid or duplicate platform in ' + pack.id);
      }
      ids.add(id);
      const code = platformKey(stop);
      let node = null;
      if (code && pack.id.startsWith('osm-')) {
        const prev = osm.get(code);
        if (prev && (prev.name !== name || prev.lat !== lat || prev.lon !== lon)) {
          throw Error('Conflicting OSM node ' + code);
        }
        osm.set(code, stop);
      }
      if (code) {
        // A code can occur with different labels or shelter positions.
        // Intern only equal profiles, even when three or more areas meet.
        if (!profiles.has(code)) profiles.set(code, []);
        const group = profiles.get(code);
        node = group.find(candidate => samePlatform(candidate, stop));
        if (!node) {
          group.push(stop);
          node = stop;
        } else if (pack.id.startsWith('kr-')) {
          if (!shared.has(code)) shared.set(code, new Set());
          shared.get(code).add(node);
        }
      }
      if (flags[i]) flat.push({ area: pack.id, x: platformX(stop), z: platformZ(stop), node, flags: flags[i] });
    }
  }
  if (shared.size) verifySharedStops(shared);
  return flat;
}

// A -> B requires alighting from a service in A and a later call after
// boarding in B. This is a spatial candidate, not a timetable guarantee.
export function findLinks(packs) {
  const outbound = new Map(packs.map(p => [p.id, new Map()]));
  if (outbound.size !== packs.length) throw Error('Duplicate area');
  const dates = new Map(packs.map(p => [p.id, p.serviceDate]));
  const flat = platforms(packs);
  const walk = createWalkIndex(flat);
  for (const [index, from] of flat.entries()) {
    if (!(from.flags & EXIT)) continue;
    const destinations = outbound.get(from.area);
    walk(index, j => {
      const to = flat[j];
      if (to.area === from.area || !(to.flags & BOARD)) return;
      const a = dates.get(from.area), b = dates.get(to.area);
      if (a && b && a !== b) return;
      let link = destinations.get(to.area);
      if (!link) {
        link = { id: to.area, same: 0, walk: 0 };
        destinations.set(to.area, link);
      }
      if (from.node && from.node === to.node) link.same++;
      else link.walk++;
    });
  }
  const result = new Map();
  for (const [area, destinations] of outbound) {
    const links = [...destinations.values()];
    links.sort((a, b) => b.same - a.same || b.walk - a.walk || (a.id < b.id ? -1 : 1));
    result.set(area, links);
  }
  return result;
}

function main() {
  const base = new URL('../../public/data/regional-transit/', import.meta.url);
  const index = new URL('index.json', base);
  const input = readFileSync(index, 'utf8');
  const manifest = JSON.parse(input);
  const packs = manifest.regions.map(({ id }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid service area');
    const pack = JSON.parse(readFileSync(new URL(id + '.json', base), 'utf8'));
    if (pack.id !== id) throw Error('Service area mismatch for ' + id);
    return pack;
  });
  const links = findLinks(packs);
  const slots = new Map(packs.map((p, i) => [p.id, i]));
  for (const area of manifest.regions) {
    delete area.links;
    area.transfers = links.get(area.id).flatMap(e => [slots.get(e.id), e.same, e.walk]);
  }
  const output = JSON.stringify(manifest) + '\n';
  if (Buffer.byteLength(output) > 65536 || gzipSync(output).length > 12288) {
    throw Error('Regional link index exceeds the mobile directory budget');
  }
  if (input.replaceAll('\r\n', '\n') !== output) {
    if (process.argv.includes('--check')) throw Error('Stale regional links. Run node tools/regional-transit/links.mjs');
    writeFileSync(index, output);
  }
  const all = [...links.values()].flat();
  const sum = key => all.reduce((total, link) => total + link[key], 0);
  console.log({
    servedAreas: manifest.regions.filter(a => a.transfers.length).length,
    directedLinks: all.length, same: sum('same'), walk: sum('walk'),
    indexBytes: Buffer.byteLength(output)
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
