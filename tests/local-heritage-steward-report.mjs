import assert from 'node:assert/strict';
import { createCase, inspectIssue, addRepair } from '../public/journey/local-heritage/steward-model.js';
import { buildReport, reportChecklist, serializeReport, recoverReport } from '../public/journey/local-heritage/steward-report.js';

let state = createCase('seoul-bukchon', '봄');
for (const issue of state.issues) state = inspectIssue(state, issue.id);
for (const step of ['기록', '안전 차단', '배수 정비', '지붕 보수', '안내판 교체', '경사로 설치']) state = addRepair(state, step);
const report = buildReport(state, { stops: ['seoul-bukchon'], distance: 0, mode: '보행' });
assert.equal(report.v, 1);
assert.equal(report.checked.length, 4);
assert.equal(report.repairOrder[0], '기록');
assert.ok(reportChecklist(report).every(item => item.done));
const roundTrip = recoverReport(serializeReport(report));
assert.deepEqual(roundTrip.checked, report.checked);
assert.equal(roundTrip.siteId, 'seoul-bukchon');
assert.equal(recoverReport('{broken'), null);
console.log('local heritage stewardship report: ok');
