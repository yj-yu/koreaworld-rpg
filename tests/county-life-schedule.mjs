import assert from 'node:assert/strict';
import test from 'node:test';
import { createCountyLifeSchedule } from '../public/npc/county-life-schedule.js';

function storage() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}
function fakeLife(result = null) {
  let state = { stage: 'idle' };
  const started = [];
  return {
    started, counties: () => [{ name: '남원시' }, { name: '순천시' }],
    start: (kind, county) => { started.push({ kind, county: county.name }); state = { stage: 'active' }; return true; },
    stop: () => { state = { stage: 'idle' }; }, current: () => state,
    lastResult: () => result,
    finish: () => { state = { stage: 'idle' }; },
  };
}
test('three time windows connect family, job and meal with one schedule reward', () => {
  const storageRef = storage(); let now = Date.UTC(2027, 0, 2, 7); const rewards = []; const life = fakeLife();
  const schedule = createCountyLifeSchedule({ life, g: { reward: x => rewards.push(x) }, storage: storageRef, now: () => now });
  schedule.start({ county: { name: '남원시' }, role: 'family' }); schedule.step({ hour: 7, at: now });
  assert.equal(life.started[0].kind, 'family'); life.finish(); schedule.step({ hour: 8, at: now });
  now = Date.UTC(2027, 0, 2, 12); schedule.step({ hour: 12, at: now }); assert.equal(life.started[1].kind, 'job');
  life.finish(); schedule.step({ hour: 13, at: now }); now = Date.UTC(2027, 0, 2, 19);
  schedule.step({ hour: 19, at: now }); life.finish(); schedule.step({ hour: 20, at: now });
  assert.equal(schedule.current().stage, 'complete'); assert.equal(rewards.length, 1); assert.equal(rewards[0].points, 30);
  schedule.restore(); schedule.step({ hour: 20, at: now }); assert.equal(rewards.length, 1);
});
test('job branch result flows into the schedule ending', () => {
  const at = Date.UTC(2027, 0, 2, 12); const rewards = [];
  const life = fakeLife({ outcome: 'work-market', jobPath: 'market', branchPath: 'work-market' });
  const schedule = createCountyLifeSchedule({ life, g: { reward: x => rewards.push(x) }, storage: storage(), now: () => at });
  schedule.start({ county: { name: '남원시' }, role: 'job' });
  schedule.step({ hour: 12, at }); life.finish(); schedule.step({ hour: 13, at });
  schedule.step({ hour: 19, at }); life.finish(); schedule.step({ hour: 20, at });
  assert.equal(schedule.current().outcome, 'work-market');
  assert.equal(schedule.current().jobPath, 'market');
  assert.equal(schedule.current().branchPath, 'work-market');
  assert.equal(schedule.current().branchTrail.length, 2);
  assert.deepEqual(schedule.current().branchTrail.map(x => x.branch), ['work-market', 'work-market']);
  assert.equal(rewards[0].branches.length, 2);
  assert.equal(rewards.length, 1);
});
test('absence can be handed to another resident and cancellation pays nothing', () => {
  const life = fakeLife(); life.start = () => false; const rewards = [];
  const schedule = createCountyLifeSchedule({ life, g: { reward: x => rewards.push(x) }, storage: storage(), now: () => Date.UTC(2027, 0, 2, 12) });
  schedule.start({ county: { name: '순천시' }, role: 'job' }); schedule.step({ hour: 12 });
  assert.equal(schedule.current().stage, 'handoff'); assert.equal(schedule.handoff({ assignee: '박정자' }), true);
  schedule.cancel(); assert.equal(schedule.current().stage, 'cancelled'); assert.equal(rewards.length, 0);
});
test('revisiting the same county on the same day cannot duplicate the reward', () => {
  const life = fakeLife(); const rewards = []; const at = Date.UTC(2027, 0, 2, 12);
  const labels = [];
  const schedule = createCountyLifeSchedule({ life, g: { reward: x => rewards.push(x) }, onLabel: x => labels.push(x), storage: storage(), now: () => at });
  const finishJob = () => {
    schedule.start({ county: { name: '남원시' }, role: 'job' });
    schedule.step({ hour: 12, at }); life.finish(); schedule.step({ hour: 13, at });
    schedule.step({ hour: 19, at }); life.finish(); schedule.step({ hour: 20, at });
  };
  finishJob(); finishJob();
  assert.equal(schedule.current().outcome, 'work-branch');
  assert.equal(schedule.current().revisit, true);
  assert.ok(labels.some(x => /Afternoon work errand|Evening neighbor meal|Revisit/.test(x)));
  assert.equal(rewards.length, 1);
});
test('handoff resident remains in the final schedule branch', () => {
  let available = false; const at = Date.UTC(2027, 0, 2, 12); const rewards = [];
  const life = fakeLife();
  life.start = (kind, county) => { life.started.push({ kind, county: county.name }); if (!available) return false; life.current = () => ({ stage: 'active' }); return true; };
  const schedule = createCountyLifeSchedule({ life, g: { reward: x => rewards.push(x) }, storage: storage(), now: () => at });
  schedule.start({ county: { name: '순천시' }, role: 'job' });
  schedule.step({ hour: 12, at });
  assert.equal(schedule.current().stage, 'handoff');
  assert.equal(schedule.handoff({ assignee: '박정자' }), true);
  available = true; schedule.step({ hour: 12, at });
  life.current = () => ({ stage: 'idle' }); schedule.step({ hour: 13, at });
  schedule.step({ hour: 19, at }); life.current = () => ({ stage: 'idle' }); schedule.step({ hour: 20, at });
  schedule.step({ hour: 19, at }); life.current = () => ({ stage: 'idle' }); schedule.step({ hour: 20, at });
  assert.equal(schedule.current().branchPath, 'handoff-박정자');
  assert.equal(rewards.length, 1);
});

