// node --test tests/countryside-game-clock.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countryEnv } from '../public/countryside/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { sites as yards } from '../public/countryside/yard/index.js';
import { dateOf } from '../public/countryside/town/calendar.js';
import { timeOf } from '../public/countryside/stream/calendar.js';
import { yearOf } from '../public/countryside/cemetery/calendar.js';
import { realKey, setGameDay } from '../public/lib/game-day.js';

function setup(t, localTime) {
  const previous = globalThis.__game;
  const game = globalThis.__game = {};
  t.mock.method(Date, 'now', () => Date.parse(localTime + '+09:00'));
  t.after(() => {
    setGameDay(null, true);
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  });
  const env = countryEnv({}, () => assert.fail('unexpected file request'), Promise.resolve(null));
  return { env, game };
}

test('yard drying follows daylight on the game clock, still stops in rain and at night', t => {
  const { env, game } = setup(t, '2026-09-15T23:00:00');
  const read = name => readFileSync(new URL('../public/data/country/' + name, import.meta.url));
  const { towns, tiles } = JSON.parse(read('index.json'));
  const key = tiles[0];
  const villages = decodeVillages(...key.split('_').map(Number), read('v_' + key + '.bin'));
  env.villages.near = () => villages;
  env.villages.town = v => {
    const [sido, county, town] = towns[v.town].split('|');
    return { sido, county, town };
  };
  const visible = () => yards(null, villages[0].x, villages[0].z, 25000, env).filter(s => s.k.startsWith('sun:'));
  assert.equal(env.hour, 23);
  assert.equal(visible().length, 0);
  game.clockH = () => 12;
  const noon = visible();
  assert.ok(noon.length > 0);
  assert.equal(timeOf(env).dark, false);
  game.weather = { mode: 'rain' };
  assert.equal(visible().length, 0);
  game.weather = null;
  game.clockH = 18;
  assert.equal(visible().length, 0);
  game.clockH = 9;
  assert.deepEqual(visible().map(s => s.k), noon.map(s => s.k));
  game.hour = 0;
  assert.equal(visible().length, 0, 'fixed midnight takes precedence over a daytime clock');
  assert.equal(timeOf(env).dark, true);
  delete game.hour;
  game.clockH = () => NaN;
  assert.equal(env.hour, 23);
});

test('a new game day changes town holidays, riverside activity and the ceremonial year immediately', t => {
  const { env, game } = setup(t, '2026-12-31T22:30:00');
  assert.equal(env.day, 364);
  assert.deepEqual(dateOf(env), { weekday: 4, holiday: false });
  setGameDay('2027-01-01', true);
  game.clockH = () => 12.25;
  assert.equal(yearOf(env), 2027);
  assert.deepEqual(dateOf(env), { weekday: 5, holiday: true });
  assert.deepEqual(timeOf(env), { day: 0, hour: 12.25, weekday: 6, dark: false });
  game.online = { hour: 22.5 };
  game.hour = game.online.hour;
  assert.deepEqual(dateOf(env), { weekday: 4, holiday: false });
  assert.equal(env.day, 364);
  assert.equal(yearOf(env), 2026);
  assert.equal(env.hour, 22.5);
  delete game.online;
  delete game.hour;
  assert.equal(env.day, 0);
  assert.equal(env.hour, 12.25);
  setGameDay('2028-02-29', true);
  assert.equal(env.day, 59);
  assert.equal(yearOf(env), 2028);
  setGameDay('2028-03-01', true);
  assert.equal(env.day, 60);
  assert.equal(env.winter, false);
  setGameDay('2028-02-29', true);
  assert.equal(env.winter, true);
  setGameDay('2028-11-30', true);
  assert.equal(env.winter, false);
  setGameDay('2028-12-01', true);
  assert.equal(env.winter, true);
});

test('KST day cache rolls over exactly and supports looking back across midnight', () => {
  const midnight = Date.parse('2027-01-01T00:00:00+09:00');
  assert.equal(realKey(midnight - 1), '2026-12-31');
  assert.equal(realKey(midnight), '2027-01-01');
  assert.equal(realKey(midnight + 1), '2027-01-01');
  assert.equal(realKey(midnight - 1), '2026-12-31');
  assert.throws(() => realKey(NaN), RangeError);
  assert.equal(realKey(midnight), '2027-01-01');
});
