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
  // 124회차: 일요일에 일하는 사람은 토요일보다 적다 (SUN_WORK, 2023년 근로환경조사의 비 0.40 근처)
  { const m = txt.match(/요일별 일하는 날 \(큰 표본[^:]*\): 평일 ([\d.]+)%, 토요일 ([\d.]+)%, 일요일 ([\d.]+)%/); assert.ok(m, 'work days by day type are printed'); assert.ok(+m[1] > 85 && +m[3] / +m[2] > .25 && +m[3] / +m[2] < .55, m[0]); }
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
// 90회차: 어르신 일자리. 무직인 65 ~ 84세 일부가 하루 3시간, 평일 이틀 일한다. 직업 칸은 routines.json jobs 가 바꾼다
{ const fs = await import('node:fs'), { attachRoutine, planForDay, SENIOR_DAYS } = await import('../public/npc/work-day.js');
  const { SENIOR_JOB, SENIOR_JOB_PAY, earns, NO_WORKPLACE } = await import('../public/lib/kr-occupation.js'), { payOf, monthOf, spouseOf, shareOf } = await import('../public/god/body.js');
  const R = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), C = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens;
  const ids = Object.keys(R.jobs || {}); assert.ok(ids.length >= 3 && ids.length <= 10, 'senior jobs ' + ids.length);
  assert.ok(earns({ occupation: SENIOR_JOB }) && !NO_WORKPLACE.test(SENIOR_JOB));
  let old = 0, work = 0;
  for (const raw of C) { if (raw.age < 65) continue; old++; const c = attachRoutine(structuredClone(raw), R); if (c.planW.some(r => r[2] === 'work_focus')) work++;
    if (!R.jobs[raw.uuid]) continue;
    assert.ok(raw.age <= 84 && /^무직$/.test(raw.occupation), 'only jobless people aged 65 to 84'); assert.equal(c.occupation, SENIOR_JOB); assert.ok(c.anchors.work, 'keeps a workplace');
    const day = c.planW.filter(r => r[2] === 'work_focus').reduce((s, r) => s + r[1] - r[0], 0); assert.ok(Math.abs(day - 3) < .01, 'three hours a day: ' + day);
    assert.ok(!R.plansRest[raw.uuid].some(r => r[2] === 'work_focus'), 'no work on rest days');
    let days = 0; for (let d = 0; d < 7; d++) { const dt = new Date(Date.UTC(2027, 0, 4 + d)), wd = dt.getUTCDay(); if (planForDay(c, wd === 0 || wd === 6, dt.toISOString().slice(0, 10), false).some(r => r[2] === 'work_focus')) days++; }
    assert.equal(days, SENIOR_DAYS, 'works two weekdays');
    const base = payOf({ ...c, occupation: raw.occupation }); assert.equal(payOf(c), base + SENIOR_JOB_PAY, 'old age income plus the allowance');
    // 수당은 급여가 아니다: 한 해 열두 달 모두 급여 총액, 보험료, 세금, 연말정산, 명절 상여, 근로장려금이 없고 손에 쥐는 돈은 예전보다 수당만큼만 많다
    for (let m = 0; m < 12; m++) { const t = Date.UTC(2027, m, 15), a = monthOf(c, t), b = monthOf({ ...c, occupation: raw.occupation }, t);
      for (const k of ['gross', 'ins', 'tax', 'ye', 'hi', 'hb', 'ei']) assert.equal(a[k], b[k], `${raw.uuid.slice(0, 6)} month ${m + 1} ${k} ${a[k]}`);
      assert.equal(a.gross, 0); assert.equal(a.hb, 0); assert.equal(a.np, b.np);
      assert.equal(a.net, b.net + SENIOR_JOB_PAY * 1e4, 'net is the old income plus the allowance, nothing deducted'); }
    /* the allowance does not turn the participant into the household's earner: spouse income is what it was without the job, and the participant's share of household costs does not fall */
    { const t = Date.UTC(2027, 0, 15), o = { ...c, occupation: raw.occupation }; assert.deepEqual(spouseOf(c, undefined, t), spouseOf(o, undefined, t), `${raw.uuid.slice(0, 6)} spouse income`); assert.ok(shareOf(c) >= shareOf(o) - 1e-9 && shareOf(c) <= shareOf(o) + SENIOR_JOB_PAY / (payOf(c) + (spouseOf(c, undefined, t)?.net || 0) / 1e4) + 1e-9, `${raw.uuid.slice(0, 6)} share ${shareOf(c)} ${shareOf(o)}`); }
    /* a possessed participant's shift pays the allowance rate (monthly allowance over monthly hours), not a wage: no minimum wage floor on the old age income, no holiday, night or overtime premium */
    { const { hourly, workPay } = await import('../public/npc/life-pay.js'), { SENIOR_JOB_H } = await import('../public/lib/kr-occupation.js'), rate = Math.round(SENIOR_JOB_PAY * 1e4 / SENIOR_JOB_H / 10) * 10;
      assert.equal(hourly(c), rate); for (const hol of [false, true]) assert.equal(workPay(c, 3, [[21, 24]], hol, 8).won, 3 * rate, 'flat allowance'); assert.ok(2 * 3 * 4.35 * rate <= SENIOR_JOB_PAY * 1e4, 'a month of shifts stays within the allowance'); }
    assert.deepEqual(monthOf(c, Date.UTC(2027, 0, 1)).gross, 0); }
  assert.ok(work / old > .25 && work / old < .45, `share of 65+ working ${work}/${old}`); }
