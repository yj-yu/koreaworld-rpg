import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { planDeliveries } from '../public/journey/regional-pass/market-itinerary.js';
import { extraRoutes } from '../public/journey/regional-pass/market-extra.js';
import * as delivery from '../public/journey/regional-pass/delivery.js';
import { marketCalendar, deliveryWindow } from '../public/journey/regional-pass/market-calendar.js';
import { showPlan } from '../public/journey/regional-pass/plan-sheet.js';

const now = Date.UTC(2027, 0, 1);
const point = (lon, digit = 1, lat = 36) => ['시장', 'Market', lat, lon, digit];
const job = (id, a, b) => ({ id, region: 'test', stops: [a, b] });
const first = job('a', point(127), point(127.05, 2));
const second = job('b', point(127.05, 3), point(127.1, 3));
const third = job('c', point(127.11, 4), point(127.16, 5));
const jobs = [third, first, second];
const plan = (opts, data = jobs) => planDeliveries(data, { now, ...opts });
const ids = result => result.legs.map(leg => leg.route.id);
const all = plan({ days: 5 });
assert.deepEqual(ids(all), ['a', 'b', 'c']);
assert.equal(all.complete, true);
assert.equal(all.daysUsed, 5);
assert.equal(all.newTrips, 3);
assert.equal(all.legs[0].pickupDate, '2027-01-01');
assert.equal(all.legs[2].deliveryDate, '2027-01-05');
assert.equal(all.legs[1].transferKm, 0);
assert.ok(all.transferKm > 0.8 && all.transferKm < 1);
assert.deepEqual(plan({ days: 5 }, jobs.toReversed()), all);
assert.deepEqual(plan({ days: 5 }, jobs.concat(jobs)), all);
assert.deepEqual(ids(plan({ days: 4 })), ['a', 'b']);
assert.deepEqual(ids(plan({ days: 1 })), []);
assert.equal(plan({ days: 4 }).complete, false);
assert.deepEqual(ids(plan({ startId: 'b', days: 5 })), ['b', 'c']);
assert.deepEqual(ids(plan({ startId: 'missing' })), []);
assert.deepEqual(ids(plan({ region: 'elsewhere' })), []);
assert.deepEqual(ids(plan({ transferKm: 0 })), ['a', 'b']);
assert.deepEqual(ids(plan({ exclude: ['b'], days: 5 })), ['a', 'c']);
assert.deepEqual(ids(plan({ done: ['a'], trips: 1 })), ['b']);
assert.equal(plan({ days: 5, done: new Set(['a']) }).newTrips, 2);
assert.equal(plan({ trips: 5, days: 31 }).legs.length, 3);
assert.equal(plan({ totalKm: 1 }).legs.length, 0);
assert.equal(plan({ totalKm: all.totalKm - 0.01, days: 5 }).legs.length, 2);
assert.equal(plan({ lat: 38, lon: 127 }).legs.length, 0);
assert.equal(plan({ lat: 36, lon: 127, startId: 'a' }).legs[0].transferKm, 0);

// A handoff and a separate job cannot occupy the same day.
const overlap = job('overlap', point(127.05, 2), point(127.1, 2));
const chain = [first, overlap];
assert.deepEqual(ids(plan({ startId: 'a', days: 6 }, chain)), ['a']);
const delayed = plan({ startId: 'a', days: 7 }, chain);
assert.equal(delayed.legs[1].idleDays, 4);

// Opening the second recommendation must preserve the later date displayed
// on its card, even though both markets trade earlier in the same week.
{
  const cards = [];
  const el = (tag, text, css, parent) => {
    if (tag === 'small') parent.lines.push(text);
    return { setAttribute() {}, replaceChildren() {} };
  };
  const button = (text, click) => {
    const card = { click, lines: [] };
    cards.push(card);
    return card;
  };
  let opened;
  const ui = { t: ko => ko, d: {open:true}, el, button, action() {}, note() {} };
  await showPlan({
    ui, pass: {done:new Set()}, store: {ids:[]}, reset() {}, routes: chain,
    sections: new Map([['delivery', [null, null, async () => delivery]]]),
    detail(key, route, data, back, routes, outingId, leg) {
      assert.equal(outingId, undefined);
      assert.equal(route, overlap);
      opened = data.deliveryDates(route, leg, false, now);
    }
  }, 'delivery', first, new AbortController().signal);
  cards[1].click();
  assert.equal(opened.join(' → '), cards[1].lines.at(-1));
  assert.ok(opened[0] > cards[0].lines.at(-1).split(' → ')[1]);
}

