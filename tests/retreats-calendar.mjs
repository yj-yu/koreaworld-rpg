// When a recreational forest is shut, what it costs, who camps in which night, when a foot bath runs and when steam is seen over it.
import { sites } from '../public/retreats/theme.js';
import assert from 'node:assert/strict';
import { bathOpen, boothOpen, doing, feeToday, momentOf, share, shut, taken } from '../public/retreats/calendar.js';
import { countryEnv } from '../public/countryside/index.js';
import { setGameDay } from '../public/lib/game-day.js';
import { around } from '../public/retreats/theme.js';
import { boardReading } from '../public/retreats/live/index.js';
import { readFileSync } from 'node:fs';
import { callers } from '../public/retreats/live/voices.js';
import { excess, inMain, saturation, steam } from '../public/retreats/vapour.js';

const at = (text, more) => momentOf(Date.parse(text + '+09:00'), more);
const national = { national: true, fee: 1000 };

// Tuesday is the day off, not in July and August, and not when Tuesday or Wednesday is a holiday
assert.equal(shut(at('2026-10-13T11:00')), true);
assert.equal(shut(at('2026-10-14T11:00')), false, 'a Wednesday');
assert.equal(shut(at('2026-07-28T11:00')), false, 'high season');
assert.equal(shut(at('2026-02-17T11:00')), false, 'Seollal is a Tuesday');
assert.equal(shut(at('2027-05-04T11:00')), false, 'the eve of Children\'s Day');

assert.equal(feeToday(national, at('2026-10-14T11:00')), 1000);
assert.equal(feeToday(national, at('2026-12-27T11:00')), 0, 'free from December to March');
assert.equal(feeToday({ fee: 2000 }, at('2026-12-27T11:00')), 2000, 'a county forest has its own price');
assert.equal(feeToday({}, at('2026-10-14T11:00')), null, 'an unknown price stays unknown');
assert.equal(boothOpen(national, at('2026-10-14T08:59')), false);
assert.equal(boothOpen(national, at('2026-10-14T17:59')), true);
assert.equal(boothOpen(national, at('2026-10-13T12:00')), false, 'nobody in the booth on the day off');

// A saved day can move forward while the real date remains Tuesday.
const translation = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const english = (key, values) => {
  assert.ok(translation[key], key);
  return translation[key].replace(/\{(\w+)\}/g, (_, field) => values[field]);
};
const forest = { ...national, kind: 'forest', name: '유명산', opened: 1989 };
const env = countryEnv({}, () => assert.fail('unexpected data request'), Promise.resolve(null));
const originalNow = Date.now;
const originalGame = globalThis.__game;
try {
  Date.now = () => Date.parse('2026-10-13T23:30:00+09:00');
  const game = globalThis.__game = { clockH: () => 12 };
  const current = () => around(env).moment;
  const read = () => boardReading(forest, current(), english);
  assert.match(read(), /closed today/);
  setGameDay('2026-10-14', true);
  assert.equal(current().hour, 12);
  assert.match(read(), /Opened in 1989.*1,000 won/);
  setGameDay('2026-12-02', true);
  assert.match(read(), /Admission is free/);
  assert.doesNotMatch(boardReading({ kind: 'forest', name: 'A' }, current(), english), /free|won/i);
  setGameDay('2027-05-04', true);
  assert.match(read(), /1,000 won/, 'a holiday on Wednesday overrides Tuesday closure');
  game.online = { hour: 12 };
  assert.match(read(), /closed today/, 'online uses the real Korean date');
  const spring = { kind: 'spring', name: '동래온천', degrees: 70.3, ph: 7.76, hours: [10, 17], closed: 'mon tue' };
  assert.doesNotMatch(boardReading(spring, current(), english), /foot bath/);
  spring.foot = 'bath';
  assert.match(boardReading(spring, current(), english), /foot bath is closed/);
  delete game.online;
  setGameDay('2027-05-06', true);
  assert.match(boardReading(spring, current(), english), /7\.76\. The foot bath is open/);
} finally {
  setGameDay(null, true);
  Date.now = originalNow;
  if (originalGame === undefined) delete globalThis.__game;
  else globalThis.__game = originalGame;
}

// 500 pitches over a week of October: Friday evening fills them, Sunday noon empties them
const N = 500;
const draws = Array.from({ length: N }, (_, i) => [(i + .5) / N, (i * .618) % 1]);
const full = (text, more, months) => draws.filter(([d, l]) => taken(at(text, more), d, l, months)).length / N;
const friday = [14, 17, 19, 22].map(h => full(`2026-10-16T${h}:00`));
for (let i = 1; i < 4; i++) assert(friday[i] > friday[i - 1], `they arrive through the evening: ${friday}`);
assert(friday[0] < .2 && friday[3] > .6);
assert(full('2026-10-17T21:00') >= friday[3], 'Saturday is the fullest night');
assert(full('2026-10-18T08:00') > .9);
assert(full('2026-10-18T12:30') === 0, 'everybody has left by Sunday noon');
assert(full('2026-10-20T21:00') < .25, 'a weekday night');
assert(full('2026-08-04T21:00') > .5, 'summer holidays fill the week');
assert(full('2026-01-17T21:00') < full('2026-10-17T21:00') / 2, 'few camp in January');
assert(full('2026-10-17T21:00', { rain: true }) < .7, 'rain keeps some at home');
assert.equal(full('2026-01-17T21:00', {}, [4, 11]), 0, 'shut for the winter');
assert(full('2026-10-02T21:00') > .5 && full('2026-10-04T21:00') > .5, 'the night before the substitute holiday of 5 October is no Sunday night');
assert(share(at('2026-10-17T12:00')) <= 1);
assert.deepEqual(['2026-10-17T23:00', '2026-10-17T06:00', '2026-10-17T20:00', '2026-10-17T08:00', '2026-10-17T13:00'].map(t => doing(at(t))), ['sleep', 'sleep', 'fire', 'morning', 'day']);

