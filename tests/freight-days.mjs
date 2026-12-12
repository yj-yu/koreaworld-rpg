// Regional freight by day (public/traffic-ext/freight.js restDay): on Sundays and public holidays no construction trucks and no evening
// parcel rounds (box vans, 1 t trucks), meal delivery bikes still run; Saturdays work as weekdays.
// Run: node tests/freight-days.mjs
import assert from 'node:assert/strict';
import { createFreight, restDay } from '../public/traffic-ext/freight.js';

const F = createFreight({ assetUrl: p => new URL('../public/' + p, import.meta.url).href, origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, region: () => null });
const day = wd => { globalThis.__game = { weekday: wd }; return restDay(); };
assert.deepEqual([0, 1, 3, 5, 6].map(day), [true, false, false, false, false]);
globalThis.__game = { weekday: 0 };
assert.equal(F.vanW('kcar_box', 19.5), 1, 'no parcel rounds on Sunday');
assert.equal(F.on('site', 0, 0, 10), false, 'no construction trucks on Sunday');
globalThis.__game = { weekday: 3 };
assert.equal(F.vanW('kcar_box', 19.5) >= 1, true);
assert.equal(F.vanW('taxi', 19.5), 1);
// Christmas (a Friday in 2026) is a rest day with the real calendar
delete globalThis.__game;
const realNow = Date.now; Date.now = () => Date.parse('2026-12-25T10:00:00+09:00'); globalThis.__game = { x: 1 };
assert.equal(restDay(), true); Date.now = () => Date.parse('2026-12-24T10:00:00+09:00'); globalThis.__game = { x: 2 };
// cached for 5 s unless __game.weekday changes: force a fresh read
globalThis.__game = { weekday: 4 }; restDay(); delete globalThis.__game.weekday; assert.equal(restDay(), false);
Date.now = realNow;
console.log('[PASS] freight by day: Sundays and holidays without building site trucks and parcel rounds');
