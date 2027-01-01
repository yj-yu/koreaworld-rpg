import assert from 'node:assert/strict';
import { readJournal, readChallenges, record } from '../public/phone/transit/journal.js';
import { history } from '../public/phone/transit/history.js';

const pack = {
  name: 'Lake', areaNames: ['Lake', 'Hill'],
  stops: [{ name: 'Quay' }, { name: 'Station' }, { name: 'Park' }],
  routes: [
    { name: '1', areaName: 'Lake' }, { name: '2', areaName: 'Lake' },
    { name: '3', areaName: 'Lake' }, { name: '1', areaName: 'Hill' }
  ]
};
const midnight = Date.parse('2026-01-01T15:00:00Z');
const leg = { from: 0, to: 1, route: 0, start: 0, end: 1 };
const reload = value => JSON.parse(JSON.stringify(value));
const legacy = { version: 1, trips: [
  { from: 'Quay', to: 'Station', region: 'Lake', route: '1', time: midnight - 1, stops: 1, transfer: false }
] };
let saved = record(legacy, pack, { ...leg, route: 3, transfer: true, from: 1, to: 2 }, midnight);
assert.equal(legacy.trips.length, 1);
assert.deepEqual(readJournal(saved).map(r => r.region), ['Hill', 'Lake']);
const transfer = readChallenges(reload(saved));
assert.equal(transfer.crossed, true);
assert.equal(transfer.areas.get('Hill').transferred, true);
assert.equal(transfer.areas.get('Lake').transferred, false);
assert.equal(transfer.areas.size, 2);
assert.equal(readChallenges(record(legacy, pack, { ...leg, route: 3 }, midnight)).crossed, false);
assert.equal(readChallenges(record(legacy, pack, { ...leg, transfer: true }, midnight)).crossed, false);

const ui = {
  sv: { regional: saved },
  card: (title, body) => title + body,
  arr: (left, right) => left + ' ' + right,
  note: s => s, m: s => s, nm: s => s,
  esc: s => s.replaceAll('<', '&lt;').replaceAll('>', '&gt;')
};
const screen = history(ui, pack);
assert(screen.includes('Lake') && screen.includes('Hill'));
assert(screen.includes('2026-01-01') && screen.includes('2026-01-02'));
assert(screen.includes('2 / 5'));

for (const route of [1, 1, 2]) saved = record(saved, pack, { ...leg, route }, midnight + 1);
for (const name of ['Bay', 'Harbor', 'Town']) {
  saved = record(saved, { ...pack, name, routes: [{ name: '1' }] }, leg, midnight + 2);
}
for (let i = 0; i < 100; i++) saved = record(reload(saved), pack, leg, midnight + i + 3);
assert.equal(saved.trips.length, 30);
assert(saved.trips.every(t => t.region === 'Lake' && t.route === '1'));
const lifetime = readChallenges(reload(saved));
assert.deepEqual(lifetime.areas.get('Lake').lines, ['1', '2', '3']);
assert.equal(lifetime.areas.get('Hill').transferred, true);
assert.equal(lifetime.areas.size, 5);
assert.equal(lifetime.crossed, true);
ui.sv.regional = saved;
assert.match(history(ui, null), /✓ 5/);
assert.match(history(ui, null), /Hill/);
assert(!JSON.stringify(saved).includes('areaNames'));

const damaged = {
  version: 1,
  trips: [null, {}, { ...legacy.trips[0], stops: -1 }, { ...legacy.trips[0], region: 'x'.repeat(500) },
    { ...legacy.trips[0], transfer: 'yes', route: '<script>', extra: { nested: new Array(400) } }],
  areas: [{ region: '__proto__', lines: ['7', '7'], transferred: 'no' }, { lines: [{}] }],
  crossed: true
};
const clean = readChallenges(damaged);
assert.equal(clean.trips.length, 1);
assert.equal(clean.trips[0].transfer, false);
assert.equal(clean.trips[0].extra, undefined);
assert.equal(clean.areas.get('__proto__').transferred, false);
assert.deepEqual(clean.areas.get('__proto__').lines, ['7']);
assert.equal(clean.crossed, false);
ui.sv.regional = damaged;
assert(!history(ui, pack).includes('<script>'));
assert.equal(readChallenges({ version: 9, areas: saved.areas }).areas.size, 0);

let heavy;
for (let i = 0; i < 300; i++) {
  const other = { ...pack, name: 'R' + i, routes: [{ name: '2' }] };
  heavy = record(heavy, other, leg, midnight + i);
}
assert.equal(heavy.areas.length, 256);
assert.equal(readChallenges(reload(heavy)).areas.get('R157').lines[0], '2');
assert(JSON.stringify(heavy).length < 20000);
assert.equal(heavy.trips.length, 30);
assert.equal(heavy.trips[0].region, 'R299');

// Losing a ride must not join the two surviving sides of a transfer.
// Its local transfer badge and the surrounding valid rides still count.
const lake = legacy.trips[0];
const hill = { ...lake, region: 'Hill', transfer: true, time: midnight };
for (const missing of [null, {}, { ...lake, time: -1 }, { ...hill, stops: 0 }]) {
  const gap = { version: 1, trips: [hill, missing, lake] };
  const before = reload(gap);
  const state = readChallenges(gap);
  assert.equal(state.crossed, false);
  assert.equal(state.areas.get('Hill').transferred, true);
  assert.deepEqual(state.trips.map(t => t.region), ['Hill', 'Lake']);
  assert.deepEqual(gap, before);
  let repaired = record(gap, pack, { ...leg, route: 3 }, midnight + 1);
  for (let i = 0; i < 3; i++) {
    repaired = record(reload(repaired), pack, leg, midnight + 2 + i);
    assert.equal(readChallenges(repaired).crossed, false);
  }
  // A damaged latest ride also severs the link to the next new record.
  const tail = { version: 1, trips: [missing, lake] };
  const next = record(tail, pack, { ...leg, route: 3, transfer: true }, midnight + 1);
  assert.equal(readChallenges(reload(next)).crossed, false);
  const resumed = record(next, pack, { ...leg, transfer: true }, midnight + 2);
  assert.equal(readChallenges(reload(resumed)).crossed, true);
}
assert.equal(readChallenges({ version: 1, trips: [null, hill, lake] }).crossed, true);
assert.equal(readChallenges({ version: 1, trips: [hill, lake, null] }).crossed, true);

console.log('PASS regional history, legacy migration, separate areas, KST dates, durable goals, bounded save');
