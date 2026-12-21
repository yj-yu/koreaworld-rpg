#!/usr/bin/env node
// 이름 있는 시민의 일과 규칙을 큰 표본으로 잰다 (게임 파일은 건드리지 않는다).
//   node scripts/measure-routine-rules.mjs [사본 수, 기본 40]
// scripts/bake-npc-routines.mjs를 BAKE_REPLICAS로 돌려 시민마다 난수 씨앗만 다른 사본을 굽고(125 x 41명),
// 실행 단계 규칙(attachRoutine, planForDay, sleepPeriod)까지 거친 일과에서 나이대별 수면과 일하는 시간을 낸다.
// 125명만 잰 값과 나란히 보여 준다: 사본을 더하면 난수 탓의 흔들림이 줄지만 고정된 이야기 장면은 원본에만 있다. 인물 구성(나이대별 취업자 수 등)의 치우침은 사본으로도 줄지 않는다.
// 조사값: 통계청 2024년 생활시간조사의 나이대별 수면(낮잠 포함, 2025-07-28 발표 보도). 결과는 모형 추정이며 예측이 아니다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { attachRoutine, planForDay } from '../public/npc/work-day.js';
import { mainWake, sleepHours } from './lib/routine-sleep.mjs';

const K = Number(process.argv[2] ?? 40);
if (!Number.isSafeInteger(K) || K < 1) throw Error('Expected a positive integer replica count');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'routine-rules-')), 'routines.json');
let R;
try {
  execFileSync(process.execPath, ['scripts/bake-npc-routines.mjs'], { env: { ...process.env, BAKE_REPLICAS: String(K), BAKE_OUT: out }, stdio: 'ignore' });
  R = JSON.parse(fs.readFileSync(out, 'utf8'));
} finally { fs.rmSync(path.dirname(out), { recursive: true, force: true }); }
const base = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens;

const SURVEY = { '20대': 8 + 26 / 60, '30대': 8 + 6 / 60, '40대': 7 + 52 / 60, '50대': 7 + 40 / 60, '60세 이상': 7 + 58 / 60 };
const group = a => a < 30 ? '20대' : a < 40 ? '30대' : a < 50 ? '40대' : a < 60 ? '50대' : '60세 이상';
// 집 밖 여가: 수다, 카페, 공원, 달리기, 산행, 개 산책 (장보기와 식사는 뺌). 그 가운데 운동: 달리기, 산행, 공원 걷기, 개 산책 (조사의 스포츠와 레포츠에는 걷기와 산책이 들어간다)
const LEISURE = /^(social_chat|cafe_break|park_leisure|exercise_run|hike|dog_walk)$/, SPORT = /^(exercise_run|hike|park_leisure|dog_walk)$/;
const hours = (p, f) => p.reduce((s, r) => s + (f(r) ? r[1] - r[0] : 0), 0);
const DAYS = Array.from({ length: 28 }, (_, i) => new Date(Date.UTC(2027, 0, 4 + i))); // 월요일부터 4주 (공휴일 없음)

function person(c, uuid) {
  // 사본도 원래 시민의 보정된 집과 실제 출퇴근 규칙을 쓴다.
  if (R.homes?.[c.uuid]) R.homes[uuid] = R.homes[c.uuid];
  const n = attachRoutine({ ...c, uuid, anchors: structuredClone(c.anchors) }, R);
  let sleep = 0, work = 0, lei = 0, sport = 0, out = 0, hike = 0, nap = 0, home = 0, outW = 0, wake = 0, wakes = 0;
  for (const d of DAYS) {
    const wd = d.getUTCDay(), p = planForDay(n, wd === 0 || wd === 6, d.toISOString().slice(0, 10), false, +d);
    n.plan = p;
    sleep += sleepHours(n, p); work += hours(p, r => r[2] === 'work_focus');
    lei += hours(p, r => LEISURE.test(r[2])); sport += hours(p, r => SPORT.test(r[2]));
    const t = mainWake(p);
    if (t != null) { wake += t; wakes++; }
    out += p.some(r => r[2] === 'lunch_local' && r[6] === 'lunch_local'); outW += p.some(r => r[2] === 'lunch_local'); hike += p.some(r => r[2] === 'hike'); nap += p.some(r => r[6] === 'nap');
    home += p.every(r => r[3] === 'home');
  }
  // 편도 출근길 (평일 하루, 분): 첫 근무 행 바로 앞의 출퇴근 행
  const wp = planForDay(n, false, '2027-01-06', false, Date.UTC(2027, 0, 6)), wi = wp.findIndex(r => r[2] === 'work_focus');
  const com = wi > 0 && wp[wi - 1][2] === 'commute_transit' ? (wp[wi - 1][1] - wp[wi - 1][0]) * 60 : null;
  const D = DAYS.length;
  return { com, g: group(c.age), lei: lei / D, sport: sport / D, out: out / D, outW: outW / D, hike: hike / D, nap: nap / D, home: home / D, wake, wakes, sleep: sleep / D, week: work / 4, worker: n.planW.some(r => r[2] === 'work_focus') };
}
const stat = a => { const n = a.length, m = a.reduce((x, y) => x + y, 0) / n; return { n, m, se: Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1) / n) }; };
const one = base.map(c => person(c, c.uuid));
const all = base.flatMap(c => [person(c, c.uuid), ...Array.from({ length: K }, (_, k) => person(c, c.uuid + '#' + (k + 1)))]);