console.log('[PASS] county life schedule handoff, restore, branches and reward guard');

// Legacy save migration keeps an old schedule playable and prevents duplicate rewards.
{
  const storage = new Map();
  const fakeLife = {
    current: () => ({ stage: 'idle' }),
    start: () => true,
    lastResult: () => ({ outcome: 'family-branch', branchPath: 'family-table' }),
  };
  storage.set('koreaworld.county-life-schedule.v1', JSON.stringify({
    version: 1, stage: 'complete', day: 42, step: 3, county: '고창',
    completed: [{ day: 42, step: 0, role: 'family', delegated: false }],
    rewarded: ['42:고창'], outcome: 'family-branch', branchPath: 'family-table',
  }));
  const adapter = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  const rewards = [];
  const schedule = createCountyLifeSchedule({ life: fakeLife, data: [], g: { reward: value => rewards.push(value) }, storage: adapter, now: () => 42 * 86400000 });
  assert.equal(schedule.restore(), true, 'legacy save restores');
  const restored = schedule.current();
  assert.deepEqual(restored.handoffTrail, [], 'legacy handoff trail migrates');
  assert.deepEqual(restored.branchTrail, [], 'legacy branch trail migrates');
  schedule.start({ county: { name: '고창' }, startDay: 42, role: 'family' });
  assert.equal(schedule.current().revisit, true, 'same-day legacy revisit is preserved');
  assert.equal(rewards.length, 0, 'legacy rewarded key blocks duplicate reward');
  console.log('PASS legacy save migration and reward guard');
}

