#!/usr/bin/env node
// 랜덤 시민 빙의 스폰 표 (public/data/npc/spawn-pool.json).
// 첫 화면 기본 시작은 생활 시뮬레이션 시민 한 명의 하루 중 한 순간이다. 이상한 곳(건물 안, 차도, 옥상, 빈 들판, 물)에
// 떨어지지 않게, 스폰 자리는 서울 지하철역 출구 앞 보도(subway-stations.json exits, 게임의 역 출구 스폰과 같은 3.2 m 앞)만 쓴다.
// 시민 일과(routines.json)의 7:30~20:00 활동 중 출구에서 MAXD m 안인 곳만 후보가 된다.
// 실제 평일 일과에서 낮 후보가 모두 집에서 쉬는 시간이라면 평일과 쉬는 날에 공통인 20시 외출의 첫 15분을 쓴다.
// 검사한 출구가 떨어져 빠진 시민은 다음으로 가까운 출구를 더 검사하면 들어온다: 그 출구들만 담은 json({ exits })을 만들어
//   node scripts/audit-spawn-spots.cjs <json> --append (표에 없는 출구만 검사해 덧붙인다). 2026-12-21에 24곳을 더해 120명에서 125명.
// 집에서 쉬는 블록과 20세 미만 시민은 뺀다. 결과는 부팅 때 index.html이 받아 고르므로 작게 유지한다.
// 다시 만들기 (시민, 일과, 역 출구, 청크가 바뀌면): node scripts/build-spawn-pool.mjs --no-audit --out=/tmp/spawn-all.json,
// npm run build 후 미리보기 서버(4173)를 띄우고 node scripts/audit-spawn-spots.cjs /tmp/spawn-all.json, 그다음 node scripts/build-spawn-pool.mjs.
// --check 는 차이만 확인한다.
import fs from 'node:fs';
import { suneungPlan } from '../public/npc/suneung-plan.js';
import { attachRoutine } from '../public/npc/work-day.js';
import { nearLeisure, spotAt } from '../public/npc/life-spawn.js';

const MAXD = 1200, H0 = 7.5, H1 = 20;
const R = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const cit = R('public/data/npc/seoul-citizens.json').citizens, rt = R('public/data/npc/routines.json');
const st = R('public/data/subway-stations.json').stations;
const OUT = new URL(process.argv.find(a => a.startsWith('--out='))?.slice(6) || '../public/data/npc/spawn-pool.json', import.meta.url);

// audit/spawn-spots.tsv (scripts/audit-spawn-spots.cjs, 브라우저에서 실제 청크로 검사): 보도 위이거나 6 m 안에 보도가 있고,
// 차도와 건물에 걸리지 않은 출구만 쓴다. 검사 파일이 있으면 검사하지 않은 출구는 쓰지 않는다.
const AUD = new URL('../audit/spawn-spots.tsv', import.meta.url), ok = new Map();
if (fs.existsSync(AUD) && !process.argv.includes('--no-audit')) for (const l of fs.readFileSync(AUD, 'utf8').split('\n')) { const c = l.split('\t'); if (c.length > 6) ok.set(c[0] + ',' + c[1], c[6] === '1'); }
// 철길 옆 출구 빼기: 스폰 자리(출구 앞 3.2 m)에서 4 m 안에 그려지는 지상 선로(public/rail, 상태 0, 2)가 있으면 쓰지 않는다
//   (상암 디지털미디어시티 출구가 수색기지 선로 위에 시민을 떨어뜨렸음).
const rail = [];
const RD = new URL('../public/rail/', import.meta.url);
if (fs.existsSync(RD)) for (const f of fs.readdirSync(RD)) for (const L of Object.values(JSON.parse(fs.readFileSync(new URL(f, RD))).t || {})) for (const [, a] of L) {
  let x = 0, z = 0, s = 0;
  for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; if ((s & 3) === 0 || (s & 3) === 2) rail.push([x / 10, z / 10]); }
}
const onRail = e => { const h = e[2] * Math.PI / 180, x = (e[1] - 126.978) * 88237.38064104556 - Math.sin(h) * 3.2, z = -(e[0] - 37.5665) * 110950 - Math.cos(h) * 3.2; return rail.some(p => Math.abs(p[0] - x) < 4 && Math.abs(p[1] - z) < 4 && Math.hypot(p[0] - x, p[1] - z) < 4); };
const exits = [];
for (const s of st) for (const e of s.exits || []) {
  if (e[4] === 0) continue; // No street stairs for a building link.
  const x = [+e[0].toFixed(6), +e[1].toFixed(6), +e[2].toFixed(1), s.name];
  if ((!ok.size || ok.get(x[0] + ',' + x[1])) && !onRail(x)) exits.push(x);
}
const dist = (a, b, c, d) => Math.hypot((b - d) * 88200, (a - c) * 111000);
const near = (lat, lon) => { let bi = -1, bd = 1e9; exits.forEach((e, i) => { const d = dist(lat, lon, e[0], e[1]); if (d < bd) { bd = d; bi = i; } }); return [bi, Math.round(bd)]; };

