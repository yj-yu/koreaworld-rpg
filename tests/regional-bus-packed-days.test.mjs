import { holidayServices } from '../tools/regional-transit/holiday-services.mjs';
// Check every shipped copy, including routes split across several tiles.
// This reads the city archives directly, without baking road positions.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { packedDays } from '../scripts/bus/packed-days.mjs';
import { dayOf, departures } from '../public/traffic-ext/bus-net.js';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const minute = t => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

// Independent expansion of the source format, including stops after midnight.
function sourceMinutes(d) {
  if (!d) return [];
  if (typeof d[2] !== 'number') return d.map(minute);
  const first = minute(d[0]), last = minute(d[1]), count = d[2];
  return Array.from({ length: count }, (_, i) => i ? first + (last - first) * i / (count - 1) : first);
}

test('inherit only the immediately preceding effective day, including explicit closures', () => {
  const wd = ['23:55', '24:30', '25:00'];
  const late = [1435, 1470, 1500, -1];
  const sat = ['06:00', '06:00', 0];
  const closed = [360, 360, 0];
  const packed = route => packedDays(route, 'gangwon');
  assert.deepEqual(packed({ wd, sat: [...wd], sun: [...wd] }), [late, 0, 0]);
  assert.deepEqual(packed({ wd, sat, sun: wd }), [late, closed, late]);
  assert.deepEqual(packed({ wd, sat, sun: [...sat] }), [late, closed, 0]);
  assert.deepEqual(packed({ wd, sun: sat }), [late, 0, closed]);
  assert.deepEqual(packed({ sat, sun: wd }), [0, closed, late]);
  assert.deepEqual(packedDays({ wd, sat: wd, sun: wd }, 'seoul'), [late, late, late]);
  // A different middle departure with identical endpoints and count matters.
  assert.deepEqual(packed({ wd, sat: ['23:55', '24:31', '25:00'] }), [late, [1435, 1471, 1500, -1], 0]);
});

function search(region, tile, a, b) {
  const routes = new Map();
  collectTile(routes, region, tile, a, b);
  return bestRides(routes, a, b);
}

test('local route search keeps direction, number and all three service counts', () => {
  const s = [[1000, 1200, 0, 0, '기점', 0], [21000, 1200, 0, 0, '종점', 1]];
  const a = ['', '', '', 100, 120], b = ['', '', '', 2100, 120];
  const route = (id, days) => [id, '가-1', 4, '기점', '종점', 0, 0, ...days, [[0, 0, 0, 1]]];
  const tile = days => ({ s, a: ['강원|양구군', '강원|인제군'], r: days.map((v, i) => route('line:' + i, v)) });
  const wd = ['06:00', '08:00', 3], sat = ['06:00', '06:00', 0];
  const rows = [{ wd, sat, sun: wd }, { wd, sat, sun: sat }, { wd, sat: wd, sun: wd }];
  const legacy = tile(rows.map(r => packedDays(r, 'seoul')));
  const compact = tile(rows.map(r => packedDays(r, 'gangwon')));
  const hits = search('gangwon', compact, a, b);
  assert.deepEqual(hits, search('gangwon', legacy, a, b));
  assert.deepEqual(hits.map(h => h.counts), [[3, 0, 3], [3, 0, 0], [3, 3, 3]]);
  assert.deepEqual(search('gangwon', compact, b, a), []);
});

test('all regional departures match source weekdays, Saturdays and Sundays', () => {
  let records = 0, inherited = 0;
  for (const region of REGIONS) {
    const dir = 'data/bus/routes/' + region + '/', out = 'public/bus/' + region + '/';
    const originals = new Map();
    for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const dataset = read(dir + file), slug = file.slice(0, -5);
      const holidays = holidayServices(region, slug, dataset);
      for (const r of dataset.routes) {
        originals.set(slug + ':' + r.id, { ...r, sun: r.sun ?? holidays.get(r.id) });
      }
    }
    for (const key of read(out + 'index.json')) {
      for (const row of read(out + 't_' + key + '.json').r) {
        const source = originals.get(row[0]);
        assert.ok(source, row[0]);
        const route = { wd: row[7], sat: row[8], sun: row[9] };
        const saturday = source.sat || source.wd;
        for (const [d, src] of [[1, source.wd], [6, saturday], [0, source.sun || saturday]]) {
          assert.deepEqual(departures(dayOf(route, d)), sourceMinutes(src), row[0] + ' day ' + d);
        }
        if (route.sat) assert.notDeepEqual(route.sat, route.wd);
        if (route.sun) assert.notDeepEqual(route.sun, route.sat || route.wd);
        if (source.sat && !route.sat) inherited++;
        if (source.sun && !route.sun) inherited++;
        records++;
      }
    }
  }
  assert.ok(inherited > 0);
  console.log({ records, inherited });
});
