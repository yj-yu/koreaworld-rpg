import assert from 'node:assert/strict';
import { directory } from '../public/journey/rural/fair-directory.js';
import { fairBoard } from '../public/journey/rural/fair-board.js';
import { regions, fairOptions, route, source } from '../public/journey/rural/places.js';
import { blank, available } from '../public/journey/rural/ledger.js';
import { invoice } from '../public/journey/rural/daily.js';
import { MARKET_DATA } from '../public/journey/market-data.js';

const dayOf = (month, date) => Date.UTC(2027, month - 1, date) / 86400000;
const envAt = (day, position, hour = 10) => ({
  day, month: new Date(day * 86400000).getUTCMonth() + 1,
  position, mode: 'drive', actor: 'shipper', hour, minute: 15,
});
const initial = blank();
const [start, end] = MARKET_DATA.hours;

// Use the calendar independently of the quote. In particular a fair on
// the last day of the month may be followed by another on the first.
function nextSession(stop, ready, env) {
  for (let d = ready; d <= ready + 14; d++) {
    if (d === env.day && env.hour >= end) continue;
    if (stop.digits.includes(new Date(d * 86400000).getUTCDate() % 10)) return d;
  }
  assert.fail('no session for ' + stop.name);
}

function check(rows, env, choice) {
  const channels = new Set(fairOptions(choice.region).map(o => o.channel));
  assert.ok(channels.has('fair'));
  assert.equal(rows.length, channels.size);
  const order = [];
  for (const row of rows) {
    const { channel, stop, bill, lot, status, selectable, max } = row;
    assert.ok(channels.delete(channel), 'each dispatch channel appears once');
    assert.deepEqual(stop, route(choice.region, channel).at(-1));
    assert.equal(stop, bill.buyer, 'the board should retain only one copy of each stop');
    assert.equal(lot.channel, channel);
    assert.equal(lot.quantity, choice.quantity);
    assert.equal(max, available(initial, choice.region, choice.crop, env, choice.pack).max);
    const day = nextSession(stop, env.day + Number(choice.pack === 'cure'), env);
    const open = day === env.day && env.hour >= start;
    assert.equal(bill.settlement, day);
    assert.equal(bill.open, open);
    assert.equal(bill.eligible, day <= bill.due);
    assert.equal(selectable, day <= bill.due && lot.quantity <= max);
    assert.equal(status, day > bill.due ? 'late' : open ? 'open' : 'closed');
    const actual = invoice(lot, day, initial);
    for (const key of Object.keys(actual)) assert.equal(bill[key], actual[key], key);
    order.push([day > bill.due ? 2 : open ? 0 : 1, day, -bill.points, bill.metres]);
  }
  for (let i = 1; i < order.length; i++) {
    const before = order[i - 1], after = order[i];
    const first = before.findIndex((value, j) => value !== after[j]);
    if (first !== -1) assert.ok(before[first] < after[first], 'dispatch priority');
  }
}

let alternatives = 0;
for (const [region, site] of Object.entries(regions)) {
  const env = envAt(dayOf(2, 28), site);
  const choice = { region, crop: site.crops[0], quantity: 1 };
  // Price and eligibility checks below only see listed buyers. Compare
  // the complete list with the independent, single-channel order path,
  // including sea shipments and local Jeju deliveries.
  const expected = directory.map(([name]) => 'fair:' + name)
    .filter(channel => route(region, channel).length);
  assert.deepEqual(fairOptions(region).map(item => item.channel), ['fair', ...expected]);
  const rows = fairBoard(initial, env, choice);
  check(rows, env, choice);
  for (const row of rows) {
    if (row.channel === 'fair') continue;
    alternatives++;
    assert.equal(row.channel, 'fair:' + row.stop.name);
  }
}
assert.ok(alternatives > 0);

// A cancelled picker, even if its returned preview has been modified,
// must not alter the calendar or freight on a saved consignment.
const pending = { region: 'chilgok', crop: 'chamoe', quantity: 1 };
const opening = envAt(dayOf(8, 1), regions.chilgok);
const original = fairBoard(initial, opening, pending);
for (const row of [original.find(r => r.channel === 'fair'), original.find(r => r.channel !== 'fair')]) {
  const saved = structuredClone(row.lot);
  const target = structuredClone(row.stop);
  const amount = invoice(saved, row.bill.settlement, initial);
  row.bill.buyer.name = '';
  row.stop.lat = 0;
  row.stop.digits.length = 0;
  row.lot.quantity++;
  assert.deepEqual(route(saved.region, saved.channel).at(-1), target);
  assert.deepEqual(invoice(saved, row.bill.settlement, initial), amount);
  const reopened = fairBoard(initial, opening, pending).find(r => r.channel === saved.channel);
  assert.deepEqual(reopened.stop, target);
  assert.deepEqual(reopened.lot, saved);
}

