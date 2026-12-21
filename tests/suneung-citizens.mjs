// 수능일 시민 하루(public/npc/suneung-plan.js, npc.js restSync): 직장인의 아침이 한 시간 늦고, 일터 없는 계획은 그대로.
// Run: node tests/suneung-citizens.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { planForDay, weekPlan } from '../public/npc/work-day.js';
import { suneungPlan, suneungT } from '../public/npc/suneung-plan.js';

const R = JSON.parse(fs.readFileSync(new URL('../public/data/npc/routines.json', import.meta.url), 'utf8'));
let shifted = 0, kept = 0;
for (const p of Object.values(R.plans)) {
  const q = suneungPlan(p), w = p.find(s => s[3] === 'work' && s[0] < 10.5);
  const c = { planW: p };
  assert.deepEqual(planForDay(c, false, null, true), q, 'exam day schedule');
  assert.equal(planForDay(c, false, null, true), c.planS);
  assert.equal(planForDay(c, false, null, false), p);
  assert.deepEqual(weekPlan({ planW: p }, '2027-11-18'), q, 'the family uses the same exam day schedule');
  if (!w) { assert.equal(q, p, 'no work: same plan'); kept++; continue; }
  shifted++;
  assert.equal(q.length, p.length);
  for (let i = 0; i < q.length; i++) {
    assert.ok(q[i][1] > q[i][0], 'no empty segment'); if (i) assert.equal(q[i][0], q[i - 1][1], 'contiguous');
    assert.deepEqual(q[i].slice(2), p[i].slice(2), 'same activities');
    if (p[i][0] >= 12) assert.equal(q[i][0], p[i][0], 'afternoon unchanged');
  }
  const qw = q.find(s => s[3] === 'work');
  assert.ok(qw[0] >= w[0] && (w[0] <= 6 || w[0] >= 12 || qw[0] > w[0]), 'work starts later');
  const c0 = p.find(s => s[6] === 'commute' && s[0] < 10), c1 = q.find(s => s[6] === 'commute' && s[0] < 11);
  if (c0 && c0[0] >= 7 && c0[0] <= 9) assert.ok(c1[0] - c0[0] >= 0.9, `commute ${c0[0]} -> ${c1[0]}`);
}
assert.ok(shifted >= 40 && kept >= 40, `${shifted} shifted, ${kept} kept`);
assert.equal(suneungT(5), 5); assert.equal(suneungT(9.5), 10.5); assert.equal(suneungT(13), 13);
const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(src, /sn = !on && suneungNow\(\)/); assert.match(src, /c\.plan = planForDay\(c, restOn, dayK, snOn\)/);
assert.match(src, /get rest\(\) \{ return restOn; \}/, 'rest stays boolean for family.js, famout.js');
console.log(`[PASS] suneung citizens: ${shifted} working plans an hour later, ${kept} others unchanged`);
