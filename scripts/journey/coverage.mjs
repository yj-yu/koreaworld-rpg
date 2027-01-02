// Offline, no API or client dependencies. Run node scripts/journey/coverage.mjs
// [--base REV] [--json]. A baseline reads only JSON literals, never old code.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tourPhotoRows } from '../../public/journey/photo-tour.js';
import { KINDS, SKIP, AVOID_M } from '../../public/journey/scenic-core.js';
import { toWorld } from '../heritage-kr/ground.mjs';
import { townHalls } from './heritage.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const codes = new Set('경기 강원 충북 충남 경북 경남 전북 전남 제주'.split(' '));
const provinces = 'gg gw cb cn gb gn jb jn jeju'.split(' ');
const units = JSON.parse(readFileSync(resolve(root, 'public/data/gov/korea-gov.json'))).units
  .map(u => ({ id: u.short.slice(0, 2) + ' ' + u.name, lat: u.lat, lon: u.lon }))
  .filter(u => codes.has(u.id.split(' ')[0]) && /[시군]$/.test(u.id))
  .map(u => {
    const hall = townHalls.get(u.id);
    return hall ? { id: u.id, lat: hall[1], lon: hall[2] } : u;
  });

function reader(base) {
  if (!base) return path => {
    try { return readFileSync(resolve(root, path), 'utf8'); }
    catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  };
  const run = (...args) => execFileSync('git', args, { encoding: 'utf8', cwd: root }).trim();
  const rev = run('rev-parse', '--verify', '--end-of-options', base + '^{commit}');
  const files = new Set(run('ls-tree', '-r', '--name-only', rev, '--',
    'public/data/heritage-local', 'public/data/market-directory.json', 'public/journey').split('\n'));
  return path => files.has(path) ? run('show', rev + ':' + path) : null;
}

// The rail bake stores coordinates as integer offsets and decodes them when the
// module loads. Revisions before that change hold plain degrees.
function railStations(read, rail) {
  const packed = read('public/journey/rail-data.js').includes('s[1] = (s[1] + 3600000) / 1e5;');
  return packed ? rail.stations.map(([name, a, b]) => [name, (a + 3600000) / 1e5, (b + 12800000) / 1e5]) : rail.stations;
}

export function sources(base) {
  const read = reader(base);
  const literal = (name, key) => {
    const src = read('public/journey/' + name + '-data.js');
    const line = src?.split(/\r?\n/).find(l => l.startsWith('export const ' + key + ' = '));
    if (!line && key === 'regionalPhotoRows') return [];
    if (!line) throw Error('Missing ' + key);
    return JSON.parse(line.slice(line.indexOf(' = ') + 3).replace(/^\(\) => /, '').replace(/;$/, ''));
  };
  // Read the masks and the corresponding route order from the same revision.
  const masks = read('public/journey/photo-tour-data.js');
  const tours = masks ? [...tourPhotoRows(
    JSON.parse(read('public/journey/tour-data.js').split('export const ROUTES = ')[1].trim().replace(/;$/, '')),
    literal('photo-tour', 'PHOTO_MASKS')
  )] : [];
  // A baseline before walk photos has no file. Read each generated
  // JSON row from the selected revision without running historical JS.
  const walkSource = read('public/journey/walk-photo-data.js');
  const walks = [];
  if (walkSource !== null) {
    for (const line of walkSource.split(/\r?\n/)) {
      const row = line.trim().replace(/^yield /, '');
      if (!row.startsWith('[')) continue;
      const fields = JSON.parse(row.replace(/[,;]$/, ''));
      if (!Array.isArray(fields) || fields.length !== 6) throw Error('Invalid walk photo row');
      walks.push(fields);
    }
    if (!walks.length) throw Error('Missing walk photo rows');
  }
  return {
    tours,
    cities: literal('city', 'CITY_DATA').cities,
    photos: literal('photo', 'PHOTO_DATA').cities,
    extra: [...literal('photo', 'regionalPhotoRows'), ...walks],
    views: literal('view', 'VIEW_DATA').views,
    stations: railStations(read, literal('rail', 'RAIL_DATA')),
    markets: literal('market', 'MARKET_DATA').markets,
    directory: JSON.parse(read('public/data/market-directory.json'))?.rows || [],
    heritage: provinces.flatMap(code => {
      const doc = JSON.parse(read('public/data/heritage-local/' + code + '.json'));
      return doc ? doc.rows.map(([id, area, , , lat, lon]) => [doc.province + ' ' + area, id, lat, lon]) : [];
    }),
  };
}

