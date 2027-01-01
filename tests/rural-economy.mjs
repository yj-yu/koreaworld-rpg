import assert from 'node:assert/strict';
import { clock, daily, invoice, iso, marketHours, weather } from '../public/journey/rural/daily.js';
import { goods, season, shift } from '../public/journey/rural/products.js';
import { nearest, regions, route, islandRuns, distance } from '../public/journey/rural/places.js';
import { crew } from '../public/journey/rural/crew.js';
import { leg } from '../public/journey/islands/network.js';
import { piers } from '../public/journey/islands/piers.js';
import { apcs } from '../public/journey/rural/jeju.js';
import { available, blank, capacity, execute, valid } from '../public/journey/rural/ledger.js';
import { KEY, load, transact } from '../public/journey/rural/store.js';
import { mount } from '../public/journey/rural/index.js';
import { compare, quote, holdOptions, pickupForecast, nearestCentre } from '../public/journey/rural/planner.js';
import { paidPoints, receiptLimit, week } from '../public/journey/rural/receipts.js';

const base = { ...clock(new Date(2026, 10, 14, 9)), mode: 'drive', actor: 'a' };
const cmd = (state, type, fields = {}) => ({ type, actor: 'a', rev: state.rev, day: base.day, ...fields });
const take = (region, crop, extra) => cmd(blank(), 'take', {
  region, crop, quantity: 1, channel: 'wholesale', centre: region === 'jeju' ? 21 : 0, ...extra,
});
const at = (position, extra = {}) => ({ ...base, position, ...extra });

assert.equal(iso(base.day), '2026-11-14');
assert.equal(iso(clock(new Date(2024, 1, 29, 23, 59)).day + 1), '2024-03-01');
assert.equal(Object.keys(apcs).length, 38);
assert.equal(new Set(Object.values(apcs).map(String)).size, 38);
for (const [lat, lon] of Object.values(apcs)) {
  assert.ok(lat > 33.2 && lat < 33.6 && lon > 126 && lon < 127);
}
assert.equal(nearest(regions.goesan), 'goesan');
assert.equal(distance({}, regions.jeju), Infinity);
assert.equal(distance(null, regions.wando), Infinity);
assert.ok(season(goods.tangerine, 1) > 0 && season(goods.tangerine, 11) > 0);
assert.equal(season(goods.tangerine, 3), 0);
assert.equal(shift(goods.beef, 1, 12).limit, 2);
assert.equal(shift(goods.corn, 6, 22).limit, 1);
assert.equal(capacity('foot', 'rice'), 1);
assert.equal(capacity('cycle', 'rice'), 2);
assert.equal(capacity('drive', 'rice'), 12);
assert.equal(capacity('other', 'rice'), 0);

for (const [region, [origin, arrival]] of Object.entries(islandRuns)) {
  const id = p => Object.keys(piers).find(key => piers[key] === p);
  assert.ok(leg(id(origin), id(arrival)));
  const contract = take(region, regions[region].crops[0], { channel: 'island' });
  const loaded = execute(blank(), contract, at(regions[region])).state;
  assert.equal(execute(loaded, cmd(loaded, 'handoff'), at(arrival)).error, 'away');
  const boarded = execute(loaded, cmd(loaded, 'handoff'), at(origin)).state;
  assert.equal(boarded.points, 0);
  const done = execute(boarded, cmd(boarded, 'handoff'), at(arrival));
  assert.ok(done.earned > 0 && !done.state.lot);
}
assert.equal(execute(blank(), take('gimje', 'rice', { channel: 'island' }), at(regions.gimje)).error, 'invalid');

const picking = at(regions.cheongsong, { hour: 10, minute: 15 });
const task = take('cheongsong', 'apple', { harvest: true });
assert.ok(crew('cheongsong', goods.apple, picking).harvest);
const picked = execute(blank(), task, picking).state;
const packed = execute(blank(), { ...task, harvest: false }, picking).state;
assert.equal(invoice(picked.lot, base.day).points - invoice(packed.lot, base.day).points, 2);
assert.equal(execute(blank(), task, at(regions.cheongsong, { hour: 23 })).error, 'invalid');
assert.equal(execute(blank(), take('gimje', 'rice', { harvest: true }), at(regions.gimje)).error, 'invalid');

