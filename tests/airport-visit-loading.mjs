import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { setImmediate as turn } from 'node:timers/promises';
import { airports } from '../public/airports/layout.js';
import { decode, decodeAbroad, hourAbroad, hourBlock, nextDepartures } from '../public/airports/timetable-core.js';
import { realFlight, useTimetable, useAbroad } from '../public/airports/timetable.js';

const table = kind => JSON.parse(readFileSync(new URL('../public/data/airports/' + kind + '-flights.json', import.meta.url)));
const domestic = table('domestic'), international = table('international');
const tt = decode(domestic), first = Date.parse('2026-12-21T00:00:00+09:00') / 1000;

// All seven KST days, including Friday and Sunday night. Compare to the
// uncompressed chronological service, independently of the gate cycle.
for (const a of airports) for (let h = 0; h < 168; h++) {
  const hour = first + h * 3600, next = nextDepartures(tt, a.code, hour, 60);
  const expected = next.filter(f => Math.floor(f.at / 3600) === Math.floor(next[0].at / 3600));
  assert.deepEqual(hourBlock(tt, a.code, hour + 3599), expected, a.code + ' hour ' + h);
}
// Expand the published Monday-first masks twice so Sunday night can
// borrow flights from next week. Each hour takes all its flights or at least 12.
const abroad = decodeAbroad(international), cities = Object.keys(international.cities);
for (const [key, raw] of Object.entries(international.dep)) {
  const rows = abroad.get(key).flat(), timeline = [];
  assert.equal(new Set(rows).size, raw.length / 4, key + ' shares one row per published departure');
  assert.ok(rows.length > raw.length / 4);
  for (let day = 0; day < 14; day++) for (let i = 0; i < raw.length; i += 4) {
    if (raw[i + 3] & (1 << (day % 7))) timeline.push({
      at: day * 1440 + raw[i], flight: [raw[i], cities[raw[i + 1]], raw[i + 2]],
    });
  }
  for (let h = 0; h < 168; h++) {
    const expected = timeline.filter(r => r.at >= h * 60).filter((r, i) => i < 12 || r.at < (h + 1) * 60);
    const hour = hourAbroad(abroad, key, first + h * 3600 + 3599);
    assert.deepEqual(hour.map(f => [f.min, f.dest.code, f.no]), expected.map(r => r.flight), key + ' hour ' + h);
  }
}
const gate = (key, at) => realFlight.hub(key, 0, at, 60);
assert.equal(gate('GMPGMP', first), null);
assert.equal(gate('ICNT2', first), null);
useTimetable(domestic);
assert.ok(gate('GMPGMP', first)?.dest, 'recovered domestic hour');
const routes = new Set();
for (let h = 0; h < 168; h++) {
  const row = gate('ICNT2', first + h * 3600);
  assert.ok(row?.dest && !row.dest.abroad, 'domestic flights remain without the international file');
  routes.add(row.dest.code);
  routes.add(gate('ICNT2', first + h * 3600 + 60).dest.code);
}
assert.deepEqual([...routes].sort(), ['PUS', 'TAE']);
assert.equal(gate('ICNT1', first), null);
useAbroad(international);
assert.ok(gate('ICNT2', first).dest.abroad);
assert.ok(!gate('ICNT2', first + 180).dest.abroad);
const overseas=gate('ICNT2', first + 240);
assert.ok(overseas.dest.abroad);
useTimetable(null);
// An unavailable domestic row must not borrow an international flight.
// The following international departure stays on its original slot.
assert.equal(gate('ICNT2', first + 180), null);
assert.deepEqual(gate('ICNT2', first + 240), overseas);
useAbroad(null);

