#!/usr/bin/env node
// Regional taxi demand by hour (public/traffic-ext/taxi-demand.js, used by regional.js nightTaxi and the taxi ranks):
//  1. the hour windows: downtowns every night 23:00 to 02:00, stations round the first (05:00 to 07:00) and last trains (23:30 to 01:00);
//  2. places: the station files load (KTX and metro), full near a station or downtown, nothing far away or at noon;
//  3. regional.js nightTaxi: a Wednesday downtown at 00:30 now runs taxis, Wednesday 23:00 stays as before, a Friday night is still more;
//  4. a taxi rank downtown takes more fares at 00:30 than at 22:00 on a Wednesday.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as TD from '../public/traffic-ext/taxi-demand.js';
import { NIGHT_SPOTS, NIGHT_TAXI } from '../public/traffic-ext/nightlife.js';
import { createTaxiRanks, nightTaxi, demandAt } from '../public/traffic-ext/regional.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const near = (a, b) => Math.abs(a - b) < 1e-9;

// 1) hours
for (const [h, v] of [[22, 0], [23, 0], [23.25, 0.5], [23.5, 1], [0, 1], [1.5, 1], [1.75, 0.5], [2, 0], [12, 0], [NaN, 0]]) assert.ok(near(TD.nightAnyTime(h), v), `night ${h}: ${TD.nightAnyTime(h)}`);
for (const [h, v] of [[4.9, 0], [5.25, 0.5], [5.5, 1], [6.5, 1], [6.75, 0.5], [7, 0], [12, 0], [23.5, 0], [23.625, 0.5], [23.75, 1], [0.5, 1], [0.75, 0.5], [1, 0]]) assert.ok(near(TD.stationTime(h), v), `station ${h}: ${TD.stationTime(h)}`);
console.log('[PASS] 1. hours: downtowns 23:00 to 02:00, stations 05:00 to 07:00 and 23:30 to 01:00');

// 2) places, with the station files read the way a page fetches them
const realFetch = globalThis.fetch;
globalThis.fetch = async u => { const f = new URL(u); return fs.existsSync(f) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) } : { ok: false }; };
const D = TD.createTaxiDemand(toXZ), n = await D.load(new URL('../public/traffic-ext/regional.js', import.meta.url).href);
globalThis.fetch = realFetch;
const ktx = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props-ext/ktx-stations.json'), 'utf8')).s, metro = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props-ext/regional-metro.json'), 'utf8')).s;
assert.equal(n, ktx.length + metro.length, `stations loaded ${n}`);
const [, bx, bz] = ktx.find(s => s[0] === '부산역');
assert.ok(near(D.at(bx, bz, 0.25).taxi, TD.STATION_TAXI) && /부산역/.test(D.at(bx, bz, 0.25).why), 'Busan station after the last trains');
assert.ok(near(D.at(bx, bz, 5.75).rank, TD.STATION_RANK), 'Busan station rank at the first trains');
assert.equal(D.at(bx, bz, 12).taxi, 0, 'nothing extra at noon');
assert.ok(D.at(bx + TD.STATION_R + TD.STATION_FADE / 2, bz, 0.25).taxi > 0 && D.at(bx + TD.STATION_R + TD.STATION_FADE / 2, bz, 0.25).taxi < TD.STATION_TAXI, 'fades past the station');
const [sx, sz] = toXZ(NIGHT_SPOTS[0][1], NIGHT_SPOTS[0][2]);
assert.ok(D.at(sx, sz, 1).taxi >= TD.NIGHT_ANY_TAXI, 'downtown at 01:00');
// a point 3 km from every station and downtown
let far = null;
for (let k = 1; k < 40 && !far; k++) { const x = bx + k * 1500, z = bz + k * 700; if (D.place.station(x, z).w === 0 && D.place.downtown(x, z).w === 0) far = [x, z]; }
assert.ok(far && D.at(far[0], far[1], 0.25).taxi === 0 && D.at(far[0], far[1], 1).taxi === 0, 'nothing far from stations and downtowns');
console.log(`[PASS] 2. places: ${ktx.length} KTX + ${metro.length} metro stations; Busan station 00:15 taxi ${D.at(bx, bz, 0.25).taxi}, 05:45 rank ${D.at(bx, bz, 5.75).rank}; Seomyeon 01:00 ${D.at(sx, sz, 1).taxi.toFixed(2)}`);

// 3) regional.js nightTaxi (node: downtowns only, no page to fetch the stations)
globalThis.__game = { weekday: 3 };
const wed23 = nightTaxi(sx, sz, 23, O), wed0030 = nightTaxi(sx, sz, 0.5, O);
globalThis.__game.weekday = 5; const fri23 = nightTaxi(sx, sz, 23, O);
assert.equal(wed23, 0, 'Wednesday 23:00 as before');
assert.ok(near(wed0030, TD.NIGHT_ANY_TAXI), `Wednesday 00:30 downtown ${wed0030}`);
assert.ok(near(fri23, NIGHT_TAXI) && fri23 > wed0030, 'a Friday night is still more');
globalThis.__game.weekday = 3; nightTaxi(sx, sz, 0.5, O);
assert.ok(near(demandAt(sx, sz).rank, TD.NIGHT_ANY_RANK), 'rank boost downtown at 00:30');
console.log(`[PASS] 3. nightTaxi at Seomyeon: Wednesday 23:00 ${wed23}, 00:30 ${wed0030}; Friday 23:00 ${fri23}`);