const seen = new Set();
for (let i = 0; i < 366; i++) {
  const event = weather('gimje', base.day + i);
  const supply = daily('gimje', 'rice', base.day + i);
  if (event.loss > 0 && supply.fresh && supply.loss > 0) seen.add(event.name);
  if (!event.loss) assert.equal(supply.loss, 0);
}
assert.ok(seen.size > 0);

for (const [id, region] of Object.entries(regions)) {
  assert.equal(nearest(region), id);
  const fair = route(id, 'fair').at(-1);
  assert.ok(fair.digits.length === 2);
  for (const crop of region.crops) {
    for (let m = 0; m < 12; m++) {
      const { day } = clock(new Date(2027, m, 12));
      const supply = daily(id, crop, day);
      assert.ok(supply.allocation > 0 && supply.allocation <= supply.output);
      assert.ok(supply.name && supply.life > 0);
      assert.equal(supply.stock, supply.output + supply.carry);
      assert.deepEqual(supply, daily(id, crop, day));
    }
    const state = blank();
    const proposal = take(id, crop, { points: 9999999, unit: -1 });
    const loaded = execute(state, proposal, at(region)).state;
    assert.ok(valid(loaded));
    assert.deepEqual(state, blank());
    assert.equal(loaded.lot.points, undefined);
    assert.equal(execute(loaded, proposal, at(region)).error, 'stale');
    assert.equal(execute(loaded, cmd(loaded, 'take'), at(region)).error, 'busy');
    const quote = invoice(loaded.lot, base.day);
    assert.ok(quote.points > 0 && quote.sale > 0);
    let current = loaded;
    for (const stop of route(id, 'wholesale')) {
      assert.equal(execute(current, cmd(current, 'handoff'), at(null)).error, 'away');
      const result = execute(current, cmd(current, 'handoff', { points: 1e8 }), at(stop));
      current = JSON.parse(JSON.stringify(result.state));
      if (current.lot) assert.equal(current.points, 0);
    }
    assert.equal(current.points, quote.points);
    assert.equal(current.stats[id].kg, goods[crop].kg);
    assert.equal(current.stats[id].loads, 1);
    assert.equal(execute(current, cmd(current, 'handoff'), at(region)).error, 'empty');
    assert.equal(available(current, id, crop, base).remaining, daily(id, crop, base.day).allocation - 1);
  }
}

// Calendar boundaries, opening hours, and the 0 digit on the 30th.
const sampleFair = { digits: [0, 5] };
const feb = clock(new Date(2027, 1, 26)).day;
assert.equal(iso(marketHours(sampleFair, feb, 9).next), '2027-03-05');
assert.equal(marketHours(sampleFair, feb + 7, 7).open, false);
assert.equal(marketHours(sampleFair, feb + 7, 8).open, true);
assert.equal(marketHours(sampleFair, feb + 7, 16).open, false);
assert.equal(marketHours(sampleFair, clock(new Date(2027, 3, 30)).day, 12).open, true);
const fairCmd = take('cheongsong', 'apple', { channel: 'fair' });
const apple = execute(blank(), fairCmd, at(regions.cheongsong)).state;
const appleMarket = route('cheongsong', 'fair').at(-1);
const arrive = cmd(apple, 'handoff');
assert.equal(execute(apple, arrive, at(appleMarket, { hour: 16 })).error, 'closed');
assert.equal(execute(apple, arrive, at(appleMarket, { mode: 'other' })).error, 'mode');
assert.ok(execute(apple, arrive, at(appleMarket)).earned > 0);
const displayed = JSON.parse(JSON.stringify(apple.lot));
assert.ok(execute(apple, { ...arrive, expectedLot: displayed }, at(appleMarket)).earned > 0);
for (const type of ['handoff', 'return']) {
  for (const change of [{ channel: 'wholesale' }, { quantity: displayed.quantity + 1 },
    { stage: 1 }, { slot: displayed.slot + 1 }, { pack: 'chill' }]) {
    const stale = { ...arrive, type, region: 'cheongsong', expectedLot: { ...displayed, ...change } };
    assert.equal(execute(apple, stale, at(appleMarket)).error, 'stale');
  }
}
assert.equal(execute(apple, arrive, at(appleMarket, { actor: 'b' })).error, 'stale');
const late = base.day + 6;
assert.equal(execute(apple, { ...arrive, day: late }, at(appleMarket, { day: late })).error, 'late');
const returned = execute(apple, cmd(apple, 'return'), base).state;
assert.equal(returned.points, 0);
assert.equal(returned.lot, null);
assert.deepEqual(returned.claimed, apple.claimed);
assert.equal(execute(returned, { ...fairCmd, day: base.day - 1, rev: returned.rev },
  at(regions.cheongsong, { day: base.day - 1 })).error, 'clock');