console.log(`수면 (밤잠 + 낮잠, 4주 평균 시간). 사본 ${K}명씩, 모두 ${all.length}명`);
console.log('나이대 | 125명 평균 (표준편차/√인원) | 큰 표본 평균 | 조사 | 큰 표본 - 조사');
for (const g of Object.keys(SURVEY)) {
  const a = stat(one.filter(o => o.g === g).map(o => o.sleep)), b = stat(all.filter(o => o.g === g).map(o => o.sleep));
  console.log(`${g} | ${a.m.toFixed(2)} (${a.se.toFixed(2)}, ${a.n}명) | ${b.m.toFixed(2)} | ${SURVEY[g].toFixed(2)} | ${(b.m - SURVEY[g] >= 0 ? '+' : '') + (b.m - SURVEY[g]).toFixed(2)}`);
}
for (const [name, set] of [['125명', one], ['큰 표본', all]]) {
  const w = set.filter(o => o.worker).map(o => o.week), s = stat(w), share = f => (100 * w.filter(f).length / w.length).toFixed(1) + '%';
  console.log(`일하는 사람 (${name}, ${w.length}명): 주 ${s.m.toFixed(1)}시간 (표준편차/√인원 ${s.se.toFixed(1)}), 36시간 미만 ${share(h => h < 36)}, 52시간 초과 ${share(h => h > 52)}, 53시간 이상 ${share(h => h >= 53)}, 모든 사람 하루 평균 ${(set.reduce((x, o) => x + o.week, 0) / set.length / 7).toFixed(2)}시간`);
}
// 그 밖의 양 (큰 표본, 하루 평균). 조사값: 2024년 생활시간조사 여가 5시간 8분 가운데 미디어 2시간 45분, 스포츠와 레포츠 35분 (집 밖 여가는 많아야 2.4시간),
//   국민건강영양조사 2021년 하루 1회 이상 외식률 25.5%, 산림청 2021년 등산 실태조사 매일 등산 2.2%. 낮잠과 종일 집에 있는 날의 공표값은 찾지 못했다.
const avg = (set, k) => set.reduce((x, o) => x + o[k], 0) / set.length, pct = x => (100 * x).toFixed(1) + '%';
for (const [name, set] of [['125명', one], ['큰 표본', all]])
  console.log(`${name}: 집 밖 여가 ${avg(set, 'lei').toFixed(2)}시간 (그 가운데 운동 ${avg(set, 'sport').toFixed(2)}), 외식 일과가 있는 날 ${pct(avg(set, 'out'))} (일터 점심까지 치면 ${pct(avg(set, 'outW'))}), 산에 간 날 ${pct(avg(set, 'hike'))}, 낮잠 잔 날 ${pct(avg(set, 'nap'))}, 종일 집에 있은 날 ${pct(avg(set, 'home'))}`);
function meanWake(set) {
  const days = set.reduce((s, x) => s + x.wakes, 0);
  return days ? (set.reduce((s, x) => s + x.wake, 0) / days).toFixed(2) : '자료 없음';
}
console.log('기상 시각 (큰 표본, 4주 평균): ' + Object.keys(SURVEY).map(g => g + ' ' + meanWake(all.filter(o => o.g === g))).join(', ') + ' (조사: 10세 이상 평균 6시 59분)');
{
  const c = all.map(o => o.com).filter(x => x != null), m = c.reduce((x, y) => x + y, 0) / c.length, sh = f => (c.filter(f).length / c.length * 100).toFixed(1) + '%';
  console.log(`편도 출근길 (큰 표본, ${c.length}명): 평균 ${m.toFixed(1)}분, 30분 미만 ${sh(x => x < 30)}, 1시간 이상 ${sh(x => x >= 60)} (서울 평균 40.7분: 2025 인구주택총조사 표본, 1시간 이상 28.8%: 2015 인구주택총조사 표본)`);
}