// Use the real loader, timetable and geographic lookup. Hold only requests
// and the GPU scene behind controllable promises.
const saved = { document: globalThis.document, fetch: globalThis.fetch };
const events = [], calls = [];
const files = { domestic: Promise.withResolvers(), international: Promise.withResolvers() };
let jet = Promise.withResolvers();
globalThis.document = { baseURI: 'https://airport.invalid/' };
globalThis.fetch = async url => {
  if (String(url).includes('/airport-bus/')) return { ok: false };
  const kind = String(url).match(/\/(domestic|international)-flights\.json$/)?.[1];
  assert.ok(kind, String(url));
  calls.push(kind);
  return { ok: true, json: () => files[kind].promise };
};
globalThis.airportFixture = {
  build(_three, _scene, _collider, field) {
    const record = action => events.push(action + ':' + field.code);
    record('build');
    return { boarding: { update() {} }, fill() { record('fill'); }, dispose() { record('dispose'); } };
  },
  jets() { events.push('jets'); return jet.promise; },
};
const hooks = registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('/airports/render.js')) return { shortCircuit: true, format: 'module',
      source: 'export const buildAirport = globalThis.airportFixture.build;' };
    if (url.endsWith('/airports/stands.js')) return { shortCircuit: true, format: 'module',
      source: 'export const loadParkedJets = globalThis.airportFixture.jets;' };
    return next(url, ctx);
  },
});
async function until(ready) {
  for (let i = 0; i < 100 && !ready(); i++) await turn();
  assert.ok(ready(), JSON.stringify({ events, calls }));
}
try {
  const { airfields } = await import('../public/airports/runtime.js');
  const fields = airfields({}, {}, {});
  const visit = code => {
    const [x, z] = airports.find(a => a.code === code)?.terminals[0].entry || [0, 0];
    fields.update({ x, z });
  };
  visit('CJU');
  await until(() => calls.includes('domestic') && events.includes('jets'));
  assert.deepEqual(events, ['jets'], 'model download starts before the timetable resolves');
  assert.deepEqual(calls, ['domestic']);
  visit('GMP');
  await until(() => calls.includes('international'));
  files.domestic.resolve(domestic);
  await turn();
  assert.ok(events.every(s => s === 'jets'), 'the hub must wait for its own dependencies');
  visit('RSU');
  await until(() => events.includes('build:RSU'));
  assert.deepEqual(events.filter(s => s !== 'jets'), ['build:RSU'], 'a slow hub must not hold a regional hall');
  const stale = jet;
  jet = Promise.withResolvers();
  visit('GMP');
  stale.reject(Error('failed jet of the previous airport'));
  await turn();
  visit('KPO');
  await until(() => events.includes('build:KPO'));
  visit(null);
  jet.resolve({});
  await turn();
  assert.ok(!events.some(s => s.startsWith('fill:') || s === 'build:GMP'));

  // Lose the model while the international timetable is still in flight.
  // The active hall must open once, then accept a retry without rebuilding.
  const now = performance.now, warn = console.warn, errors = [];
  let ms = 100;
  try {
    performance.now = () => ms;
    console.warn = (message, error) => errors.push([message, error]);
    const firstRequest = events.length;
    jet = Promise.withResolvers();
    visit('ICN');
    await until(() => events.length > firstRequest);
    const offline = Error('model unavailable');
    jet.reject(offline);
    await turn();
    assert.deepEqual(events.slice(firstRequest), ['jets']);
    assert.deepEqual(errors, []);
    files.international.resolve(international);
    await until(() => errors.length);
    assert.deepEqual(errors, [['Airport scenery', offline]]);
    assert.deepEqual(events.slice(firstRequest), ['jets', 'build:ICN']);
    jet = Promise.withResolvers();
    ms += 4999;
    visit('ICN');
    await turn();
    assert.deepEqual(events.slice(firstRequest), ['jets', 'build:ICN']);
    ms++;
    visit('ICN');
    jet.resolve({});
    await until(() => events.includes('fill:ICN'));
    assert.deepEqual(events.slice(firstRequest), ['jets', 'build:ICN', 'jets', 'fill:ICN']);
    visit(null);
    events.length = 0;
  } finally {
    performance.now = now;
    console.warn = warn;
  }
  for (const { code } of airports) {
    visit(code);
    await until(() => events.includes('fill:' + code));
  }
  assert.deepEqual(calls, ['domestic', 'international']);
  assert.equal(events.filter(e => e.startsWith('fill:')).length, airports.length);
  visit(null);
  // A bus service can be replaced in the same update as the airport.
  // It must not receive the previous airport's fares, even for one tick.
  const game = globalThis.__game, fetch = globalThis.fetch, requests = [];
  try {
    const from = { air: null };
    globalThis.__game = { traffic: { busService: from } };
    globalThis.fetch = async url => {
      if (!String(url).includes('/airport-bus/')) return fetch(url);
      const file = new URL(url).pathname.split('/').pop();
      requests.push(file);
      return { ok: true, json: () => JSON.parse(readFileSync(url)) };
    };
    visit('PUS');
    await until(() => from.air?.code === 'PUS');
    assert.equal(from.air.fare('김해국제공항', '동대구'), 11600);
    const updates = [];
    let air = null;
    globalThis.__game.traffic.busService = {
      get air() { return air; },
      set air(value) { air = value; updates.push(value?.code); },
    };
    visit('TAE');
    assert.equal(from.air, null);
    assert.deepEqual(updates, []);
    await until(() => air?.code === 'TAE');
    assert.equal(air.fare('대구공항', '구미'), 8000);
    visit(null);
    assert.equal(air, null);
    assert.deepEqual(updates, ['TAE', undefined]);
    assert.deepEqual(requests, ['index.json', 'PUS.json', 'TAE.json']);
  } finally {
    globalThis.fetch = fetch;
    if (game === undefined) delete globalThis.__game;
    else globalThis.__game = game;
  }
} finally {
  hooks.deregister();
  delete globalThis.airportFixture;
  Object.assign(globalThis, saved);
}
// Keep optimizing compiler jobs from temporarily pinning scene references during GC.
execFileSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation',
  fileURLToPath(new URL('./lib/airport-visit-retention.mjs', import.meta.url))], { stdio: 'inherit' });
console.log('[PASS] 15 airport visits, independent timetable recovery, 2520 domestic and 504 international KST hours');