// 100회차: 구운 일과의 외출은 앞 장소에서 걸어서(2.5 km까지) 또는 대중교통으로 닿을 수 있는 길이다 (끼니와 산에서 오는 길, 고정한 이야기 칸은 빼고)
{ const { NEARA, nearLim, nearAct } = await import('../public/npc/life-spawn.js'); assert.ok(nearAct({ age: 70, anchors: {} }, 'errand_shop') && nearAct({ age: 30 }, 'cafe_break') && !nearAct({ age: 70, anchors: { work: {} } }, 'lunch_local') && !nearAct({ age: 40, anchors: {} }, 'errand_shop')); assert.equal(nearLim({ age: 70 }), 1000); assert.equal(nearLim({ age: 40 }), 2000); assert.ok(NEARA.test('cafe_break') && !NEARA.test('lunch_local'));
  const G = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), cs = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens;
  const km = (a, b) => (a && b ? Math.hypot((a.lon - b.lon) * 88.4, (a.lat - b.lat) * 111) : 0), leg = d => (d <= .05 ? 0 : d <= 2.5 ? d * 1.3 / 4.5 : .25 + d / 17), STORY = /^(00817c|042ad2|062822|16f95a|06f517|046fc2)/;
  let short = 0, seen = 0;
  for (const c of cs) for (const T of [G.plans, G.plansRest]) { const p = T[c.uuid], A = { ...c.anchors, home: G.homes?.[c.uuid] || c.anchors.home }; let at = 'home', worked = false;
    for (const r of p) { if (r[2] === 'work_focus') worked = true; if (/^commute/.test(r[2])) { at = worked ? 'home' : null; continue; }
      if (at && r[3] !== at && r[3] !== 'home' && A[at] && A[r[3]] && !/^(lunch_local|hike)$/.test(r[2]) && !STORY.test(c.uuid)) { seen++; let d = km(A[at], A[r[3]]); if (NEARA.test(r[2])) d = Math.min(d, nearLim(c) / 1000 * .9); /* 실행 단계가 당겨 오는 거리 (life-spawn.js nearLeisure) */ if (leg(d) > r[1] - r[0] + 1e-6) short++; }
      at = r[3]; } }
  assert.ok(seen > 300, `outings checked ${seen}`); assert.equal(short, 0, `${short} outings end before the citizen can arrive`);
  // 105회차: 두 외출 사이에 집에 들르는 칸은 집까지 갔다가 다시 나갈 수 있는 길이다 (뒤가 끼니인 칸은 끼니 규칙이 정하므로 뺀다)
  { const OUT = r => r[3] !== 'home' && !/^(commute|work_)/.test(r[2]); let stops = 0, brief = 0;
    for (const c of cs) for (const T of [G.plans, G.plansRest]) { const p = T[c.uuid], A = { ...c.anchors, home: G.homes?.[c.uuid] || c.anchors.home }, to = r => { const d = km(A.home, A[r[3]]); return leg(NEARA.test(r[2]) ? Math.min(d, nearLim(c) / 1000 * .9) : d); };
      for (let k = 1; k < p.length - 1; k++) { const r = p[k], a = p[k - 1], b = p[k + 1]; if (r[2] !== 'home_rest' || !OUT(a) || !OUT(b) || b[2] === 'lunch_local' || STORY.test(c.uuid)) continue; stops++; if (to(a) + to(b) > r[1] - r[0] + 1e-6) brief++; } }
    assert.ok(stops > 25, `home stops checked ${stops}`); assert.equal(brief, 0, `${brief} home stops are shorter than the trip home and out again`); } }
console.log('[PASS] routine-rules: replica bake leaves the game file and the 125 plans as they are');
