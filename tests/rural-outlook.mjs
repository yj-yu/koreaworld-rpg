import assert from 'node:assert/strict';
import { outlook, rankAreas, seasonBreadth } from '../public/journey/rural/outlook.js';
import { regions, route } from '../public/journey/rural/places.js';
import { goods, season } from '../public/journey/rural/products.js';
import { clock, daily, dailyRange } from '../public/journey/rural/daily.js';
import { week, receiptLimit } from '../public/journey/rural/receipts.js';
import { load, transact } from '../public/journey/rural/store.js';
import { blank, execute, valid } from '../public/journey/rural/ledger.js';

const env = { ...clock(new Date(2028, 1, 28, 10)), position:regions.wando };
const state = blank();
const at = Array.prototype.at;
let here;
try {
  Array.prototype.at = undefined;
  here = outlook(state, env);
} finally {
  Array.prototype.at = at;
}
assert.equal(here.summary.origins, Object.keys(regions).length);
assert.equal(rankAreas(here.areas, 'near')[0].id, 'wando');
assert.equal(outlook(state, env, { offset:7 }), null);
assert.equal(outlook(state, env, { offset:-1 }), null);
assert.equal(outlook(state, env, { offset:1.5 }), null);
assert.deepEqual(outlook(state, env, { crop:'unknown' }).areas, []);
assert.equal(outlook(state, env, { sector:'cattle', crop:'kelp' }).summary.output, 0);

for (const offset of [0, 1, 2, 6]) {
  const { areas, summary, hubs, day } = outlook(state, env, { offset });
  assert.equal(day, env.day + offset);
  let output = 0, carry = 0, loss = 0, fresh = 0;
  for (const [id, place] of Object.entries(regions)) {
    for (const crop of place.crops) {
      const batch = daily(id, crop, day);
      const kg = goods[crop].kg;
      output += kg * batch.output;
      carry += kg * batch.carry;
      loss += kg * batch.loss;
      if (batch.fresh) fresh += kg * batch.output;
    }
  }
  assert.deepEqual([summary.output, summary.carry, summary.loss, summary.fresh], [output, carry, loss, fresh]);
  for (const key of Object.keys(summary)) {
    assert.equal([...hubs.values()].reduce((n, totals) => n + totals[key], 0), summary[key]);
  }
  for (const [buyer, totals] of hubs) {
    assert.deepEqual(outlook(state, env, { offset, buyer }).summary, totals);
  }
  for (const key of ['fresh', 'output', 'remaining', 'loss']) {
    const ranked = rankAreas(areas, key);
    assert.ok(ranked.every((a, i) => !i || a.totals[key] <= ranked[i - 1].totals[key]));
  }
  const fairs = rankAreas(areas, 'fair');
  if (fairs.some(a => a.hours?.open)) assert.ok(fairs[0].hours.open);
}

const seasonTotals = seasonBreadth();
for (let month = 1; month <= 12; month++) {
  const expected = Object.values(regions).flatMap(p => p.crops)
    .filter(key => season(goods[key], month) > 0).length;
  assert.equal(seasonTotals[month - 1], expected);
}
const used = blank();
used.day = env.day;
used.claimed['wando/kelp'] = 1;
used.stats.wando = { loads:1, kg:goods.kelp.kg, points:1 };
const snapshot = JSON.stringify(used);
const remaining = outlook(used, env);
assert.equal(remaining.summary.remaining, here.summary.remaining - goods.kelp.kg);
assert.equal(remaining.summary.delivered, 1);
assert.notEqual(rankAreas(remaining.areas, 'new')[0].id, 'wando');
assert.deepEqual(outlook(used, env, { offset:1 }).summary.remaining,
  outlook(state, env, { offset:1 }).summary.remaining);
assert.equal(JSON.stringify(used), snapshot);

