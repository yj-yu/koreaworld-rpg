#!/usr/bin/env node
// SeoulSim coupled loop: modules feed each other every year, the run is deterministic, text rules hold.
import assert from 'node:assert/strict';
import { runLoop, loopDoc } from '../research/seoulsim/loop.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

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
console.log(`seoulsim-loop ok (${Date.now() - t0} ms)`);
