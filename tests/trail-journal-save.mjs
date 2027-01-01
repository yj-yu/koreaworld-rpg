import assert from 'node:assert/strict';
import { createTrailJournal, SEGMENTS } from '../public/journey/trail-journal.js';
import { decode, encode, merge, validate } from '../public/journey/save-code.js';

const route = '강원 강릉시 ↔ 강원 양양군';
const saved = {};
const journal = createTrailJournal(saved);
journal.start(route, '강원 현장');
journal.choose(0);
journal.choose(2);
const partial = JSON.parse(JSON.stringify(saved));
const code = await encode(saved, {compress: false});
const restored = (await decode(code)).data;
assert.deepEqual(restored.trailJournal, {...partial.trailJournal, last: null});
assert.equal(restored.trailJournal.active.segment, 2);
assert.equal(restored.trailJournal.active.choices.length, 2);

for (let i = 2; i < SEGMENTS; i++) journal.choose(0);
const completed = JSON.parse(JSON.stringify(saved));
const completedCode = await encode(saved, {compress: false});
assert.deepEqual((await decode(completedCode)).data.trailJournal, completed.trailJournal);
assert.equal(completed.trailJournal.completed[route].length, 1);
assert.equal(Object.keys(completed.trailJournal.endings).length, 1);

const other = {};
const second = createTrailJournal(other);
second.start(route, '강원 현장');
for (let i = 0; i < SEGMENTS; i++) second.choose(2);
const merged = merge(saved, other);
assert.equal(merged.trailJournal.completed[route].length, 2);
assert.equal(Object.keys(merged.trailJournal.endings).length, 2);
const sameAgain = merge(merged, other);
assert.equal(sameAgain.trailJournal.completed[route].length, 2);
assert.equal(Object.keys(sameAgain.trailJournal.endings).length, 2);

const withUnknown = JSON.parse(JSON.stringify(saved));
withUnknown.trailJournal.last.futureField = 'drop-me';
const checked = validate(withUnknown);
assert.ok(checked.dropped.includes('trailJournal.last.futureField'));
console.log('Trail journal save-code round-trip, merge, and unknown-field handling passed');

