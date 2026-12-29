import assert from 'node:assert/strict';
import { clock, daily, invoice } from '../public/journey/rural/daily.js';
import { blank, execute, valid } from '../public/journey/rural/ledger.js';
import { crossings, fairOptions, isFair, regions, route, source } from '../public/journey/rural/places.js';
import { paidPoints } from '../public/journey/rural/receipts.js';
import { directory } from '../public/journey/rural/fair-directory.js';
import { weekPlan } from '../public/journey/rural/week-plan.js';

const copy = value => JSON.parse(JSON.stringify(value));
const reload = state => {
  const saved = copy(state);
  assert(valid(saved), JSON.stringify(saved));
  return saved;
};
const at = (digit, offset = 0) => ({
  ...clock(new Date(2026, 10, 10 + digit + offset, 10)), actor: 'driver', mode: 'drive',
});
const order = (region, channel) => ({
  region, channel, centre: region === 'jeju' ? 21 : 0, crop: regions[region].crops[0], quantity: 1,
});
const issue = (state, env, type, extra) => execute(state, {
  ...extra, actor: env.actor, rev: state.rev, day: env.day, type,
}, env);
function pickup(state, env, choice) {
  const reply = issue(state, { ...env, position: source(choice.region, choice.centre) }, 'take', choice);
  assert(!reply.error, JSON.stringify([choice, reply.error]));
  return reload(reply.state);
}
function deliver(state, env) {
  const { region, channel } = state.lot;
  const stops = route(region, channel);
  const bill = invoice(state.lot, env.day, state);
  for (const position of stops.slice(state.lot.stage)) {
    const here = { ...env, position };
    const done = position === stops.at(-1);
    if (done) assert.equal(issue(state, { ...here, hour: 16 }, 'handoff').error, 'closed');
    const result = issue(state, here, 'handoff');
    assert(!result.error, JSON.stringify([region, channel, position.name, result.error]));
    assert.equal(result.earned, done ? bill.points : 0);
    state = reload(result.state);
    if (!done) assert(state.lot);
  }
  assert.equal(state.lot, null);
  const [receipt] = state.receipts;
  assert.equal(receipt.channel, channel);
  assert.equal(receipt.metres, Math.round(bill.metres));
  assert.equal(receipt.unit, bill.unit);
  assert.equal(paidPoints(receipt), bill.points);
  assert.equal(issue(state, { ...env, position: stops.at(-1) }, 'handoff').error, 'empty');
  return state;
}

// Saved alternate channels use names as keys. A second row with the same
// key would make the destination of an existing order ambiguous.
assert.equal(new Set(directory.map(row => row[0])).size, directory.length);

// Preview and route consumers can edit a snapshot without changing the
// next buyer's calendar, including after switching to a mainland depot.
const islandOptions = fairOptions('jeju');
const original = copy(islandOptions);
for (const { channel, stop } of islandOptions) {
  stop.digits.length = 0;
  stop.lon = 0;
  const destination = route('jeju', channel).at(-1);
  assert(destination.digits.length);
  destination.digits.fill(-1);
}
assert.deepEqual(fairOptions('jeju'), original);
assert(fairOptions('pyeongchang').every(({ stop }) => stop.sido !== '제주'));
assert.deepEqual(fairOptions('jeju'), original);