// 4) a rank at Seomyeon on a Wednesday: 00:30 against 22:00 (same harness as tests/korea-nightlife.mjs part 4)
const fares = h => {
  globalThis.__game.weekday = 3; nightTaxi(sx, sz, h, O);
  const R = createTaxiRanks(), slots = []; for (let i = 0; i < 6; i++) slots.push([0, sx, sz - i * 5.6, 0]);
  const crowd = []; for (let i = 0; i < 40; i++) crowd.push({ isCrowd: true, x: sx - 6 - (i % 5) * 3, z: sz - 10 + (i / 5 | 0) * 4, y: 0 });
  let t = 0;
  const ctx = { side: () => 1, unseen: () => true, launch: () => true, capture: null, setSlot() {}, park() {}, stopIfOn() {}, nearCitizen: (x, z, r) => crowd.find(a => !a.ab && !a.st && Math.hypot(a.x - x, a.z - z) < r) || null, ktx: () => [], pnow: () => t };
  R.set(slots, ctx);
  for (; t < 600; t += 0.1) { R.frame(0.1, t, ctx); for (const a of crowd) if (a.st && !a.ab) { const dx = a.st.x - a.x, dz = a.st.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, 0.13); if (d > 1e-6) { a.x += dx / d * s; a.z += dz / d * s; } } }
  return R.stats;
};
const late = fares(0.5), eve = fares(22);
assert.ok(late.departs >= eve.departs + 2 && late.boosted > 0, `more fares at 00:30 (${late.departs} against ${eve.departs})`);
console.log(`[PASS] 4. taxi rank at Seomyeon, Wednesday, 10 min: ${late.departs} fares at 00:30, ${eve.departs} at 22:00`);

// 5) The journey uses the signed entrance, which can be well away from the
// platform. Include every non-Seoul entrance in the ordinary train windows.
{
  const { RAIL_DATA } = await import('../public/journey/rail-data.js');
  const { eachRailPoint } = await import('../public/journey/rail-points.js');
  const existing = TD.createTaxiDemand(toXZ, D.stations.slice(0, n));
  const count = await D.loadRail();
  assert.equal(await D.loadRail(), count);
  let covered = 0, added = 0, newlyServed = 0;
  eachRailPoint(RAIL_DATA, (name, lat, lon) => {
    const [x, z] = toXZ(lat, lon);
    if (['서울역', '용산', '수서', '청량리'].includes(name)) {
      assert.deepEqual(D.at(x, z, 6), existing.at(x, z, 6));
      return;
    }
    covered++;
    const prior = existing.place.station(x, z).w;
    if (prior < 1) added++;
    if (!prior) newlyServed++;
    for (const h of [5.75, 23.75, 0.25]) {
      const demand = D.at(x, z, h);
      assert.equal(demand.taxi, TD.STATION_TAXI, name);
      assert.equal(demand.rank, TD.STATION_RANK, name);
      assert.equal(demand.w, 1, name);
    }
    for (const h of [12, 22.5]) assert.deepEqual(D.at(x, z, h), existing.at(x, z, h), name);
  });
  assert.equal(count, n + added);
  assert.ok(newlyServed > 150);
  console.log('[PASS] rail exits', { covered, added, newlyServed });
}

// 6) A damaged response cannot partially replace the station list. A busy
// rank and nearby walkers can poll while the single retry is in flight.
{
  const previousNow = Date.now, base = new URL('../public/traffic-ext/regional.js', import.meta.url);
  let now = 1000, k = 0, m = 0;
  try {
    Date.now = () => now;
    globalThis.fetch = async url => {
      if (url.pathname.endsWith('/regional-metro.json')) {
        m++;
        return { ok: true, json: async () => ({ s: metro }) };
      }
      k++;
      return { ok: true, json: async () => ({ s: k === 1 ? [ktx[0], null] : ktx }) };
    };
    const partial = TD.createTaxiDemand(toXZ);
    assert.equal(await partial.load(base), metro.length);
    assert.equal(partial.place.station(bx, bz, true).w, 0);
    partial.at(bx, bz, 6);
    await partial.loadRail();
    assert.equal(partial.place.station(bx, bz, true).w, 0);
    assert.equal(k, 1);
    now += 60000;
    partial.at(bx, bz, 12);
    assert.equal(k, 1);
    for (let i = 0; i < 30; i++) partial.at(bx, bz, 22.5);
    await partial.load(base);
    assert.deepEqual([k, m], [2, 1]);
    assert.equal(partial.stations.length, D.stations.length);
    assert.equal(partial.at(bx, bz, 22.5).taxi, TD.STATION_TAXI);
  } finally {
    Date.now = previousNow;
    globalThis.fetch = realFetch;
  }
}
