import assert from 'node:assert/strict';
import {
  SECTION_COUNT,
  createThreePath,
  endingStats,
  readThreePath,
  routeSignature,
  threePathJournal,
} from '../public/journey/local-quiz/expedition/three-path.js';

const storage = {
  value: null,
  getItem(key) { assert.equal(key, 'seoulworld.journey.three-path.v1'); return this.value; },
  setItem(key, value) { assert.equal(key, 'seoulworld.journey.three-path.v1'); this.value = value; },
};

const meta = {
  region: '전남',
  seed: 'kw20-test',
  en: false,
  siteKeys: ['site-a', 'site-b', 'site-c'],
};
const log = threePathJournal(storage);
const start = log.begin(meta);
const run = createThreePath(meta, start);

for (let i = 0; i < SECTION_COUNT; i++) {
  assert.equal(run.state.section, i);
  const [choice] = run.choices();
  assert.ok(choice.siteKey);
  assert.equal(run.observe(choice.id, choice.siteKey).section, i);
  if (i < SECTION_COUNT - 1) assert.equal(log.save(run.state), true);
}
assert.equal(run.complete, true);
const first = log.finish(run.state);
assert.equal(first.ok, true);
assert.equal(first.duplicate, false);
assert.equal(first.rewards.length, 1);
assert.equal(log.active, null);
assert.equal(log.completed.length, 1);

const recovered = readThreePath(storage);
assert.equal(recovered.active, null);
assert.equal(recovered.completed[0].observations.length, SECTION_COUNT);
assert.equal(routeSignature(recovered.completed[0].observations), recovered.completed[0].signature);
assert.equal(endingStats(recovered).weaver + endingStats(recovered).keeper +
  endingStats(recovered).neighbour + endingStats(recovered).watershed, 1);

// Same visible decisions at another local site are a distinct field note.
const secondMeta = {...meta, seed: 'kw20-test-2', siteKeys: ['site-z', 'site-y', 'site-x']};
const secondStart = log.begin(secondMeta);
const secondRun = createThreePath(secondMeta, secondStart);
for (let i = 0; i < SECTION_COUNT; i++) {
  const [choice] = secondRun.choices();
  secondRun.observe(choice.id, choice.siteKey);
}
const second = log.finish(secondRun.state);
assert.equal(second.ok, true);
assert.equal(second.duplicate, false);
assert.equal(log.completed.length, 2);
assert.equal(second.rewards.length, 0);
assert.equal(log.rewards.length, 1);

// Repeating the exact route is reviewable but not counted twice.
const replayStart = log.begin(meta);
const replay = createThreePath(meta, replayStart);
for (let i = 0; i < SECTION_COUNT; i++) {
  const [choice] = replay.choices();
  replay.observe(choice.id, choice.siteKey);
}
const duplicate = log.finish(replay.state);
assert.equal(duplicate.ok, true);
assert.equal(duplicate.duplicate, true);
assert.equal(log.completed.length, 2);
assert.equal(duplicate.rewards.length, 0);

console.log('KW20: nine-section branching, save/reload, site-aware replay and reward dedupe passed');