const jeju = take('jeju', 'tangerine');
for (const edit of [{ quantity: -1 }, { quantity: 1.5 }, { quantity: 2000000 }, { centre: 32 },
  { crop: 'rice' }, { region: '__proto__' }, { channel: 'free' }]) {
  assert.equal(execute(blank(), { ...jeju, ...edit }, at(regions.jeju)).error, 'invalid');
}
const shipment = execute(blank(), jeju, at(regions.jeju)).state;
const [, mokpo, end] = route('jeju', 'wholesale');
assert.equal(execute(shipment, cmd(shipment, 'handoff'), at(mokpo)).error, 'away');
assert.equal(execute(shipment, cmd(shipment, 'handoff'), at(end)).error, 'away');
assert.equal(valid({ ...shipment, lot: { ...shipment.lot, stage: 99 } }), false);
assert.equal(valid({ ...shipment, points: 10 }), false);
assert.equal(valid({ ...shipment, claimed: {} }), false);
assert.equal(execute(blank(), take('gimje', 'rice', { quantity: 2 }),
  at(regions.gimje, { mode: 'foot' })).error, 'capacity');

// Synthetic local saves: actor isolation, cancellation, competing clicks,
// storage errors, future files and unknown fields.
const memory = new Map();
const db = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
const read = () => load('a', db);
const run = (command, env) => transact(command, () => env, db, null);
// Cheongsong and Uiseong share a market. A restored save can have the same
// actor, day and revision as the open panel, but a different consignment.
const garlic = take('uiseong', 'garlic', { channel: 'fair' });
const replacement = execute(blank(), garlic, at(regions.uiseong)).state;
assert.equal(replacement.rev, apple.rev);
assert.ok(execute(replacement, { ...arrive, region: 'uiseong' }, at(appleMarket)).earned > 0);
for (const type of ['handoff', 'return']) {
  const oldPanel = cmd(apple, type, { region: 'cheongsong' });
  const restored = JSON.stringify({ version: 1, players: { 'id/a': replacement } });
  memory.set(KEY, JSON.stringify({ version: 1, players: { 'id/a': apple } }));
  const locks = { request(key, run) {
    assert.equal(key, KEY);
    memory.set(KEY, restored);
    return run();
  } };
  const result = await transact(oldPanel, () => at(appleMarket), db, locks);
  assert.equal(result.error, 'stale', type);
  assert.equal(memory.get(KEY), restored);
}
memory.clear();
assert.equal((await run({ ...fairCmd, quantity: 0 }, at(regions.cheongsong))).error, 'invalid');
assert.equal(memory.has(KEY), false);
const shipped = await run(fairCmd, at(regions.cheongsong));
assert.deepEqual(shipped.state, read());
assert.deepEqual(load('b', db), blank());
assert.equal((await run(arrive, null)).error, 'stale');
const [paid, retry] = await Promise.all([run(arrive, at(appleMarket)), run(arrive, at(appleMarket))]);
assert.ok(paid.earned > 0);
assert.equal(retry.error, 'stale');
assert.equal(read().points, paid.earned);
const file = JSON.parse(memory.get(KEY));
file.players['id/a'].unknown = 99;
memory.set(KEY, JSON.stringify(file));
await run({ ...fairCmd, rev: read().rev }, at(regions.cheongsong));
assert.equal(read().unknown, 99);
for (const raw of ['bad json', '{"version":2,"players":{}}', '{"version":1,"players":{"id/a":{}}}']) {
  memory.set(KEY, raw);
  assert.equal(read(), null);
  assert.equal((await run(fairCmd, at(regions.cheongsong))).error, 'storage');
  assert.equal(memory.get(KEY), raw);
}
const full = { getItem: () => null, setItem() { throw Error('quota'); } };
assert.equal((await transact(jeju, () => at(regions.jeju), full, null)).error, 'storage');
assert.equal(typeof mount, 'function');

