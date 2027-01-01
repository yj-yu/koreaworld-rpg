import { attachIslandHubs } from './island-hubs.mjs';
// Join existing coach boarding kerbs to local passenger platforms offline.
// The phone downloads the matched points only, never the coach directory.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { TERMINALS } from '../../public/traffic-ext/terminals.js';

const root = new URL('../../', import.meta.url);
const load = path => JSON.parse(readFileSync(new URL(path + '.json', root)));
const folder = 'public/data/regional-transit/';
const coach = 'public/korea/coach-links/';
const kx = 88237.38064104556, kz = 110950;
const credit = 'Coach kerbs: MOLIT 15067528, Korean Wikipedia via data/bus/coach/pages.tsv (CC BY-SA 4.0), OpenStreetMap contributors (ODbL 1.0)';
const radius = 180;
// A local platform can move slightly during the subsequent shelter bake.
const reach = 140;
const distance = (x, z, lat, lon) => Math.hypot((lon - 126.978) * kx - x, (37.5665 - lat) * kz - z);

export function candidates(places, boards, stops) {
  const result = [];
  for (const [i, [label, x, z, count]] of places.entries()) {
    if (count !== boards[i]?.length) throw Error('Stale coach board ' + label);
    if (!count || /휴게소|공항/.test(label) || Math.hypot(x, z) < 25000) continue;
    // The baked board uses short names. Disambiguate the facility with
    // both the municipal stop register and its mapped road position.
    const sources = stops.filter(([, name, lat, lon]) => name === label && distance(x, z, lat, lon) <= 60);
    if (sources.length !== 1) continue;
    const [code, , lat, lon] = sources[0];
    // Bare station names are ambiguous with the rail hall, which
    // may be on the opposite side of the tracks.
    if (!code.startsWith('T:') && label.endsWith('역')) continue;
    const bays = new Map();
    for (const [type, , bx, bz, calls, estimated] of boards[i]) {
      if ((type !== 8 && type !== 9) || estimated !== 0 || !calls.length) continue;
      if (distance(bx, bz, lat, lon) > 60 || Math.hypot(bx - x, bz - z) > 50) continue;
      const key = bx + ',' + bz;
      if (!bays.has(key)) bays.set(key, { x: bx, z: bz, calls: 0, type });
      bays.get(key).calls++;
    }
    // Select one actual boarding kerb, not an average in the road.
    const bay = [...bays.values()].sort((a, b) => b.calls - a.calls || a.x - b.x || a.z - b.z)[0];
    if (!bay) continue;
    if (TERMINALS.some(t => distance(bay.x, bay.z, t.lat, t.lon) <= 350)) continue;
    const name = code.startsWith('T:') ? code.slice(2) :
      label + (bay.type === 8 ? ' 고속버스 정류장' : ' 시외버스 정류장');
    result.push({ ...bay, name, code });
  }
  // Don't choose between nearby competing stop records.
  return result.filter(a => !result.some(b => a !== b && Math.hypot(a.x - b.x, a.z - b.z) <= 180));
}

export function coachPoints() {
  const { places, pages } = load(coach + 'index');
  const boards = pages.flatMap(([, page]) => load(coach + page));
  const stops = new Map();
  for (const mode of ['highway', 'intercity']) {
    const feed = load('data/bus/coach/' + mode);
    if (!feed.sources.some(s => s.license === 'CC BY-SA 4.0') ||
        !feed.sources.some(s => s.url.includes('/15067528/'))) throw Error('Review coach sources');
    for (const row of feed.stops) {
      const previous = stops.get(row[0]);
      if (previous && JSON.stringify(previous) !== JSON.stringify(row)) throw Error('Conflicting coach stop ' + row[0]);
      stops.set(row[0], row);
    }
  }
  return candidates(places, boards, [...stops.values()]);
}

let points;
export function attachCoachHubs(pack, list = (points ??= coachPoints())) {
  // Rebuild our own supplement, preserving all native OSM and city data.
  pack.hubs = pack.hubs.filter(row => row.length !== 6 || row[5] !== radius);
  if (pack.hubSources?.includes(credit)) {
    pack.hubSources = pack.hubSources.filter(s => s !== credit);
    if (!pack.hubSources.length) delete pack.hubSources;
  }
  const [west, south, east, north] = pack.stops.reduce(([w, s, e, n], { lat, lon }) =>
    [Math.min(w, lon), Math.min(s, lat), Math.max(e, lon), Math.max(n, lat)], [180, 90, -180, -90]);
  const nearby = list.filter(({ x, z }) =>
    x >= (west - 126.978) * kx - reach && x <= (east - 126.978) * kx + reach &&
    z >= (37.5665 - north) * kz - reach && z <= (37.5665 - south) * kz + reach);
  if (!nearby.length) return 0;
  const flags = new Uint8Array(pack.stops.length);
  for (const route of pack.routes) {
    if (route.departures?.length === 0) continue;
    for (const [j, stop] of route.stops.entries()) {
      if (j > 0) flags[stop] |= 1;
      if (j + 1 < route.stops.length) flags[stop] |= 2;
    }
  }
  let added = 0;
  for (const { x, z, name, code } of nearby) {
    if (pack.hubs.some(([kind, label, lat, lon]) => kind === 'coach' &&
      (distance(x, z, lat, lon) <= 350 || label === name))) continue;
    let access = 0;
    for (const [i, stop] of pack.stops.entries()) {
      if (distance(x, z, stop.lat, stop.lon) <= reach) access |= flags[i];
      if (access === 3) break;
    }
    if (access !== 3) continue;
    const id = -1 - createHash('sha256').update('coach/' + code).digest().readUIntBE(0, 6);
    pack.hubs.push(['coach', name, +(37.5665 - z / kz).toFixed(7), +(126.978 + x / kx).toFixed(7), id, radius]);
    added++;
  }
  if (added) (pack.hubSources ??= []).push(credit);
  return added;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const changes = [], unique = new Set();
  let added = 0, areas = 0;
  for (const { id } of load(folder + 'index').regions) {
    const pack = load(folder + id), before = JSON.stringify(pack);
    const n = attachCoachHubs(pack);
    attachIslandHubs(pack);
    if (n) areas++;
    added += n;
    for (const row of pack.hubs) if (row[5] === radius) unique.add(row[4]);
    const after = JSON.stringify(pack);
    if (before === after) continue;
    if (check) throw Error('Stale coach hubs in ' + id);
    if (Buffer.byteLength(after) + 1 > 583172 || gzipSync(after + '\n').length > 125711) {
      throw Error('Coach hubs exceed previous peak in ' + id);
    }
    changes.push([new URL(folder + id + '.json', root), after + '\n']);
  }
  for (const [path, data] of changes) writeFileSync(path, data);
  console.log({ areas, added, distinct: unique.size });
}