// Month boundaries can switch to a different product and shelf life.
// Neither yesterday's reserves nor a daily receipt may count a carry twice.
for (const date of [new Date(2028, 1, 27), new Date(2027, 0, 30), new Date(2026, 11, 29)]) {
  const start = clock(date).day;
  for (const [region, site] of Object.entries(regions)) {
    for (const crop of site.crops) {
      const rows = dailyRange(region, crop, start, 7);
      assert.equal(rows.length, 7);
      let released = 0, lost = 0;
      for (const [offset, row] of rows.entries()) {
        const day = start + offset;
        assert.deepEqual(row, daily(region, crop, day));
        let carry = 0;
        for (let age = 1; age <= Math.min(2, row.life); age++) {
          const previous = daily(region, crop, day - age);
          if (previous.fresh === row.fresh) carry += Math.floor(previous.output * .36 ** age);
        }
        assert.equal(row.carry, carry);
        released += row.output * goods[crop].kg;
        lost += row.loss * goods[crop].kg;
      }
      const history = week(state, region, crop, start + 6);
      assert.equal(history.released, released);
      assert.equal(history.lost, lost);
    }
  }
}
for (const count of [0, 8, 2.5, Infinity]) {
  assert.deepEqual(dailyRange('ulleung', 'squid', env.day, count), []);
}
const series = dailyRange('ulleung', 'squid', env.day, 5);
series[0].event.name = '';
assert.ok(series[1].event.name);
assert.deepEqual(dailyRange('ulleung', 'squid', env.day, 1)[0], daily('ulleung', 'squid', env.day));

// An old or damaged offline record must not silently reset the quantity
// available today or lose deliveries from the weekly supply panel.
const day = clock(new Date(2026, 10, 14, 9)).day;
const item = 'cheongsong/apple';
const order = { actor: 'a', region: 'cheongsong', crop: 'apple', centre: 0,
  channel: 'wholesale', quantity: 1 };
function trade(current, type, date = day) {
  const position = type === 'take' ? regions.cheongsong : route('cheongsong', 'wholesale')[0];
  const sampled = { day: date, month: 11, hour: 9, mode: 'drive', actor: 'a', position };
  const result = execute(current, { ...order, type, rev: current.rev, day: date }, sampled);
  assert.ok(result.state, result.error);
  return result.state;
}
const first = trade(trade(blank(), 'take'), 'handoff');
const second = trade(trade(first, 'take'), 'handoff');
const inTransit = trade(first, 'take');
const key = day + '/' + item;
for (const damaged of [
  { ...first, claimed: {} },
  { ...first, fulfilled: {} },
  { ...first, fulfilled: { [key]: 12 } },
  { ...second, fulfilled: { [key]: 1 } },
  { ...inTransit, claimed: { [item]: 1 } },
]) {
  const raw = JSON.stringify({ version: 1, players: { 'id/a': damaged } });
  const storage = { getItem: () => raw, setItem: () => { writes++; } };
  let writes = 0;
  assert.equal(load('a', storage), null);
  const sample = () => ({ actor: 'a', day, month: 11, hour: 9, mode: 'drive', position: regions.cheongsong });
  const result = await transact({ ...order, type: 'take', rev: damaged.rev, day }, sample, storage, null);
  assert.equal(result.error, 'storage');
  assert.equal(writes, 0);
}

// Receipts are a bounded window. Older deliveries still count, returned
// loads consume allocation, and overnight loads belong to the pickup day.
const returned = trade(inTransit, 'return');
assert.ok(valid(returned));
assert.equal(returned.claimed[item], 2);
assert.equal(returned.fulfilled[key], 1);
const tomorrow = trade(inTransit, 'handoff', day + 1);
assert.deepEqual(tomorrow.claimed, {});
assert.equal(tomorrow.fulfilled[key], 2);
assert.equal(week(tomorrow, 'cheongsong', 'apple', day + 1).shipped, 2 * goods.apple.kg);
const legacy = { ...first };
delete legacy.receipts;
delete legacy.fulfilled;
delete legacy.paidRoutes;
assert.ok(valid(legacy));
assert.equal(trade(trade(legacy, 'take'), 'handoff').fulfilled[key], 1);
let history = second;
for (let i = 0; i < receiptLimit - 1; i++) {
  const date = day + 1 + Math.floor(i / 3);
  history = trade(trade(history, 'take', date), 'handoff', date);
}
assert.equal(history.receipts.length, receiptLimit);
assert.equal(history.receipts.filter(row => row.pickup === day).length, 1);
assert.equal(history.fulfilled[key], 2);
assert.ok(valid(JSON.parse(JSON.stringify(history))));
const rotated = trade(history, 'take', day + 7);
assert.equal(rotated.fulfilled[key], undefined);
assert.ok(rotated.receipts.some(row => row.pickup === day));
assert.ok(valid(rotated));
console.log('Outlook: weighted production and allocation, regions, leap day and first delivery', here.hubs.size);
