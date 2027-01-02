// Open the actual app destinations afresh on every handoff. Keep the god's
// travel log but give each citizen their own purse.
import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { RENT } from '../public/visit/east/surf/plan.js';
import { hasPass, issuePass } from '../public/visit/day-sale.js';
import { FEE, BACK } from '../public/visit/east/icefish/plan.js';

const rows = [];
for (const [id, title, fee, date] of [
  ['surf', '서핑', RENT, [2027, 7, 3, 13]],
  ['icefish', '얼음낚시', FEE, [2027, 1, 10, 10]],
]) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === id);
  const [, , [pin]] = THINGS.flatMap(g => g[1]).find(r => r[0] === title);
  let history = { best: 35, day: { first: '2026-01-12' } };
  async function arrive(uuid, won, tomorrow = 0) {
    const w = await visit(id, load, lat, lon);
    w.G.npc = uuid === 'a' ? () => ({ life: { n: { uuid } } }) : { life: { n: { uuid } } };
    w.K.kept = JSON.parse(JSON.stringify(history));
    w.won = won;
    w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); return { ok: true }; } });
    w.set(date[0], date[1], date[2] + tomorrow, date[3]);
    await goThing(w.G, title, pin);
    w.run(4);
    const button = w.offers().find(o => o.quick);
    assert.ok(button, id + ': app has a direct activity');
    await Promise.all([button.run(), button.run()]);
    const taken = won - w.won, playing = !!w.P.ride;
    history = w.K.kept;
    assert.equal(history.best, 35);
    assert.equal(history.day.first, '2026-01-12');
    if (playing) w.P.ride.stop();
    w.P.dispose();
    return [button.label.includes(fee.toLocaleString('en-US')), playing, taken];
  }
  const actual = [];
  for (const args of [['a', 60000], ['b', 0], ['a', 0], ['b', 60000], ['a', 0], ['b', 0], ['a', 0, 1]]) {
    actual.push(await arrive(...args));
  }
  console.log(id, JSON.stringify(actual));
  rows.push({ id, actual, fee });
  if (id === 'icefish') {
    assert.equal(history.voucher, BACK);
    assert.equal(history.passes['@b'].voucher, BACK);
  }
}
for (const { id, actual, fee } of rows) {
  assert.deepEqual(actual, [
    [true, true, fee], [true, false, 0], [false, true, 0], [true, true, fee],
    [false, true, 0], [false, true, 0], [true, false, 0],
  ], id + ': only the buyer can use a day pass, even across a reload');
}

// Keep paid dates from older saves. An intervening date can be sold to
// one visitor without taking their original dates away from anyone.
const today = Math.floor((Date.now() + 9 * 36e5) / 864e5);
const n = { uuid: 'resident' };
const kit = { kept: { rent: today, rentDays: [today + 2, today + 2] }, G: () => ({ npc: { life: { n } } }) };
assert.ok(hasPass(kit, 'rent', today));
assert.ok(!hasPass(kit, 'rent', today + 1));
const issue = issuePass(kit, 'rent', today + 1);
assert.equal(kit.kept.passes, undefined, 'looking at the price does not modify the book');
n.uuid = '__proto__';
issue();
assert.ok(!hasPass(kit, 'rent', today + 1), 'the buyer was captured before checkout');
assert.ok(hasPass(kit, 'rent', today));
assert.ok(hasPass(kit, 'rent', today + 2));
kit.kept = JSON.parse(JSON.stringify(kit.kept));
n.uuid = 'resident';
assert.ok(hasPass(kit, 'rent', today + 1));
kit.kept.passes['@past'] = { rent: today - 1 };
kit.kept.passes['@ahead'] = { rent: today - 2, rentDays: [today + 4, today + 4] };
issuePass(kit, 'rent', today + 3)();
assert.equal(kit.kept.passes['@past'], undefined);
n.uuid = 'ahead';
assert.ok(hasPass(kit, 'rent', today + 4));
console.log('Beach and ice passes follow the buyer across visits and clock changes.');
