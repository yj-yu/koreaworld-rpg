import assert from 'node:assert/strict';
import {
  SECTION_COUNT,
  choicesFor,
  createThreePath,
  endings,
  endingStats,
  reviewEntry,
  routeSignature,
  sectionTitle,
  choiceTitle,
  threePathJournal,
  rewardSummary,
} from '../public/journey/local-quiz/expedition/three-path.js';

const siteKeys = Array.from({length: SECTION_COUNT}, (_, i) => 'gw-site-' + i);
const meta = {region: 'gw', seed: 'kw20-followthrough', en: false, siteKeys};

function complete(pick) {
  const run = createThreePath(meta);
  while (!run.complete) {
    const options = run.choices();
    const choice = pick(options, run.state.section, run.state);
    assert(choice, 'a choice must be available at every section');
    assert(run.observe(choice.id, choice.siteKey));
  }
  return run;
}

// The three opening choices genuinely enter different next sections.
{
  const run = createThreePath(meta);
  const first = Object.fromEntries(run.choices().map(option => [option.id, option]));
  assert.equal(first.stream.next, 1);
  assert.equal(first.market.next, 2);
  assert.equal(first.ridge.next, 3);
  assert.equal(run.observe('stream', first.stream.siteKey).section, 0);
  assert.equal(run.state.path[1], 1);
}

// An observation is tied to a regional place and the same place is not
// silently reused while another place is available.
{
  const run = createThreePath(meta);
  const seen = new Set();
  while (!run.complete) {
    const option = run.choices()[0];
    assert.equal(run.observe(option.id, option.siteKey).siteKey, option.siteKey);
    if (option.siteKey) {
      assert(!seen.has(option.siteKey), 'site was reused before the pool was exhausted');
      seen.add(option.siteKey);
    }
  }
  assert.equal(run.state.observations.length, SECTION_COUNT);
  assert.equal(run.state.path.length, SECTION_COUNT + 1);
  assert.equal(run.state.ending in endings, true);
  assert.equal(run.observe('stream', 'not-the-selected-site'), false);
}

// Explore the real nine-section graph until every ending is reachable.
const found = new Map();
function explore(run) {
  if (run.complete) {
    found.set(run.ending, run);
    return found.size === Object.keys(endings).length;
  }
  for (const option of run.choices()) {
    const branch = createThreePath(meta, run.state);
    assert(branch.observe(option.id, option.siteKey));
    if (explore(branch)) return true;
  }
  return false;
}
assert(explore(createThreePath(meta)), 'all endings should be reachable');
assert.deepEqual([...found.keys()].sort(), Object.keys(endings).sort());
assert(Object.values(endingStats({completed: [...found.values()].map(run => ({
  region: 'gw', ending: run.ending, sections: SECTION_COUNT,
  signature: routeSignature(run.state.observations),
}))})).every(value => value === 1));

// A saved route survives each section, can be reviewed with its actual
// branch title, and grants an ending reward exactly once.
function device(value = null) {
  return {
    value,
    getItem() { return this.value; },
    setItem(_, next) { this.value = next; },
  };
}
const storage = device();
const log = threePathJournal(storage);
const firstRun = found.values().next().value;
log.begin(meta);
const resumed = createThreePath(meta, log.active);
while (!resumed.complete) {
  const option = resumed.choices()[0];
  assert(resumed.observe(option.id, option.siteKey));
  if (!resumed.complete) assert.equal(log.save(resumed.state), true);
}
const completed = log.finish(resumed.state);
assert.equal(completed.ok, true);
assert.equal(completed.duplicate, false);
assert.equal(completed.rewards.length, 1);
assert.equal(log.completed.length, 1);

const duplicate = log.finish(resumed.state);
assert.equal(duplicate.ok, true);
assert.equal(duplicate.duplicate, true);
assert.deepEqual(duplicate.rewards, []);
assert.equal(log.completed.length, 1);
assert.equal(rewardSummary(log).filter(item => item.rewardClaimed).length, 1);

const reviewed = reviewEntry(log.completed[0]);
assert.equal(reviewed.rows.length, SECTION_COUNT);
for (const row of reviewed.rows) {
  assert.equal(row.title, sectionTitle(row.sectionId));
  assert.equal(row.choice, choiceTitle(row.sectionId, row.choiceId));
}

// The device journal is a real reload boundary, not just an in-memory log.
const reloaded = threePathJournal(storage);
assert.equal(reloaded.completed.length, 1);
assert.equal(reloaded.rewards.length, 1);
reloaded.begin(meta);
const partial = createThreePath(meta, reloaded.active);
const partialChoice = partial.choices()[0];
assert(partial.observe(partialChoice.id, partialChoice.siteKey));
assert.equal(reloaded.save(partial.state), true);
assert.equal(threePathJournal(storage).active.section, 1);
reloaded.discard();
assert.equal(threePathJournal(storage).active, null);

// A different route can be started after completion without erasing the
// previous ending; its reward and collection entry are independently keyed.
const alternate = [...found.values()].find(run => run.ending !== firstRun.ending);
assert(alternate);
log.begin(meta);
const second = log.finish(alternate.state);
assert.equal(second.ok, true);
assert.equal(log.completed.length, 2);
assert.equal(new Set(log.completed.map(row => row.signature)).size, 2);
assert.equal(rewardSummary(log).filter(item => item.unlocked).length, 2);

console.log('Three-path fieldwork: nine-section branching, regional observations, endings, resume and duplicate rewards verified');
