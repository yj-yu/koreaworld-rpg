import assert from 'node:assert/strict';
import { outlook, rankAreas, seasonBreadth } from '../public/journey/rural/outlook.js';
import { regions } from '../public/journey/rural/places.js';
import { goods, season } from '../public/journey/rural/products.js';
import { clock, daily } from '../public/journey/rural/daily.js';
import { blank } from '../public/journey/rural/ledger.js';

const env = { ...clock(new Date(2028, 1, 28, 10)), position:regions.wando };
const state = blank();
const here = outlook(state, env);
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
console.log('Outlook: weighted production and allocation, regions, leap day and first delivery', here.hubs.size);
