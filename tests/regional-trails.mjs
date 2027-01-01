import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decode, distance } from '../public/journey/trails/line.js';
import { begin, step, heading, nextTurn, record } from '../public/journey/trails/walk.js';
import { readJournal, saveLeg, finished } from '../public/journey/trails/journal.js';
import { activeTrip, startTrip } from '../public/journey/trails/session.js';
import { mount } from '../public/journey/trails/index.js';

const data = key => JSON.parse(fs.readFileSync(new URL('../public/data/trails/' + key + '.json', import.meta.url)));
const { rows } = data('catalog');
const groups = new Set(), keys = new Set();
const full = process.argv.includes('--full');
const raw = row => data('pack-' + row.pack).paths[row.key];
const load = row => decode(row, raw(row));
const sample = (pos, tick, mode = 'foot') => ({ pos, mode, time: tick * 1000, day: 20453 });
let total = 0, points = 0, fixes = 0;
const failed = [];
for (const row of rows) {
  const line = load(row);
  const { length } = line;
  assert.ok(!keys.has(row.key));
  keys.add(row.key);
  total += length;
  points += line.points.length;
  assert.ok(length >= 449 && length < 13000);
  assert.ok(line.stops.every(s => ['bench','guidepost','viewpoint','drinking_water','shelter'].includes(s.kind)));
  assert.ok(Math.abs(row.high - Math.max(...line.points.map(p => p.height))) < 1);
  assert.equal(row.views, line.stops.filter(s => s.kind === 'viewpoint').length);
  if (row.part > 1) {
    const previous = rows.find(r => r.key === row.key.replace(/-\d+$/, '-' + (row.part - 1)));
    assert.ok(distance(load(previous).points.at(-1), row) < 1.5);
  }
  // Every stage, including the last metres and fractional positions.
  for (let at = 0; at < length; at += 97.25) {
    const preview = heading(line, at).turn;
    assert.deepEqual(nextTurn(line, at, 35), preview && preview.in <= 35 ? preview : null);
  }
  if (!full && groups.has(row.group)) continue;
  groups.add(row.group);
  const mode = row.group === 'cycle' ? 'cycle' : 'foot';
  const speed = mode === 'cycle' ? 8 : 3;
  let state = begin(line), reloaded = false;
  for (let m = 0; m <= length + speed && state.day === null; m += speed) {
    const pos = line.point(m);
    const next = step(line, state, sample(pos, fixes++, mode));
    assert.ok(next.at >= state.at);
    if (next.reason === 'return') {
      state = next;
      break;
    }
    state = next;
    if (!reloaded && state.at > length / 2) {
      state = begin(line, record(line, state));
      state = step(line, state, sample(line.point(state.at), fixes++, mode));
      reloaded = true;
    }
  }
  if (state.day === null) { failed.push([row.key, state.at, length]); continue; }
  assert.ok(finished(row, record(line, state)));
  assert.deepEqual(begin(line, record(line, state)), state);
  assert.equal(step(line, state, sample(line.point(0), 0)), state);
}
assert.ok(total > 1.4e6 && groups.size === 7);
console.log({ stages: rows.length, km: Math.round(total / 1000), points, fixes, failed: failed.length }, failed.slice(0,8));
assert.equal(failed.length, 0);
// Repeated diagonal crossings touch four cells each. Exercise both ends
// of the longest supported chain, including a match before prepareMatch.
{
  const origin = { lat: 36, lon: 127 };
  const offset = { lat: 36.00001, lon: 127.00001 };
  const other = { lat: 35.99999, lon: 126.99999 };
  const path = [3600000, 12700000, 0, 1, 1, 0];
  for (let i = 2; i < 4000; ++i) {
    const delta = i % 2 ? 2 : -2;
    path.push(delta, delta, 0);
  }
  const length = distance(origin, offset) + 3998 * distance(offset, other);
  const trace = decode({ ...origin, length, key: 'loop', revision: 'v1' },
    { path, marks: [], key: 'loop', revision: 'v1', version: 1 });
  assert.equal(trace.match(origin, 0, 1, 0).at, 0);
  trace.prepareMatch();
  assert.equal(trace.match(offset, 0, trace.length, trace.length).at, trace.length);
  assert.ok(trace.match(other, 0, 10, 5).at <= 10);
}
const row = rows[0], line = load(row);
const start = step(line, begin(line), sample(line.point(0), 0));
assert.equal(start.reason, 'on');
assert.equal(start.at, 0);
assert.equal(step(line, start, sample(line.point(3), 1, 'drive')).reason, 'mode');
assert.equal(step(line, start, sample(line.point(3), 1, 'cycle')).reason, 'mode');
assert.equal(step(line, start, sample(line.point(250), 1)).reason, 'jump');
assert.equal(step(line, start, sample(line.point(250), 90)).reason, 'start');
assert.equal(step(line, start, sample(null, 1)).reason, 'waiting');
assert.equal(step(line, start, sample(line.point(0), 1)).at, 0);
assert.equal(begin(line, { at: 300, revision: 'different' }).at, 0);
assert.ok(Number.isFinite(heading(line, 0).grade));
assert.throws(() => decode(row, { ...raw(row), revision: 'bad' }));
assert.throws(() => decode(row, { ...raw(row), path: [0, 0, 0, 1, 1, 1] }));
const memory = new Map();
const storage = { getItem: k => memory.get(k), setItem: (k, v) => memory.set(k, v) };
const saved = { ...record(line, start), at: 90 };
assert.ok(saveLeg('A', row.key, saved, null, storage));
assert.deepEqual(readJournal('A', storage).legs[row.key], saved);
assert.deepEqual(readJournal('B', storage).legs, {});
assert.equal(saveLeg('A', row.key, { ...saved, at: 10 }, null, storage), false);
const unknown = { getItem: () => '{"version":2}', setItem: () => assert.fail() };
assert.equal(saveLeg('A', row.key, saved, null, unknown), false);
assert.equal(readJournal('A', unknown), null);

