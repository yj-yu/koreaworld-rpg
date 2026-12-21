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
{
  // 집 저녁 행 (굽기의 homeDinner): 저녁에 끼니가 없는 하루마다 한 번, 18시와 22시 사이, 집에서. 시작 화면 등장 자료에는 들어가지 않는다
  const R = JSON.parse(before), pool = JSON.parse(fs.readFileSync('public/data/npc/spawn-pool.json', 'utf8'));
  let n = 0, none = 0;
  for (const set of [R.plans, R.plansRest]) for (const [u, p] of Object.entries(set)) {
    const d = p.filter(r => r[2] === 'dinner_local'), out = p.filter(r => r[2] === 'lunch_local' && r[0] >= 16);
    assert.ok(d.length <= 1 && !(d.length && out.length), 'one evening meal: ' + u);
    for (const r of d) { n++; assert.deepEqual([r[3], r[5], r[6]], ['home', 1, 'meal_home']); assert.ok(r[0] >= 18 && r[0] <= 22 && Math.abs(r[1] - r[0] - .5) < 1e-9, 'half an hour between 18 and 22'); }
    if (!d.length && !out.length) none++;
  }
  assert.ok(n > 150 && none < 20, `home dinner rows ${n}, days without an evening meal row ${none}`);
  for (const [u, blocks] of pool.c) for (const [a, b] of blocks) assert.ok(!R.plans[u].some(r => r[2] === 'dinner_local' && r[0] <= a && r[1] >= b), 'no start screen block inside a home dinner');
}
// 77회차: 깃든 시민이 집 저녁 칸을 마치면 집밥 한 끼를 먹는다 (칸 완료 함수 안에서 homeMeal을 부르고 먹은 시각을 남긴다)
{
  const ui = fs.readFileSync(new URL('../public/npc/npc-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /b\[2\] === 'dinner_local' && b\[6\] === 'meal_home'\) \{ life\.ate = [^;]+; homeMeal\(life\); \}/, 'finishing a home dinner row serves a home meal');
}
console.log('[PASS] routine-rules: replica bake leaves the game file and the 125 plans as they are');
