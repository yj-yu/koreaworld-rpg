import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildKR, regionPopulation } from '../public/npc/region-pop.js';
import { ROLE } from '../public/npc/citizen-sim.js';

const json = name => JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url)));

test('districts crossing the worker boundary contain only the population model fields', () => {
  const g = json('gov/korea-gov');
  const kr = buildKR(g, json('economy/national'), json('korea-demography'));
  assert.equal(kr.units.length, g.units.length);
  for (const [i, record] of kr.units.entries()) {
    const original = g.units[i];
    for (const field of ['lat', 'lon', 'short', 'name', 'pop']) {
      assert.equal(record[field], original[field]);
    }
    assert.equal(record.prov, original.short === '전남광주'
      ? original.type === '구' ? '광주' : '전남' : original.short);
    assert.ok(record.sig >= 1.2 && record.sig <= 12);
    assert.ok(record.jr > 0);
    assert.ok(!('fac' in record) && !('cap' in record));
    assert.ok(Object.values(record).every(v => typeof v === 'string' || typeof v === 'number'));
  }
  assert.ok(g.units.some(u => u.fac && u.cap), 'source inventories remain intact');
});

test('kernel fallback and role mix use independent snapshots of the required values', () => {
  const unit = { short: '전남광주', type: '군', name: '신안군', lat: 34.8, lon: 126.2, area: 300,
    pop: 36000, fac: { school: 3 }, cap: [1, 2, 3] };
  const baseline = [
    { share0to14: [.10, .09], share65: [.22, .23] },
    { share0to14: [.08, .07], share65: [.33, .34] },
  ];
  const d = { provinces: ['서울', '전남'], scenarios: { baseline: { prov: baseline } } };
  const kr = buildKR({ units: [unit] }, { gus: [] }, d);
  const expected = kr.mixOf(1);
  assert.ok(expected[ROLE.CHILD] < kr.mixOf(0)[ROLE.CHILD]);
  assert.ok(expected[ROLE.RETIREE] > kr.mixOf(0)[ROLE.RETIREE]);
  baseline[1].share65.fill(0);
  baseline[1].share0to14.fill(1);
  unit.pop = 0;
  assert.deepEqual(kr.mixOf(1), expected);
  const p = regionPopulation(kr, 0, 0, { RW: 4, count: 32, seed: 3, toLL: () => [34.8, 126.2] });
  assert.equal(p.region.label, '전남 신안군');
  assert.equal(p.region.real, false);
  assert.equal(p.region.near[0].pop, 36000);
  assert.ok(p.cap.res[0] > 0 && p.cap.jobs[0] > 0);
  assert.deepEqual(structuredClone(p.region.near), kr.units);
});
