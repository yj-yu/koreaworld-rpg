import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { createViewCore } from '../public/journey/view-core.js';
import { createCityCore } from '../public/journey/city-core.js';
import { createPhotoCore } from '../public/journey/photo-core.js';
import { createMarketCore } from '../public/journey/market-core.js';
import { scenicSpots } from '../public/journey/scenic-core.js';
import { nearbyStops, cityOrigins, ALL, MARKET, DISCOVERY, VIEW, PHOTO } from '../public/journey/itinerary-stops.js';
import { RADII, MIN_GAP, orderStops, planTrip, restoreTrip, swapStop } from '../public/journey/itinerary-core.js';
import { midnight, localDay } from '../public/journey/itinerary-pin.js';

const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const core = createCityCore(CITY_DATA, toXZ);
const photo = createPhotoCore(PHOTO_DATA, toXZ, core.saved);
const market = createMarketCore(MARKET_DATA, toXZ);
const view = createViewCore(VIEW_DATA, toXZ, core.saved, VIEW_TOP);
const scenic = scenicSpots(CITY_DATA.cities, toXZ, {
  projected: core.cities, skipCities: PHOTO_DATA.cities.map(c => c.id), avoid: [...photo.spots, ...view.views],
});
const cd = { core, photo, view, scenic, market };
const before = JSON.stringify(core.saved);
const origins = cityOrigins(core.cities);
const fixed = Date.parse('2026-12-12T10:00:00+09:00');
const selected = { radius: 15000, mask: ALL, date: fixed };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
assert.equal(origins.size, CITY_DATA.cities.length);
const regions = new Set(), rich = new Set();
let combined = 0, routes = 0, altered = 0;
for (const origin of origins.values()) {
  for (const radius of RADII) {
    const candidates = nearbyStops(cd, { ...selected, radius, origin });
    const route = planTrip(origin, candidates, radius, 4);
    const path = route.legs.map(leg => leg.stop);
    assert.ok(path.length <= 4 && route.total <= 2 * radius + 1e-6);
    if (path.length && radius === 30000) regions.add(origin.name);
    if (path.length >= 3 && radius === 30000) rich.add(origin.name);
    assert.deepEqual(planTrip(origin, [...candidates], radius, 4), route);
    const pinned = restoreTrip(origin, candidates, radius, 4, path.map(q => q.key));
    if (path.length) assert.deepEqual(pinned, route);
    for (const [i, spot] of path.entries()) {
      assert.ok(gap(origin, spot) <= radius && spot.mask);
      assert.equal(route.legs[i].metres, gap(path[i - 1] || origin, spot));
      assert.ok(path.slice(0, i).every(p => p.name !== spot.name && gap(spot, p) >= MIN_GAP));
      if ((spot.mask & DISCOVERY) && (spot.mask & PHOTO)) combined++;
      if (spot.mask & MARKET) assert.ok(market.today(fixed).some(m => m.name === spot.name));
      if (spot.mask & VIEW) assert.ok(view.views.some(v => v.tx === spot.x && v.tz === spot.z));
      const alt = swapStop(origin, route, candidates, radius, spot.key, []);
      if (!alt) continue;
      altered++;
      assert.equal(alt.legs.length, path.length);
      assert.ok(alt.total <= radius * 2 + 1e-6);
      assert.ok(!alt.legs.some(leg => leg.stop === spot));
      assert.ok(path.every(p => p === spot || alt.legs.some(leg => leg.stop === p)));
    }
    routes++;
  }
}
assert.ok(regions.size > 140 && rich.size > 120 && combined && altered);
for (const m of market.markets) {
  const spec = { origin: m, radius: 5000, mask: MARKET };
  for (let i = 0; i < 10; i++) {
    const date = midnight(localDay(fixed) + i);
    const found = nearbyStops(cd, { ...spec, date }).some(q => q.name === m.name);
    assert.equal(found, market.isDay(m, date), m.name);
  }
}
for (const point of [...scenic, ...photo.spots]) {
  const found = nearbyStops(cd, { origin: point, radius: 5, mask: PHOTO, date: fixed });
  assert.ok(found.length && found.every(q => q.mask === PHOTO));
}
for (const v of view.views) {
  const origin = { x: v.tx, z: v.tz };
  assert.ok(nearbyStops(cd, { ...selected, origin, radius: 1, mask: VIEW }).some(q => q.name === v.name));
}
assert.equal(JSON.stringify(core.saved), before);
const start = { x: 0, z: 0 };
const synthetic = [{ x: 3, z: 0 }, { x: 1, z: 0 }, { x: 2, z: 0 }, { x: -1, z: 0 }];
assert.equal(orderStops(start, synthetic).total, 5, 'shortest open route, no return leg');
assert.throws(() => orderStops(start, Array(6)));
assert.deepEqual(planTrip(start, [], 5000, 3), { total: 0, legs: [] });
console.log('[PASS] local itineraries', { routes, areas: regions.size, threeStops: rich.size, combined, altered });
