import assert from 'node:assert/strict';
import { available, blank, capacity, execute, valid } from '../public/journey/rural/ledger.js';
import { regions, route, source as pickup } from '../public/journey/rural/places.js';
import { clock, invoice, daily } from '../public/journey/rural/daily.js';
import { cargoName, supplies, crateKg } from '../public/journey/rural/packing.js';
import { quote, compare, holdOptions } from '../public/journey/rural/planner.js';
import { weekPlan } from '../public/journey/rural/week-plan.js';
import { paidPoints, week } from '../public/journey/rural/receipts.js';

const site = (date, hour = 10, mode = 'drive') => ({
  ...clock(new Date(2027, 0, date, hour)), actor: 'driver', position: regions.ulleung, mode,
});
const now = site(31);
const source = { region: 'ulleung', crop: 'squid', centre: 0, channel: 'wholesale' };
const issue = (state, env, type, fields) => execute(state, {
  ...fields, type, actor: env.actor, day: env.day, rev: state.rev,
}, env);
const load = (state, env, pack, extra) =>
  issue(state, env, 'take', { ...source, pack, quantity: 1, ...extra });
const fresh = blank();

assert.equal(capacity('foot', 'squid'), 3);
assert.equal(crateKg('squid'), 3);
assert.equal(crateKg('squid', 'chill'), 4);
assert.equal(crateKg('squid', 'cure'), 3);
for (const [mode, capacityKg] of [['foot', 10], ['cycle', 20], ['drive', 120]]) {
  for (const pack of ['plain', 'chill', 'cure']) {
    const kg = crateKg('squid', pack);
    const max = capacity(mode, 'squid', pack);
    assert.ok(max * kg <= capacityKg);
    assert.ok(max === 12 || (max + 1) * kg > capacityKg);
  }
}
assert.equal(capacity('foot', 'squid', 'chill'), 2);
assert.equal(capacity('cycle', 'squid', 'chill'), 5);
assert(available(fresh, 'ulleung', 'squid', now, 'chill').max <= 4);
for (const pack of [null, true, 12, {}, ['cure'], '__proto__', 'free']) {
  assert.equal(load(fresh, now, pack).error, 'invalid');
}
assert.equal(load(fresh, site(31, 8), 'cure').error, 'invalid');
assert.equal(load(fresh, site(31, 16), 'cure').error, 'invalid');
assert.ok(load(fresh, site(31, 9), 'cure').state);
assert.ok(load(fresh, { ...site(31, 15), minute: 59 }, 'cure').state);
assert.equal(load(fresh, { ...site(31, 8), minute: 60 }, 'cure').error, 'clock');
assert.equal(load(fresh, site(32), 'cure').error, 'invalid');
assert.equal(load(fresh, site(32), 'chill').error, 'invalid');
assert.equal(load(fresh, { ...now, position: regions.pohang }, 'chill').error, 'away');
assert.equal(load(fresh, site(31, 10, 'foot'), 'chill', { quantity: 3 }).error, 'capacity');
assert.equal(load(fresh, now, 'chill', { quantity: 5 }).error, 'invalid');
assert.equal(load(fresh, now, 'cure', { harvest: true }).error, 'invalid');
assert.deepEqual(fresh, blank());

// An accepted fresh shipment stays fresh at the month boundary.
const raw = load(fresh, now).state;
const ice = load(fresh, now, 'chill', { due: 999999, ready: -1, rate: 1 }).state;
const cured = load(fresh, now, 'cure').state;
assert(!Object.hasOwn(raw.lot, 'pack'));
assert(!Object.hasOwn(raw, 'packing'));
assert(!Object.hasOwn(ice.lot, 'due'));
assert(!Object.hasOwn(ice.lot, 'rate'));
assert.equal(cargoName(ice.lot, true), '오징어');
assert.equal(cargoName(cured.lot, true), '마른오징어');
assert.equal(daily('ulleung', 'squid', site(32).day).fresh, false);
const base = quote(raw.lot, now, raw);
const chilled = quote(ice.lot, now, ice);
const processed = quote(cured.lot, now, cured);
assert.equal(base.due, now.day + 1);
assert.equal(chilled.due, now.day + 3);
assert.equal(processed.due, now.day + 8);
assert.equal(processed.settlement, now.day + 1);
assert.equal(processed.open, false);
assert.equal(chilled.open, true);
assert.equal(chilled.unit, Math.round(base.unit * .93 / 10) * 10);
assert.equal(processed.unit, Math.round(base.unit * .8 / 10) * 10);
assert(invoice(ice.lot, site(32).day).unit > invoice(raw.lot, site(32).day).unit);
assert.equal(holdOptions(cured.lot, now, cured).length, 8);
assert.equal(holdOptions(ice.lot, site(35), ice).length, 0);

const stops = route('ulleung', 'wholesale');
const handoff = (state, date, position) => issue(state, { ...site(date), position }, 'handoff',
  { pack: 'plain', points: 99999, unit: 1 });