// Comparison must reproduce the receipt that is actually attainable at the
// first eligible opening. Test each route rather than assuming a price today.
const ranked = compare(blank(), picking, { sort: 'points' });
assert.ok(ranked.length > Object.keys(regions).length);
assert.equal(compare(blank(), picking, { sort: 'near' })[0].lot.region, 'cheongsong');
const rates = compare(blank(), picking, { sort: 'rate' });
assert.ok(rates.every((item, i) => !i || rates[i - 1].efficiency >= item.efficiency));
assert.ok(ranked.every((item, i) => !i || ranked[i - 1].bill.points >= item.bill.points));
assert.equal(compare(blank(), { ...picking, mode: 'other' }).length, 0);
assert.equal(compare(picked, picking).length, 0);
assert.ok(compare(blank(), picking, { openOnly: true }).every(({ bill }) => bill.open));
assert.equal(compare(blank(), picking, { channel: 'island', region: 'gimje' }).length, 0);
assert.equal(nearestCentre(null), 21);
assert.equal(nearestCentre({ lat: apcs[35][0], lon: apcs[35][1] }), 35);
assert.equal(compare(blank(), picking, { region: 'jeju', centre: 35 })[0].lot.centre, 35);
assert.equal(compare(blank(), picking, { region: 'wando', channel: 'island' }).length, 2);
for (const { lot, bill } of ranked) {
  const pickup = lot.region === 'jeju'
    ? { lat: apcs[lot.centre][0], lon: apcs[lot.centre][1] } : regions[lot.region];
  const load = execute(blank(), cmd(blank(), 'take', lot), { ...picking, position: pickup });
  assert.ok(load.state && !load.error);
  let manifest = load.state;
  const day = bill.settlement;
  const hours = { day, month: new Date(day * 86400000).getUTCMonth() + 1, hour: bill.start ?? 10 };
  for (const stop of route(lot.region, lot.channel)) {
    manifest = execute(manifest, cmd(manifest, 'handoff', { day }), at(stop, hours)).state;
  }
  assert.equal(manifest.points, bill.points);
  const held = holdOptions(lot, picking);
  assert.equal(held[0].points, bill.points);
  assert.ok(held.every(row => row.settlement <= bill.due));
  assert.ok(held.every((row, i) => !i || row.quality < held[i - 1].quality));
}
assert.equal(quote(apple.lot, { ...picking, hour: 16 }).settlement, base.day + 5);
assert.equal(quote(apple.lot, { ...picking, day: base.day - 1 }), null);
assert.equal(holdOptions(apple.lot, { ...picking, day: base.day + 6 }).length, 0);
assert.equal(holdOptions(apple.lot, { ...picking, hour: 16 }).length, 1);
assert.equal(compare(blank(), { ...picking, hour: 16 }, { channel: 'fair', openOnly: true }).length, 0);
const rollover = pickupForecast('cheongsong', 'apple', blank(), {
  ...picking, mode: 'foot', ...clock(new Date(2026, 10, 30, 10, 15)),
});
assert.equal(rollover.length, 5);
assert.equal(rollover[0].name, goods.apple.name);
assert.equal(rollover[1].name, goods.apple.reserve);
assert.equal(rollover[1].harvest, false);
assert.ok(rollover.every(r => r.max <= capacity('foot', 'apple')));