const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
let actor = 'C', tick = null, reports = 0;
const ctx = {
  game: {}, active: () => actor, position: () => line.point(0),
  now: () => new Date(2026, 11, 25), mode: () => 'foot', notify: () => reports++, t: s => s,
  track(fn) { tick = fn; return () => { tick = null; }; }
};
// Starting from a preview should finish the index before tracking begins.
const preview = load(row);
let prepared = 0;
const trip = startTrip(ctx, { ...preview, prepareMatch() {
  assert.equal(tick, null);
  preview.prepareMatch();
  prepared++;
} });
assert.equal(prepared, 1);
assert.equal(trip, activeTrip(ctx));
assert.ok(tick && reports);
actor = 'D';
tick();
assert.equal(activeTrip(ctx), null);
assert.equal(tick, null);
assert.deepEqual(readJournal('D').legs, {});
startTrip(ctx, line).stop();
assert.equal(tick, null);
if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage);
else delete globalThis.localStorage;

// Depart before the catalog arrives. A late answer must never paint a new tab.
const oldFetch = globalThis.fetch;
let fetches = 0, draws = 0, reads = 0, signal;
globalThis.fetch = async (url, opts) => {
  fetches++;
  signal = opts.signal;
  return { ok: true, json: async () => { reads++; return data('catalog'); } };
};
assert.equal(fetches, 0);
globalThis.document = { createElement: () => ({ style: {} }) };
const close = mount({ replaceChildren: () => draws++ }, ctx);
close();
assert.ok(signal.aborted);
await new Promise(resolve => setImmediate(resolve));
assert.equal(fetches, 1);
assert.equal(draws, 1);
assert.equal(reads, 0, 'closed catalog must not parse a late payload');
delete globalThis.document;
globalThis.fetch = oldFetch;
import { itinerary, nextLeg, results, searchable, chainStatus } from '../public/journey/trails/itinerary.js';
import { continuation } from '../public/journey/trails/continuation.js';
import { catalog } from '../public/journey/trails/fetch.js';

