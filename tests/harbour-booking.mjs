import assert from 'node:assert/strict';
import { nextBoat, quote, elapsed } from '../public/harbours/booking.js';
import { LINES } from '../public/harbours/ports.js';
const line = id => LINES.find(l => l.id === id);
const day = '2026-12-30', west = line('baengnyeong');
const original = globalThis.__game;
try {
  globalThis.__game = { weekday: 3 };
  const first = nextBoat(west, 0, day, 8.5);
  assert.equal(first.time, '08:30');
  assert.equal(quote(west, 0, null, day, first).won, 66500);
  const second = nextBoat(west, 0, day, 8.52);
  assert.equal(second.time, '12:30');
  assert.equal(quote(west, 0, null, day, second).won, 71700);
  assert.equal(quote(west, 0, { age: 30, region: '인천 연수구' }, day, second).won, 1500);
  assert.equal(quote(west, 0, { age: 0 }, day, second).won, 0);
  assert.equal(elapsed(west, second, day, 12), 270);
  assert.equal(elapsed(west, second, day, 15), 240);
  const later = nextBoat(west, 1, '2026-12-31', 18);
  assert.equal(later.day, '2027-01-01');
  assert.equal(later.time, '07:00');
  assert.equal(elapsed(west, later, '2026-12-31', 18), 13 * 60 + 240);
  globalThis.__game.weekday = 6;
  const jeju = line('jeju'), boat = nextBoat(jeju, 0, '2026-12-26', 7);
  assert.equal(quote(jeju, 0, null, '2026-12-26', boat).won, 38800);
  assert.equal(nextBoat(line('ulleung2'), 0, day, 10), null);
  assert.equal(elapsed(line('ulleung2'), null, day, 10), line('ulleung2').min);
} finally { globalThis.__game = original; }
console.log('Published ferry bookings, directional fares, day rollover and simulated routes passed');
