import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, cities, makeCity } from '../tools/regional-transit/cities.mjs';
import { PASS } from '../scripts/lib/bus-place.mjs';
import { holidayServices } from '../tools/regional-transit/holiday-services.mjs';
import { clean } from '../scripts/bus/lib.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const folder = 'public/data/regional-transit/';
const manifest = read(folder + 'index.json');
const directory = readFileSync(new URL('../' + folder + 'index.json', import.meta.url));
assert.ok(directory.byteLength <= 65536 && gzipSync(directory).length <= 12288, 'Area directory grew beyond its mobile budget');
const areaNames = new Set(manifest.regions.map(r => r.name));
assert.equal(areaNames.size, manifest.regions.length);
assert.deepEqual(manifest.regions.filter(r => r.id.startsWith('kr-')).map(r => r.name),
  cities.map(([, , name]) => name));
assert.ok(manifest.regions.length <= 256);
for (const place of ['강원 고성', '경남 고성', '인제', '청양', '곡성', '완도', '신안', '봉화', '영양']) {
  assert(areaNames.has(place), place);
}
const exclusions = {
  gumi: { conflictingService: 1 },
  jeju: { estimatedVariants: 11 },
  gimcheon: { passThroughOrigin: 5 }, goyang: { passThroughOrigin: 1 },
  gochang: { noPassengerSection: 1 }, jangseong: { noPassengerSection: 1 }
};
const complementary = {
  sejong: { primary: '세종', variants: 67, numbers: 61, excluded: 12 },
  wonju: { primary: '원주', variants: 38, numbers: 35, excluded: 6 },
  incheon: { primary: '인천', variants: 134, numbers: 134, excluded: 76 },
  namyangju: { primary: '남양주', variants: 67, numbers: 67, excluded: 2, incomplete: 34 },
  'gyeonggi-south/gwangju': { primary: '경기 광주', variants: 71, numbers: 71, excluded: 10, incomplete: 2 },
  busan: { primary: '부산', variants: 42, numbers: 42, excluded: 5, incomplete: 110 },
  ulsan: { primary: '울산', variants: 2, numbers: 2, excluded: 3 }
};
for (const { primary } of Object.values(complementary)) {
  assert.ok(areaNames.has(primary) && areaNames.has(primary + ' 시내버스'));
}
let lists = 0, estimates = 0, byCount = 0, explicitOrder = 0, variantCount = 0;
for (const [region, slug, name] of cities) {
  const id = 'kr-' + region + '-' + slug;
  const scope = slug === 'goseong' || name === '경기 광주 시내버스' ? slug + '-' + region : slug;
  const city = read('data/bus/routes/' + region + '/' + slug + '.json');
  const pack = read(folder + id + '.json');
  const packed = readFileSync(new URL('../' + folder + id + '.json', import.meta.url));
  assert.ok(packed.byteLength <= 650000 && gzipSync(packed).length <= 131072, 'Oversized area ' + name);
  assert.equal(pack.name, name);
  const { links, transfers, ...area } = manifest.regions.find(a => a.id === id);
  assert.deepEqual(area, describe(pack));
  assert.deepEqual(pack.sources, city.sources);
  if (city.sources.some(source => source.license.includes('ODbL'))) assert.match(pack.source, /OpenStreetMap/);
  // Road matching can move only the game shelter, never a feed coordinate.
  for (const stop of pack.stops) delete stop.shelter;
  assert.deepEqual(pack, makeCity(region, slug, name, city));
  const complement = complementary[region + '/' + slug] || complementary[slug];
  let baseline, existing;
  if (complement) {
    const entry = manifest.regions.find(a => a.name === complement.primary);
    assert.ok(entry.id.startsWith('osm-'));
    baseline = read(folder + entry.id + '.json');
    existing = new Set(baseline.routes.map(r => r.name));
    assert.equal(name, complement.primary + ' 시내버스');
    assert.equal(pack.routes.length, complement.variants);
    assert.equal(new Set(pack.routes.map(r => r.name)).size, complement.numbers);
    assert.ok(pack.routes.every(r => !existing.has(r.name) && !r.orderEstimated));
    assert.ok(pack.routes.every(r => !r.service.est?.includes('hours')));
    assert.ok(pack.hubs.length > 0);
    assert.equal(new Set(pack.routes.flatMap(r => r.stops)).size, pack.stops.length);
    assert.equal(new Set(pack.stops.map(s => s.id)).size, pack.stops.length);
    assert.equal(new Set(pack.routes.map(r => r.id)).size, pack.routes.length);
  }
  // The original Jeju weekday lists retain their positions. The separate
  // Jeju timetable test verifies all additions and exclusions by service.
  const retained = slug === 'jeju' ? pack.routes.map(r => city.routes.find(s => r.id === 'jeju-' + s.id)) : city.routes.filter(r => {
    if (slug === 'incheon') {
      const digits = r.no.match(/^(\d+)(?:-\d+)?$/);
      return digits && !r.est?.length && !baseline.routes.some(o => +o.name.match(/\d+/)[0] === +digits[1]);
    }
    if (slug === 'ulsan') return ['195011540', '196004140'].includes(r.id);
    if (slug === 'namyangju' && r.no === '6-6') return false;
    if (complement?.incomplete && (r.est?.includes('hours') || r.est?.includes('stops'))) return false;
    if (existing) return !existing.has(clean(r.no));
    if (slug === 'gumi') return r.id !== '1310';
    if (!exclusions[slug]) return true;
    const calls = r.stops.map(i => city.stops[i]);
    if (PASS.test(calls[0][1])) return false;
    return calls.some(s => !PASS.test(s[1]) && s !== calls[0]);
  });
  assert.equal(pack.routes.length, retained.length);
  if (complement) {
    const excluded = { existingNumber: complement.excluded };
    if (slug === 'namyangju') excluded.noDepartures = 1;
    if (complement.incomplete) excluded.incompleteService = complement.incomplete;
    if (slug === 'incheon') {
      Object.assign(excluded, { estimatedService: 83, nonNumericLabel: 56, existingFamily: 6 });
      assert.equal(pack.stops.length, 4306);
      assert(pack.sources.some(s => s.date === '2026-07-31' && s.url.endsWith('/3084740')));
      assert(pack.routes.every(r => !r.service.est && r.service.wd[2] > 0));
      for (const [code, numbers] of [
        ['ICB169000096', ['60-5', '70', '71', '801', '3000']],
        ['ICB170000004', ['790']],
        ['ICB361000566', ['203']]
      ]) {
        const index = pack.stops.findIndex(s => s.id === 'incheon-' + code);
        assert(index >= 0);
        const stop = pack.stops[index];
        assert(!baseline.stops.some(s => Math.hypot((s.lat - stop.lat) * 110950, (s.lon - stop.lon) * 88237) < 60));
        for (const no of numbers) assert(pack.routes.some(r => r.name === no && r.stops.includes(index)), no);
      }
    }
    if (slug === 'ulsan') {
      excluded.incompleteObservation = 207;
      assert.deepEqual(pack.routes.map(r => r.name), ['1154', '414']);
      for (const { service } of pack.routes) {
        for (const times of [service.wd, service.sat, service.sun]) {
          assert(times.length > 3 && times.every((t, i) => !i || times[i - 1] < t));
        }
      }
    }
    assert.deepEqual(pack.coverage, {
      sourceRoutes: city.routes.length, excluded,
      complements: baseline.id
    });
  } else if (exclusions[slug]) {
    assert.deepEqual(pack.coverage, { sourceRoutes: city.routes.length, excluded: exclusions[slug] });
  } else {
    assert.equal(pack.coverage, undefined);
  }
  const holidays = holidayServices(region, slug, city);
  for (const [i, r] of retained.entries()) {
    const actual = pack.routes[i];
    assert.equal(actual.id, scope + '-' + r.id);
    assert.equal(actual.name, clean(r.no));
    const timetable = holidays.has(r.id)
      ? { ...r, sun: holidays.get(r.id), est: [...r.est, 'hours'] } : r;
    for (const field of ['wd', 'sat', 'sun', 'est']) {
      assert.deepEqual(actual.service[field], timetable[field]);
    }
    // Keep an out-and-back journey together even when both ends use one bay.
    const expected = r.stops.map(index => city.stops[index]).filter(s => !PASS.test(s[1]));
    const sequence = expected.filter((s, j) => s !== expected[j - 1]);
    assert.equal(actual.stops.length, sequence.length);
    for (const [j, [code, label, lat, lon]] of sequence.entries()) {
      const stop = pack.stops[actual.stops[j]];
      assert.equal(stop.id, scope + '-' + code);
      assert.equal(stop.name, clean(label));
      assert.equal(stop.lat, lat);
      assert.equal(stop.lon, lon);
    }
    if (r.turn != null && !PASS.test(city.stops[r.stops[r.turn]][1])) {
      const terminal = city.stops[r.stops[r.turn]];
      assert.equal(pack.stops[actual.stops[actual.turn]].id, scope + '-' + terminal[0]);
    }
    assert.equal(actual.orderEstimated, !!r.est?.includes('stops'));
    if (!actual.orderEstimated) explicitOrder++;
    if (actual.service.est?.some(e => e === 'hours' || e === 'runs')) estimates++;
    else if (typeof (r.wd ?? r.sun ?? r.sat)[2] === 'number') byCount++;
    else lists++;
    variantCount++;
  }
}
assert.ok(lists && byCount && estimates && explicitOrder);
const sample = {
  sources: [{ name: 'Example', license: 'test', for: 'stops' }],
  stops: [['a', 'Pier', 34, 127], ['b', 'Pass', 34.1, 127]],
  routes: [{ id: 1, no: '001', kind: 'city', stops: [0, 1], wd: ['23:10', '25:12'], sun: ['09:00', '09:00', 0] }]
};
const bake = changes => makeCity('r', 's', 'Example', { ...sample, ...changes });
assert.throws(() => bake({ sources: [] }), /attribution/);
assert.throws(() => bake({ routes: [{ ...sample.routes[0], wd: ['06:70'] }] }), /time/);
assert.throws(() => bake({ routes: [{ ...sample.routes[0], wd: ['06:10', '08:20', -1] }] }), /count/);
assert.throws(() => bake({ routes: [{ ...sample.routes[0], wd: null, sun: null }] }), /service/);
assert.deepEqual(bake({}).routes[0].service.sun, sample.routes[0].sun);
// Do not publish spelling variants of an existing number. Keep distinct
// branches and every direction of a municipal line missing from OSM.
const supplement = (region, slug, numbers) => makeCity(region, slug, 'Example', {
  ...sample, routes: numbers.map((no, i) => ({ ...sample.routes[0], no, id: i }))
});
const wonju = supplement('gangwon', 'wonju', ['２번', ' 100 \u2013 2 ', '2-1', '2-1', '100']);
assert.deepEqual(wonju.routes.map(r => r.name), ['2-1', '2-1', '100']);
assert.equal(wonju.coverage.excluded.existingNumber, 2);
const sejong = supplement('chungcheong', 'sejong', ['b0', 'Ｂ５', '2', 'B2']);
assert.deepEqual(sejong.routes.map(r => r.name), ['2', 'B2']);
assert.equal(sejong.coverage.excluded.existingNumber, 2);
console.log('PASS municipal feeds', { areas: cities.length, variantCount, lists, byCount, estimates, explicitOrder });
