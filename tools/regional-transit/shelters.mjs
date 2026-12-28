// See scripts/build-korea-bus-stops.mjs for the projection and kerb normal.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../public/', import.meta.url));
const xy = stop => [(stop.lon - 126.978) * 88237.38064104556, (37.5665 - stop.lat) * 110950];
const label = s => s.normalize('NFC').replace(/\s+/gu, '');
const json = file => JSON.parse(readFileSync(file, 'utf8'));

export function indexShelters(rows) {
  const byName = new Map();
  for (const [x, z, tx, tz, name] of rows) {
    const key = label(name);
    if (!key || Math.abs(Math.hypot(tx, tz) - 1000) > 2) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push([x / 10, z / 10, tx / 1000, tz / 1000]);
  }
  return byName;
}

export function findShelter(stop, byName, headings = []) {
  const [x, z] = xy(stop);
  const candidates = [];
  for (const [sx, sz, tx, tz] of byName.get(label(stop.name)) || []) {
    const dx = x - sx, dz = z - sz;
    const distance = Math.hypot(dx, dz);
    if (distance > 12) continue;
    // A point displaced several metres inward from the shelter might be
    // on the carriageway or on the opposite pavement. Never cross the road.
    const normal = -tz * dx + tx * dz;
    if (normal < -3 || normal > 7) continue;
    candidates.push({ distance, sx, sz, tx, tz });
  }
  candidates.sort((a, b) => a.distance - b.distance);
  if (!candidates.length) return;
  const { distance, sx, sz, tx, tz } = candidates[0];
  if (candidates[1] && candidates[1].distance - distance < 5) return;
  // Travel is on the right. In game coordinates south is positive z,
  // so the kerb normal (-tz, tx) is to the right of the travel direction.
  if (!headings.length || headings.some(([ux, uz]) => tx * ux + tz * uz < 0.35)) return;
  return [sx, sz];
}

export function matchPacks(packs, byName) {
  const stops = new Map(), headings = new Map();
  for (const pack of packs) {
    for (const stop of pack.stops) stops.set(stop.id, stop);
    for (const route of pack.routes) {
      const points = route.stops.map(i => xy(pack.stops[i]));
      for (const [i, index] of route.stops.entries()) {
        const id = pack.stops[index].id;
        const [x, z] = points[i - 1] || points[i];
        const [x2, z2] = points[i + 1] || points[i];
        const d = Math.hypot(x2 - x, z2 - z);
        if (d < 40 || d > 2500) continue;
        if (!headings.has(id)) headings.set(id, []);
        headings.get(id).push([(x2 - x) / d, (z2 - z) / d]);
      }
    }
  }
  const assigned = new Map(), used = new Map();
  for (const stop of stops.values()) {
    const match = findShelter(stop, byName, headings.get(stop.id));
    if (!match) continue;
    assigned.set(stop.id, match);
    const key = match.join(',');
    used.set(key, (used.get(key) || 0) + 1);
  }
  const matched = new Set();
  for (const pack of packs) {
    for (const stop of pack.stops) {
      delete stop.shelter;
      const match = assigned.get(stop.id);
      if (match && used.get(match.join(',')) === 1) {
        stop.shelter = match;
        matched.add(stop.id);
      }
    }
  }
  return { matched: matched.size, stops: stops.size };
}

function main() {
  const base = resolve(root, 'data/regional-transit');
  const { regions } = json(resolve(base, 'index.json'));
  const paths = regions.map(({ id }) => resolve(base, id + '.json'));
  const packs = paths.map(json);
  const { k } = json(resolve(root, 'data/korea-bus-stops.json'));
  const rows = [];
  for (let i = 0; i < k.length; i += 2) {
    const tile = json(resolve(root, 'korea', `bs_${k[i]}_${k[i + 1]}.json`));
    rows.push(...tile);
  }
  console.log(matchPacks(packs, indexShelters(rows)));
  for (const [i, file] of paths.entries()) {
    const data = JSON.stringify(packs[i]) + '\n';
    if (data === readFileSync(file, 'utf8')) continue;
    if (process.argv.includes('--check')) throw new Error('Stale shelter matches in ' + packs[i].id);
    writeFileSync(file, data);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