// A new crop or origin on the same game date gets its own forecast.
const lastDay = envAt(dayOf(8, 31), regions.gyeongsan, end);
for (const region of ['gyeongsan', 'yeongcheon', 'okcheon']) {
  for (const crop of regions[region].crops) {
    const choice = { region, crop, quantity: 1 };
    check(fairBoard(initial, lastDay, choice), lastDay, choice);
  }
}

// Reopening the planner after a paid trip must not promise a second
// distance bonus on the same day, including at alternative buyers.
const field = { region: 'pyeongchang', crop: 'cabbage', quantity: 1 };
const fairDay = route(field.region, 'fair').at(-1).digits[0] + 10;
const morning = envAt(dayOf(8, fairDay), regions.pyeongchang);
const trip = fairBoard(initial, morning, field).find(row => row.channel === 'fair');
assert.equal(trip.status, 'open');
assert.ok(trip.bill.freight > 0);
const paid = { ...initial, day: morning.day, paidRoutes: ['pyeongchang/fair'], claimed: { 'pyeongchang/cabbage': 1 } };
const updated = fairBoard(paid, morning, field);
for (const row of updated) {
  assert.equal(row.bill.repeated, row.bill.settlement === morning.day);
  if (row.bill.repeated) assert.equal(row.bill.freight, 0);
}
const again = updated.find(row => row.channel === trip.channel);
assert.equal(again.bill.repeated, true);
assert.equal(again.bill.freight, 0);
assert.equal(again.bill.points, trip.bill.points - trip.bill.freight);
assert.equal(again.max, available(paid, field.region, field.crop, morning).max);

const seen = new Set();
const coastal = { region: 'namhae', crop: 'anchovy', quantity: 1 };
for (let date = 1; date <= 10; date++) {
  for (const hour of [start - 1, start, end - 1, end]) {
    const env = envAt(dayOf(5, date), regions.namhae, hour);
    const rows = fairBoard(initial, env, coastal);
    check(rows, env, coastal);
    for (const row of rows) {
      seen.add(row.status);
    }
  }
}
assert.deepEqual(seen, new Set(['open', 'closed', 'late']));

const jeju = { region: 'jeju', crop: 'tangerine', quantity: 1, pack: 'cure' };
const env = envAt(dayOf(1, 31), source('jeju', 1));
const processed = fairBoard(initial, env, jeju);
check(processed, env, jeju);
for (const row of processed) {
  assert.equal(row.lot.centre, 1);
  assert.ok(!row.bill.open && row.bill.ready === env.day + 1);
  if (row.stop.sido === '제주') assert.ok(row.bill.metres < 100000);
  else assert.ok(row.bill.metres > 100000);
}

// A preview does not consume supplies. Block quantities above the
// processing quota and keep the requested quantity visible.
const oversized = fairBoard(initial, env, { ...jeju, quantity: 4 });
assert.equal(oversized.length, processed.length);
assert.ok(oversized.every(row => !row.selectable && row.lot.quantity === 4));
assert.deepEqual(fairBoard({ ...initial, lot: trip.lot }, env, jeju), []);
assert.deepEqual(fairBoard({ ...initial, day: env.day + 1 }, env, jeju), []);
for (const bad of [{ crop: 'kelp' }, { region: 'toString' }, { centre: 0 },
  { pack: '__proto__' }, { quantity: 0 }, { quantity: 1.5 }]) {
  assert.deepEqual(fairBoard(initial, env, { ...jeju, ...bad }), []);
}
assert.deepEqual(initial, blank());
console.log('Rural fair dispatch passed for ' + alternatives + ' alternative links');

// Older WebViews still need the fair picker after returning from a village.
{
  const { hasOwn } = Object;
  const env = envAt(dayOf(2, 28), regions.wando);
  const choice = { region: 'wando', crop: regions.wando.crops[0] };
  try {
    Object.hasOwn = undefined;
    assert.ok(fairBoard(blank(), env, choice).length);
    assert.deepEqual(fairBoard(blank(), env, { ...choice, region: 'constructor' }), []);
  } finally {
    Object.hasOwn = hasOwn;
  }
}
