import assert from 'node:assert/strict';
import { clock, iso, invoice } from '../public/journey/rural/daily.js';
import { regions, route, fairOptions } from '../public/journey/rural/places.js';
import { blank, execute, valid, available } from '../public/journey/rural/ledger.js';
import { quote, holdOptions } from '../public/journey/rural/planner.js';
import { weekPlan, reminder } from '../public/journey/rural/week-plan.js';
import { load, transact } from '../public/journey/rural/store.js';

const now = { ...clock(new Date(2026, 10, 30, 9, 15)), mode: 'foot', actor: 'a' };
const choice = { region: 'cheongsong', crop: 'apple', centre: 0, channel: 'wholesale' };
const rows = weekPlan(blank(), now, choice, 37);
assert.equal(rows.length, 7);
assert.equal(iso(rows[1].plan.day), '2026-12-01');
assert.equal(rows[0].product.fresh, true);
assert.equal(rows[1].product.fresh, false);
assert.equal(rows[1].duty.harvest, false);
assert.ok(weekPlan(blank(), now, choice, 36)[0].past);
assert.deepEqual(weekPlan(blank(), now, choice, 96), []);
const pin = plan => ({ type: 'pin', actor: 'a', rev: 0, day: now.day, plan });
const old = blank();
const plan = rows[1].plan;
const pinned = execute(old, pin({ ...plan, points: 9999, quantity: 999 }), now).state;
assert.deepEqual(old, blank());
assert.deepEqual(pinned.plan, plan);
assert.equal(pinned.points, 0);
assert.equal(pinned.lot, null);
assert.deepEqual(pinned.claimed, {});
assert.equal(execute(pinned, pin(plan), now).error, 'stale');
assert.equal(execute(old, pin(plan), { ...now, mode: 'other' }).error, 'capacity');
assert.equal(execute(old, pin({ ...plan, day: now.day, slot: 36 }), now).error, 'stale');
assert.equal(execute(old, pin({ ...plan, day: now.day + 7 }), now).error, 'stale');
for (const bad of [{ region: '__proto__' }, { channel: 'island' }, { slot: -1 }, { slot: .5 },
  { crop: 'beef' }, { centre: 10 }, { day: NaN }]) {
  assert.equal(valid({ ...old, plan: { ...plan, ...bad } }), false);
  assert.equal(execute(old, pin({ ...plan, ...bad }), now).error, 'invalid');
}
// A saved quarter-hour stays current until the next slot. Opening a
// reminder later must agree with both the picker and a fresh pin request.
function reminderText(plan, env) {
  const text = [];
  const ui = {
    box: (_, title) => text.push(title),
    line: (_, value) => text.push(value),
    row() {}, button() {},
  };
  reminder(ui, null, value => value, plan, env);
  return text;
}

for (const date of [new Date(2028, 1, 29, 9, 15), new Date(2028, 11, 31, 9, 15)]) {
  const env = { ...now, ...clock(date) };
  const today = weekPlan(old, env, choice, 37)[0].plan;
  const command = { ...pin(today), day: env.day };
  const saved = execute(old, command, env).state;
  assert.deepEqual(saved.plan, today);
  for (const [day, hour, minute, past] of [
    [env.day, 9, 29, false], [env.day, 9, 30, true],
    [env.day, 23, 59, true], [env.day + 1, 0, 0, true],
  ]) {
    const at = { ...env, day, hour, minute, month: new Date(day * 86400000).getUTCMonth() + 1 };
    const text = reminderText(saved.plan, at);
    assert.equal(text[0].startsWith('오늘 출하 예정'), !past);
    assert.equal(text.includes('예정일이 지났어요.'), past);
    const result = execute(saved, { ...command, rev: saved.rev, day }, at);
    assert.equal(result.error, past ? 'stale' : undefined);
    if (day === env.day) assert.equal(weekPlan(saved, at, choice, 37)[0].past, past);
  }
  const tomorrow = weekPlan(old, env, choice, 0)[1].plan;
  const early = reminderText(tomorrow, { ...env, hour: 23, minute: 59 });
  assert.ok(!early.includes('예정일이 지났어요.'));
  assert.ok(!early[0].startsWith('오늘 출하 예정'));
}

const remove = { type: 'unpin', actor: 'a', rev: 1, day: now.day };
assert.equal(execute(pinned, remove, now).state.plan, undefined);
let closed = 0;
for (const [region, site] of Object.entries(regions)) {
  for (const crop of site.crops) {
    for (const channel of ['wholesale', 'fair', 'island']) {
      if (!route(region, channel).length) continue;
      const selected = { region, crop, channel, centre: region === 'jeju' ? 21 : 0 };
      for (const item of weekPlan(old, now, selected, 42)) {
        const result = execute(old, pin(item.plan), now);
        if (!item.bill?.eligible) {
          assert.equal(result.error, 'late');
          closed++;
          continue;
        }
        assert.deepEqual(result.state.plan, item.plan);
        const day = item.plan.day;
        const env = { ...now, day, month: new Date(day * 86400000).getUTCMonth() + 1,
          position: site, hour: 10, minute: 30 };
        const reserve = { type: 'take', actor: 'a', rev: 1, ...selected, day, quantity: item.max, harvest: item.duty.harvest };
        const loaded = execute(result.state, reserve, env);
        assert.equal(loaded.error, undefined);
        assert.equal(loaded.state.plan, undefined);
      }
    }
  }
}
assert.ok(closed > 0);
// The picker reuses supply and staff within a row only. Compare against
// independent quotes when a fresh batch crosses into the next month.
for (const [region, crop] of [['jeju', 'tangerine'], ['sinan', 'laver'], ['ulleung', 'squid']]) {
  const env = { ...now, ...clock(new Date(2027, 0, 31, 10)), mode: 'drive' };
  const channels = ['wholesale', fairOptions(region).at(-1).channel];
  if (region === 'jeju') channels.push('island');
  for (const channel of channels) for (const pack of ['plain', 'chill', 'cure']) {
    const choice = { region, crop, channel, pack, centre: region === 'jeju' ? 39 : 0 };
    const rows = weekPlan(old, env, choice, 40);
    assert.equal(rows.length, 7);
    for (const { plan, max, duty, bill } of rows) {
      const then = { ...env, day: plan.day, month: new Date(plan.day * 86400000).getUTCMonth() + 1 };
      assert.equal(max, available(old, region, crop, then, pack).max);
      const lot = { ...plan, quantity: max, harvest: duty.harvest };
      assert.deepEqual(bill, max ? quote(lot, then, old) : null);
      if (!bill?.eligible) continue;
      const [first, ...later] = holdOptions(lot, then, old);
      assert.deepEqual(first, bill);
      for (const { settlement, ...projected } of later) {
        assert.deepEqual(projected, invoice(lot, settlement, old));
      }
    }
  }
}
let raw = null;
const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
await transact(pin(plan), () => now, storage, null);
assert.deepEqual(load('a', storage).plan, plan);
assert.equal(load('b', storage).plan, undefined);
await transact(remove, () => now, storage, null);
assert.equal(load('a', storage).plan, undefined);
console.log('Rural weekly planner: schedule, market eligibility, save replay, actor isolation passed.');
