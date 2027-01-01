import { attachIslandHubs } from './island-hubs.mjs';
// Second input to the phone's area catalog. Reuse the repository's licensed
// city exports and source metadata. Run after the OSM bake, before shelters,
// links and nearby, or verify the city content alone with --check.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PASS } from '../../scripts/lib/bus-place.mjs';
import { clean } from '../../scripts/bus/lib.mjs';
import { cities, complements } from './cities-list.mjs';
import { holidayServices } from './holiday-services.mjs';
import { jejuShortTurns } from './jeju-short-turns.mjs';
import { attachCoachHubs } from './coach-hubs.mjs';
import { attachCityHubs } from './city-hubs.mjs';
export { cities };

const base = new URL('../../public/data/regional-transit/', import.meta.url);
const feeds = new URL('../../data/bus/routes/', import.meta.url);
const read = url => JSON.parse(readFileSync(url, 'utf8'));
const encode = obj => JSON.stringify(obj) + '\n';

function schedule(day) {
  if (!Array.isArray(day) || !day.length) throw Error('Missing daily service');
  const count = typeof day[2] === 'number';
  if (count && (day.length !== 3 || !Number.isSafeInteger(day[2]) || day[2] < 0)) {
    throw Error('Invalid run count');
  }
  const times = count ? day.slice(0, 2) : day;
  for (const time of times) {
    if (!/^(?:[01]\d|2\d):[0-5]\d$/.test(time)) throw Error('Invalid service time ' + time);
  }
  return day;
}

// Match public numbers, not nominally similar end stops. Keep branches
// such as Wonju 2-1 separate from line 2, and keep each retained variant.
const numberKey = value => clean(value).normalize('NFKC').toUpperCase()
  .replace(/\s+/g, '').replace(/[‐‑\u2013−]/g, '-').replace(/번$/, '');

// Incheon labels branches with letters, prefixes and dashes. Exclude an
// entire family when the baseline already includes one of those branches.
const numberFamily = key => key.match(/\d+/)?.[0].replace(/^0+/, '');

function existingService(region, slug) {
  const name = complements.get(region + '/' + slug);
  if (!name) return null;
  const id = 'osm-' + Buffer.from(name).toString('hex');
  const pack = read(new URL(id + '.json', base));
  if (pack.name !== name || pack.id !== id || !pack.routes.length) {
    throw Error('Missing baseline service for ' + name);
  }
  const numbers = new Set(pack.routes.map(r => numberKey(r.name)));
  return { id, numbers, families: new Set(Array.from(numbers, numberFamily)) };
}

// Jeju encodes even fully documented departures as counts when a service
// runs at most twice. Keep the original weekday-list indices stable, then
// add rural and night services, weekend-only trips, documented stop orders
// and all previously missing lines and platforms. Encode matching short
// turns separately, after platform and parent indices are stable.
function jejuService(routes) {
  const base = routes.filter(r => typeof r.wd[2] !== 'number');
  const numbers = new Set(base.map(r => r.no));
  const platforms = new Set(base.flatMap(r => r.stops));
  const extra = routes.filter(r => typeof r.wd[2] === 'number' && (
    r.wd[2] === 0 || !r.est?.includes('stops') ||
    ['rural', 'village', 'night'].includes(r.kind) ||
    !numbers.has(r.no) || r.stops.some(i => !platforms.has(i))
  ));
  return [...base, ...extra];
}

