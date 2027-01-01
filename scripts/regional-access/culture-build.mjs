// node scripts/regional-access/culture-build.mjs [--check]
// One optional file per delivery province. Keep culture out of the existing
// facility packs so checking parking or a restroom has no new data cost.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { toWorld } from '../heritage-kr/ground.mjs';
import { landSampler } from '../journey/tree-register.mjs';
import { dryLeg } from '../journey/district-tour-loop.mjs';
import { loadBoundaries } from '../regional-relay/geography.mjs';
import { districts } from '../regional-relay/districts.mjs';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { validate } from '../../public/journey/regional-pass/relay/packs.js';
import { cosLat, haversine, RADIUS, threshold } from '../../public/journey/regional-pass/access/ranking.js';
import { collectCulture } from './culture-places.mjs';
import { root } from './build.mjs';

const read = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
const folder = join(root, 'public/journey/regional-pass/access/culture');
const limit = threshold(RADIUS);

export function closest(stop, candidates, land) {
  const [, , lat, lon] = stop;
  const [x, z] = toWorld(lat, lon);
  const cos = cosLat(lat);
  const hits = [];
  for (const point of candidates) {
    if (Math.abs(lat - point.lat) > 0.019 || Math.abs(lon - point.lon) > 0.024) continue;
    const score = haversine(lat, lon, cos, point.lat, point.lon);
    if (score <= limit && dryLeg({ x, z }, point, land)) hits.push({ score, point });
  }
  const counts = new Map();
  const names = new Set();
  return hits.sort((a, b) => a.score - b.score).flatMap(({ point }) => {
    const n = counts.get(point.kind) || 0;
    const name = point.name.normalize('NFKC').replace(/\s+/g, '');
    if (n === 2 || names.has(name)) return [];
    counts.set(point.kind, n + 1);
    names.add(name);
    return [point];
  });
}

export function culturePack(region, routes, candidates, lookup, land) {
  if (!validate(region, routes)) throw Error('Invalid relay routes for ' + region.id);
  const rows = [], indices = new Map(), links = {};
  function index(p) {
    if (!indices.has(p)) {
      indices.set(p, rows.length);
      rows.push([p.district, p.kind, p.name, p.lat, p.lon]);
    }
    return indices.get(p);
  }
  for (const route of routes) {
    const local = candidates.get(route.district) || [];
    const stops = route.stops.map(stop => {
      if (lookup({ lat: stop[2], lon: stop[3] })?.id !== route.district) {
        throw Error('Wrong district for relay stop ' + route.id);
      }
      return closest(stop, local, land).map(index);
    });
    if (stops.some(group => group.length)) links[route.id] = stops;
  }
  return { version: 1, region: region.id, rows, links };
}

export function compileCulture() {
  const lookup = loadBoundaries(root, districts(read('data/gov/korea-sigungu-2025.json').rows));
  const land = landSampler();
  const candidates = collectCulture(lookup, land);
  return REGIONS.map(region => {
    const routes = read('public/journey/regional-pass/relay/packs/' + region.id + '.json');
    const pack = culturePack(region, routes, candidates, lookup, land);
    const text = JSON.stringify(pack) + '\n';
    const gzip = gzipSync(text).length;
    if (pack.rows.length > 200 || Buffer.byteLength(text) > 16384 || gzip > 6144) {
      throw Error('Check relay culture budget for ' + region.id);
    }
    return { region, routes, pack, text, gzip };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  if (!check) mkdirSync(folder, { recursive: true });
  for (const { region, pack, text, gzip } of compileCulture()) {
    const file = join(folder, region.id + '.json');
    if (!check) writeFileSync(file, text);
    else if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text) {
      throw Error('Stale culture pack ' + region.id);
    }
    console.log(region.id, pack.rows.length, 'places,', Object.keys(pack.links).length,
      'routes,', Buffer.byteLength(text), 'bytes,', gzip, 'gzip');
  }
}
