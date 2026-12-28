// Offline coverage of consecutive names in the municipal bus tiles.
// These are source calls, not promises that every road fragment is loaded.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EST, joinTiles } from '../../public/traffic-ext/bus-net.js';
import { distinctRegionalCalls } from '../../public/traffic-ext/bus-service.js';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';

const locate = boundaryTowns();
const data = new URL('../../public/bus/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, data), 'utf8'));
const totals = { routes: 0, sameName: 0, separate: 0, ruralPairs: 0, ruralKnownOrder: 0 };
const changed = new Set(), rural = new Set(), towns = new Set(), districts = new Set();
let example;

for (const region of ['jeolla', 'gangwon', 'gyeongbuk', 'gyeongnam', 'jeju',
  'chungcheong', 'gyeonggi-north', 'gyeonggi-south', 'seoul']) {
  const keys = read(region + '/index.json');
  const routes = joinTiles(keys.map(key => read(region + '/t_' + key + '.json')));
  for (const route of routes.values()) {
    const { stops, id, turn, est } = route;
    if (region !== 'seoul') totals.routes++;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (a.name !== b.name) continue;
      const split = distinctRegionalCalls(route, a, b);
      if (region === 'seoul') {
        assert.equal(split, false, id);
        continue;
      }
      if (a.i + 1 === b.i) totals.sameName++;
      if (!split) continue;
      assert.equal(b.i, a.i + 1, id);
      assert.ok(a.name && a.name !== '공공시설' && !a.via && !b.via, id);
      assert.ok(!turn || (a.i !== turn && b.i !== turn), id);
      const distance = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(distance >= 100 && b.d > a.d, id);
      totals.separate++;
      changed.add(id);
      if (id === 'hampyeong:49' && a.i === 49) {
        example = [a.name, b.name, Math.round(distance), Math.round(b.d - a.d)];
      }
      // Attribute the pair to its first platform, including island towns.
      const area = locate(a.x, a.z);
      if (!area || !/[읍면]$/.test(area)) continue;
      totals.ruralPairs++;
      if (!(est & EST.stops)) totals.ruralKnownOrder++;
      rural.add(id);
      towns.add(area);
      districts.add(area.slice(0, area.lastIndexOf('|')));
    }
  }
}

assert.deepEqual(example, ['문암', '문암', 428, 535]);
console.log({ ...totals, changedRoutes: changed.size, ruralRoutes: rural.size,
  townships: towns.size, districts: districts.size, example });
