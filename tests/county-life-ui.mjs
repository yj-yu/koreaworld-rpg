import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const source = fs.readFileSync(new URL('../public/npc/npc-life.js', import.meta.url), 'utf8');

test('county life UI exposes role choice, saved-role restore and absence handoff', () => {
  assert.match(source, /생활 일정 종류 \/ Life schedule/);
  assert.match(source, /\['job', '직업 의뢰 · Work errand'\]/);
  assert.match(source, /countyRole\.value = countySchedule\.current\(\)\.window\?\.role/);
  assert.match(source, /npc-county-handoff-btn/);
  assert.match(source, /npc-county-resident/);
  assert.match(source, /priorResidents/);
  assert.match(source, /resident: countyResident.value/);
  assert.match(source, /countySchedule\.handoff\(\{ assignee: 'neighbor' \}\)/);
  assert.match(source, /npc-county-job-path/);
  assert.match(source, /county\.interact\(countyJob\.value\)/);
  assert.match(source, /countyJob\.hidden = !visible/);
  assert.match(source, /countyLifePaths\(countyRole\.value\)/);
  assert.match(source, /후속 의뢰 적용/);
  assert.match(source, /const role = countySchedule\?\.current\?\.\(\)\.window\?\.role/);
  assert.match(source, /countyRole\.value = role/);
  assert.match(source, /countyHandoff\.remove\(\)/);
});

console.log('[PASS] county life UI role restore and absence handoff wiring');

