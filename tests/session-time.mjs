import assert from 'node:assert/strict';
import { sessionTime, seoulHour } from '../src/session-time.js';

let now = Date.UTC(2026, 11, 12, 14, 59), connected = false;
const draws = [];
const game = {
  online: { get hour() { if (connected) return seoulHour(now); } },
  env: {
    tod: 'night', pinnedTod: 'night',
    pinTod(id) { this.pinnedTod = id; this.tod = 'noon'; },
    syncTime(id) { draws.push(id); this.tod = id; },
  },
};
const sync = sessionTime(game);
game.hour = 12.5;
sync();
assert.equal(game.env.pinnedTod, 'night');
connected = true;
sync();
assert.equal(game.env.pinnedTod, '');
assert.equal(Math.floor(game.hour * 60), 1439);
game.hour = 17;
now += 60000;
sync();
assert.equal(game.hour, 0);
const midnight = now;
for (const [h, expected] of [[6.49, 'night'], [6.5, 'morning'], [10, 'noon'], [17, 'sunset'], [19.5, 'night'], [24, 'night']]) {
  now = midnight + h * 36e5;
  sync();
  assert.equal(game.env.tod, expected);
}
assert.deepEqual(draws, ['night', 'morning', 'noon', 'sunset', 'night']);
connected = false;
sync();
assert.equal(game.hour, 12.5);
assert.equal(game.env.tod, 'noon');
assert.equal(draws.length, 6);
console.log('OK: Seoul time at midnight, after suspension, at sky transitions and on exit');
