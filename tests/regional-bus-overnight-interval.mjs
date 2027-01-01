import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBusService, trips } from '../public/traffic-ext/bus-service.js';
import { dayOf, departures, joinTiles } from '../public/traffic-ext/bus-net.js';

const route = (file, id) => {
  const tile = JSON.parse(readFileSync(new URL('../public/bus/' + file + '.json', import.meta.url)));
  const r = joinTiles([tile]).get(id);
  assert.ok(r, id);
  return r;
};
const siheung = route('gyeonggi-south/t_-1_0', 'siheung:224000052');
const dongducheon = route('gyeonggi-north/t_0_-1', 'dongducheon:207000027');
const sejong = route('chungcheong/t_3_13', 'sejong:B2');
const tongyeong = route('gyeongnam/t_14_36', 'tongyeong:672-1');

function clock(days, minute) {
  const service = createBusService({
    origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 }, get: async () => null
  });
  service.tick({ x: 0, z: 0, hour: minute / 60, days, dt: 0, fleet: [], real: true });
  return service;
}

// The board still has Friday's 24:55 departure. The Saturday schedule
// has fewer buses, but its interval applies only after Friday finishes.
const saturday = clock([5, 6, 0], 10);
assert.ok(trips(siheung, [5, 6, 0]).includes(55));
assert.equal(saturday.headway(siheung), 24);
assert.equal(saturday.headway(sejong), 8);
saturday.skip(45);
assert.equal(saturday.headway(siheung), 24);
saturday.skip(.01);
assert.equal(saturday.headway(siheung), 35);
saturday.dispose();

// Compare the natural clock with a skip across midnight, including a
// holiday that follows a weekday. Use expanded times as an independent
// reference for both frequency-based and explicit departures.
const explicit = { wd: [380, 1445, 1470, -1], sat: [345, 355, 2], sun: [0, 0, 0] };
for (const days of [[5, 6, 0], [6, 0, 1], [4, 0, 6], [0, 1, 2]]) {
  const skip = clock(days, 1430);
  for (const t of [0, 5, 6, 10, 30, 50, 55, 60, 120, 250, 345, 355, 600, 1380]) {
    skip.skip(1440 + t - skip.minute);
    const natural = clock([days[1], days[2], 2], t);
    for (const r of [siheung, dongducheon, sejong, tongyeong, explicit]) {
      const prev = departures(dayOf(r, days[1])).map(m => m - 1440);
      const current = departures(dayOf(r, days[2]));
      const times = (!current.length || t < current[0]) && prev[0] <= t && t <= prev.at(-1)
        ? prev : current;
      const i = times.findIndex(m => m >= t);
      const at = i < 0 ? times.length - 1 : Math.max(1, i);
      const expected = times.length < 2 ? times.length * 1440 : Math.max(1, Math.round(times[at] - times[at - 1]));
      assert.equal(skip.headway(r), expected, (r.id || 'explicit') + ' skipped to ' + t);
      assert.equal(natural.headway(r), expected, (r.id || 'explicit') + ' at ' + t);
    }
    natural.dispose();
  }
  skip.dispose();
}
console.log('Overnight regional service intervals passed');
