// The free clock can celebrate New Year before real midnight. Saved
// citizens already advanced the calendar and must not skip 1 January.
import assert from 'node:assert/strict';
import { nextGameDay, setGameDay } from '../public/lib/game-day.js';
import { createVisitDay } from '../public/visit/visit-day.js';
import { newYear } from '../public/visit/east/when.js';
import { createGuide } from '../public/skywalks/guide.js';
import { today, hour } from '../public/mountains/state.js';
import { climb } from '../public/mountains/record.js';

const real = Date.parse('2026-12-29T15:00:00+09:00');
const previous = globalThis.__game, now = Date.now;
const game = { clockH: 12, st: { pos: { x: 100, z: 100 } },
  manifest: { origin: { lat: 37, lon: 128, kx: 88000, kz: 111000 } } };
const K = { G: () => game, hour, kept: {} };
const bridge = { len: 60, fee: 2000, shut: 5 };
try {
  Date.now = () => real;
  globalThis.__game = game;
  const clock = createVisitDay();
  const guide = createGuide(K, bridge, { x: 0, z: 0, yaw: 0 }, []);
  const book = {};
  const tick = () => {
    guide.step(1, null);
    const d = clock.step(hour(), real);
    const top = today();
    assert.equal(guide.day.n, d.n);
    assert.deepEqual(top, { y: d.y, m: d.m, d: d.d, week: d.dow, no: d.n });
    return d;
  };
  assert.equal(tick().md, '1229');
  setGameDay('2026-12-31', true);
  game.clockH = () => 23.9;
  const eve = tick();
  assert.equal(newYear(eve), 'eve');
  K.kept.ticket = eve.n;
  assert.equal(guide.closed, false);
  assert.equal(climb(book, 'jiri', today().no).times, 1);
  assert.equal(climb(book, 'jiri', today().no), null);

  nextGameDay();
  game.hour = .1;
  assert.equal(hour(), .1);
  assert.equal(newYear(tick()), 'day');
  assert.equal(guide.state, 'rest');
  assert.equal(climb(book, 'jiri', today().no).times, 2);
  game.hour = 12;
  assert.equal(tick().md, '0101');
  assert.equal(climb(book, 'jiri', today().no), null);
  nextGameDay();
  assert.equal(tick().md, '0102');
  assert.equal(guide.state, 'open');
  assert(guide.closed, 'old ticket no longer opens the bridge');
  K.kept.ticket = guide.day.n;
  assert(!guide.closed);

  setGameDay('2028-02-29', true);
  assert.equal(tick().md, '0229');
  game.online = { hour: 0 };
  game.hour = 0;
  assert.equal(tick().md, '1229');
  game.online = null;
  assert.equal(tick().md, '0229');
  setGameDay(null, true);
  assert.equal(clock.step(23, real).md, '1229');
  assert.equal(clock.step(.2, real).md, '1230');
  assert.equal(clock.step(12, real).md, '1229');

  // A summit counts once on each Korean date, including an earlier online
  // day. Returning to either clock or restoring a save is not a new climb.
  const day = Date.parse('2028-02-28') / 864e5;
  const realDay = offset => { Date.now = () => (day + offset) * 864e5 - 9 * 36e5; };
  const savedDay = offset => {
    game.online = null;
    setGameDay(new Date((day + offset) * 864e5).toISOString().slice(0, 10), true);
  };
  realDay(0);
  savedDay(1);
  let record = {};
  const reach = () => climb(record, 'jiri', today().no);
  assert.equal(reach().times, 1);
  game.online = { hour: 0 };
  assert.equal(reach().times, 2);
  assert.deepEqual(record.done.jiri, [day + 1, 2, day]);
  game.online = null;
  assert.equal(reach(), null);
  savedDay(4);
  assert.equal(reach().times, 3);
  savedDay(5);
  assert.equal(reach().times, 4);
  record = JSON.parse(JSON.stringify(record));
  game.online = { hour: 0 };
  assert.equal(reach(), null);
  realDay(1);
  assert.equal(reach(), null);
  realDay(2);
  assert.equal(reach().times, 5, 'a skipped date remains available');
  assert.deepEqual(record.done.jiri, [day + 1, 5, day + 2, day + 4, day + 5]);
  game.online = null;
  assert.equal(reach(), null);
  game.online = { hour: 0 };
  realDay(4);
  assert.equal(reach(), null);
  realDay(5);
  assert.equal(reach(), null);
  realDay(6);
  assert.equal(reach().times, 6);
  assert.deepEqual(record.done.jiri, [day + 1, 6, day + 6], 'no interval after real time catches up');

  // Old saves remember only their first and last dates. Do not assume that
  // the player climbed every day between them or award a second first visit.
  record = { done: { jiri: [day + 6, 2, day + 9] } };
  assert.equal(reach(), null);
  savedDay(9);
  assert.equal(reach(), null);
  savedDay(7);
  assert.deepEqual(reach(), { first: false, times: 3, got: 1, all: false });
  savedDay(9);
  assert.equal(reach(), null);

  // Ordinary daily visits stay at three numbers. A run of future climbs
  // needs one extra pair, independent of its length.
  record = {};
  game.online = { hour: 0 };
  for (let i = 0; i < 40; i++) {
    realDay(i);
    assert.equal(reach().times, i + 1);
    assert.equal(record.done.jiri.length, 3);
  }
  record = {};
  for (let i = 40; i < 80; i++) {
    savedDay(i);
    assert.equal(reach().times, i - 39);
  }
  assert.deepEqual(record.done.jiri, [day + 40, 40, day + 79, day + 41, day + 78]);
} finally {
  setGameDay(null, true);
  Date.now = now;
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
console.log('Saved summit, footbridge and east coast dates agree across clocks');
