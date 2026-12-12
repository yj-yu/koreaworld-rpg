#!/usr/bin/env node
// 시민 125명의 하루 일과를 오프라인에서 구워 public/data/npc/routines.json에 쓴다 (uuid -> 계획 행).
// 런타임(public/npc/npc.js)은 이 파일을 시민 데이터와 함께 받아 각 시민의 plan으로 붙인다.
//
// 참고한 방법
// - Generative Agents (Park et al., UIST 2023): 페르소나에서 하루 계획을 먼저 세우고, 그 계획을 시간 블록으로 쪼개 행동한다.
//   원 논문은 계획을 LLM으로 매번 만들지만, 여기서는 런타임 비용을 0으로 두려고 계획 단계를 빌드 때 한 번만 수행한다.
// - 욕구 기반 Utility AI: 에너지, 허기, 사교, 재미 욕구가 시간에 따라 줄고, 빈 시간마다 각 행동의 효용
//   (욕구 결핍 x 행동 효과 + 페르소나 가산 + 관성)을 계산해 가장 높은 행동을 고른다. 일, 잠, 출퇴근 같은 의무는 고정 블록이다.
// 결과 행 형식은 templates.json sc 행과 같다: [시작시각, 끝시각, 활동, 앵커, 속도, 실내(0/1), 이유]
// 결정적: 같은 입력이면 같은 결과 (uuid 해시 시드).
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8'));
const OUT = 'public/data/npc/routines.json';
const STEP = 0.25;

