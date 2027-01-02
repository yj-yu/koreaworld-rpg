import assert from 'node:assert/strict';
import {createFieldworkController, fieldworkSnapshot} from '../public/app-ext/three-path-fieldwork.js';
import {SECTION_COUNT, readThreePath} from '../public/journey/local-quiz/expedition/three-path.js';

function flakyStorage() {
  let value = null;
  let fail = false;
  return {
    getItem() { return value; },
    setItem(_, next) { if (fail) throw Error('quota'); value = next; },
    failNext() { fail = true; },
    recover() { fail = false; },
    raw() { return value; },
  };
}

const storage = flakyStorage();
const controller = createFieldworkController(storage);
controller.begin();
const first = controller.choices()[0];
const failed = controller.observe(first.id, first.siteKey);
assert.equal(failed.ok, true);
assert.equal(failed.saveFailed, false);
assert.equal(controller.savePending, false);

storage.failNext();
const second = controller.choices()[0];
const lostWrite = controller.observe(second.id, second.siteKey);
assert.equal(lostWrite.ok, true);
assert.equal(lostWrite.saveFailed, true);
assert.equal(controller.savePending, true);
assert.equal(controller.state.section, 2);
assert.equal(readThreePath(storage).active.section, 1);

storage.recover();
const retried = controller.retrySave();
assert.equal(retried.ok, true);
assert.equal(controller.savePending, false);
assert.equal(readThreePath(storage).active.section, 2);

storage.failNext();
controller.discardUnsaved();
assert.equal(controller.savePending, false);
assert.equal(controller.state.section, 2);
storage.recover();

const finishStorage = flakyStorage();
const finisher = createFieldworkController(finishStorage);
finisher.begin();
for (let i = 0; i < SECTION_COUNT; i++) {
  const option = finisher.choices()[0];
  if (i === SECTION_COUNT - 1) finishStorage.failNext();
  const result = finisher.observe(option.id, option.siteKey);
  assert.equal(result.ok, true);
  if (i === SECTION_COUNT - 1) {
    assert.equal(result.saveFailed, true);
    assert.equal(result.finished.saveFailed, true);
    assert.equal(finisher.savePending, true);
  }
}
assert.equal(readThreePath(finishStorage).completed.length, 0);
finishStorage.recover();
const finishRetry = finisher.retrySave();
assert.equal(finishRetry.ok, true);
assert.equal(finisher.savePending, false);
const recovered = readThreePath(finishStorage);
assert.equal(recovered.active, null);
assert.equal(recovered.completed.length, 1);
assert.equal(recovered.completed[0].observations.length, SECTION_COUNT);
assert.equal(fieldworkSnapshot(finishStorage).completed, 1);

console.log('KW20 save retry: partial progress, discard recovery, completion retry and reload passed');
