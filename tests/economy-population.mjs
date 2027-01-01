// node --test tests/economy-population.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { economyPopulation } from '../research/seoulsim/economy-population.mjs';
import { buildNational, loadNationalInputs } from '../research/seoulsim/economy-national.mjs';
import { runTo } from '../public/economy/econ-core.js';

const { K, SB } = loadNationalInputs();
const N = K.national;
const age = () => JSON.parse(readFileSync(new URL('../data/social/korea-sigungu-age-2026-11.json', import.meta.url)));
const baked = JSON.parse(readFileSync(new URL('../public/data/economy/national.json', import.meta.url)));

test('17 historical regions exactly conserve 16 registered province totals', () => {
  const source = age();
  source.rows.reverse();
  const { provinces, age65, seniors } = economyPopulation(N, source);
  assert.deepEqual(provinces.get('광주광역시'), { total: 1379524, age65: 272483 });
  assert.deepEqual(provinces.get('전라남도'), { total: 1772010, age65: 523635 });
  const parents = source.rows.filter(row => row[0].endsWith('000'));
  assert.equal(parents.length, 16);
  assert.equal(parents.reduce((sum, row) => sum + row[2], 0), 51064455);
  assert.equal(N.population.reduce((a, b) => a + b), 51064455);
  assert.equal(age65, parents.reduce((sum, row) => sum + row[7], 0));
  assert.equal(age65, 11381447);
  assert.equal(seniors, 7967013);
});

test('short region IDs must uniquely identify the corresponding full names', () => {
  const ids = N.ids.slice();
  const city = ids.indexOf('광주'), province = ids.indexOf('전남');
  [ids[city], ids[province]] = [ids[province], ids[city]];
  assert.throws(() => economyPopulation({ ...N, ids }), /ID and name order/);
  ids[city] = ids[province];
  assert.throws(() => economyPopulation({ ...N, ids }), /region IDs/);
  ids[city] = '전남광주';
  assert.throws(() => economyPopulation({ ...N, ids }), /region IDs/);
});

test('missing, repeated or misidentified districts and inconsistent totals stop the bake', () => {
  const rejects = (edit, reason) => {
    const source = age();
    edit(source, code => source.rows.find(row => row[0] === code));
    assert.throws(() => economyPopulation(N, source), reason);
  };
  rejects(data => { data.source = '2025'; }, /month/);
  rejects(data => { data.rows = data.rows.filter(row => row[0] !== '12210'); }, /Missing Gwangju/);
  rejects(data => { data.rows = data.rows.filter(row => row[0] !== '12870'); }, /Missing Jeonnam/);
  rejects((data, at) => data.rows.push(at('12210')), /repeated registry/);
  rejects((data, at) => { at('12210')[1] = '서구'; }, /Mismatched/);
  rejects((data, at) => { at('12000')[7]++; }, /Merged/);
  rejects((data, at) => { at('12870')[2]++; }, /Merged/);
  rejects((data, at) => { at('51000')[7] = -1; }, /Invalid resident/);
  rejects((data, at) => { at('51000')[2]++; }, /Economy population/);
  assert.throws(() => economyPopulation({ ...N, estimates: { pensionCoverage65: 1.1 } }), /coverage/);
});

test('national bake preserves measured jobs, households and all six measured commute flows', () => {
  const model = buildNational({ K, SB: { ...SB, seniors: 0 } });
  assert.deepEqual(model, baked);
  assert.equal(model.seniors, 7967013);
  assert.deepEqual(model.E0, N.jobs.flat());
  assert.deepEqual(model.gu.map(u => u.households), N.households);
  assert.deepEqual(model.gu.map(u => u.residents), N.population);
  assert.equal(model.commuteMeasured.reduce((a, b) => a + b), 6);
  for (const [origin, destination, thousands] of N.commuteMeasured) {
    const i = N.ids.indexOf(origin) * N.ids.length + N.ids.indexOf(destination);
    assert.equal(model.commuteMeasured[i], 1);
    assert.equal(model.commute[i], thousands * 1000);
  }
});

test('pension coverage changes demand only when the benefit changes', () => {
  const demand = (seniors, increase) => {
    const patch = { basicPension: baked.policy0.basicPension + increase };
    const { st } = runTo({ ...baked, seniors }, 1, [{ week: 0, patch }], 0, 'korea');
    return st.D.reduce((sum, value) => sum + value, 0);
  };
  const baseline = demand(0, 0);
  assert.equal(demand(baked.seniors, 0), baseline);
  assert.equal(demand(0, 10000), baseline);
  assert.ok(demand(baked.seniors, 10000) > baseline);
});
