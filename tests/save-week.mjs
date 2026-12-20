import assert from 'node:assert/strict';
import { createWeekly } from '../public/journey/challenge-core.js';
import { applyInPlace, encode, decode, merge } from '../public/journey/save-code.js';

const now = Date.parse('2026-12-10T08:00:00Z');
const week = { key: '2026-W50', ids: ['trips', 'market', 'metro'], city: '인천' };
const trips = km => ({ km, n: 2, at: null });
const local = {
  trips: trips(105),
  week: {
    ...week, base: { trips: 100 }, val: { trips: 5 },
    keys: { market: ['서문시장', '칠성시장'], metro: ['서면'] },
    done: { market: now - 10 }, sub: { metro: { metro: { 서면: now } } },
  },
};
const away = {
  trips: trips(1010),
  week: {
    ...week, ids: ['metro', 'trips', 'market'], base: { trips: 1000 }, val: { trips: 10 },
    keys: { metro: ['서면', '연산', '교대', '수영', '동래'] }, done: { metro: now },
    sub: { metro: { metro: { 서면: now, 연산: now, 교대: now, 수영: now, 동래: now } } },
  },
};

// Each device finished a different task. A stationary player must not get
// a 50 km reward for the gap between the two lifetime trip counters.
for (const [first, second] of [[local, away], [away, local]]) {
  const saved = structuredClone(first), current = createWeekly(saved);
  current.sync(now);
  const ref = current.state;
  const merged = merge(first, second);
  assert.deepEqual(merged.week.done, { market: now - 10, metro: now });
  assert.deepEqual(merged.week.sub.metro, away.week.sub.metro);
  assert.deepEqual(merged.week.keys.market, local.week.keys.market);
  assert.equal(merged.week.val.trips, 10);
  assert.deepEqual(merge(merged, second), merged);
  applyInPlace(saved, (await decode(await encode(merged))).data);
  current.sync(now);
  assert.equal(current.state, ref);
  assert.equal(current.report('trips', saved.trips.km, now), null);
  assert.equal(current.state.val.trips, 10);
  assert.equal(current.mark('market', '칠성시장', now), null);
  assert.equal(current.report('trips', saved.trips.km + 39, now), null);
  assert.ok(current.report('trips', saved.trips.km + 40, now).all);
  assert.equal(current.report('trips', saved.trips.km + 41, now), null);
  assert.ok(current.tasks().every(t => t.done));
  merged.week.sub.metro.metro.연산 = 0;
  assert.equal(away.week.sub.metro.metro.연산, now);
}

// Keep the better weekly result on the device with the smaller total.
// An export between two reports also includes genuine unreported travel.
for (const older of [
  { trips: trips(2500) },
  { trips: trips(2500), week: { ...week, key: '2026-W49', done: { market: now } } },
  { trips: trips(2500), week: { ...week, val: { trips: 2 }, base: { trips: 2498 } } },
]) {
  const played = { ...local, trips: trips(112.5) };
  for (const result of [merge(played, older), merge(older, played)]) {
    const core = createWeekly(result);
    core.sync(now);
    assert.equal(core.report('trips', 2500, now), null);
    assert.equal(core.state.val.trips, 12.5);
    assert.equal(core.state.base.trips, 2487.5);
  }
}

// Postcards count distinct per-place totals. Overlaps are counted once.
// The account with more old cards has less progress this week.
{
  const a = {
    post: { 부산: 4, 광주: 2 },
    week: { ...week, ids: ['post'], base: { post: 5 }, val: { post: 1 }, done: {} },
  };
  const b = {
    post: { 부산: 2, 대구: 10 },
    week: { ...week, ids: ['post'], base: { post: 12 }, val: { post: 0 }, done: {} },
  };
  for (const merged of [merge(a, b), merge(b, a)]) {
    assert.deepEqual(merged.post, { 부산: 4, 대구: 10, 광주: 2 });
    assert.equal(merged.week.base.post, 15);
    const core = createWeekly(merged);
    core.sync(now);
    assert.equal(core.report('post', 16, now), null);
    assert.equal(core.state.val.post, 1);
    assert.ok(core.report('post', 17, now).all);
  }
}

// A sparse legacy week can omit the baseline. The field order in a JSON
// code has no bearing on how much of a lifetime total is this week's.
{
  const progress = { ...week, ids: ['trips', 'post'], val: { trips: 6, post: 1 } };
  const imported = { week: progress, trips: trips(100), post: { 인천: 10 } };
  const expanded = merge({}, imported);
  assert.deepEqual(expanded.week.base, { trips: 94, post: 9 });
  assert.deepEqual(merge(expanded, imported), expanded);
  const core = createWeekly(expanded);
  core.sync(now);
  assert.equal(core.report('trips', 100, now), null);
  assert.equal(core.report('post', 10, now), null);
  assert.deepEqual(core.state.val, { trips: 6, post: 1 });
  const done = { ...week, ids: ['market'], done: { market: now } };
  assert.equal(merge({ week: done }, { week: { ...done, all: now } }).week.all, now);
  await assert.rejects(encode({ week: { ...done, all: 'yes' } }), { code: 'schema' });
}

// Do not invent an earned stamp from two unrelated partial snapshots,
// join incompatible challenges, or discard an unknown task's own data.
{
  const ids = ['market', 'future'];
  const a = { week: { ...week, ids, keys: { market: ['구포시장'] }, done: { market: 0 } } };
  const b = { week: { ...week, ids, keys: { market: ['자갈치시장'] }, val: { future: 3 }, sub: { future: { n: 3 } } } };
  const result = merge(a, b).week;
  assert.deepEqual(result.keys.market, a.week.keys.market);
  assert.ok(!result.done.market);
  assert.deepEqual(result.sub.future, { n: 3 });
  assert.deepEqual(merge(a, { week: { ...week, key: '2026-W51' } }).week, { ...week, key: '2026-W51' });
  const bus = { ...week, ids: ['bus', 'metro'], done: { bus: now } };
  assert.deepEqual(merge({ week: bus }, { week: { ...bus, city: '부산', done: { metro: now } } }).week, bus);
  for (const ids of [['metro', 'metro'], ['constructor'], ['']]) {
    await assert.rejects(encode({ week: { ...week, ids } }), { code: 'schema' });
  }
}

// Active weekly collectors must receive playable maps after merging.
for (const fields of [
  { keys: { metro: ['연산', '연산'] } },
  { sub: { metro: [] } },
  { sub: { metro: { metro: { station: 'bad' } } } },
  { sub: { sun: { sun: { spot: -1 } } } },
  { sub: { bus: { pass: { 인천: [now] } } } },
]) {
  assert.throws(() => merge(local, { week: { ...week, ...fields } }), { code: 'schema' });
}

console.log('[PASS] SWJ1 weekly tasks retain real completions and progress across lifetime counter changes');