export function makeCity(region, slug, name, input = read(new URL(region + '/' + slug + '.json', feeds))) {
  const id = 'kr-' + region + '-' + slug;
  if (!input.sources.length || input.sources.some(s => !s.name || !s.license || (!s.url && !s.for))) {
    throw Error('Incomplete attribution for ' + id);
  }
  const osm = input.sources.some(s => /ODbL/.test(s.license));
  const source = 'data.go.kr / ' + slug + (osm ? ', OpenStreetMap contributors (ODbL 1.0)' : '');
  const stops = [], used = new Map(), routes = [];
  const scope = slug === 'goseong' || id === 'kr-gyeonggi-south-gwangju' ? slug + '-' + region : slug;
  const existing = existingService(region, slug);
  const excluded = {};
  function skip(reason) { excluded[reason] = (excluded[reason] || 0) + 1; }
  const holidays = holidayServices(region, slug, input);
  const selected = slug === 'jeju' ? jejuService(input.routes) : input.routes;
  for (const r of selected) {
    if (existing?.numbers.has(numberKey(r.no))) {
      skip('existingNumber');
      continue;
    }
    // Published first/last times and ordered platforms are available only
    // for part of these feeds. Keep estimated run counts marked as such.
    if (existing && ['busan', 'namyangju', 'gwangju'].includes(slug)) {
      if (r.est?.some(field => field !== 'runs')) {
        skip('incompleteService');
        continue;
      }
      // Namyangju 6-6 has zero service on every listed day. Keep
      // weekend-only and weekday-only routes if any day runs.
      const days = [r.wd, r.sat, r.sun].filter(Boolean);
      if (days.length && days.every(day => day[2] === 0)) {
        skip('noDepartures');
        continue;
      }
    }
    if (region === 'gyeonggi-north' && slug === 'incheon') {
      if (r.est?.length) {
        skip('estimatedService');
        continue;
      }
      const key = numberKey(r.no);
      if (!/^\d+(?:-\d+)?$/.test(key)) {
        skip('nonNumericLabel');
        continue;
      }
      if (existing.families.has(numberFamily(key))) {
        skip('existingFamily');
        continue;
      }
    }
    // Ulsan's GPS snapshot covers one morning hour. Keep only sequences
    // without inferred gaps and departure lists from the Yangsan feed.
    if (slug === 'ulsan' && (r.est?.length ||
        [r.wd, r.sat, r.sun].some(day => !day?.length || typeof day[2] === 'number'))) {
      skip('incompleteObservation');
      continue;
    }
    // Gumi's two source tables disagree about route 1310 (weekday midnight
    // vs daytime only). Revisit when the published run list changes.
    if (slug === 'gumi' && r.id === '1310' && r.wd?.join() === '00:00,00:00,1') {
      skip('conflictingService');
      continue;
    }
    // A timetable attached to a non-boarding departure cannot be shifted
    // to the first passenger stop without an observed running time.
    if (['gimcheon', 'goyang'].includes(slug) && PASS.test(input.stops[r.stops[0]][1])) {
      skip('passThroughOrigin');
      continue;
    }
    if (['gochang', 'jangseong'].includes(slug)
        && new Set(r.stops.filter(i => !PASS.test(input.stops[i][1]))).size < 2) {
      skip('noPassengerSection');
      continue;
    }
    const sequence = [];
    let turn;
    for (const [position, i] of r.stops.entries()) {
      const [code, label, lat, lon] = input.stops[i];
      if (PASS.test(label)) {
        if (position === 0) throw Error('Departure from a pass-through point');
        continue;
      }
      if (!used.has(i)) {
        used.set(i, stops.length);
        stops.push({ id: scope + '-' + code, name: clean(label), lat, lon });
      }
      if (sequence.at(-1) !== used.get(i)) sequence.push(used.get(i));
      if (position === r.turn) turn = sequence.length - 1;
    }
    if (sequence.length < 2) throw Error('No boardable section for ' + r.id);
    // Preserve missing weekdays on holiday-only services.
    if (r.wd == null && !r.sat && !r.sun) throw Error('Missing daily service');
    const service = r.wd == null ? {} : { wd: schedule(r.wd) };
    for (const day of ['sat', 'sun']) if (r[day]) service[day] = schedule(r[day]);
    if (r.est?.length) service.est = r.est;
    if (holidays.has(r.id)) {
      service.sun = schedule(holidays.get(r.id));
      service.est = [...(r.est ?? []), 'hours'];
    }
    // A return journey can finish where it started. It is a loop only
    // when the source explicitly describes it as a circulating service.
    routes.push({
      id: scope + '-' + r.id, name: clean(r.no),
      kind: r.kind === 'city' ? 'bus' : r.kind, direction: r.kind === 'loop' ? 'loop' : 'unknown',
      stops: sequence, ...(turn == null ? {} : { turn }), orderEstimated: !!r.est?.includes('stops'), service
    });
  }
  const pack = { id, name, source, sources: input.sources, stops, routes, hubs: [] };
  if (slug === 'jeju' && selected.length < input.routes.length) {
    const primary = new Set(selected);
    const omitted = input.routes.filter(route => !primary.has(route));
    const extensions = [];
    pack.shortTurns = jejuShortTurns(routes, omitted, used, schedule, extensions);
    if (extensions.length) pack.extensions = extensions;
    // An explicit departure list avoids repeating a single run as both
    // first and last. Preserve zero-run tables and missing overrides.
    for (const group of [pack.shortTurns, extensions]) {
      for (const [, , , , service] of group) {
        for (const [day, times] of Object.entries(service)) {
          if (times[2] === 1 || times[2] === 2) service[day] = times.slice(0, times[2]);
        }
      }
    }
    const remaining = omitted.length - pack.shortTurns.length - extensions.length;
    if (remaining) excluded.estimatedVariants = remaining;
  }
  attachCityHubs(pack);
  attachCoachHubs(pack);
  attachIslandHubs(pack);
  if (!routes.length) throw Error('No passenger routes in ' + id);
  if (existing || routes.length !== input.routes.length) {
    pack.coverage = { sourceRoutes: input.routes.length, excluded };
    if (existing) pack.coverage.complements = existing.id;
  }
  if (Buffer.byteLength(encode(pack)) > 650000) throw Error('Area exceeds budget: ' + id + ' ' + Buffer.byteLength(encode(pack)));
  return pack;
}

export function describe(pack) {
  const lat = pack.stops.map(s => s.lat), lon = pack.stops.map(s => s.lon);
  return { id: pack.id, name: pack.name, bbox: [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)],
    stops: pack.stops.length, routes: pack.routes.length,
    ...(pack.shortTurns?.length ? { shortTurns: pack.shortTurns.length } : {}),
    ...(pack.extensions?.length ? { extensions: pack.extensions.length } : {}) };
}

function main(check) {
  const index = new URL('index.json', base), manifest = read(index);
  const packs = cities.map(args => makeCity(...args));
  const ids = new Set(packs.map(p => p.id));
  const others = manifest.regions.filter(a => !ids.has(a.id));
  const names = new Set(others.map(a => a.name));
  for (const pack of packs) {
    if (names.has(pack.name)) throw Error('Duplicate service area: ' + pack.name);
    names.add(pack.name);
    const path = new URL(pack.id + '.json', base);
    if (check) {
      const actual = read(path);
      for (const stop of actual.stops) delete stop.shelter;
      const { links, transfers, ...area } = manifest.regions.find(a => a.id === pack.id) || {};
      if (encode(actual) !== encode(pack) || encode(area) !== encode(describe(pack))) throw Error('Stale ' + pack.id);
    } else {
      writeFileSync(path, encode(pack));
    }
    console.log(pack.name, pack.stops.length, pack.routes.length, Buffer.byteLength(encode(pack)));
  }
  if (!check) {
    manifest.regions = [...others, ...packs.map(describe)];
    writeFileSync(index, encode(manifest));
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.includes('--check'));