let routes = 0, localJeju = 0;
for (const [region, depot] of Object.entries(regions)) {
  const options = fairOptions(region);
  assert(options.length > 1, region);
  assert.equal(new Set(options.map(o => o.stop.name)).size, options.length);
  const primary = options.find(o => o.channel === 'fair');
  assert.equal(primary.stop.name, depot.market);
  for (const { channel, stop } of options) {
    assert(isFair(channel));
    if (channel !== 'fair') assert.equal(channel, 'fair:' + stop.name);
    const stops = route(region, channel);
    assert.deepEqual(stops.at(-1), stop);
    if (region === 'jeju' && stops.length === 1) {
      assert.notEqual(channel, 'fair');
      localJeju++;
    } else {
      assert.deepEqual(stops.slice(0, -1), crossings[region] || []);
    }
    const env = at(stop.digits[0]);
    const choice = order(region, channel);
    const [row] = weekPlan(blank(), env, choice, 40);
    assert(row.market.open && row.bill?.eligible);
    assert.deepEqual(row.bill.buyer, stop);
    assert.equal(row.plan.channel, channel);
    const pinned = issue(blank(), env, 'pin', { plan: row.plan });
    assert(!pinned.error, pinned.error);
    const saved = reload(pinned.state);
    assert.deepEqual(saved.plan, row.plan);
    const state = pickup(saved, env, choice);
    assert(!state.plan);
    const batch = daily(region, choice.crop, env.day);
    assert.equal(row.bill.unit, Math.round(batch.price * 1.22 / 10) * 10);
    if (stops.length > 1) assert.equal(issue(state, { ...env, position: stop }, 'handoff').error, 'away');
    assert.equal(deliver(state, env).receipts[0].unit, row.bill.unit);
    routes++;
  }
}
assert(localJeju > 0);

// Same producer, different destinations. Test both orders so the saved
// legacy channel cannot earn a second distance allowance either.
const region = 'pyeongchang';
const options = fairOptions(region);
const main = options.find(o => o.channel === 'fair');
const other = options.find(o => o !== main && o.stop.digits.some(d => main.stop.digits.includes(d)));
assert(other, 'Jeongseon and a linked destination need one shared market day');
const shared = other.stop.digits.find(d => main.stop.digits.includes(d));
const env = at(shared);
for (const [a, b] of [[main, other], [other, main]]) {
  const first = pickup(blank(), env, order(region, a.channel));
  if (a === main) {
    // The oldest lots predate shift metadata and receipt history.
    delete first.lot.harvest;
    delete first.lot.slot;
  }
  const sale = deliver(reload(first), env);
  assert(sale.receipts[0].freight > 0);
  const second = pickup(sale, env, order(region, b.channel));
  assert.equal(issue(second, { ...env, position: a.stop }, 'handoff').error, 'away');
  const both = deliver(second, env);
  const [last, prior] = both.receipts;
  assert.equal(last.freight, 0);
  assert.equal(last.unit, prior.unit);
  assert.equal(both.points, sale.points + last.commission);
  assert.equal(both.stats[region].loads, 2);
  assert.equal(both.claimed[region + '/' + first.lot.crop], 2);
  assert.deepEqual(both.paidRoutes, [region + '/fair']);
  // A new settlement day pays freight again, retaining the named receipts.
  const later = at(shared, 10);
  const next = deliver(pickup(both, later, order(region, b.channel)), later);
  assert(next.receipts[0].freight > 0);
  assert.deepEqual(next.receipts.slice(1), both.receipts);
}

// A well-formed name from a different network is not authority to ship.
const unlinked = fairOptions('jeju').find(o => route('jeju', o.channel).length === 1);
const cargo = order(region, other.channel);
const validLoad = pickup(blank(), env, cargo);
const paid = deliver(validLoad, env);
for (const channel of [null, 0, ['fair'], 'fair:', 'fair:__proto__', 'fair:missing', unlinked.channel,
  other.channel + '/wholesale', other.channel + ' ', 'fair:' + main.stop.name]) {
  const forged = { ...cargo, channel };
  const plan = { ...forged, day: env.day, slot: 40 };
  assert.equal(issue(blank(), env, 'pin', { plan }).error, 'invalid');
  assert.equal(issue(blank(), { ...env, position: regions[region] }, 'take', forged).error, 'invalid');
  assert(!valid({ ...validLoad, lot: { ...validLoad.lot, channel } }));
  assert(!valid({ ...paid, receipts: [{ ...paid.receipts[0], channel }] }));
}
console.log('Fair network passed:', routes, 'routes, planned and delivered through save reloads');