// Check both packs on every Korean civil day against the planner's calendar.
// This includes the long February gap and a delivery after New Year's Eve.
{
  const routes = [...delivery.routes, ...await extraRoutes('delivery')];
  assert.ok(routes.length >= 136);
  for (let day = 0; day < 365; day++) {
    const instant = Date.UTC(2025, 11, 31 + day, 15);
    const calendar = marketCalendar(instant);
    for (const route of routes) {
      const [a, b] = route.stops;
      const expected = deliveryWindow(a[4], b[4], calendar);
      assert.deepEqual(delivery.deliveryDates(route, null, false, instant),
        [expected.pickup, expected.delivery], route.id);
    }
  }
  const namhae = routes.find(r => r.id === 'cargo-namhae');
  const jan1 = Date.UTC(2026, 0, 1);
  assert.deepEqual(delivery.deliveryDates(namhae, null, false, jan1), ['2026-01-05','2026-01-07']);
  assert.deepEqual(delivery.deliveryDates(namhae, null, true, jan1), [null,'2026-01-02']);
}
assert.equal(delayed.legs[1].pickupDate, '2027-01-07');

const island = job('island', point(126.5, 1, 33.5), point(126.6, 1, 33.55));
const land = job('land', point(126.6, 2, 33.95), point(126.7, 2, 34));
assert.deepEqual(ids(plan({ transferKm: 60 }, [island, land])), ['island']);
const bad = [
  null, {}, { id: 'x', stops: [] },
  job('cross', island.stops[0], land.stops[1]),
  job('invalid', point(127, 8), point(127.1)),
  job('nan', point(NaN), point(127.1)),
  job('duplicate', point(127.1), point(127.1)),
];
assert.deepEqual(plan({}, bad), plan({}, []));
for (const settings of [
  { days: 32 }, { days: 0 }, { trips: 2.3 }, { trips: 6 }, { transferKm: -1 },
  { transferKm: 61 }, { totalKm: 601 }, { lat: 35 }, { lat: 1, lon: 127 }, { now: NaN },
]) assert.throws(() => plan(settings), RangeError);

const day = 86400000;
const routes = await extraRoutes('delivery', { now });
const regions = new Set(routes.map(r => r.region));
for (const region of regions) {
  for (const start of [Date.UTC(2028, 1, 27), Date.UTC(2027, 11, 30)]) {
    const settings = { region, now: start, days: 18, trips: 5, totalKm: 120, transferKm: 23 };
    const result = planDeliveries(routes, settings);
    assert.ok(result.legs.length);
    assert.equal(new Set(ids(result)).size, result.legs.length);
    let end = start - day;
    let distance = 0;
    for (const leg of result.legs) {
      assert.equal(leg.route.region, region);
      const pickup = Date.parse(leg.pickupDate);
      const delivery = Date.parse(leg.deliveryDate);
      assert.ok(pickup > end && delivery >= pickup);
      assert.equal((pickup - end) / day - 1, leg.idleDays);
      assert.equal(new Date(pickup).getUTCDate() % 5 || 5, leg.route.stops[0][4]);
      assert.equal(new Date(delivery).getUTCDate() % 5 || 5, leg.route.stops[1][4]);
      assert.ok(leg.transferKm <= settings.transferKm);
      distance += leg.transferKm + leg.cargoKm;
      end = delivery;
    }
    assert.ok(Math.abs(result.totalKm - distance) < 0.000001);
    assert.ok(result.totalKm <= settings.totalKm);
    assert.equal(result.daysUsed, (end - start) / day + 1);
    assert.ok(result.daysUsed <= settings.days);
  }
}

