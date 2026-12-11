#!/usr/bin/env node
// SeoulSim coupled loop: modules feed each other every year, the run is deterministic, text rules hold.
import assert from 'node:assert/strict';
import { runLoop, loopDoc } from '../research/seoulsim/loop.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';
import { runLoopKorea, loopKoreaDoc } from '../research/seoulsim/loop-korea.mjs';

const t0 = Date.now(), opt = { years: 2, agents: 20000, society: 40, seed: 2, quiet: true };
const a = await runLoop(opt), b = await runLoop(opt), strip = L => JSON.stringify(L.years.map(({ ms, ...y }) => y));
assert.equal(strip(a), strip(b), 'loop is deterministic');
const [y1, y2] = a.years;
assert.equal(y2.year, y1.year + 1);
assert.ok(y1.population.pop > 0 && y1.population.births > 0, 'demography ran');
assert.ok(y1.daily.contactsPerPersonDay > 2 && y1.daily.ties > 0, 'daily life ran on the projected population');
assert.ok(y1.economy.unemployment > 0 && y1.economy.unemployment < 20, 'economy ran');
assert.ok(y1.government.sat > 0 && y1.government.policy.fare === 0.1, 'government evaluated the start policy');
assert.ok(y1.society.dialogues > 0 && y1.news.some(t => t.includes('아기')), 'society heard the year news');
assert.ok(Object.values(y1.society.newsReach).some(r => r[r.length - 1] > r[0]), 'news spread by talk');
// the policy that people do not support is repealed and the next year runs with the new policy
if (y1.society.support.fare < 0.4) assert.equal(y2.government.policy.fare, 0, 'repealed fare rise is not in force next year');
assert.ok(!hasAiPunct(loopDoc(a)) && a.years.every(y => y.news.every(t => !hasAiPunct(t)) && y.decisions.every(t => !hasAiPunct(t))));
// national loop: 17 provinces, 228 si-gun-gu, opinion sample in every province
{
  const o = { years: 3, agents: 40000, sample: 800, seed: 3, quiet: true }, K1 = await runLoopKorea(o), K2 = await runLoopKorea(o);
  assert.equal(strip(K1), strip(K2), 'national loop is deterministic');
  const [k1, k2] = K1.years;
  assert.equal(k1.population.prov.length, 17); assert.ok(k1.population.pop > 4e7 && k1.population.births > 1e5, 'province demography ran');
  assert.ok(k1.economy.unemployment > 0 && k1.economy.jobsChangePct.length === 17 && k1.economy.incomeTaxScale > 1, 'national economy ran with the tax rise');
  assert.equal(k1.government.sido.length, 16); assert.ok(k1.government.sat > 0 && k1.government.policy.tax === 0.03, 'national government evaluated the start policy');
  assert.ok(k1.opinion.people >= 800 && k1.opinion.talks > 0 && Object.values(k1.opinion.supportByProvince).every(a => a.length === 17), 'opinion sample in every province');
  if (k1.opinion.support.tax < 0.4) assert.equal(k2.government.policy.tax, 0, 'repealed tax rise is not in force next year');
  assert.ok(!hasAiPunct(loopKoreaDoc(K1)) && K1.years.every(y => y.news.every(t => !hasAiPunct(t)) && y.decisions.every(t => !hasAiPunct(t))));
}
console.log(`seoulsim-loop ok (${Date.now() - t0} ms)`);