const shelf = searchable(rows, row, text => text.includes('낙동강') ? 'Nakdong River Ride' : text, {});
assert.equal(results(shelf)[0].range, 0);
assert.ok(results(shelf, { group: 'linked' }).length > 10);
assert.ok(results(shelf, { query: 'NAKDONG river', group: 'cycle' }).length > 10);
assert.deepEqual(results(shelf, { query: '낙동강' }), results(shelf, { query: 'nakdong' }));
assert.equal(results(shelf, { query: 'unknown' }).length, 0);
assert.ok(results(shelf, { group: 'short' }).every(r => r.row.length <= 2000));
assert.ok(results(shelf, { group: 'lookout' }).every(r => r.row.views > 0));
for (const order of ['climb', 'views', 'length']) {
  const prop = { climb: 'gain', views: 'views', length: 'length' }[order];
  const sorted = results(shelf, { order });
  assert.ok(sorted.every((r, i) => !i || (r.row[prop] - sorted[i-1].row[prop]) * (order === 'length' ? 1 : -1) >= 0));
}

const route = itinerary(rows, rows.find(r => r.part === 1 && r.parts > 2 && r.group !== 'cycle'));
const first = load(route[0]), second = load(route[1]);
assert.equal(nextLeg(first, route), route[1]);
assert.equal(nextLeg(first, [{ ...route[1], lon: route[1].lon + 0.1 }]), null);
assert.equal(nextLeg(load(route.at(-1)), route), null);
assert.equal(chainStatus(route, {}).count, 0);
let time = 10000, currentPos = first.point(0), cancel = null, stamp = null;
const oldTime = Object.getOwnPropertyDescriptor(globalThis, 'performance');
Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => time } });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
actor = 'E';
ctx.position = () => currentPos;
const arrivals = [];
ctx.arrived = (...args) => arrivals.push(args);
ctx.stamp = (...args) => { stamp = args; };
ctx.track = (fn, abandon) => {
  tick = fn;
  cancel = abandon;
  return () => { tick = null; };
};
const pending = [];
const forecast = continuation(ctx, first, route, () => true, (r, signal) => {
  pending.push(signal);
  return Promise.resolve(second);
});
forecast.approach({ at: first.length - 125, last: {} });
assert.equal(pending.length, 0);
forecast.approach({ at: first.length - 100, last: {} });
forecast.approach({ at: first.length - 90, last: {} });
assert.equal(pending.length, 1);
forecast.cancel();
await Promise.resolve();
assert.ok(pending[0].aborted);
assert.equal(forecast.take(), null);
// A tunnel or weak signal on the last approach should not disable the
// next stage for the entire walk. Retry only from new valid samples.
{
  let attempts = 0;
  const link = continuation(ctx, first, route, () => true, async () => {
    if (++attempts < 3) throw Error('offline');
    return second;
  });
  const near = { at: first.length - 100, last: {} };
  link.approach(near);
  await new Promise(resolve => setImmediate(resolve));
  time += 1900;
  link.approach(near);
  assert.equal(attempts, 1);
  time += 101;
  link.approach({ ...near, last: null });
  assert.equal(attempts, 1);
  link.approach(near);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(attempts, 2);
  time += 6001;
  link.approach(near);
  await new Promise(resolve => setImmediate(resolve));
  currentPos = second.point(0);
  assert.equal(link.take(), second);
  link.cancel();
  currentPos = first.point(0);
  let requests = 0, reject;
  const outage = continuation(ctx, first, route, () => true, () => {
    requests++;
    return new Promise((resolve, fail) => { reject = fail; });
  });
  outage.approach(near);
  const late = reject;
  outage.cancel();
  outage.approach(near);
  late(Error('cancelled'));
  await new Promise(resolve => setImmediate(resolve));
  time += 10000;
  outage.approach(near);
  assert.equal(requests, 2, 'old failure cannot unlock an in-flight request');
  for (let i = 0; i < 5; i++) {
    reject(Error('offline'));
    await new Promise(resolve => setImmediate(resolve));
    time += 10000;
    outage.approach(near);
  }
  assert.equal(requests, 4, 'one cancelled and three attempts, no unlimited retries');
  outage.cancel();
}
let downloads = 0;
globalThis.fetch = async url => {
  const key = url.pathname.split('/').at(-1).replace('.json', '');
  downloads++;
  return { ok: true, json: async () => data(key) };
};
assert.equal((await catalog()).length, rows.length);
downloads = 0;
startTrip(ctx, first, route);
for (let m = 3; m <= first.length + 3 && !stamp; m += 3) {
  time += 1000;
  currentPos = first.point(m);
  tick();
  if (first.length - m > 121) assert.equal(downloads, 0);
  if (first.length - m < 119) await new Promise(resolve => setImmediate(resolve));
}
assert.equal(downloads, 1);
assert.deepEqual(arrivals, [['trails', first.row.key]]);
assert.equal(stamp[0], 'trails');
assert.equal(stamp[2], first.row.key);
assert.equal(activeTrip(ctx)?.line.row.key, second.row.key);
assert.equal(chainStatus(route, readJournal(actor).legs).count, 1);
for (let m = 0; m <= 21; m += 3) {
  time += 1000;
  currentPos = second.point(m);
  tick();
}
cancel();
assert.equal(activeTrip(ctx), null);
assert.ok(readJournal(actor).legs[second.row.key].at >= 20);
const blocked = continuation(ctx, first, route, () => true, () => assert.fail('Already started'));
const get = storage.getItem;
let checks = 0;
storage.getItem = key => { checks++; return get(key); };
for (let i = 0; i < 40; i++) {
  time += 250;
  blocked.approach({ at: first.length - 100 + i, last: {} });
}
storage.getItem = get;
assert.equal(checks, 5, 'do not parse the journal on every fix for an already walked stage');
assert.equal(blocked.take(), null);
// Connectivity can disappear partway through the last pack. Exercise a
// stalled body, a fresh response and a late stale body on a real handoff.
{
  const original = { fetch, setTimeout, clearTimeout };
  const timers = new Map();
  const bodies = [], signals = [];
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const near = { at: first.length - 116, last: {} };
  const oldActor = actor;
  const oldPosition = currentPos;
  actor = 'mountain-pass';
  currentPos = second.point(0);
  const next = continuation(ctx, first, route, () => true);
  try {
    globalThis.setTimeout = (fn, ms) => { timers.set(fn, ms); return fn; };
    globalThis.clearTimeout = id => timers.delete(id);
    globalThis.fetch = async (url, { signal }) => {
      signals.push(signal);
      return { ok: true, json: () => new Promise(resolve => bodies.push(resolve)) };
    };
    next.approach(near);
    await flush();
    assert.equal(bodies.length, 1);
    assert.equal(timers.size, 1);
    const [[expire, delay]] = timers;
    assert.ok(delay > 0 && delay <= 6000);
    time += delay;
    expire();
    await flush();
    assert.ok(signals[0].aborted);
    assert.equal(timers.size, 0);
    assert.equal(next.take(), null);
    next.approach(near);
    assert.equal(signals.length, 1);
    time += 2000;
    next.approach(near);
    await flush();
    assert.equal(bodies.length, 2);
    bodies[1](data('pack-' + route[1].pack));
    await flush();
    assert.equal(timers.size, 0);
    const onward = next.take();
    assert.equal(onward.row.key, second.row.key);
    bodies[0]({ version: -1 });
    await flush();
    assert.equal(next.take(), onward);
    // Eligibility at the actual transfer still uses the newest journal.
    assert.ok(saveLeg(actor, route[1].key, { revision: route[1].revision,
      at: 50, seen: [], day: null }, null, storage));
    assert.equal(next.take(), null);
    next.cancel();
    next.approach(near);
    assert.equal(signals.length, 2);
    actor = 'mountain-next';
    next.cancel();
    next.approach(near);
    assert.equal(signals.length, 3);
    next.cancel();
    await flush();
    assert.ok(signals[2].aborted);
    assert.equal(timers.size, 0);
  } finally {
    next.cancel();
    Object.assign(globalThis, original);
    actor = oldActor;
    currentPos = oldPosition;
  }
}
actor = 'F';
globalThis.document = new EventTarget();
currentPos = first.point(0);
const background = startTrip(ctx, first, route);
time += 1000;
currentPos = first.point(6);
tick();
assert.ok(background.state.at > 5);
// Another tab has already completed the target since the preview opened.
assert.ok(saveLeg(actor, second.row.key, { revision: second.row.revision,
  at: Math.floor(second.length), seen: [], day: 21000 }, null, storage));