const cli = fileURLToPath(new URL('../scripts/regional-pass/market-plan.mjs', import.meta.url));
const run = (...args) => execFileSync(process.execPath, [
  cli, '--region', 'jeonnam', '--date', '2027-02-25', '--days', '15', ...args,
], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const parsed = JSON.parse(run('--json'));
assert.equal(parsed.complete, true);
assert.ok(run().includes(parsed.legs[0].route.name));
assert.ok(run('--lang', 'en').includes(parsed.legs[0].route.en));
assert.throws(() => run('--start', 'not-a-route'), /Unknown start ID/);
console.log('Linked market itineraries passed in ' + regions.size + ' regions and both CLI languages');

// One earned stamp can demote the only viable continuation below the
// shortlist. Both circuits can still make five deliveries within budget.
const full = (await import('../public/journey/regional-pass/delivery.js')).routes.concat(routes);
for (const [from, stamp, totalKm, days] of [['gosan','hongseong',200,21], ['yeongam','naju',100,31]]) {
  const options = {
    startId: 'cargo-extra-' + from, done: ['cargo-extra-' + stamp],
    now: Date.UTC(2027,1,25), days, trips: 5, transferKm: 60, totalKm,
  };
  const result = planDeliveries(full, options);
  assert.ok(result.complete && result.totalKm <= totalKm && result.daysUsed <= days);
  assert.equal(new Set(ids(result)).size, 5);
  assert.equal(ids(result)[0], options.startId);
  assert.deepEqual(ids(planDeliveries(full.slice().reverse(), options)), ids(result));
  for (const [i, leg] of result.legs.entries()) {
    assert.ok(leg.transferKm <= 60);
    if (i) assert.ok(leg.pickupDate > result.legs[i-1].deliveryDate);
  }
}

// With an explicit first pickup, choosing only the best intermediate
// handoffs can cost two market days or an unnecessary empty transfer.
for (const [start, date, stamped, days, gap, itinerary] of [
  ['yecheon', 6, ['cargo-uiseong', 'cargo-extra-jecheon', 'cargo-extra-andong', 'cargo-extra-yeonwon'],
    26, 106.64, ['cargo-extra-yecheon', 'cargo-cheongsong', 'cargo-extra-yeongdeok',
      'cargo-extra-ganggu', 'cargo-extra-gigye']],
  ['galsan', 2, ['cargo-goesan', 'cargo-extra-jincheon', 'cargo-extra-iksan', 'cargo-extra-nonsan',
    'cargo-extra-sapgyo', 'cargo-extra-hwaseong', 'cargo-extra-hongseong'],
    20, 99.95, ['cargo-extra-galsan', 'cargo-extra-godeok', 'cargo-extra-yesan',
      'cargo-extra-cheongyang', 'cargo-extra-cheonan']],
]) {
  const options = {
    startId: 'cargo-extra-' + start, done: stamped, now: Date.UTC(2027, 0, date),
    trips: 5, days: 31, totalKm: 200, transferKm: 60,
  };
  const result = planDeliveries(full, options);
  assert.deepEqual(ids(result), itinerary);
  assert.equal(result.daysUsed, days);
  assert.equal(result.newTrips, 5);
  assert.ok(result.transferKm <= gap);
  assert.deepEqual(planDeliveries(full.toReversed(), options), result);
  assert.equal(planDeliveries(full, { ...options, exclude: [options.startId] }).legs.length, 0);
  assert.equal(planDeliveries(full, { ...options, totalKm: 1 }).legs.length, 0);
}

// Dense ties exceed the bounded search. The shortlist must still be
// considered, without losing the fixed pickup or choosing the same job twice.
{
  const dense = Array.from({ length: 30 }, (_, i) =>
    job('m' + String(i).padStart(2, '0'), point(127), point(127.01)));
  const options = { startId: 'm29', days: 31, trips: 5, done: ['m00', 'm01'] };
  const result = plan(options, dense);
  assert.deepEqual(ids(result), ['m29', 'm02', 'm03', 'm04', 'm05']);
  assert.deepEqual(plan(options, dense.toReversed()), result);
  assert.equal(plan({ ...options, days: 1 }, dense).legs.length, 1);
  assert.equal(plan({ ...options, days: 11, trips: 4 }, dense).legs.length, 3);
}

// A resumed pickup has no verified timestamp. Do not render an empty time tag.
{
  const times = [];
  const element = (tag,text) => {
    assert.equal(tag,'time');
    const result = {text};
    times.push(result);
    return result;
  };
  const detail = delivery.deliveryDetail(second,all.legs[1],false,(_,en)=>en,()=>{},element);
  assert.deepEqual(detail.labels,['Collect','Deliver']);
  detail.stamp({},0);
  detail.stamp({},1);
  assert.deepEqual(times.map(t=>t.dateTime),[all.legs[1].pickupDate,all.legs[1].deliveryDate]);
  const resume = delivery.deliveryDetail(first,null,true,ko=>ko,()=>{},element);
  resume.stamp({},0);
  assert.equal(times.length,2);
}

// Without a fixed origin, a short first transfer can crowd out Hadong.
// Both five-job plans take twelve days, but the southern chain saves
// 3.5 km of empty travel within the same mileage allowance.
{
  const options = { now: Date.UTC(2027, 0, 25), trips: 5, days: 14, transferKm: 60, totalKm: 180 };
  const result = planDeliveries(full, options);
  assert.deepEqual(ids(result), ['hadong', 'gwangyang', 'suncheon', 'nokdong', 'goheung']
    .map(id => 'cargo-extra-' + id));
  assert.equal(result.newTrips, 5);
  assert.equal(result.daysUsed, 12);
  assert.ok(result.transferKm < 116 && result.totalKm < 175);
  assert.deepEqual(planDeliveries(full.toReversed(), options), result);
  const stamped = planDeliveries(full, { ...options, done: [ids(result)[0]] });
  assert.equal(stamped.newTrips, 5);
  assert.ok(!ids(stamped).includes(ids(result)[0]));
  const shorter = planDeliveries(full, { ...options, days: 11 });
  assert.ok(shorter.daysUsed <= 11);
}

// All origins compete for the same bounded search. Exhausting it must
// still allow a later, unvisited origin to win in the regular shortlist.
{
  const dense = Array.from({ length: 36 }, (_, i) =>
    job('dense-' + i, point(127), point(127.01)));
  const late = job('zz', point(127.01), point(127));
  const options = { trips: 5, days: 31, done: dense.map(route => route.id) };
  const routes = dense.concat(late);
  const result = plan(options, routes);
  assert.equal(result.complete, true);
  assert.equal(result.newTrips, 1);
  assert.ok(ids(result).includes(late.id));
  assert.equal(new Set(ids(result)).size, 5);
  assert.deepEqual(plan(options, routes.toReversed()), result);
}

// Regional circuits pass a reusable list and a fixed-start flag. Unlike
// market seeds, the list must never be called as a generator factory.
{
  const { itinerarySearch } = await import('../public/journey/regional-pass/itinerary-search.js');
  for (const count of [4, 5]) {
    const result = itinerarySearch([1], count, 1, (a, b) => a - b,
      () => [2, 1], (state, step) => state + step, true);
    assert.equal(result, count);
  }
}

// Start in the pickup district, even for a handoff across the provincial
// border. Exercise the last day of February and the year boundary in Korea.
for (const slug of ['wasu', 'nammyeon', 'dangye', 'jindong', 'yeonil', 'nampyeong']) {
  const startId = 'cargo-extra-' + slug;
  for (const now of [Date.UTC(2028, 1, 28, 15), Date.UTC(2028, 11, 30, 15)]) {
    const settings = { startId, now, days: 21, trips: 3, transferKm: 40, totalKm: 200 };
    const result = planDeliveries(full, settings);
    assert.equal(result.complete, true, slug);
    assert.equal(result.legs[0].route.id, startId);
    assert.ok(result.totalKm <= settings.totalKm && result.daysUsed <= settings.days);
    for (const [index, leg] of result.legs.entries()) {
      assert.ok(leg.transferKm <= settings.transferKm);
      if (index) assert.ok(result.legs[index - 1].deliveryDate < leg.pickupDate);
      for (const [j, date] of [leg.pickupDate, leg.deliveryDate].entries()) {
        assert.equal(Number(date.slice(-2)) % 5 || 5, leg.route.stops[j][4]);
      }
    }
    assert.deepEqual(planDeliveries(full.toReversed(), settings), result);
  }
}

// More early pickups must not displace the shorter Boryeong chain when
// the Korean month rolls over between the search and the first pickup.
{
  const settings = { now: Date.UTC(2027, 0, 31), days: 14, trips: 5, transferKm: 60, totalKm: 180 };
  const result = planDeliveries(full, settings);
  assert.equal(result.newTrips, 5);
  assert.ok(result.daysUsed < 12 || result.daysUsed === 12 && result.transferKm < 108);
  assert.deepEqual(planDeliveries(full.toReversed(), settings), result);
}

// Consecutive plans can share geometry, never stale route or date metadata.
{
  const changed = structuredClone(jobs);
  const before = plan({ days: 5 }, changed);
  const fresh = structuredClone(changed);
  const repeated = plan({ days: 5, done: ['a'] }, fresh);
  assert.equal(repeated.newTrips, before.newTrips - 1);
  assert.equal(repeated.legs[0].route, fresh[1]);
  fresh[2].stops[0][3] += 1;
  assert.ok(!plan({ days: 5 }, fresh).complete);
  assert.deepEqual(plan({ days: 5 }, changed), before);
}
