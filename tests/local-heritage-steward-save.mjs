import assert from 'node:assert/strict';
import { applyAction, createCase, migrateSave } from '../public/journey/local-heritage/steward-model.js';

const old = { v: 1, case: createCase('suwon-hwaseong', '여름'), futureField: { keep: true } };
const save = migrateSave(old);
assert.equal(save.v, 2);
assert.deepEqual(save.futureField, { keep: true });
const issue = save.cases['suwon-hwaseong:여름'].issues[0];
const next = applyAction(save, { type: 'inspect', siteId: 'suwon-hwaseong', season: '여름', issueId: issue.id });
assert.equal(next.cases['suwon-hwaseong:여름'].issues[0].discovered, true);
const repaired = applyAction(next, { type: 'repair', siteId: 'suwon-hwaseong', season: '여름', repair: '기록' });
assert.deepEqual(repaired.futureField, { keep: true });
console.log('local heritage stewardship save: ok');