// July 20 through August 20 are calendar dates, independent of the weekday
// and of the day number used for sunlight. Compare ordinary-night demand.
for (const year of [2027, 2028]) {
  for (const [date, high] of [['07-19', false], ['07-20', true], ['08-20', true], ['08-21', false]]) {
    const t = at(year + '-' + date + 'T20:00');
    assert.equal(share({ ...t, off: false, eve: false }) > .5, high, year + '-' + date);
  }
}
// A pitch occupied in the evening stays that way across Korean midnight.
// The first morning of the holidays still belongs to the previous night.
for (const [night, morning, occupied] of [['07-19', '07-20', false], ['07-20', '07-21', true],
  ['08-20', '08-21', true], ['08-21', '08-22', false]]) {
  for (const time of [night + 'T23:59', morning + 'T00:00', morning + 'T08:30']) {
    assert.equal(taken(at('2028-' + time), .5, .5, [7, 8]), occupied, time);
  }
}

// foot baths
const dongnae = { hours: [10, 17], closed: 'mon tue holiday', months: [1, 12] };
assert.equal(bathOpen(dongnae, at('2026-12-27T12:00')), true);
assert.equal(bathOpen(dongnae, at('2026-12-28T12:00')), false, 'a Monday');
assert.equal(bathOpen(dongnae, at('2027-02-07T12:00')), false, 'Seollal');
assert.equal(bathOpen(dongnae, at('2026-12-27T17:00')), false);
const cheoksan = { hours: [10, 17.5], closed: '', months: [3, 11] };
assert.equal(bathOpen(cheoksan, at('2026-12-27T12:00')), false, 'closed in winter');
assert.equal(bathOpen(cheoksan, at('2026-11-28T17:15')), true);

// steam: known values of the saturation pressure (WMO tables), and what everybody has seen over a hot bath
assert(Math.abs(saturation(20) - 23.4) < .2 && Math.abs(saturation(0) - 6.11) < .02 && Math.abs(saturation(40) - 73.8) < .8);
const seen = [30, 20, 10, 0, -10].map(c => steam(41, c));
for (let i = 1; i < seen.length; i++) assert(seen[i] >= seen[i - 1], `colder air, more steam: ${seen}`);
assert(seen[0] < .1 && seen[4] > .6, `${seen}`);
assert(steam(41, 0, { humidity: .95 }) > steam(41, 0, { humidity: .3 }), 'damp air');
assert(steam(41, 0, { wind: 8 }) < steam(41, 0, { wind: 1 }), 'wind');
assert.equal(excess(10, 25), 0, 'no steam over cold water in summer');
assert(inMain(78) < 78 && inMain(78) > 60 && inMain(25) === 25);

// who calls at night
assert.deepEqual(callers({ day: 150, dark: false, rain: false, hour: 12 }), []);
assert.deepEqual(callers({ day: 150, dark: true, rain: true, hour: 23 }), []);
assert(callers({ day: 150, dark: true, rain: false, hour: 23 }).includes('scops'));
assert(!callers({ day: 20, dark: true, rain: false, hour: 23 }).includes('scops'), 'the scops owl calls from April to September');

// Follow the game day without moving or changing the hour. The visitor
// layer must see the same pieces and calendar as the static geometry.
{
  const forest = { ...national, kind: 'forest' };
  const spring = { ...dongnae, foot: true, kind: 'spring' };
  const camp = { kind: 'camp', months: [7, 8] };
  const piece = (role, place, x) => ({ role, place, x, z: 0, r: 1, seed: x });
  const pieces = [piece('board', forest, 0), piece('booth', forest, 1),
    piece('bath', spring, 2), piece('board', spring, 3), piece('play', camp, 4),
    ...Array.from({ length: 50 }, (_, i) => piece('pitch', camp, i + 5))];
  let seen, weather;
  const data = { places: { near: () => [{ pieces }] }, live: {
    tick(near, x, z, env, snapshot) {
      seen = near.flatMap(p => p.pieces.map(q => q.state));
      weather = snapshot;
    },
  } };
  const previous = globalThis.__game;
  globalThis.__game = { scene: {} };
  try {
    const visit = day => {
      const env = { dayMs: Date.parse(day), hour: 16 };
      const rows = sites(data, 0, 0, 100, env);
      assert.deepEqual(seen, rows.map(row => row.state));
      assert(rows.every(row => row.moment === weather.moment));
      assert.equal(weather.moment.now, env.dayMs);
      return rows;
    };
    const tue = visit('2026-10-13');
    assert.deepEqual(seen.slice(0, 5), ['1000 closed', '', '', '', '']);
    const wed = visit('2026-10-14');
    assert.deepEqual(seen.slice(0, 5), ['1000', 'open', 'open', 'open', '']);
    assert.equal(wed[0].was, tue[0].k);
    assert.equal(visit('2026-10-14')[0].k, wed[0].k);
    visit('2026-08-08');
    assert.equal(seen[4], 'filled');
    assert(seen.slice(5).some(Boolean));
    assert.equal(weather.air.celsius, 26);
    visit('2026-12-27');
    assert.equal(seen[0], '0');
    assert(!seen.slice(4).some(Boolean));
    assert.equal(weather.air.celsius, 0);
    data.places.near = () => [];
    assert.deepEqual(sites(data, 0, 0, 100, {}), []);
    assert.deepEqual(seen, []);
  } finally {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  }
}

console.log('retreats calendar: day off, fees, nights, foot baths, steam and owls [OK]');
