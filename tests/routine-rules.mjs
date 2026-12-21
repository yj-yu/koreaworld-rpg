// 굽기의 사본 모드 (BAKE_REPLICAS): 큰 표본으로 규칙을 재는 용도. 게임이 읽는 파일은 건드리지 않고, 원래 시민의 일과는 같아야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const GAME = 'public/data/npc/routines.json', before = fs.readFileSync(GAME, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'routine-rules-test-')), out = path.join(dir, 'r.json');
try {
  execFileSync(process.execPath, ['scripts/bake-npc-routines.mjs'], { env: { ...process.env, BAKE_REPLICAS: '2', BAKE_OUT: out }, stdio: 'ignore' });
  assert.equal(fs.readFileSync(GAME, 'utf8'), before, 'the game file is untouched');
  const game = JSON.parse(before), rep = JSON.parse(fs.readFileSync(out, 'utf8')), ids = Object.keys(game.plans);
  assert.equal(Object.keys(rep.plans).length, ids.length * 3, 'each citizen plus two replicas');
  for (const u of ids) {
    assert.deepEqual(rep.plans[u], game.plans[u], 'original weekday plan is the same');
    assert.deepEqual(rep.plansRest[u], game.plansRest[u], 'original rest plan is the same');
    assert.ok(rep.plans[u + '#1']?.length && rep.plansRest[u + '#2']?.length, 'replicas have plans');
  }
  assert.ok(ids.some(u => JSON.stringify(rep.plans[u + '#1']) !== JSON.stringify(game.plans[u])), 'replicas differ from their source');
  // 사본을 게임 파일에 쓰는 실수는 막혀 있다
  const bad = spawnSync(process.execPath, ['scripts/bake-npc-routines.mjs'], { env: { ...process.env, BAKE_REPLICAS: '2', BAKE_OUT: '' }, encoding: 'utf8' });
  assert.notEqual(bad.status, 0); assert.match(bad.stderr, /BAKE_REPLICAS needs BAKE_OUT/);
  assert.equal(fs.readFileSync(GAME, 'utf8'), before);
  // 재는 스크립트가 돌고 나이대 다섯 줄을 낸다
  const txt = execFileSync(process.execPath, ['scripts/measure-routine-rules.mjs', '3'], { encoding: 'utf8' });
  assert.equal(txt.split('\n').filter(l => /^(\d0대|60세 이상) \|/.test(l)).length, 5);
  assert.equal(fs.readFileSync(GAME, 'utf8'), before);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
console.log('[PASS] routine-rules: replica bake leaves the game file and the 125 plans as they are');