const km = (a, b, lat, lon) => Math.hypot((a - lat) * 111, (b - lon) * 89);
const coordinates = (lat, lon, label) => {
  if (!Number.isFinite(lat + lon) || lat < 33 || lat > 39 || lon < 124 || lon > 132) throw Error('Bad coordinates: ' + label);
};

export function coverage(data) {
  const rows = units.map(u => ({ ...u, city: 0, photos: 0, heritage: 0, directory: 0, rail12: 0, market12: 0 }));
  const lookup = new Map(rows.map(r => [r.id, r]));
  const used = new Set(), remote = [];
  function record(id, key, name, lat, lon) {
    const row = lookup.get(id);
    if (!row) {
      if (codes.has(id.split(' ')[0])) throw Error('Unknown county: ' + id);
      return;
    }
    coordinates(lat, lon, name);
    const token = [key, id, name].join('/');
    if (used.has(token)) throw Error('Duplicate: ' + token);
    used.add(token);
    const distance = km(row.lat, row.lon, lat, lon);
    // A remote island can be further away than the next county. Never
    // reassign it by nearest centre. Report long offsets for inspection.
    if (distance > 105) throw Error('Implausible municipality offset: ' + token);
    if (distance > 40) remote.push([token, Math.round(distance)]);
    row[key]++;
  }
  const avoid = [...data.views, ...data.photos.flatMap(c => c.spots)].map(s => toWorld(s[2], s[3]));
  const scenic = (id, name, lat, lon) => {
    const [x, z] = toWorld(lat, lon);
    if (!avoid.some(([a, b]) => Math.hypot(a - x, b - z) < AVOID_M)) record(id, 'photos', name, lat, lon);
  };
  for (const c of data.cities) {
    record(c.id, 'city', c.id, c.lat, c.lon);
    for (const [name, kind, lat, lon] of c.spots) {
      if (KINDS.includes(kind) && !SKIP.test(name)) scenic(c.id, name, lat, lon);
    }
  }
  for (const [id, ref, , , lat, lon] of [...data.extra, ...data.tours]) scenic(id, ref, lat, lon);
  for (const [id, ref, lat, lon] of data.heritage) record(id, 'heritage', ref, lat, lon);
  for (const [name, id, , lat, lon] of data.directory) record(id, 'directory', name, lat, lon);
  // Stations and playable markets have no certified municipality field.
  // These are 12 km straight-line catchments, not jurisdiction or travel time.
  for (const [key, points] of [
    ['rail12', data.stations], ['market12', data.markets.map(([name, , lat, lon]) => [name, lat, lon])],
  ]) {
    for (const [name, lat, lon] of points) {
      coordinates(lat, lon, name);
      for (const row of rows) if (km(row.lat, row.lon, lat, lon) <= 12) row[key]++;
    }
  }
  const counts = {}, gaps = {};
  for (const k of ['city', 'photos', 'heritage', 'directory', 'rail12', 'market12']) {
    gaps[k] = rows.filter(r => !r[k]).map(r => r.id);
    counts[k] = rows.length - gaps[k].length;
  }
  return { total: rows.length, counts, gaps, remote, rows };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf('--base');
  if (index >= 0 && !process.argv[index + 1]) throw Error('--base requires a revision');
  const before = index >= 0 ? coverage(sources(process.argv[index + 1])) : undefined;
  const current = coverage(sources());
  if (process.argv.includes('--json')) console.log(JSON.stringify({ before, current }));
  else {
    console.log('Provincial municipalities:', current.total);
    if (before) console.log('Before', before.counts);
    console.log('Current', current.counts);
    console.log('Remote centres (km)', current.remote);
    for (const [key, ids] of Object.entries(current.gaps)) console.log(key, 'gaps:', ids.join(', ') || 'none');
  }
}
