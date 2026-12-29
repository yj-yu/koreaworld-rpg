// See scripts/build-korea-bus-stops.mjs for the projection and kerb normal.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nationalStops } from '../../scripts/bus/lib.mjs';
import { placeStop } from '../../scripts/lib/bus-place.mjs';
import { xz } from '../../scripts/lib/korea-cells.mjs';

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

// Some road signs moved along the kerb to clear a junction, or outward
// across a wide shoulder. Never widen the proximity heuristic. Instead,
// reproduce the exact sign baked by scripts/build-korea-bus-stops.mjs.
export function registeredShelter(stop, byName, headings, registry, project = placeStop) {
  const code = stop.id.slice(stop.id.lastIndexOf('-') + 1);
  const record = registry.get(code);
  if (!record || record.lat !== stop.lat || record.lon !== stop.lon ||
      label(record.name) !== label(stop.name) || !headings?.length) return;
  const [x, z] = xz(record.lon, record.lat);
  const p = project(x, z);
  if (typeof p === 'string') return;
  const sx = Math.round(p.x * 10) / 10, sz = Math.round(p.z * 10) / 10;
  const tx = Math.round(p.tx * 1000) / 1000, tz = Math.round(p.tz * 1000) / 1000;
  if (Math.hypot(x - sx, z - sz) > 18 || headings.some(([a, b]) => tx * a + tz * b < 0.35)) return;
  const signs = byName.get(label(stop.name)) || [];
  const exact = signs.filter(([a, b, u, v]) => a === sx && b === sz && tx === u && tz === v);
  if (exact.length === 1) return [sx, sz];
}

// Keep the historical Jeju ceiling and the common city download budget.
// When space runs out, serve the most route variants first. Never drop a
// pre-existing shelter. Only run this during the offline bake.
function fitBoards(pack, additions) {
  if (!additions.length) return;
  const [raw, packed] = pack.id === 'kr-jeju-jeju' ? [582838, 124896] : [650000, 131072];
  const fits = () => {
    const bytes = Buffer.from(JSON.stringify(pack) + '\n');
    return bytes.length <= raw && gzipSync(bytes).length <= packed - 512;
  };
  if (fits()) return;
  const calls = new Map(additions.map(s => [s, 0]));
  for (const r of pack.routes) {
    if (r.departures?.length === 0) continue;
    for (const i of new Set(r.stops.slice(0, -1))) {
      const s = pack.stops[i];
      if (calls.has(s)) calls.set(s, calls.get(s) + 1);
    }
  }
  additions.sort((a, b) => calls.get(b) - calls.get(a));
  const targets = additions.map(s => s.shelter);
  function keep(n) {
    for (const [i, s] of additions.entries()) {
      if (i < n) s.shelter = targets[i];
      else delete s.shelter;
    }
  }
  let lo = 0, hi = additions.length;
  while (lo + 1 < hi) {
    const n = (lo + hi) >>> 1;
    keep(n);
    if (fits()) lo = n;
    else hi = n;
  }
  keep(lo);
}

export function matchPacks(packs, byName, registry, project) {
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
  // Keep all existing assignments, even the disputed ones. Only a
  // previously unclaimed physical sign can acquire a single new owner.
  const registered = new Set();
  if (registry) {
    const extra = new Map();
    for (const pack of packs) {
      if (!pack.id.startsWith('kr-')) continue;
      const boards = new Set(pack.routes.flatMap(r => r.departures?.length === 0 ? [] : r.stops.slice(0, -1)));
      for (const i of boards) {
        const stop = pack.stops[i];
        if (assigned.has(stop.id)) continue;
        const match = registeredShelter(stop, byName, headings.get(stop.id), registry, project);
        if (!match || used.has(match.join(','))) continue;
        const key = match.join(',');
        extra.set(key, extra.has(key) ? null : { id: stop.id, match });
      }
    }
    for (const [key, entry] of extra) {
      if (!entry) continue;
      registered.add(entry.id);
      assigned.set(entry.id, entry.match);
      used.set(key, 1);
    }
  }
  const matched = new Set();
  for (const pack of packs) {
    const additions = [];
    for (const stop of pack.stops) {
      delete stop.shelter;
      const match = assigned.get(stop.id);
      if (match && used.get(match.join(',')) === 1) {
        stop.shelter = match;
        if (registered.has(stop.id)) additions.push(stop);
      }
    }
    fitBoards(pack, additions);
    for (const stop of pack.stops) if (stop.shelter) matched.add(stop.id);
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
  const registry = new Map();
  for (const s of nationalStops()) registry.set(s.id, registry.has(s.id) ? null : s);
  console.log(matchPacks(packs, indexShelters(rows), registry));
  for (const [i, file] of paths.entries()) {
    const data = JSON.stringify(packs[i]) + '\n';
    if (data === readFileSync(file, 'utf8')) continue;
    if (process.argv.includes('--check')) throw new Error('Stale shelter matches in ' + packs[i].id);
    writeFileSync(file, data);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
