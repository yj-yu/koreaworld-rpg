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
import { RADII, MIN_GAP, orderStops, planTrip, restoreTrip, swapStop, canSwapStop } from '../public/journey/itinerary-core.js';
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
      assert.equal(canSwapStop(origin, route, candidates, radius, spot.key, []), !!alt);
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

// Rounded game metres relative to Gangneung. The shortest four-stop order
// after dropping Gyeongpodae runs the wrong way to finish at Daegwallyeong.
const coast = [
  ['경포대', 1801, -4789], ['경포해변', 2868, -4826], ['초당동', 3719, -3892],
  ['강릉역', 2053, -1354], ['굴산사지', 1039, 5012], ['양떼목장', -10915, 7079],
].map(([name, x, z]) => ({ key: name, name, x, z, mask: DISCOVERY }));
const original = orderStops(start, coast.slice(0, 5));
const replacement = swapStop(start, original, coast, 15000, '경포대', []);
assert.deepEqual(replacement, orderStops(start, coast.slice(1)));
assert.ok(replacement.total <= 30000);
assert.equal(canSwapStop(start, original, coast, 15000, '경포대', ['양떼목장']), false);
assert.equal(swapStop(start, original, coast, 15000, '경포대', ['양떼목장']), null);
assert.equal(canSwapStop(start, original, coast, 15000, '양떼목장', []), false);

// Probing a dense district must stop as soon as a legal option is known.
function* probeChoices() {
  yield coast[0];
  throw Error('Unnecessary scan past the first feasible replacement');
}
assert.equal(canSwapStop(start, replacement, probeChoices(), 15000, '양떼목장', []), true);

// Namhae Geumsan has separate discovery and summit coordinates. A different
// marker for the same site should not be the only reason to offer a swap.
const peak = { ...coast[0], name:'남해 금산', key:'peak', mask:VIEW };
const marker = { ...peak, x:peak.x+300, key:'photograph', mask:PHOTO };
const lonePeak = orderStops(start, [peak]);
assert.equal(canSwapStop(start, lonePeak, [peak, marker], 15000, peak.key, []), false);
assert.equal(swapStop(start, lonePeak, [peak, marker], 15000, peak.key, []), null);
assert.equal(swapStop(start, lonePeak, [marker, coast[1]], 15000, peak.key, []).legs[0].stop, coast[1]);

// Separation applies even if the best insertion is before the retained stop.
// Keep the strict 150 m boundary and reject a repeated name or key anywhere.
const retained = { key: 'heritage', name: 'stone gate', x: 1000, z: 1000, mask: DISCOVERY };
const departing = { key: 'market', name: 'market', x: 2200, z: 1000, mask: MARKET };
const paired = orderStops(start, [retained, departing]);
const other = { key: 'park', name: 'park', x: 700, z: 1000, mask: DISCOVERY };
for (const bad of [
  { ...other, key: retained.key },
  { ...other, name: retained.name },
  { ...other, x: retained.x - 90, z: retained.z - 119.99 },
]) {
  assert.equal(canSwapStop(start, paired, [bad], 5000, departing.key, []), false);
  assert.equal(swapStop(start, paired, [bad], 5000, departing.key, []), null);
}
const edge = { ...other, x: retained.x - 90, z: retained.z - 120 };
assert.equal(Math.hypot(edge.x - retained.x, edge.z - retained.z), MIN_GAP);
assert.equal(canSwapStop(start, paired, [edge], 5000, departing.key, []), true);
assert.deepEqual(swapStop(start, paired, [edge], 5000, departing.key, []), orderStops(start, [retained, edge]));

console.log('[PASS] local itineraries', { routes, areas: regions.size, threeStops: rich.size, combined, altered });

// The combined point wins the first choice, but visiting both sides
// even in the cheaper order would cost 10.2 km in a 10 km budget. Rebuild only
// an automatic suggestion and preserve the original kinds of activity.
const split = [
  ['west',-3800,DISCOVERY|PHOTO], ['east',3200,DISCOVERY],
  ['bridge',3500,PHOTO], ['end',3800,DISCOVERY],
].map(([key,x,mask])=>({key,name:key,x,z:0,mask}));
const filled = planTrip(start,split,5000,3);
assert.deepEqual(filled.legs.map(l=>l.stop.key),['east','bridge','end']);
assert.equal(filled.total,3800);
const unique = [{...split[0],mask:DISCOVERY|VIEW},...split.slice(1)];
assert.deepEqual(planTrip(start,unique,5000,3).legs.map(l=>l.stop.key),['west']);
assert.deepEqual(restoreTrip(start,split,5000,3,['west']).legs.map(l=>l.stop.key),['west']);

// Leaving out just one western stop keeps the other one in the way.
// Three distinct places on the opposite side fit, even with a duplicate
// label and another marker too close to count as a separate visit.
const forks = [
  ['a', -3300], ['b', -3500], ['c', 3900], ['d', 4100],
  ['e', 4300], ['e', 4500], ['near', 4400],
].map(([name, x]) => ({ key: String(x), name, x, z: 0, mask: PHOTO }));
const retreat = planTrip(start, forks, 5000, 5);
assert.deepEqual(retreat.legs.map(l => l.stop.name), ['c', 'd', 'e']);
assert.equal(retreat.total, 4300);
assert.equal(restoreTrip(start, forks, 5000, 5, ['-3300', '-3500']).total, 3500);
assert.equal(planTrip(start, forks.map(p => p.x < 0 ? { ...p, mask: VIEW } : p), 5000, 5).total, 3500);

// In Yanggu the first four photos lead toward Inje. Turning toward
// Hwacheon instead can fit a fifth regional photograph on the same day.
const yanggu = origins.get('강원 양구군');
const photos = nearbyStops(cd, { origin: yanggu, radius: 30000, mask: PHOTO, date: fixed });
const excursion = planTrip(yanggu, photos, 30000, 5);
assert.equal(excursion.legs.length, 5);
assert.ok(excursion.total <= 60000);
assert.equal(new Set(excursion.legs.map(l => l.stop.name)).size, 5);

// More than eight options used to leave the automatic route one short
// even when five distinct stops with the requested activities fit.
for (const [city, mask] of [
  ['전남 여수시', DISCOVERY], ['전남 해남군', DISCOVERY | VIEW],
  ['경북 문경시', DISCOVERY], ['충남 부여군', DISCOVERY],
]) {
  const origin = origins.get(city);
  const points = nearbyStops(cd, { origin, radius: 30000, mask, date: fixed });
  const trip = planTrip(origin, points, 30000, 5);
  assert.equal(trip.legs.length, 5, city);
  assert.ok(trip.total <= 60000);
  assert.equal(trip.legs.reduce((bits, l) => bits | l.stop.mask, 0), mask);
  const keys = trip.legs.map(l => l.stop.key);
  assert.equal(new Set(keys).size, 5);
  assert.deepEqual(restoreTrip(origin, points, 30000, 5, keys), trip);
}

// The last bit of a 16-point set must still block the same marker.
const repeats = Array.from({ length: 16 }, (_, i) => ({
  name: 'same', key: String(i), x: i * 200, z: 0, mask: PHOTO,
}));
assert.equal(planTrip(start, repeats, 5000, 5).legs.length, 1);