const listener = tick;
assert.equal(startTrip(ctx, second), null);
assert.equal(activeTrip(ctx), background, 'a rejected destination must not stop a live trip');
assert.equal(tick, listener);
const set = storage.setItem;
storage.setItem = () => { throw Error('quota'); };
try {
  assert.equal(startTrip(ctx, line), null);
  assert.equal(activeTrip(ctx), background, 'a failed replacement leaves the original trip active');
  assert.equal(tick, listener);
} finally { storage.setItem = set; }
document.hidden = true;
document.dispatchEvent(new Event('visibilitychange'));
assert.ok(readJournal(actor).legs[first.row.key].at >= 5);
assert.equal(background.state.last, null);
currentPos = first.point(15);
time += 1000;
tick();
assert.ok(background.state.at < 7);
document.hidden = false;
tick();
assert.ok(background.state.at < 7);
cancel();
delete globalThis.document;
if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage);
else delete globalThis.localStorage;
Object.defineProperty(globalThis, 'performance', oldTime);
globalThis.fetch = oldFetch;

import { recovery, suggestions, nextTarget } from '../public/journey/trails/guidance.js';

// An earlier point is a legitimate return target. A future segment, even
// one right under the player, cannot advance the saved checkpoint.
const returnLine = load(route[0]);
const at = 350;
const left = { ...begin(returnLine), at };
const rejoin = step(returnLine, left, sample(returnLine.point(80), 1));
assert.equal(rejoin.reason, 'retrace');
assert.equal(rejoin.at, at);
assert.ok(Math.abs(rejoin.backAt - 80) < 1);
assert.ok(Math.abs(nextTarget(returnLine, rejoin).at - 125) < 1);
const behind = recovery(returnLine, at, returnLine.point(80));
assert.ok(behind.gap < 1 && behind.retrace > 260);
const ahead = recovery(returnLine, at, returnLine.point(550));
assert.ok(ahead.nearest.at <= at);
assert.equal(recovery(returnLine, at, null), null);
const distant = recovery(returnLine, at, { lat:37, lon:127 });
assert.ok(distant.nearest.at <= at && distant.gap <= distant.direct);
const anchored = step(returnLine, rejoin, sample(returnLine.point(at), 2));
assert.equal(anchored.at, at);
assert.equal(anchored.reason, 'on');
assert.ok(step(returnLine, anchored, sample(returnLine.point(at + 3), 3)).at > at);

