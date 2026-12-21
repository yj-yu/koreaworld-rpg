// 굽기의 사본 모드 (BAKE_REPLICAS): 큰 표본으로 규칙을 재는 용도. 게임이 읽는 파일은 건드리지 않고, 원래 시민의 일과는 같아야 한다.
import assert from 'node:assert/strict';
import { attachRoutine, planForDay } from '../public/npc/work-day.js';
import { mainWake } from '../scripts/lib/routine-sleep.mjs';
import { sleepPeriod } from '../public/npc/daily-life.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const rest = (a, b, why) => [a, b, 'home_rest', 'home', 1, 1, why];
assert.equal(mainWake([rest(0, 7, 'sleep'), rest(14, 15, 'nap')]), 7);
assert.equal(mainWake([[0, 5, 'work_focus'], rest(6, 14, 'sleep')]), 14);
assert.equal(mainWake([rest(13, 14, 'nap'), rest(22, 24, 'sleep')]), null);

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
  // 경로 검사가 망가져도 실제 게임 자료를 대상으로 실패 시험을 하지 않는다.
  const fake = path.join(dir, GAME), log = path.join(dir, 'report.txt');
  fs.mkdirSync(path.dirname(fake), { recursive: true });
  fs.writeFileSync(fake, '{}');
  fs.writeFileSync(path.join(path.dirname(fake), 'seoul-citizens.json'), '{"citizens":[]}');
  for (const target of ['', GAME, fake]) {
    const fd = fs.openSync(log, 'w');
    try {
      const bad = spawnSync(process.execPath, [path.resolve('scripts/bake-npc-routines.mjs')], {
        cwd: dir, env: { ...process.env, BAKE_REPLICAS: '2', BAKE_OUT: target }, stdio: ['ignore', 'ignore', fd]
      });
      assert.ifError(bad.error);
      assert.notEqual(bad.status, 0);
    } finally { fs.closeSync(fd); }
    assert.match(fs.readFileSync(log, 'utf8'), /BAKE_REPLICAS needs BAKE_OUT/);
    assert.equal(fs.readFileSync(fake, 'utf8'), '{}');
  }
  assert.equal(fs.readFileSync(GAME, 'utf8'), before);
  // A partial checkout once generated a plausible roster with zero hikes.
  for (const file of ['overture-peaks.json', 'npc-homes.json']) {
    const result = spawnSync(process.execPath, [path.resolve('scripts/bake-npc-routines.mjs')], {
      cwd: dir, env: { ...process.env, BAKE_REPLICAS: '0', BAKE_OUT: fake }, encoding: 'utf8'
    });
    assert.ifError(result.error);
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(file), result.stderr);
    assert.equal(fs.readFileSync(fake, 'utf8'), '{}');
    fs.mkdirSync(path.join(dir, 'data/places'), { recursive: true });
    fs.copyFileSync('data/places/' + file, path.join(dir, 'data/places', file));
  }
  const fd = fs.openSync(log, 'w');
  try {
    execFileSync(process.execPath, ['scripts/measure-routine-rules.mjs', '3'], { stdio: ['ignore', fd, 'inherit'] });
  } finally { fs.closeSync(fd); }
  const txt = fs.readFileSync(log, 'utf8');
  assert.equal(txt.split('\n').filter(l => /^(\d0대|60세 이상) \|/.test(l)).length, 5);
  // 81회차: 편도 출근길이 한두 값에 몰리지 않고 평균과 긴 통근 몫이 통계 근처다 (전에는 30분 아니면 45분, 1시간 이상 0%)
  { const m = /편도 출근길 .*평균 ([\d.]+)분, 30분 미만 ([\d.]+)%, 1시간 이상 ([\d.]+)%/.exec(txt); assert.ok(m && +m[1] > 35 && +m[1] < 46 && +m[2] > 15 && +m[3] > 20 && +m[3] < 38, 'commute: ' + (m && m.slice(1))); }
  // 퇴근 상한이 긴 근무자를 주 52시간과 53시간 사이에서 자르지 않는다 (전에는 그 사이에 3%p가 몰렸다)
  const weeks = /큰 표본, \d+명\).*52시간 초과 ([\d.]+)%, 53시간 이상 ([\d.]+)%/.exec(txt);
  assert.ok(weeks, 'weekly hours for the replicated workforce');
  const [, over52, atLeast53] = weeks.map(Number);
  assert.ok(over52 >= atLeast53 && over52 - atLeast53 < 1.5 && atLeast53 > 5 && atLeast53 < 14, weeks[0]);
  // 야간 근무자가 있는 20대의 결과를 실행 중 수면 판정과 직접 대조한다.
  const young = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json')).citizens.filter(n => n.age >= 20 && n.age < 30);
  let minutes = 0;
  for (const c of young) {
    const n = attachRoutine(c, game);
    for (let i = 0; i < 7; i++) {
      n.plan = planForDay(n, i >= 5, '2027-01-' + String(4 + i).padStart(2, '0'), false);
      for (let m = .5; m < 1440; m++) {
        const h = m / 60, row = n.plan.find(r => r[0] <= h && h < r[1]);
        if (sleepPeriod(n, row, h)) minutes++;
      }
    }
  }
  const measured = Number(txt.match(/^20대 \| ([\d.]+)/m)?.[1]);
  assert.ok(Math.abs(measured - minutes / 60 / 7 / young.length) < .02, 'include sleep after night shifts');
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
// 82회차: 출퇴근 시간은 집과 일터 사이 거리를 따른다 (전에는 무작위였다: 상관 0.06)
{
  const R = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), cs = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens;
  const pts = [];
  for (const c of cs) {
    const p = R.plans[c.uuid], i = p.findIndex(r => r[2] === 'work_focus'), h = R.homes?.[c.uuid] || c.anchors.home, w = c.anchors.work;
    if (i < 1 || p[i - 1][2] !== 'commute_transit' || !h || !w) continue;
    pts.push([Math.hypot((h.lat - w.lat) * 111, (h.lon - w.lon) * 88.4), (p[i - 1][1] - p[i - 1][0]) * 60]);
  }
  const n = pts.length, mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n;
  const corr = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / Math.sqrt(pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0) * pts.reduce((s, q) => s + (q[1] - my) ** 2, 0));
  assert.ok(n >= 50 && corr > .8, `commute time follows home to work distance: n ${n}, corr ${corr.toFixed(2)}`);
  assert.ok(my > 34 && my < 47, `mean one-way commute of the named workers ${my.toFixed(1)} min (Seoul 40.7)`);
}
console.log('[PASS] routine-rules: replica bake leaves the game file and the 125 plans as they are');
