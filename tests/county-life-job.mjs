import assert from 'node:assert/strict';
import test from 'node:test';
import { createCountyLife } from '../public/npc/county-life.js';

function storage() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key) };
}

test('job selection reaches the job follow-up and rewards once', () => {
  globalThis.localStorage = storage();
  const rewards = [];
  const life = createCountyLife({ g: { reward: value => rewards.push(value) }, data: {}, toast: () => {} });
  assert.equal(life.start('job', { name: '남원시' }), true);
  life.step(0);
  assert.equal(life.current().stage, 'meet');
  life.interact();
  assert.equal(life.current().stage, 'job');
  life.interact('market');
  assert.equal(life.current().jobPath, 'market');
  assert.equal(life.current().jobOutcome, 'work-market');
  life.interact();
  assert.equal(life.current(), null);
  assert.deepEqual(rewards.map(x => x.points), [30]);
  assert.equal(rewards[0].jobPath, 'market');
  assert.equal(rewards[0].outcome, 'work-market');
  assert.deepEqual(life.lastResult(), { kind: 'job', county: '남원시', resident: null, revisit: false, jobPath: 'market', branchPath: null, outcome: 'work-market', chain: 1 });
  assert.equal(life.start('job', { name: '남원시' }, { resident: '박정자', revisit: true }), true);
  life.step(0); life.interact(); life.interact('market'); life.interact();
  assert.equal(life.lastResult().outcome, 'work-market-revisit');
  assert.equal(life.lastResult().resident, '박정자');
  delete globalThis.localStorage;
});

test('family and meal follow-ups preserve their branch endings', () => {
  globalThis.localStorage = storage();
  const rewards = [];
  const life = createCountyLife({ g: { reward: value => rewards.push(value) }, data: {}, toast: () => {} });
  assert.equal(life.start('family', { name: '순천시' }), true);
  life.step(0); life.interact(); life.interact('family-care');
  assert.equal(life.current().branchPath, 'family-care');
  life.interact();
  assert.equal(life.lastResult().outcome, 'family-care');
  assert.equal(life.start('meal', { name: '남원시' }), true);
  life.step(0); life.interact(); life.interact('meal-share');
  assert.equal(life.current().branchPath, 'community-share');
  life.interact();
  assert.equal(life.lastResult().outcome, 'community-share');
  assert.deepEqual(rewards.map(x => x.points), [45, 25]);
  delete globalThis.localStorage;
});

console.log('[PASS] county job, family and meal follow-ups reach their branch endings');

