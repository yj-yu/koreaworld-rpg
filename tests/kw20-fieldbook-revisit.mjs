import assert from 'node:assert/strict';
import {
  SECTION_COUNT,
  createThreePath,
  endingStats,
  readThreePath,
  reviewEntry,
  rewardSummary,
  routeSignature,
  threePathJournal,
} from '../public/journey/local-quiz/expedition/three-path.js';

const storage = {
  value: null,
  getItem(key) {
    assert.equal(key, 'seoulworld.journey.three-path.v1');
    return this.value;
  },
  setItem(key, value) {
    assert.equal(key, 'seoulworld.journey.three-path.v1');
    this.value = value;
  },
};

const firstMeta = {
  region: '강원',
  seed: 'kw20-fieldbook-revisit',
  en: false,
  siteKeys: ['gangwon-a', 'gangwon-b', 'gangwon-c'],
  sites: [
    {key: 'gangwon-a', ko: '강원 현장 A', en: 'Gangwon site A'},
    {key: 'gangwon-b', ko: '강원 현장 B', en: 'Gangwon site B'},
    {key: 'gangwon-c', ko: '강원 현장 C', en: 'Gangwon site C'},
  ],
};

function finishRoute(log, meta, select = option => option[0]) {
  const initial = log.begin(meta);
  const run = createThreePath(meta, initial);
  const observations = [];
  for (let section = 0; section < SECTION_COUNT; section++) {
    assert.equal(run.state.section, section);
    const options = run.choices();
    assert.equal(options.length, 3);
    const chosen = select(options, section);
    assert.ok(chosen?.id);
    const observed = run.observe(chosen.id, chosen.siteKey);
    assert.equal(observed.section, section);
    observations.push(observed);
    if (section < SECTION_COUNT - 1) assert.equal(log.save(run.state), true);
  }
  assert.equal(run.complete, true);
  const result = log.finish(run.state);
  assert.equal(result.ok, true);
  assert.equal(result.entry.observations.length, SECTION_COUNT);
  assert.equal(result.entry.signature, routeSignature(observations));
  return result;
}

const log = threePathJournal(storage);
const first = finishRoute(log, firstMeta);
assert.equal(first.duplicate, false);
assert.equal(first.rewards.length, 1);
assert.equal(log.completed.length, 1);

// A partially visited route can be discarded without touching the collection.
const partialMeta = {...firstMeta, seed: 'kw20-partial'};
const partial = log.begin(partialMeta);
const partialRun = createThreePath(partialMeta, partial);
const partialChoice = partialRun.choices()[1];
partialRun.observe(partialChoice.id, partialChoice.siteKey);
assert.equal(log.save(partialRun.state), true);
assert.equal(log.active.section, 1);
log.discard();
assert.equal(log.active, null);
assert.equal(log.completed.length, 1);
assert.deepEqual(log.rewards, first.rewards);

// Reload after cancellation must not resurrect the unfinished route.
const afterCancel = readThreePath(storage);
assert.equal(afterCancel.active, null);
assert.equal(afterCancel.completed.length, 1);
assert.deepEqual(afterCancel.rewards, first.rewards);

// A fresh replay from the ending collection is a real new run.
const replayMeta = {...firstMeta, seed: 'kw20-revisit'};
const replay = finishRoute(log, replayMeta, options => options.at(-1));
assert.equal(replay.duplicate, false);
assert.equal(log.completed.length, 2);

// The exact recorded route is reviewable but gives neither a duplicate entry
// nor a second ending reward.
const duplicate = finishRoute(log, firstMeta, options => options[0]);
assert.equal(duplicate.duplicate, true);
assert.equal(duplicate.rewards.length, 0);
assert.equal(log.completed.length, 2);
assert.equal(log.rewards.length, 1);

const recovered = readThreePath(storage);
assert.equal(recovered.completed.length, 2);
assert.equal(recovered.active, null);
assert.equal(Object.values(endingStats(recovered)).reduce((a, b) => a + b, 0), 2);
assert.equal(rewardSummary(recovered).filter(row => row.rewardClaimed).length, 1);

for (const entry of recovered.completed) {
  const review = reviewEntry(entry);
  assert.equal(review.rows.length, SECTION_COUNT);
  assert.equal(review.rows[0].siteKey.length > 0, true);
  assert.match(review.rows[0].siteName, /^강원 현장 [ABC]$/);
  assert.equal(review.signature, entry.signature);
  assert.equal(review.rows.at(-1).section, SECTION_COUNT - 1);
}

console.log('KW20: fieldbook replay, cancellation recovery, route review and reward dedupe passed');
