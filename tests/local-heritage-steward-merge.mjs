import assert from 'node:assert/strict';
import { mergeSaves } from '../public/journey/local-heritage/steward-save.js';

const local = { v: 2, selected: 'a', futureField: { keep: true }, cases: { a: { updatedAt: 20, score: 8 } } };
const remote = { v: 2, selected: 'b', cases: { a: { updatedAt: 10, score: 2 }, b: { updatedAt: 30, score: 5 } } };
const merged = mergeSaves(local, remote);
assert.equal(merged.cases.a.score, 8);
assert.equal(merged.cases.b.score, 5);
assert.deepEqual(merged.futureField, { keep: true });
assert.equal(merged.selected, 'a');
console.log('local heritage stewardship merge: ok');