// Opening the same contract twice must not grant the approach allowance
// twice. Split deliveries may earn at most the points of one combined load.
const send = (state, quantity, shift = 0, region = 'cheongsong', crop = 'apple') => {
  const day = base.day + shift;
  const env = { ...picking, day, month: new Date(day * 86400000).getUTCMonth() + 1 };
  const request = { ...take(region, crop), day, rev: state.rev, quantity };
  const loaded = execute(state, request, { ...env, position: regions[region] });
  assert.ok(loaded.state, loaded.error);
  let current = loaded.state;
  for (const position of route(region, 'wholesale')) {
    const done = execute(current, cmd(current, 'handoff', { day }), { ...env, position });
    assert.ok(done.state, done.error);
    current = done.state;
  }
  return current;
};
const firstRun = send(blank(), 1);
const secondRun = send(firstRun, 1);
assert.ok(firstRun.receipts[0].freight > 0);
assert.equal(secondRun.receipts[0].freight, 0);
assert.equal(secondRun.receipts.length, 2);
assert.equal(firstRun.receipts.length, 1);
assert.ok(send(blank(), 2).points >= secondRun.points);
const firstDayBill = quote({ ...take('cheongsong', 'apple'), quantity: 1 }, picking, firstRun);
assert.equal(firstDayBill.points, secondRun.points - firstRun.points);
assert.equal(firstDayBill.repeated, true);
const later = send(secondRun, 1, 1);
assert.ok(later.receipts[0].freight > 0);
assert.equal(later.receipts.reduce((sum, row) => sum + paidPoints(row), 0), later.points);
assert.equal(week(later, 'cheongsong', 'apple', base.day + 1).shipped, 15);
assert.equal(week(later, 'cheongsong', 'apple', base.day + 7).shipped, 5);
assert.equal(week(later, 'cheongsong', 'apple', base.day + 8).shipped, 0);
assert.equal(week(later, 'gimje', 'rice', base.day + 1).shipped, 0);
assert.equal(week(shipment, 'jeju', 'tangerine', base.day).shipped, 0);
const delayed = execute(apple, { ...arrive, day: base.day + 5 },
  at(appleMarket, { day: base.day + 5 })).state;
assert.equal(delayed.receipts[0].quality, 55);
assert.equal(week(delayed, 'cheongsong', 'apple', base.day + 5).rows[1].shipped, 5);
assert.equal(week(delayed, 'cheongsong', 'apple', base.day + 5).rows.at(-1).shipped, 0);

// Missing optional history is valid. Keep legacy totals without backfilling
// undated loads into the weekly view or settlement history.
const legacy = { ...firstRun };
delete legacy.receipts;
delete legacy.fulfilled;
delete legacy.paidRoutes;
assert.ok(valid(legacy));
const upgraded = send(legacy, 1, 1);
assert.equal(upgraded.receipts.length, 1);
assert.equal(upgraded.stats.cheongsong.loads, 2);
assert.equal(week(upgraded, 'cheongsong', 'apple', base.day + 1).shipped, 5);
assert.equal(valid({ ...firstRun, receipts: null }), false);
assert.equal(valid({ ...firstRun, paidRoutes: [] }), false);
assert.equal(valid({ ...firstRun, fulfilled: { '100/bad/key': 1 } }), false);
for (const bad of [{ commission: 0 }, { pickup: base.day + 1 }, { harvest: 1000 }, { crop: '__proto__' }]) {
  assert.equal(valid({ ...firstRun, receipts: [{ ...firstRun.receipts[0], ...bad }] }), false);
}
let career = blank();
for (let i = 0; i < receiptLimit + 6; i++) career = send(career, 1, i);
assert.equal(career.receipts.length, receiptLimit);
assert.equal(career.stats.cheongsong.loads, receiptLimit + 6);
assert.equal(Object.keys(career.fulfilled).length, 7);
assert.equal(career.paidRoutes.length, 1);
assert.ok(valid(JSON.parse(JSON.stringify(career))));
assert.ok(JSON.stringify(career).length < 5000);
console.log('Rural economy: all source products, routes, KST markets, receipts and actor saves passed.');