function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; }
function rng(seed) {
  let a = seed || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const text = n => ['persona', 'sports_persona', 'arts_persona', 'culinary_persona', 'hobbies_and_interests', 'travel_persona', 'family_persona'].map(k => n[k] || '').join(' ');

// 행동 정의: 앵커, 속도, 실내, 욕구 효과(15분당), 가능한 시간대, 최소,최대 지속(시간), 하루 최대 횟수
const ACT = {
  home_rest:   { an: 'home',    sp: 1.0,  in: 1, g: { e: .07, h: 0, s: 0, f: .01 }, win: [[0, 24]], min: .5, max: 24, n: 9 },
  lunch_local: { an: 'work',    sp: 1.05, in: 0, g: { e: .01, h: .5, s: .04, f: .02 }, win: [[11.25, 14], [17.5, 20]], min: .75, max: 1.25, n: 2 },
  park_leisure:{ an: 'leisure', sp: 1.0,  in: 0, g: { e: -.005, h: 0, s: .01, f: .1 }, win: [[6, 21.5]], min: .5, max: 2, n: 2 },
  social_chat: { an: 'leisure', sp: 1.0,  in: 0, g: { e: 0, h: 0, s: .16, f: .04 }, win: [[9, 22]], min: .5, max: 1.5, n: 2 },
  errand_shop: { an: 'home',    sp: 1.0,  in: 0, g: { e: -.005, h: 0, s: .02, f: .03 }, win: [[10, 20.5]], min: .5, max: 1.5, n: 1 },
  cafe_break:  { an: 'shelter', sp: 1.0,  in: 0, g: { e: .02, h: .05, s: .05, f: .06 }, win: [[9.5, 21.5]], min: .5, max: 1.5, n: 1 },
  dog_walk:    { an: 'home',    sp: .9,   in: 0, g: { e: -.005, h: 0, s: .04, f: .08 }, win: [[6.5, 9], [17.5, 21.5]], min: .5, max: 1, n: 2 },
  exercise_run:{ an: 'leisure', sp: 2.0,  in: 0, g: { e: -.03, h: -.01, s: .01, f: .12 }, win: [[5.5, 8.5], [18.5, 22]], min: .5, max: 1, n: 1 },
  hike:        { an: 'leisure', sp: 1.1,  in: 0, g: { e: -.03, h: -.01, s: .03, f: .13 }, win: [[6, 12]], min: 1.5, max: 3, n: 1 },
};
const DECAY = { e: -.018, h: -.04, s: -.022, f: -.02 };

const re = (s) => new RegExp(s);
const P = {
  dog: re('반려견|강아지|시바견|애견|푸들|댕댕'), run: re('러닝|달리기|조깅|헬스|웨이트|수영|필라테스|요가|자전거|따릉이|마라톤|배드민턴'),
  hike: re('등산|북한산|관악산|도봉산|수락산|아차산|인왕산|둘레길|산행'), cafe: re('카페|커피|디저트|베이커리|빵집'),
  walk: re('산책|한강|하천|공원|천변|석촌호수|걷기'), cook: re('요리|시장|장보기|반찬|살림|집밥'), social: re('모임|동창|친구|수다|이웃|노인정|경로당|복지관'),
};
const jobless = o => /무직|구직|은퇴|주부/.test(o);
const shiftJob = o => /음식|서비스|바텐더|경비|청소|운전|판매원|조리|간병|배달/.test(o);

function workHours(n, r) {
  const o = n.occupation || '';
  if (jobless(o) || n.age >= 70) return null;
  if (/바텐더/.test(o)) return [18, 23.75];
  if (shiftJob(o)) { const s = 9 + Math.floor(r() * 4) * .5; return [s, s + 8.5 + r() * .5]; }
  const s = 8.5 + Math.floor(r() * 3) * .5; return [s, s + 9];
}

// rest=true: 쉬는 날(토, 일, 공휴일, 대체공휴일) 계획. 교대 근무(음식, 서비스, 판매, 운전 등)는 쉬는 날에도 같은 시각에 일하고,
// 나머지는 출퇴근, 일 블록이 없고 늦게 일어나며 나들이, 모임, 산행 효용이 조금 오른다 (추정, 생활시간조사의 주말 여가 증가 경향을 단순화).
// 평일 계획의 난수 순서는 그대로라 평일 결과는 바뀌지 않는다.
function bake(n, rest = false) {
  const r = rng(hash(n.uuid + (rest ? ':rest' : ':routine'))), t = text(n), age = n.age ?? 40, senior = age >= 65;
  const wake = (senior ? 5.5 + r() * 1 : age < 30 ? 7 + r() * 1.5 : 6.25 + r() * 1.25) + (rest && !senior ? .5 + r() : 0);
  const bed = senior ? 21.5 + r() * 1 : age < 30 ? 23.5 + r() * .5 : 22.5 + r() * 1.25;
  let wk = workHours(n, r), com = .5 + r() * .5;
  if (rest) {
    const rw = rng(hash(n.uuid + ':routine')); rw(); rw();
    const o = n.occupation || '', w0 = workHours(n, rw);
    wk = w0 && (shiftJob(o) || /바텐더/.test(o)) ? w0 : null; com = .5 + rw() * .5;
  }
  const like = { dog: P.dog.test(t), run: P.run.test(t), hike: P.hike.test(t), cafe: P.cafe.test(t), walk: P.walk.test(t), cook: P.cook.test(t), social: P.social.test(t) || senior };
  const fixed = h => {
    if (h < wake || h >= bed) return ['home_rest', 'sleep'];
    if (wk) {
      const [a, b] = wk;
      if (h >= a - com && h < a) return ['commute_transit', 'commute'];
      if (h >= b && h < b + com) return ['commute_transit', 'commute'];
      if (h >= a && h < b) return h >= 12 && h < 13 && a < 12 && b > 13.5 ? ['lunch_local', 'work_lunch'] : ['work_focus', 'work'];
    }
    return null;
  };
  const need = { e: .9, h: .6, s: .5, f: .5 }, used = {}, slots = [];
  let cur = null, curT = 0;
  for (let h = 0; h < 24; h += STEP) {
    const fx = fixed(h);
    let act, why;
    if (fx) [act, why] = fx;
    else {
      let best = -1e9;
      for (const [k, A] of Object.entries(ACT)) {
        if (!A.win.some(([a, b]) => h >= a && h + A.min <= b + .01)) continue;
        if (k === 'dog_walk' && !like.dog) continue;
        if (k === 'hike' && !like.hike) continue;
        if (k === 'exercise_run' && !like.run) continue;
        if (k === 'lunch_local' && k !== cur && need.h > .55) continue;
        const cont = k === cur;
        if (!cont && (used[k] || 0) >= A.n) continue;
        if (cont && curT >= A.max) continue;
        let u = 0;
        for (const d of 'ehsf') u += Math.max(0, A.g[d]) * (1 - need[d]) * 6;
        u += { dog_walk: .5, exercise_run: .35, hike: .6, cafe_break: like.cafe ? .3 : 0, park_leisure: like.walk ? .25 : 0,
          errand_shop: like.cook ? .25 : .05, social_chat: like.social ? .2 : 0, home_rest: h >= bed - 1.5 ? .4 : 0 }[k] || 0;
        if (rest) u += { park_leisure: .2, social_chat: .2, hike: .3, cafe_break: .1, errand_shop: .1 }[k] || 0;
        if (cont) u += curT < A.min ? 2 : .25;
        u += (r() - .5) * .16;
        if (u > best) { best = u; act = k; }
      }
      act ||= 'home_rest'; why = 'free';
    }
    if (act !== cur) { used[act] = (used[act] || 0) + 1; cur = act; curT = 0; }
    curT += STEP;
    const g = ACT[act]?.g || (act === 'work_focus' ? { e: -.012, h: 0, s: .02, f: 0 } : { e: 0, h: 0, s: .01, f: 0 });
    for (const d of 'ehsf') need[d] = Math.min(1, Math.max(0, need[d] + DECAY[d] + g[d] + (d === 'e' && h < wake ? .05 : 0)));
    if (act === 'home_rest' && ((h >= 7 && h < 8.5) || (h >= 18.5 && h < 20))) need.h = Math.min(1, need.h + .3); // 집밥
    slots.push([h, act, why]);
  }
  // 같은 행동의 연속 칸을 블록으로 합친다.
  const rows = [];
  for (const [h, act, why] of slots) {
    const last = rows.at(-1);
    if (last && last[2] === act) { last[1] = h + STEP; continue; }
    const A = ACT[act] || (act === 'work_focus' ? { an: 'work', sp: 1.2, in: 1 } : { an: 'shelter', sp: 1.3, in: 0 });
    rows.push([h, h + STEP, act, rest && !wk && A.an === 'work' ? 'leisure' : A.an, A.sp, A.in, why === 'free' ? act : why]); // 쉬는 날 점심은 일터 근처가 아니라 나들이 곳
  }
  return rows.map(x => [+x[0].toFixed(2), +x[1].toFixed(2), ...x.slice(2)]);
}

// 시민 사이 관계: 같은 동네, 비슷한 나이, 같은 취미, 가까운 일터와 집으로 점수를 매겨 시민마다 최대 3명.
// 종류 c 동료(둘 다 일하고 일터가 600m 안), f 친구(취미나 나이가 맞음), n 이웃(집이 500m 안). 런타임은 같은 활동 시간에 함께 걷는다.
const KX = 111320 * Math.cos(37.5665 * Math.PI / 180), KZ = 110950;
const dist = (a, b) => (a && b ? Math.hypot((a.lon - b.lon) * KX, (a.lat - b.lat) * KZ) : Infinity);
const likes = c => { const t = text(c); return Object.keys(P).filter(k => P[k].test(t)); };
function relations(cs) {
  const L = new Map(cs.map(c => [c.uuid, likes(c)])), W = new Map(cs.map(c => [c.uuid, !!workHours(c, rng(hash(c.uuid + ':routine')))]));
  const out = {};
  for (const a of cs) {
    const sc = [];
    for (const b of cs) {
      if (a === b) continue;
      const ad = Math.abs((a.age ?? 40) - (b.age ?? 40)), hd = dist(a.anchors.home, b.anchors.home);
      const cw = W.get(a.uuid) && W.get(b.uuid) && dist(a.anchors.work, b.anchors.work) < 600;
      const sh = L.get(a.uuid).filter(k => L.get(b.uuid).includes(k)).length;
      let v = (a.districtShort === b.districtShort ? .3 : 0) + (ad <= 6 ? .25 : ad <= 12 ? .1 : 0) + sh * .2 + (cw ? .4 : 0) + (hd < 500 ? .2 : 0);
      if (v >= .45) sc.push([b.uuid, cw ? 'c' : sh || ad <= 6 ? 'f' : 'n', +v.toFixed(2)]);
    }
    out[a.uuid] = sc.sort((x, y) => y[2] - x[2] || (x[0] < y[0] ? -1 : 1)).slice(0, 3);
  }
  return out;
}
const rel = relations(data.citizens);

let stats = {};
const plans = {}, plansRest = {}, statsR = {};
for (const c of data.citizens) {
  const plan = plans[c.uuid] = bake(c);
  for (const row of plan) stats[row[2]] = (stats[row[2]] || 0) + (row[1] - row[0]);
  for (const row of plansRest[c.uuid] = bake(c, true)) statsR[row[2]] = (statsR[row[2]] || 0) + (row[1] - row[0]);
}
fs.writeFileSync(OUT, JSON.stringify({
  schemaVersion: 'seoulsim.routines.v1',
  method: 'offline plan (Generative Agents style) + needs-based utility selection (energy, hunger, social, fun); rows [start, end, activity, anchor, speed, indoor, reason]',
  generator: 'scripts/bake-npc-routines.mjs',
  plans,
  // 쉬는 날(토, 일, 공휴일) 계획: 런타임이 lib/kr-holidays.js 달력으로 고른다
  plansRest,
  rel,
  // 실제 주거 건물에 배정한 집 (scripts/bake-npc-homes.mjs, 추정 배정): 런타임에 anchors.home을 바꾼다
  homes: fs.existsSync('data/places/npc-homes.json') ? Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('data/places/npc-homes.json', 'utf8')).homes).map(([u, h]) => [u, { lat: h.lat, lon: h.lon, label: h.label }])) : undefined,
}) + '\n');
console.log('relations:', Object.values(rel).flat().reduce((m, r) => (m[r[1]] = (m[r[1]] || 0) + 1, m), {}), 'citizens with none:', Object.values(rel).filter(r => !r.length).length);
console.log('baked plans for', data.citizens.length, 'citizens ->', OUT, '; total hours by activity:');
for (const [k, v] of Object.entries(stats).sort((a, b) => b[1] - a[1])) console.log(' ', k, v.toFixed(1));
console.log('rest-day plans, total hours by activity:');
for (const [k, v] of Object.entries(statsR).sort((a, b) => b[1] - a[1])) console.log(' ', k, v.toFixed(1));
