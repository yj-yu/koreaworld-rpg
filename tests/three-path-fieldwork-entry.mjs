import assert from 'node:assert/strict';
import {createFieldworkController, fieldworkSnapshot} from '../public/app-ext/three-path-fieldwork.js';

const storage = {
  value: null,
  getItem(key) { assert.equal(key, 'seoulworld.journey.three-path.v1'); return this.value; },
  setItem(key, value) { this.value = value; },
};

const run = controller => {
  controller.begin();
  for (let i = 0; i < 9; i++) {
    const option = controller.choices()[i % controller.choices().length];
    const result = controller.observe(option.id, option.siteKey);
    assert.equal(result.ok, true);
    if (i < 8) assert.equal(result.state.section, i + 1);
    else assert.equal(result.finished.ok, true);
  }
};

const first = createFieldworkController(storage);
run(first);
let snapshot = fieldworkSnapshot(storage);
assert.equal(snapshot.completed, 1);
assert.equal(snapshot.rewards.length, 1);
assert.equal(snapshot.endings.length, 1);

const resumed = createFieldworkController(storage);
assert.equal(resumed.state, null);
resumed.begin();
const partial = resumed.observe(resumed.choices()[0].id, resumed.choices()[0].siteKey);
assert.equal(partial.ok, true);
const unfinished = resumed.state;
assert.equal(resumed.begin().section, unfinished.section);
assert.equal(resumed.setRegion('jn'), unfinished.region);
const restored = createFieldworkController(storage);
assert.equal(restored.state.section, 1);
restored.cancel();
assert.equal(createFieldworkController(storage).state.section, 1);

const duplicate = createFieldworkController(storage);
duplicate.restart();
for (let i = 0; i < 9; i++) {
  const options = duplicate.choices();
  const option = options[(i + 1) % options.length];
  const result = duplicate.observe(option.id, option.siteKey);
  assert.equal(result.ok, true);
}
snapshot = fieldworkSnapshot(storage);
assert.equal(snapshot.completed, 2);
assert.equal(snapshot.rewards.length, 1);

const restart = createFieldworkController(storage);
restart.begin();
const restartState = restart.restart();
assert.equal(restartState.section, 0);
assert.equal(fieldworkSnapshot(storage).active.section, 0);

const collection = duplicate.collection();
assert.equal(collection.entries.length, 2);
assert.equal(collection.summary.filter(row => row.rewardClaimed).length, 1);
console.log('Three-path phone entry: route, save/resume, cancellation, collection and reward dedupe passed');
