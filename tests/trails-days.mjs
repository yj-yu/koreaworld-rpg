import assert from 'node:assert/strict';
import fs from 'node:fs';
import { catalog, surveyReader } from '../public/journey/trails/fetch.js';
import { itinerary } from '../public/journey/trails/itinerary.js';
import { decode } from '../public/journey/trails/line.js';
import { readRoute } from '../public/journey/trails/day-route.js';
import { dayGoal, dayProgress, remaining, validGoal } from '../public/journey/trails/day-progress.js';
import { divide, defaults, validSettings } from '../public/journey/trails/day-split.js';
import { bookmark, restore } from '../public/journey/trails/day-book.js';

const previous = globalThis.fetch;
const requests = [];
globalThis.fetch = async url => {
  requests.push(url.pathname.split('/').at(-1));
  return { ok: true, json: async () => JSON.parse(fs.readFileSync(url, 'utf8')) };
};
const rows = await catalog();
const all = new Set();
const runs = rows.filter(row => row.part === 1);
let total = 0, split = 0, crossings = 0, facilities = 0;

function verify(route, settings) {
  const days = divide(route, settings);
  const chain = route.stages.map(s => s.row);
  assert.ok(days.length && days.length <= route.nodes.length);
  let cursor = 0, gain = 0, loss = 0, spots = 0;
  for (const [i, day] of days.entries()) {
    assert.equal(day.from, cursor);
    assert.ok(day.to > cursor);
    assert.equal(day.to - day.from, day.length);
    assert.equal(day.travel + settings.pause, day.duration);
    const excess = day.duration > settings.budget || settings.climb > 0 && day.up > settings.climb;
    assert.equal(day.over, excess);
    if (day.over) {
      assert.ok(!route.nodes.some(n => n.at > day.from && n.at < day.to));
    }
    const length = day.legs.reduce((sum, l) => sum + (l.target ?? l.length) - l.offset, 0);
    assert.ok(Math.abs(length - day.length) < .00001);
    const goal = dayGoal(days, i + 1, chain[0].key);
    const book = {};
    let last;
    for (const leg of day.legs) {
      const { row, offset, length, target } = leg;
      if (last) assert.equal(last + 1, row.part);
      last = row.part;
      assert.ok(validGoal(goal, row, chain));
      book[row.key] = { revision: row.revision, at: offset };
      const resume = dayProgress(day, book).resume;
      assert.equal(resume.row, row);
      assert.equal(resume.missing, 0);
      assert.ok(remaining(goal, row, offset, chain) > 0);
      if (target == null) {
        // Reaching the last rounded metre without a finish day is not enough.
        book[row.key].at = Math.floor(length);
        assert.ok(!dayProgress(day, book).complete);
        book[row.key].day = 22000;
      } else {
        book[row.key].at = target - 1;
        assert.ok(!dayProgress(day, book).complete);
        book[row.key].at++;
      }
    }
    const done = dayProgress(day, book);
    assert.ok(done.complete);
    assert.ok(Math.abs(done.walked - day.length) < .00001);
    book[goal.key].revision = 'stale';
    assert.equal(dayProgress(day, book).complete, false);
    for (const suggestion of [day.breakAt, day.lookout]) {
      if (!suggestion) continue;
      assert.ok(suggestion.at >= day.from && suggestion.at <= day.to);
      assert.ok(suggestion.gap <= 65);
    }
    gain += day.up;
    loss += day.down;
    spots += day.views + day.rests;
    cursor = day.to;
  }
  assert.equal(cursor, route.length);
  assert.equal(route.up, gain);
  assert.equal(route.down, loss);
  assert.equal(route.spots.length, spots);
  return days;
}

for (const first of runs) {
  const chain = itinerary(rows, first);
  assert.equal(chain.length, first.parts);
  requests.length = 0;
  const route = await readRoute(chain);
  assert.equal(requests.length, new Set(chain.map(r => r.pack)).size);
  assert.ok(requests.length <= 2, 'at most two packs for the shipped runs');
  assert.equal(route.up, chain.reduce((sum, row) => sum + row.gain, 0));
  for (const { row } of route.stages) {
    assert.ok(!all.has(row.key));
    all.add(row.key);
  }
  assert.ok(route.nodes.every((n, i) => !i || n.at > route.nodes[i-1].at));
  assert.ok(!route.stages.some(s => s.points || s.grid || s.line));
  const settings = defaults(route.cycling);
  const pin = bookmark(chain, settings);
  assert.deepEqual(restore(pin, chain), settings);
  assert.equal(restore(pin, [{ ...first, revision: '000000000000' }, ...chain.slice(1)]), null);
  assert.equal(restore(pin, chain.slice(1)), null);
  const initial = verify(route, settings);
  const relaxed = verify(route, { ...settings, budget: 360, pause: 0 });
  assert.ok(relaxed.length <= initial.length);
  const strict = verify(route, { ...settings, pace: 'gentle', budget: 45, climb: 100, priority: 'rest' });
  verify(route, { ...settings, pace: 'quick', pause: 20, priority: 'view' });
  assert.ok(strict.length >= initial.length);
  assert.deepEqual(divide(route, settings), initial);
  if (!route.cycling) assert.equal(validSettings({ ...settings, pace: 'bike' }, false), false);
  total += initial.length;
  split += strict.filter(d => d.legs.at(-1).target != null).length;
  crossings += initial.filter(d => d.legs.length > 1).length;
  facilities += route.spots.length;
  assert.equal(requests.length, new Set(chain.map(r => r.pack)).size, 'no downloads when editing');
}
assert.equal(all.size, rows.length);
assert.ok(split > 10 && crossings && facilities);