// 후보 한 칸에서 평일, 휴일, 수능일의 잠과 낮잠 시간을 뺀다.
// 한 칸이 둘로 나뉘어도 고를 확률은 하나로 유지하도록 긴 쪽을 쓴다.
function awakePart(start, end, sleep) {
  let parts = [[start, end]];
  for (const [lo, hi] of sleep) {
    parts = parts.flatMap(([a, b]) => [[a, Math.min(b, lo)], [Math.max(a, hi), b]]).filter(([a, b]) => b - a >= .25);
  }
  return parts.sort(([a, b], [x, y]) => (y - x) - (b - a))[0];
}
const used = new Map(), c = [];
for (const n of cit) {
  const plan = rt.plans?.[n.uuid];
  if (!plan || n.age < 20) continue;
  const live = attachRoutine(structuredClone(n), rt);
  const sleep = [live.planW, live.planR, suneungPlan(live.planW)].flatMap(p =>
    p?.filter(r => r[2] === 'home_rest' && (r[6] === 'sleep' || r[6] === 'nap')) || []);
  const an = { ...n.anchors, home: { ...n.anchors.home, ...(rt.homes?.[n.uuid] || {}) }, hike: rt.hikes?.[n.uuid] }, bl = [];
  for (const [a, b, act, k, , , why] of plan) {
    // 집밥도 집에서 보내는 시간이라 역 출구로 옮길 수 없다.
    if (why === 'meal_home') continue;
    const evening = a === H1 && b >= H1 + .25 && act !== 'home_rest';
    let p = an[k];
    if (evening) {
      // 교대 근무를 반영하면 구운 평일의 낮 출근이 전부 낮잠이나 집에서 쉬는 시간이 되기도 한다.
      if (bl.some(([s, e]) => live.planW.some(r => r[2] !== 'home_rest' && r[0] < e && r[1] > s))) continue;
      const covers = r => r[0] <= H1 && r[1] >= H1 + .25 && r[2] === act && r[3] === k;
      if (!live.planW.some(covers) || !live.planR?.some(covers)) continue;
      // 처음 깃들 때처럼 단골 자리가 너무 멀면 집에서 가까운 여가 자리를 기준으로 출구를 고른다.
      p = spotAt(live, H1, nearLeisure);
    }
    if (act === 'home_rest' || !p) continue;
    const part = awakePart(Math.max(a, H0), Math.min(b, evening ? H1 + .25 : H1), sleep);
    if (!part) continue;
    const s = Math.ceil(part[0] * 100) / 100, e = Math.floor(part[1] * 100) / 100;
    if (e - s < .25) continue;
    const [i, d] = near(p.lat, p.lon);
    if (i < 0 || d > MAXD) continue;
    if (evening) bl.length = 0;
    bl.push([s, e, i, d]);
  }
  for (const row of bl) {
    const i = row[2];
    if (!used.has(i)) used.set(i, used.size);
    row[2] = used.get(i);
  }
  if (bl.length) c.push([n.uuid, bl]);
}
const ex = [...used.keys()].sort((a, b) => used.get(a) - used.get(b)).map(i => exits[i]);
const out = { v: 1, note: '랜덤 시민 빙의 스폰: 역 출구 앞 보도 [lat, lon, 출구 방향 deg, 역], 시민 [uuid, [[시작 h, 끝 h, 출구, 거리 m]]]. scripts/build-spawn-pool.mjs', maxD: MAXD, exits: ex, c };
const txt = JSON.stringify(out) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.error('spawn-pool.json is stale: run node scripts/build-spawn-pool.mjs'); process.exit(1); }
  console.log('spawn-pool.json up to date');
} else {
  fs.writeFileSync(OUT, txt);
  console.log(`spawn pool: ${c.length} citizens, ${c.reduce((a, x) => a + x[1].length, 0)} blocks, ${ex.length} exits, ${(txt.length / 1024).toFixed(1)} KB`);
}