assert.equal(handoff(cured, 31, stops[0]).error, 'processing');
assert.equal(handoff(ice, 35, stops[0]).error, 'late');
assert.equal(handoff(cured, 32, stops[1]).error, 'away');
for (const [state, date] of [[ice, 34], [cured, 39]]) {
  const bill = invoice(state.lot, site(date).day, state);
  let active = state;
  for (const stop of stops) {
    const result = handoff(active, date, stop);
    assert(!result.error);
    active = JSON.parse(JSON.stringify(result.state));
    assert(valid(active));
    assert(!active.packing);
    assert.equal(active.points, stop === stops.at(-1) ? bill.points : 0);
  }
  assert.equal(handoff(active, date, stops.at(-1)).error, 'empty');
  const [row] = active.receipts;
  assert.equal(row.pack, state.lot.pack);
  assert.equal(row.kg, 3);
  assert.equal(row.unit, bill.unit);
  assert.equal(row.quality, Math.round(bill.quality * 100));
  assert.equal(paidPoints(row), bill.points);
  assert.equal(week(active, 'ulleung', 'squid', site(date).day).shipped, date === 34 ? 3 : 0);
  for (const forged of [{ kg: 4 }, { quality: 100 }, { pack: 'fake' }, { fresh: false }]) {
    assert(!valid({ ...active, receipts: [{ ...row, ...forged }] }));
  }
}

// Returns and changing districts cannot restore daily supplies.
let state = blank();
for (const region of ['ulleung', 'pohang', 'gangneung', 'yangyang']) {
  const env = { ...now, position: regions[region] };
  const next = load(state, env, 'chill', { region }).state;
  assert(valid(next));
  const canceled = issue(next, env, 'return');
  assert(valid(canceled.state));
  state = canceled.state;
}
assert.equal(supplies(state, now.day, 'chill'), 0);
assert.equal(supplies(state, now.day, 'cure'), 3);
assert.equal(supplies(state, now.day + 1, 'chill'), 4);
assert.equal(load(state, now, 'chill').error, 'capacity');
assert.equal(load(state, now, 'cure').state.packing.chill, 4);
assert.deepEqual(load(state, site(32)).state.packing, undefined);
for (const packing of [null, 5, [], {}, { chill: 2 }, { ice: 1 }, { chill: 1.5 }]) {
  assert.equal(valid({ ...ice, packing }), false);
}
assert.equal(valid({ ...ice, lot: { ...ice.lot, pack: 'cure' } }), false);
assert.equal(valid({ ...cured, lot: { ...cured.lot, slot: 80 } }), false);

// The Jan 8 market is open at pickup. Processing misses it. A three-day
// gap before the next market can be covered by ice but not plain crates.
const jan8 = site(8);
const fairOrder = { ...source, channel: 'fair', pack: 'cure' };
const rows = weekPlan(fresh, jan8, fairOrder, 40);
assert.equal(rows[0].bill.settlement, site(13).day);
const pinned = issue(fresh, jan8, 'pin', { plan: rows[0].plan }).state;
assert.equal(pinned.plan.pack, 'cure');
const accepted = load(pinned, jan8, 'cure', { channel: 'fair' }).state;
assert.equal(accepted.plan, undefined);
assert.equal(quote(accepted.lot, jan8, accepted).settlement, site(13).day);
assert.equal(load(fresh, site(10), 'plain', { channel: 'fair' }).error, 'late');
assert.ok(load(fresh, site(10), 'chill', { channel: 'fair' }).state);
assert.equal(compare(fresh, jan8, { openOnly: true, pack: 'cure' }).length, 0);
for (const pack of ['chill', 'cure']) {
  const matches = compare(fresh, jan8, { pack });
  assert(matches.length > 5);
  for (const { lot, bill } of matches) {
    const position = pickup(lot.region, lot.centre);
    const attempt = issue(fresh, { ...jan8, position }, 'take', lot);
    assert(!attempt.error, lot.region + '/' + lot.crop + '/' + attempt.error);
    assert.deepEqual(quote(attempt.state.lot, jan8, attempt.state), bill);
  }
}
// A single comparison reuses the journey and trading hours across crops.
// Each quote must still agree with an independent order, even when a
// processed lot reaches the buyer after a change of month.
for (const env of [now, site(31, 16), site(8, 9)]) {
  for (const pack of ['plain', 'chill', 'cure']) {
    const state = blank();
    const rows = compare(state, env, { pack, sort: 'rate' });
    const active = compare(state, env, { pack, sort: 'rate', openOnly: true });
    assert.deepEqual(active, rows.filter(row => row.bill.open));
    for (const { lot, bill } of rows) assert.deepEqual(bill, quote(lot, env, state));
    for (const channel of ['wholesale', 'island', 'fair']) {
      const selected = compare(state, env, { pack, sort: 'rate', channel });
      assert.deepEqual(selected, rows.filter(row => row.lot.channel === channel));
    }
  }
}
assert.deepEqual(compare(blank(), now, { pack: 'unknown' }), []);
console.log('Insulated and processed consignments, dates, quotas and receipts passed.');
