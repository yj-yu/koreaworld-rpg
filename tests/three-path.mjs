import assert from 'node:assert/strict';
import {
  SECTION_COUNT, choicesFor, createThreePath, endings, readThreePath,
  rewardSummary, threePathJournal, THREE_PATH_STORAGE_KEY,
} from '../public/journey/local-quiz/expedition/three-path.js';

const storage = {
  value: null, writes: 0,
  getItem(key) { assert.equal(key, THREE_PATH_STORAGE_KEY); return this.value; },
  setItem(key, value) { this.writes++; this.value = value; },
};
const route = createThreePath({region:'gw', seed:'gw/three-path/1', en:false,
  siteKeys:['["강원 영월군","market","a"]']});
assert.equal(route.state.section, 0);
assert.equal(route.choices().length, 3);
const first = route.choices()[0];
assert.equal(route.observe('bad'), false);
assert(route.observe(first.id));
assert.equal(route.state.section, 1);
assert.equal(route.state.observations.length, 1);
const saved = route.state;
const restored = createThreePath({region:'gw', seed:saved.seed, en:false}, saved);
assert.deepEqual(restored.state, saved);
assert.deepEqual(restored.choices(), route.choices());
for (let i = 1; i < SECTION_COUNT; i++) {
  const option = restored.choices()[i % restored.choices().length];
  assert(restored.observe(option.id));
}
assert.equal(restored.complete, true);
assert.ok(endings[restored.ending]);
const finished = threePathJournal(storage);
assert.deepEqual(finished.finish(restored.state).rewards.length, 1);
assert.equal(finished.finish(restored.state).ok, true);
const after = readThreePath(storage);
assert.equal(after.completed.length, 1);
assert.equal(after.rewards.length, 1);
assert.equal(threePathJournal(storage).finish(restored.state).rewards.length, 0);
const summary = rewardSummary(after, false);
assert.equal(summary.filter(row => row.unlocked).length, 1);
assert.equal(summary.filter(row => row.rewardClaimed).length, 1);
const activeLog = threePathJournal(storage);
const active = activeLog.begin({region:'gw', seed:'gw/three-path/2', en:false,
  siteKeys:['["강원 영월군","map"]']});
const resumed = createThreePath({region:'gw', seed:active.seed, en:false}, active);
assert(activeLog.save(resumed.state));
activeLog.discard();
assert.equal(readThreePath(storage).active, null);
const bad = {...active, section: 2};
assert.equal(activeLog.save(bad), false);
console.log('Three-path fieldwork: nine sections, reloads, endings and deduplicated rewards passed');
