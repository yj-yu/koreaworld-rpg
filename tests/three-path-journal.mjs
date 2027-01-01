import assert from 'node:assert/strict';
import { createJournalState, JOURNAL_KEY } from '../public/trails/field-journal.js';

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

const s = storage();
const journal = createJournalState(s);
assert.equal(journal.snapshot().current, 0);
journal.start();
assert.deepEqual(journal.snapshot().sequence, [0]);
let result = journal.choose('water');
assert.deepEqual(result.state.sequence, [0, 3], 'first observation selects the second-stage section');
result = journal.choose('people');
assert.deepEqual(result.state.sequence, [0, 3, 7], 'second observation selects the third-stage section');
result = journal.choose('history');
assert.equal(result.complete, true);
assert.equal(result.rewarded, true);
assert.equal(journal.snapshot().runs.length, 1);
assert.equal(journal.snapshot().rewards.length, 1);
const saved = JSON.parse(s.getItem(JOURNAL_KEY));
const restored = createJournalState({ getItem: () => JSON.stringify(saved), setItem() {} });
assert.equal(restored.snapshot().runs.length, 1, 'save/re-entry keeps completed run');
assert.equal(restored.revisit(3).ok, true);
const alt = restored.choose('people');
assert.equal(alt.ok, true, 'revisit accepts an alternate observation');
let second = restored.choose('people');
assert.equal(second.complete, true);
assert.equal(second.rewarded, true, 'new ending can reward once');
const endingCount = restored.snapshot().endings.length;
const duplicate = restored.resetRun();
restored.choose('people');
restored.choose('people');
restored.choose('people');
assert.equal(restored.snapshot().endings.length, endingCount, 'same ending is not duplicated');
assert.equal(restored.snapshot().rewards.length, endingCount, 'same ending reward is not duplicated');
assert.equal(duplicate.current, 0);
console.log('three-path-journal: pass (choice flow, revisit, persistence, ending/reward dedupe)');
