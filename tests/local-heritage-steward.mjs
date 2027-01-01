import assert from 'node:assert/strict';
import { createCase, inspectIssue, addRepair, scorePlan, routePlan, planSeason, migrateSave } from '../public/journey/local-heritage/steward-model.js';

const first = createCase('seoul-bukchon', '봄');
assert.equal(first.v, 2);
assert.equal(first.issues.length, 4);
assert.equal(first.budget >= 100, true);
const inspected = first.issues.reduce((state, issue) => inspectIssue(state, issue.id), first);
const ordered = ['기록', '안전 차단', '배수 정비', '지붕 보수', '안내판 교체', '경사로 설치']
  .reduce((state, step) => addRepair(state, step), inspected);
const result = scorePlan(ordered);
assert.equal(result.complete, true);
assert.equal(result.score, 100);
const route = routePlan(['seoul-bukchon', 'suwon-hwaseong', 'jeonju-hyanggyo']);
assert.deepEqual(route.stops, ['seoul-bukchon', 'suwon-hwaseong', 'jeonju-hyanggyo']);
assert.equal(route.accessible, true);
assert.equal(planSeason(route.stops, '가을', 300).withinBudget, true);
assert.deepEqual(migrateSave({ v: 1, case: first }).cases['seoul-bukchon:봄'].v, 2);
console.log('local heritage stewardship model: ok');