const chain = itinerary(rows, rows.find(r => r.parts >= 3));
const [a,b,c] = chain;
await assert.rejects(readRoute([a,c]), /Unconnected/);
await assert.rejects(readRoute([a,{ ...b, lat: b.lat + .02 }]), /Unconnected/);
await assert.rejects(readRoute(Array(9).fill(a)), RangeError);
await assert.rejects(readRoute([]), RangeError);
const controller = new AbortController();
const reader = surveyReader(controller.signal);
await assert.rejects(readRoute([a,b], controller.signal, async row => {
  const line = await reader(row);
  controller.abort();
  return line;
}), /abort/i);
await assert.rejects(reader(a), /abort/i);
// A second pack must not strand the planner if the connection never
// delivers headers. Abandoning the view also settles an uncooperative fetch.
{
  const original = { fetch, setTimeout, clearTimeout };
  const pending = [], timers = new Set();
  const flush = () => new Promise(resolve => setImmediate(resolve));
  let lateReads = 0;
  try {
    globalThis.setTimeout = fn => { timers.add(fn); return fn; };
    globalThis.clearTimeout = id => timers.delete(id);
    const across = runs.map(row => itinerary(rows, row)).find(run => run[0].pack !== run.at(-1).pack);
    assert.ok(across);
    globalThis.fetch = (url, { signal }) => {
      if (url.pathname.endsWith('/pack-' + across[0].pack + '.json')) return original.fetch(url);
      return new Promise(resolve => pending.push({ signal, resolve }));
    };
    const attempt = readRoute(across);
    await flush();
    assert.equal(pending.length, 1);
    assert.equal(timers.size, 1);
    const [expire] = timers;
    expire();
    await assert.rejects(attempt, { name: 'TimeoutError' });
    assert.ok(pending[0].signal.aborted);
    assert.equal(timers.size, 0);
    const owner = new AbortController();
    const request = catalog(owner.signal);
    owner.abort();
    await assert.rejects(request, { name: 'AbortError' });
    assert.ok(pending[1].signal.aborted);
    assert.equal(timers.size, 0);
    for (const { resolve } of pending) resolve({ ok: true, json() { lateReads++; } });
    await flush();
    assert.equal(lateReads, 0);
    globalThis.fetch = original.fetch;
    const retry = await readRoute(across);
    assert.equal(retry.stages.length, across.length);
    assert.equal(timers.size, 0);
  } finally {
    Object.assign(globalThis, original);
  }
}
const fake = { ...a, key: '99-1-1', views: 0, gain: 0, run: 1, part: 1, parts: 1,
  lat: 36, lon: 127, length: 2002 };
const path = [3600000,12700000,100];
for (let i = 0; i < 30; i++) path.push(60,0,0);
const raw = { version: 1, key: fake.key, revision: fake.revision, path,
  marks: [[900, 'bench', 9, 3600810,12700000], [1100, 'viewpoint', 10, 3600990,12700000]] };
const one = await readRoute([fake], null, async row => decode(row,raw));
const config = { ...defaults(false), budget: 45, pause: 20, pace: 'gentle' };
for (const [priority, kind] of [['rest','bench'],['view','viewpoint']]) {
  const days = divide(one, { ...config, priority });
  assert.equal(days.length, 2);
  assert.equal(days[0].end.stop?.kind, kind);
}
assert.throws(() => divide(one, { ...config, budget: -1 }), RangeError);
// Equal-cost splits keep the later break. A single unavoidable steep
// interval must not push either neighbouring day over its budget.
const ridge = {
  cycling: false, spots: [], stages: [{ row: fake, start: 0, end: 5000 }],
  nodes: [0, 1000, 2000, 3000, 4000, 5000].map(at => ({ at, up: at >= 4000 ? 150 : 0, down: 0 })),
};
assert.deepEqual(divide(ridge, { ...config, pause: 0, climb: 100 }).map(d => [d.to, d.over]),
  [[2000, false], [3000, false], [4000, true], [5000, false]]);
globalThis.fetch = previous;
console.log('Trail day plans passed', { stages: all.size, runs: runs.length, total, split, crossings, facilities });