{
  const saved = storage();
  saved.setItem('koreaworld.county-life-schedule.v1', JSON.stringify({
    version: 1, stage: 'complete', day: 10, step: 3, county: '남원시',
    completed: [{ day: 10, step: 0, role: 'family', delegated: false }],
    rewarded: ['10:남원시'], handoffTrail: [{ day: 10, step: 1, assignee: '순천시' }],
    branchTrail: [{ day: 10, step: 0, role: 'family', branch: 'family-table' }],
    outcome: 'family-branch', branchPath: 'family-table',
  }));
  const schedule = createCountyLifeSchedule({
    life: fakeLife(), data: [], storage: saved, now: () => 11 * 86400000,
  });
  schedule.start({ county: { name: '순천시' }, startDay: 11, role: 'job' });
  const current = schedule.current();
  assert.equal(current.day, 11, 'new day starts a fresh schedule');
  assert.equal(current.history.length, 1, 'previous cycle is archived');
  assert.equal(current.history[0].county, '남원시', 'archived county is retained');
  assert.equal(current.history[0].branches[0].branch, 'family-table', 'archived branch trail is retained');
  assert.equal(current.history[0].handoffs[0].assignee, '순천시', 'archived handoff trail is retained');
  console.log('PASS multi-day NPC schedule history');
}

{
  const saved = storage();
  const history = Array.from({ length: 20 }, (_, index) => ({
    day: index, county: '이전시군-' + index, outcome: 'family-branch',
    branchPath: 'family-table', branches: [], handoffs: [],
  }));
  saved.setItem('koreaworld.county-life-schedule.v1', JSON.stringify({
    version: 1, stage: 'complete', day: 20, step: 3, county: '현재시군',
    completed: [{ day: 20, step: 0, role: 'family', delegated: false }],
    rewarded: ['20:현재시군'], history,
  }));
  const labels = [];
  const schedule = createCountyLifeSchedule({
    life: fakeLife(), data: [], onLabel: value => labels.push(value), storage: saved, now: () => 21 * 86400000,
  });
  assert.equal(schedule.restore(), true, 'oversized history save restores');
  assert.equal(schedule.current().history.length, 16, 'restore trims oversized history immediately');
  assert.equal(schedule.current().history[0].county, '이전시군-4', 'restore keeps the newest history window');
  assert.equal(JSON.parse(saved.getItem('koreaworld.county-life-schedule.v1')).history.length, 16, 'restore persists the normalized history window');
  schedule.start({ county: { name: '다음시군' }, startDay: 21, role: 'meal' });
  const current = schedule.current();
  assert.equal(current.history.length, 16, 'history is bounded for long-running play');
  assert.equal(current.history[0].county, '이전시군-5', 'oldest history is trimmed first');
  assert.equal(current.history.at(-1).county, '현재시군', 'latest completed cycle is retained');
  assert.equal(current.rewarded.includes('20:현재시군'), true, 'reward ledger survives history trimming');
  assert.match(labels.at(-1), /이전 일정 16회/, 'history count is visible in the schedule label');
  assert.equal(schedule.revisitSummary('이전시군-5').visits, 1, 'revisit summary exposes prior county visits');
  assert.equal(schedule.revisitSummary('없는시군').visits, 0, 'revisit summary handles unseen counties');
  console.log('PASS bounded NPC schedule history');
}

{
  const saved = storage();
  const at = Date.UTC(2027, 0, 4, 12);
  saved.setItem('koreaworld.county-life-schedule.v1', JSON.stringify({
    version: 1, stage: 'complete', day: 2, step: 3, county: '남원시',
    completed: [{ day: 2, step: 1, role: 'job', delegated: false }],
    rewarded: ['2:남원시'],
    history: [{ day: 2, county: '남원시', outcome: 'work-branch', branches: [], handoffs: [] }],
  }));
  const schedule = createCountyLifeSchedule({ life: fakeLife(), storage: saved, now: () => at });
  schedule.restore();
  schedule.start({ county: { name: '남원시' }, startDay: 4, role: 'job' });
  assert.equal(schedule.current().revisit, true, 'prior county history enables a later-day revisit');
  assert.equal(schedule.current().rewarded.includes('2:남원시'), true, 'prior-day reward ledger remains intact');
  console.log('PASS later-day county revisit branch');
}