// Find a real lookout which cannot be discovered from the 20 m trail corridor.
const candidates = rows.filter(r => r.views && r.group !== 'cycle').map(load);
const far = l => l.stops.find(s => s.kind === 'viewpoint' && s.at > 50 &&
  s.at < l.length - 50 && distance(s, l.point(s.at)) > 46);
const lookout = candidates.find(far), stop = far(lookout);
const anchor = lookout.point(stop.at);
let outing = step(lookout, { ...begin(lookout), at: stop.at }, sample(anchor, 0));
assert.ok(!outing.seen.includes(stop.id));
for (let i = 1; i <= 12; i++) {
  const pos = {
    lat: anchor.lat + (stop.lat - anchor.lat) * i / 12,
    lon: anchor.lon + (stop.lon - anchor.lon) * i / 12
  };
  outing = step(lookout, outing, sample(pos, i));
}
assert.ok(outing.seen.includes(stop.id));
assert.ok(Math.abs(outing.at - anchor.at) < 1);
assert.ok(!suggestions(lookout, outing).some(s => s.id === stop.id));
assert.deepEqual(begin(lookout, record(lookout, outing)).seen, outing.seen);

import { terrainProfile, minutes } from '../public/journey/trails/effort.js';
for (const r of full ? rows : [first.row, second.row, rows.find(x => x.group === 'cycle')]) {
  const path = load(r);
  const terrain = terrainProfile(path);
  const all = terrain.interval(0);
  assert.equal(all.up, r.gain);
  assert.equal(terrain.bands.reduce((total, part) => total + part.up, 0), all.up);
  assert.equal(terrain.bands.reduce((total, part) => total + part.down, 0), all.down);
  assert.ok(terrain.bands.length <= 8);
  assert.ok(terrain.steepest.start + 100 <= path.length);
  const end = terrain.interval(path.length);
  assert.deepEqual(minutes(end), [0, 0]);
  for (const bike of [true, false]) {
    const [low, high] = minutes(all, bike);
    assert.ok(low > 0 && low <= high);
    assert.ok(minutes(terrain.interval(path.length * .5), bike)[1] <= high);
  }
}
