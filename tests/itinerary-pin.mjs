import assert from 'node:assert/strict';
import { ALL } from '../public/journey/itinerary-stops.js';
import { orderStops, restoreTrip } from '../public/journey/itinerary-core.js';
import { localDay, midnight, dayLabel, readPin, writePin, snapshot, STORAGE_KEY } from '../public/journey/itinerary-pin.js';

const time = Date.parse('2028-02-28T15:00:00.000Z');
const today = localDay(time);
assert.equal(dayLabel(today), '02-29');
assert.equal(dayLabel(localDay(time - 1)), '02-28');
assert.equal(dayLabel(today + 1), '03-01');
assert.equal(midnight(today), time);
assert.equal(dayLabel(localDay(Date.parse('2028-12-31T15:00:00Z'))), '01-01');

const data = new Map();
const storage = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
const denied = { getItem() { throw Error(); }, setItem() { throw Error(); } };
const origin = { x: 120, z: 20 };
const origins = new Map([['a', origin]]);
const options = { origin, city: '', radius: 5000, mask: ALL, limit: 3, day: today + 1 };
const stops = [0, 1, 2].map(i => ({ x: 360 * i, z: 100, name: 'Test site ' + i, key: String(i) }));
const route = orderStops(origin, stops);
const raw = snapshot(options, route);
assert.ok(raw.length < 256 && !raw.includes('Test site'));
assert.equal(writePin(raw, denied), false);
assert.equal(readPin(origins, today, denied), null);
assert.ok(writePin(raw, storage));
assert.equal(data.size, 1);
assert.equal(data.get(STORAGE_KEY), raw);
const saved = readPin(origins, today, storage);
assert.deepEqual(saved.origin, origin);
assert.deepEqual(restoreTrip(saved.origin, stops, saved.radius, saved.limit, saved.keys), route);
assert.equal(restoreTrip(origin, stops.slice(1), 5000, 3, saved.keys), null);
assert.equal(restoreTrip(origin, stops, 5000, 3, ['1', '1']), null);
assert.equal(restoreTrip(origin, stops, 5000, 3, ['3']), null);
assert.equal(readPin(origins, today + 2, storage), null, 'expired');
assert.ok(readPin(origins, today + 1, storage), 'still valid on planned date');
assert.ok(writePin(snapshot({ ...options, city: 'a' }, route), storage));
assert.equal(readPin(origins, today, storage).origin, origin);
for (const patch of [{ radius: 0 }, { day: today + 7 }, { mask: ALL + 1 }, { x: null }, { z: 1e8 },
  { city: 'bad' }, { keys: [1, 2] }, { keys: [] }, { keys: ['x'.repeat(1100)] }, { limit: 6 }]) {
  writePin(JSON.stringify({ ...JSON.parse(raw), ...patch }), storage);
  assert.equal(readPin(origins, today, storage), null);
}
writePin('malformed', storage);
assert.equal(readPin(origins, today, storage), null);
writePin(null, storage);
assert.equal(data.size, 0);
console.log('[PASS] itinerary date boundaries, explicit pins, blocked storage and stale slots');
