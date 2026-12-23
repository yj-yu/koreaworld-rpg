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
import { nearAct, nearLim } from '../public/npc/life-spawn.js'; // 가까운 여가를 당겨 오는 거리 한계 (실행 단계와 같은 값)
import { resolve } from 'node:path';
import { NOJOB, SENIOR_JOB } from '../public/lib/kr-occupation.js';

const data = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8'));
// 재는 용도 (scripts/measure-routine-rules.mjs): BAKE_REPLICAS=K면 시민마다 uuid만 다른 사본 K명을 더 굽는다 (나이, 직업, 성향, 집은 같고 난수 씨앗만 다름).
//   125명으로는 나이대 평균의 표준오차가 커서 규칙의 값을 가릴 수 없기 때문이다. 이야기 고정(PIN)은 사본에 걸리지 않는다.
//   이때는 반드시 BAKE_OUT으로 다른 파일에 쓴다. 게임이 읽는 파일은 두 값이 없을 때만 쓰며 결과는 전과 같다.
const REPLICAS = Number(process.env.BAKE_REPLICAS ?? 0);
if (!Number.isSafeInteger(REPLICAS) || REPLICAS < 0) throw Error('Expected a nonnegative integer BAKE_REPLICAS');
const GAME = 'public/data/npc/routines.json', OUT = process.env.BAKE_OUT || GAME;
if (REPLICAS) {
  const a = fs.statSync(GAME, { throwIfNoEntry: false }), b = fs.statSync(OUT, { throwIfNoEntry: false });
  if (resolve(OUT) === resolve(GAME) || (a && b && a.dev === b.dev && a.ino === b.ino))
    throw Error('BAKE_REPLICAS needs BAKE_OUT separate from the game file');
}
const CITIZENS0 = REPLICAS ? data.citizens.flatMap(c => [c, ...Array.from({ length: REPLICAS }, (_, k) => ({ ...c, uuid: c.uuid + '#' + (k + 1), src: c.uuid }))]) : data.citizens;
const STEP = 0.25;

function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; }
function rng(seed) {
  let a = seed || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const text = n => ['persona', 'sports_persona', 'arts_persona', 'culinary_persona', 'hobbies_and_interests', 'travel_persona', 'family_persona'].map(k => n[k] || '').join(' ');

// 행동 정의: 앵커, 속도, 실내, 욕구 효과(15분당), 가능한 시간대, 최소,최대 지속(시간), 하루 최대 횟수
const ACT = {
  home_rest:   { an: 'home',    sp: 1.0,  in: 1, g: { e: .07, h: 0, s: .02, f: .03 }, win: [[0, 24]], min: .5, max: 24, n: 9 },
  lunch_local: { an: 'work',    sp: 1.05, in: 0, g: { e: .01, h: .5, s: .04, f: .02 }, win: [[11.25, 14], [17.5, 20]], min: .75, max: 1.25, n: 2 },
  park_leisure:{ an: 'leisure', sp: 1.0,  in: 0, g: { e: -.005, h: 0, s: .01, f: .1 }, win: [[6, 21.5]], min: .5, max: 2, n: 2 },
  social_chat: { an: 'leisure', sp: 1.0,  in: 0, g: { e: 0, h: 0, s: .16, f: .04 }, win: [[9, 22]], min: .5, max: 1.5, n: 1 },
  errand_shop: { an: 'home',    sp: 1.0,  in: 0, g: { e: -.005, h: 0, s: .02, f: .03 }, win: [[10, 20.5]], min: .5, max: 1.5, n: 1 },
  cafe_break:  { an: 'shelter', sp: 1.0,  in: 0, g: { e: .02, h: .05, s: .05, f: .06 }, win: [[9.5, 21.5]], min: .5, max: 1.5, n: 1 },
  dog_walk:    { an: 'home',    sp: .9,   in: 0, g: { e: -.005, h: 0, s: .04, f: .08 }, win: [[6.5, 9], [17.5, 21.5]], min: .5, max: 1, n: 2 },
  exercise_run:{ an: 'leisure', sp: 2.0,  in: 0, g: { e: -.03, h: -.01, s: .01, f: .12 }, win: [[5.5, 8.5], [18.5, 22]], min: .5, max: 1, n: 1 },
  hike:        { an: 'leisure', sp: 1.1,  in: 0, g: { e: -.03, h: -.01, s: .03, f: .13 }, win: [[7.5, 12]], min: 1.5, max: 3, n: 1 }, // 산행은 7시 30분부터: 일과는 한 해 내내 같은 표라 겨울 해 뜨는 시각(서울 12월 말 7시 45분쯤, 여명 7시 15분쯤)에 맞춘다 (단순화. 전에는 6시부터라 25건 가운데 9건이 어두울 때 산에 있었다)
};
// 사교 욕구가 줄어드는 속도는 .022였고 수다는 하루 두 번까지였다. 그 값에서는 평일에 98%가 수다와 카페로 2.35시간을 썼다.
//   생활시간조사 2024의 여가에서 미디어와 스포츠를 뺀 나머지(교제, 문화, 그 밖 전부)가 1시간 48분이라, 수다를 하루 한 번으로 하고
//   속도를 .018로 낮췄다 (평일 69%가 1.2시간, 쉬는 날 2.5시간. 교제 행위자 비율 공표값을 찾지 못한 추정).
const DECAY = { e: -.018, h: -.04, s: -.018, f: -.02 };
// 집에 머무는 쪽의 기본 효용. 전에는 집이 재미 .01, 사교 0이라 두 욕구를 밖에서만 채웠고, 빈 시간의 집 효용이 0이라 취향 가산만으로도 나갔다.
//   그 결과 집 밖 여가(공원, 산행, 운동, 수다, 카페)가 평일 5.1시간, 쉬는 날 6.6시간이었다. 통계청 2024년 생활시간조사(2025-07-28 발표,
//   10세 이상 하루 평균)는 여가 5시간 8분 가운데 미디어가 2시간 45분, 스포츠와 레포츠가 35분이라 집 밖 여가는 많아야 2.4시간이다.
//   집의 재미 .03과 사교 .02(TV와 영상, 가족, 전화), HOME_BASE, REST_BONUS는 그 방향으로 고른 추정값이다 (조사에 나이와 요일을 맞춘 표가 없다).
//   HOME_BASE를 더 올리면(.1 이상) 평일 2.3시간까지 줄지만 낮에 한 번도 나가지 않는 사람이 늘어 역 출구 등장 후보가 120명 아래로 줄어든다. 그래서 .05에 두었다. 장보기는 여가가 아니라 가사라서
//   ERRAND_BASE로 전과 비슷하게 유지한다.
// 끼니. 전에는 먹는 행동이 밖에서 먹기(lunch_local)뿐이라 평일에 모두가 점심을, 88%가 저녁을 밖에서 먹었다 (일하지 않는 63명도 날마다 점심 외식).
//   질병관리청 국민건강통계의 하루 1회 이상 외식률은 2021년 25.5%(남 31.4%, 여 19.4%, 만 1세 이상)다. 일터 점심은 그대로 두고,
//   일터 점심이 아닌 끼니(일하지 않는 사람의 점심, 모두의 저녁)를 밖에서 먹을지는 사람과 끼니마다 MEAL_OUT 확률로 정한다 (그 통계를 빌려 쓴 추정,
//   끼니별 외식 비율 공표값은 찾지 못했다). 집에서 먹는 끼니는 HOME_MEAL 시간대에 집에 있으면 허기가 차고, 배고프면 그 시간에 집에 있으려 한다.
const YOUNG_WAKE = .5;
const MEAL_OUT = .25, HOME_MEAL = [[7, 8.5], [12, 13], [18.5, 20]];
// 65세 이상이 하루 일과에 모임(수다)을 넣는 비율. 전에는 일하지 않는 65세 이상 전원이 평일에도 쉬는 날에도 수다를 했다 (욕구 계산이
//   결정적이라 빈 시간이 있으면 누구나 고른다). 보건복지부 2023년 노인실태조사의 친목 단체 참여율 54.2%(경로당 이용 26.5%)를
//   '보통 날에 모임이 있는 사람의 비율'로 빌렸다 (추정: 하루 단위 교제 행위자 비율의 공표값을 찾지 못함). 이야기 장면용 고정 칸은 그대로.
const SENIOR_CLUB = .542;
const PREP = .5, HOME_BASE = .05, ERRAND_BASE = .1, REST_BONUS = .5;

// 고정 칸: 이야기 장면이 기대는 시민의 빈 시간 칸. 효용 값이나 난수가 바뀌어도 이 칸은 남는다 (일, 잠, 출퇴근 같은 의무 칸은 덮지 않는다).
//   [평일 칸, 쉬는 날 칸], 칸은 [시작, 끝, 활동]. 전에는 효용 값의 우연으로 맞아떨어져 있었고, 값을 조금만 바꿔도 장면이 사라졌다.
const PIN = {
  '00817c31cfd0442fa8067f1206498203': [[[6.75, 8.75, 'park_leisure']], [[7.5, 9, 'park_leisure']]], // 올림픽공원 아침 노래 (tests/step-song.mjs)
  '042ad273b6ee446287ad8ecc7cf8c267': [[[19.5, 21, 'social_chat']], []], // 저녁 만남 약속 (tests/citizen-drawer.mjs)
  '06282231204446a08e7f8ac47bdb9ebd': [[[14.75, 16.25, 'social_chat']], []], // 15시 동대문디자인플라자에서 친구를 기다림 (tests/citizen-drawer.mjs)
  '16f95abbf0824b1eb2e822d4ed3bb151': [[[19.5, 21, 'social_chat']], []], // 그 친구가 퇴근 뒤 만나러 옴 (tests/citizen-drawer.mjs)
  '06f517b7e8054ebabd627a83f8dbd045': [[[17.25, 18.5, 'cafe_break']], []], // 화면 검수가 이 시민의 역 출구 등장 칸을 쓴다 (design-principle/indoor-entry.mjs)
  '046fc221ea2f4f38b0e00bd3d5b97d58': [[[18.25, 18.75, 'cafe_break']], []], // 퇴근 뒤 카페 30분과 18시 45분 집 저녁 (tests/npc-spawn-identity.mjs). 닿을 수 있는 외출 규칙이 이 칸을 늘이지 않게 고정
};

const re = (s) => new RegExp(s);
const P = {
  dog: re('반려견|강아지|시바견|애견|푸들|댕댕'), run: re('러닝|달리기|조깅|헬스|웨이트|수영|필라테스|요가|자전거|따릉이|마라톤|배드민턴'),
  hike: re('등산|북한산|관악산|도봉산|수락산|아차산|인왕산|둘레길|산행'), cafe: re('카페|커피|디저트|베이커리|빵집'),
  walk: re('산책|한강|하천|공원|천변|석촌호수|걷기'), cook: re('요리|시장|장보기|반찬|살림|집밥'), social: re('모임|동창|친구|수다|이웃|노인정|경로당|복지관'),
};
const shiftJob = o => /음식|서비스|바텐더|경비|청소|운전|판매원|조리|간병|배달/.test(o);

// 단시간 근로자의 몫과 하루 일터에 있는 시간. 전에는 일하는 68명 가운데 64명이 하루 8시간(주 40시간)이고 주 36시간 미만은 1명(1.5%)이었다.
// 통계청 경제활동인구조사에서 주 36시간 미만 취업자는 2023년 23.9%, 2024년 30.8%(881만 명, 세계일보 2025-02-03, 뉴시스 2025-01-15 보도)다.
// 두 해 사이 값으로 잡았다. 누가 단시간으로 일하는지(나이, 직업)와 그들의 시간 분포는 넣지 않은 추정이다.
const PART_TIME = .25, PT_H = 5;
// 긴 근무 (72회차). 큰 표본(scripts/measure-routine-rules.mjs, 일하는 2,788명)으로 재니 주 52시간을 넘는 사람이 0%였다 (가장 긴 사람 48시간).
// 통계청 경제활동인구조사의 주 53시간 이상 취업자 비율은 9.6%다 (58회차에 보도에서 옮긴 값, 연도는 다시 확인하지 못함).
// 그 몫의 사람은 하루 LONG_H만큼 더 일터에 있다 (퇴근은 LONG_END를 넘기지 않음). 누가 길게 일하는지(자영업, 운수, 음식)와 시간 분포는 넣지 않은 추정이다.
// 73회차: 저녁 8시 넘어까지 일하는 사람은 일터에서 저녁을 먹는다 (WORK_DINNER, 18시 30분부터 30분, 추정). 전에는 점심 뒤 퇴근까지 끼니 행이 없었다
//   (하루 표에 13시부터 21시까지 일만 있음). 저녁 30분만큼 일하는 시간이 줄어 LONG_H를 3에서 3.5로 늘렸다 (주 52시간 초과 몫을 지키려고).
// 늦게 출근한 긴 근무자가 주 52시간과 53시간 사이에 몰리지 않게 한다.
// 22시 30분은 기본 표의 추정 상한이다. work-day.js에서 날짜별 교대를 다시 적용한다.
const LONG_TIME = .096, LONG_H = 3.5, LONG_END = 22.5, WORK_DINNER = [18.5, 19];
// 편도 출퇴근 시간 (81회차). 전에는 30분에서 1시간 사이 고른 값이라 15분 칸에서는 30분 아니면 45분뿐이었다 (큰 표본 평균 37분, 1시간 이상 0%, 30분 미만 0%).
// 서울 평균 40.7분(2025 인구주택총조사 표본, public/npc/commute-time.js와 같은 값)과 1시간 이상 28.8%(2015 인구주택총조사 표본, 서울 통근 통학)에 맞춘 15분 칸 분포다.
// 두 수치 밖의 칸별 몫은 추정이다. 난수는 전과 같이 한 번만 뽑는다.
const COMMUTE = [[.30, .25], [.44, .5], [.71, .75], [.88, 1], [.96, 1.25], [1, 1.5]]; // [누적 몫, 시간]
const commuteH = u => COMMUTE.find(([p]) => u < p)?.[1] ?? 1.5;
// PIN과 같은 까닭의 예외: 장면 시험이 이 시민의 퇴근길 뒤 저녁 시각에 기댄다 (tests/npc-spawn-identity.mjs, 18시 45분 집 저녁). 전과 같은 45분.
const COMMUTE_PIN = { '046fc221ea2f4f38b0e00bd3d5b97d58': .75 };
// 82회차: 출퇴근 시간을 집과 일터 사이 거리로 정한다. 81회차의 표는 분포만 맞추고 누가 오래 걸리는지는 무작위였다 (거리와의 상관 0.06).
// 문 앞에서 문 앞까지: 걷고 기다리는 COMMUTE_BASE 15분 + 직선거리를 COMMUTE_KMH 17 km/h로 (둘 다 추정). 15분 칸으로 반올림, 15분에서 90분 사이.
// 일하는 68명의 집과 일터 좌표로 이 식을 쓰면 평균 40.1분, 1시간 이상 29%, 30분 미만 32%가 나온다 (서울 평균 40.7분, 1시간 이상 28.8%):
// 분포를 따로 맞추지 않아도 인물 자료의 거리에서 통계가 나온다. 좌표가 없는 사람만 위의 표를 쓴다. 난수는 전과 같이 한 번 뽑는다.
const COMMUTE_BASE = .25, COMMUTE_KMH = 17;
function commuteKm(n) {
  const h = HOMES[n.src || n.uuid] || n.anchors?.home, w = n.anchors?.work;
  if (!h || !w) return null;
  const km = Math.hypot((h.lat - w.lat) * 111, (h.lon - w.lon) * 88.4);
  return Math.min(1.5, Math.max(.25, Math.round((COMMUTE_BASE + km / COMMUTE_KMH) / STEP) * STEP));
}
// 어르신 일자리: 이름 있는 65세 이상 41명 중 일하는 사람은 8명(19.5%)인데 2024년 서울시 노인실태조사(보도 수치)는 44.1%다.
//   인물 자료의 직업 칸이 "무직"인 65세 이상 가운데 SENIOR_SHARE 를 해시로 골라 어르신 일자리(공익활동) 참여자로 굽는다.
//   하루 SENIOR_H 시간, 주 2일(요일은 실행 단계 work-day.js offDay). 몫은 추정: 조사 값을 기사 한 편으로만 확인해 차이의 절반쯤만 메운다 (무직인 65 ~ 84세 24명 중 6명, 65세 이상 취업 34%).
//   서울의 어르신 일자리는 2025년 95,201개, 그 가운데 공익활동 69,200개(서울시 보도자료 2025-02-05). 고른 사람의 직업은 routines.json jobs 로 싣는다.
const SENIOR_SHARE = .22, SENIOR_H = 3, SENIOR_MAX_AGE = 84; // 85세부터는 주지 않는다 (추정)
const jobs = {};
const seniorJob = n => (n.age ?? 0) >= 65 && n.age <= SENIOR_MAX_AGE && /^\s*무직\s*$/.test(n.occupation || '') && hash(n.uuid + ':silverjob') / 4294967296 < SENIOR_SHARE;
const CITIZENS = CITIZENS0.map(n => { if (!seniorJob(n)) return n; jobs[n.uuid] = SENIOR_JOB; return { ...n, occupation: SENIOR_JOB }; });
function workHours(n, r) {
  const o = n.occupation || '';
  if (o === SENIOR_JOB) { const s = 9 + Math.floor(r() * 3) * .5; return [s, s + SENIOR_H]; }
  // 전에는 70세 이상이면 직업이 있어도 일하지 않게 했다 (6명). 그래서 55 ~ 79세 취업 비율이 31%였는데 통계청 경제활동인구조사
  //   고령층 부가조사(2024년 5월)의 55 ~ 79세 고용률은 59.0%다. 직업이 적힌 사람은 나이와 상관없이 일한다.
  if (NOJOB.test(o)) return null;
  if (/바텐더/.test(o)) return [18, 23.75];
  // 단시간 근로: 사람마다 해시로 정한다(난수 순서는 그대로). 일터에 있는 시간이 PT_H로 줄어 주 20 ~ 25시간이 된다.
  const u = hash(n.uuid + ':parttime') / 4294967296, pt = u < PART_TIME, long = u >= 1 - LONG_TIME ? LONG_H : 0; // 같은 해시의 양 끝: 단시간과 긴 근무는 겹치지 않는다
  if (shiftJob(o)) { const s = 9 + Math.floor(r() * 4) * .5, e = s + 8.5 + r() * .5; return [s, pt ? s + PT_H : Math.min(LONG_END, e + long)]; }
  const s = 8.5 + Math.floor(r() * 3) * .5; return [s, pt ? s + PT_H : Math.min(LONG_END, s + 9 + long)];
}

// rest=true: 쉬는 날(토, 일, 공휴일, 대체공휴일) 계획. 교대 근무(음식, 서비스, 판매, 운전 등)는 쉬는 날에도 같은 시각에 일하고,
// 나머지는 출퇴근, 일 블록이 없고 늦게 일어나며 나들이, 모임, 산행 효용이 조금 오른다 (추정, 생활시간조사의 주말 여가 증가 경향을 단순화).
// 평일 계획의 난수 순서는 그대로라 평일 결과는 바뀌지 않는다.
// 산행을 가는 실제 산 (2026-12-20 44회차: 산행 15명 가운데 13명이 디자인플라자, 야구장, 온실 같은 자기 여가 장소에서 "등산"을 했다).
//   자료: data/places/overture-peaks.json (scripts/fetch-overture-peaks.py, Overture Maps base land class peak = OpenStreetMap, ODbL).
//   scripts/bake-npc-mountains.mjs 와 같은 규칙으로 줄인다: 높이 100 m 이상, 1.2 km 안에서는 가장 높은 봉우리만.
//   집에서 HIKE_KM 안의 산 가운데 높고 가까운 곳(높이 / (거리 km + 1)^2, 사람마다 조금 다르게)을 고른다. 거리 기준과 점수식은 추정이다
//   (등산 통행의 거리 분포 자료를 찾지 못함). 갈 만한 산이 없는 사람은 산행을 하지 않는다. 목적지는 봉우리 좌표다 (등산로, 들머리 자료 없음, 단순화).
const HIKE_KM = 8;
// 집에서 걸어 다녀올 수 있는 산만 고른다. 걸리는 시간은 평지 시속 5 km, 오르막 600 m에 1시간(네이스미스 규칙), 내리막은 그 절반, 길은 직선의 1.3배,
// 들머리 높이 40 m로 잡은 추정이다. 한도는 산행 최대 길이 3시간에서 30분을 뺀 값 (전에는 2시간 45분 일과로 도봉산 자운봉 740 m를 4.4 km 밖 집에서 다녀왔다)
const HIKE_H = 2.5;
// 평일 일과는 날마다 같은 표라 평일 산행은 '거의 매일 산행'이 된다. 2021년 등산 등 숲길 체험 국민의식 실태조사(산림청, 한국등산트레킹지원센터, 성인 1,800명)에서
// 거의 매일 등산하는 사람은 2.2%인데 전에는 125명 가운데 11명(8.8%)이 평일마다 산에 갔다. 산행하는 사람 가운데 이 몫만 평일에도 간다 (2.2 / 8.8, 추정)
const WEEKDAY_HIKE = .25;
// 쉬는 날 산행의 길이. 2022년 등산 등 숲길 체험 국민의식 실태조사(산림청, 보도 수치)의 한 번 산행 시간은 2시간 이내 38%, 3 ~ 4시간 41%, 5 ~ 6시간 15%, 7시간 이상 6%인데
// 전에는 모든 산행이 3시간 이하였다. 사람마다 [몫의 위 끝, 목표 길이 h]로 나눈다: 처음 38%는 그대로(짧은 산행), 다음 41%는 3시간 30분, 나머지 21%는 5시간 30분 (7시간 이상은 5시간 30분에 합친 단순화).
// 긴 산행은 집 근처 산이 아니라 대중교통으로 가는 산을 따로 고른다 (hikesRest, 장소 표시 'hikeR').
// 낮잠. 2024년 생활시간조사(보도 수치)에서 수면은 하루 8시간 1분, 밤잠만은 7시간 31분이라 낮잠 등은 하루 평균 30분쯤인데 일과에는 낮잠이 없었다.
// 누가 얼마나 자는지는 자료가 없어 추정이다: [65세 미만, 65세 이상]이 낮잠을 자는 날의 몫, 길이 1시간. 실행 쪽은 이유가 'nap'인 행을 자는 시간으로 본다 (daily-life.js sleepPeriod).
const NAP = [.35, .7], NAP_H = 1;
const HIKE_LEN = [[.38, 0], [.79, 3.5], [1, 5.5]], HIKE_KM_LONG = 15, HIKE_END = 15;
const PEAKS = (() => {
  const f = 'data/places/overture-peaks.json';
  const keep = [];
  for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).rows.filter(r => r[3] != null && r[3] >= 100).sort((a, b) => b[3] - a[3])) {
    if (keep.some(k => Math.hypot((k[1] - r[1]) * 111e3, (k[2] - r[2]) * 88.4e3) < 1200)) continue;
    keep.push(r);
  }
  return keep;
})();
const HOMES = JSON.parse(fs.readFileSync('data/places/npc-homes.json', 'utf8')).homes;
const hikes = {}, hikesRest = {};
function mountainFor(n, long = 0) {
  const h = HOMES[n.src || n.uuid] || n.anchors?.home; if (!h) return null;
  let best = null, bs = 0;
  for (const m of PEAKS) {
    const km = Math.hypot((m[1] - h.lat) * 111, (m[2] - h.lon) * 88.4);
    if (long) {
      // 긴 산행: 들머리까지 대중교통(시속 20 km, 오가는 데 15분씩), 산길은 평균 기울기 12%로 잡은 길이를 시속 5 km, 오르막 600 m에 1시간, 내리막은 그 절반 (모두 추정)
      const up = Math.max(0, m[3] - 40), t = 2 * (km / 20 + .25) + 2 * up / 120 / 5 + up / 600 * 1.5;
      if (km > HIKE_KM_LONG || t > long || t < long - 2) continue; // 그 시간에 맞는 산: 너무 낮은 산도 뺀다
    } else {
      if (km > HIKE_KM) continue;
      if (2 * km * 1.3 / 5 + Math.max(0, m[3] - 40) / 600 * 1.5 > HIKE_H) continue;
    }
    const sc = m[3] / ((long ? km / 4 : km) + 1) ** 2 * (.75 + (hash(n.uuid + ':mt:' + m[0]) % 1000) / 2000);
    if (sc > bs) { bs = sc; best = m; }
  }
  return best && { lat: best[1], lon: best[2], label: best[0] };
}
function bake(n, rest = false) {
  const r = rng(hash(n.uuid + (rest ? ':rest' : ':routine'))), t = text(n), age = n.age ?? 40, senior = age >= 65;
  // 20, 30대의 기상 기준을 30분 늦춘다. 2024년 생활시간조사 수면 시간에 맞춘 추정이다.
  // 출근에 맞춰 구운 기상 시각은 아래의 up으로, 실행 중 출근 시각과 준비 시간은 varyDay에서 다시 조정한다.
  const wake = (senior ? 5.5 + r() * 1 : age < 30 ? 7 + r() * 1.5 : 6.25 + r() * 1.25) + (rest && !senior ? .5 + r() : 0) + (age < 40 ? YOUNG_WAKE : 0);
  const bed = senior ? 21.5 + r() * 1 : age < 30 ? 23.5 + r() * .5 : 22.5 + r() * 1.25;
  let wk = workHours(n, r), com = commuteH(r()); com = COMMUTE_PIN[n.uuid] ?? commuteKm(n) ?? com;
  if (rest) {
    const rw = rng(hash(n.uuid + ':routine')); rw(); rw();
    const o = n.occupation || '', w0 = workHours(n, rw);
    wk = w0 && (shiftJob(o) || /바텐더/.test(o)) ? w0 : null; { const cr = commuteH(rw()); com = COMMUTE_PIN[n.uuid] ?? commuteKm(n) ?? cr; }
  }
  // 일어나서 집을 나서기까지 씻고 챙기는 시간 (PREP, 추정). 전에는 124명 가운데 24명이 눈뜬 그 칸에 산이나 일터로 떠났다.
  // 출근이 기상 직후면 그만큼 일찍 일어난다. 난수 순서는 그대로 둔다.
  const up = wk && wk[0] - com < wake + PREP && wk[0] - com > 3 ? wk[0] - com - PREP : wake;
  const upSlot = Math.ceil(up / STEP - 1e-9) * STEP; // 일과표에서 잠 행이 끝나는 칸 (15분 단위)
  const like = { dog: P.dog.test(t), run: P.run.test(t), hike: P.hike.test(t) && !!mountainFor(n), cafe: P.cafe.test(t), walk: P.walk.test(t), cook: P.cook.test(t), social: P.social.test(t) || senior };
  const hikeWd = hash(n.uuid + ':hikewd') / 4294967296 < WEEKDAY_HIKE; // 평일에도 산에 가는 사람인가
  const club = !senior || hash(n.uuid + ':club' + (rest ? 'r' : '')) / 4294967296 < SENIOR_CLUB; // 이 날 모임에 나가는 사람인가 (65세 이상만 가림)
  const fixed = h => {
    if (h < up || h >= bed) return ['home_rest', 'sleep'];
    if (wk) {
      const [a, b] = wk;
      if (h >= a - com && h < a) return ['commute_transit', 'commute'];
      if (h >= b && h < b + com) return ['commute_transit', 'commute'];
      if (h >= a && h < b) return h >= 12 && h < 13 && a < 12 && b > 13.5 ? ['lunch_local', 'work_lunch'] : h >= WORK_DINNER[0] && h < WORK_DINNER[1] && a <= 14 && b >= 20 ? ['lunch_local', 'work_dinner'] : ['work_focus', 'work'];
    }
    return null;
  };
  const eatOut = [0, 1].map(i => hash(n.uuid + ':meal' + i + (rest ? 'r' : '')) / 4294967296 < MEAL_OUT); // [점심, 저녁]
  const need = { e: .9, h: .6, s: .5, f: .5 }, used = {}, slots = [], pins = PIN[n.uuid]?.[rest ? 1 : 0] || [];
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
        if (k === 'hike' && !rest && !hikeWd) continue;
        if (k === 'exercise_run' && !like.run) continue;
        if (k === 'lunch_local' && k !== cur && need.h > .55) continue;
        if (k === 'lunch_local' && !eatOut[h < 16 ? 0 : 1]) continue;
        if (k === 'social_chat' && !club) continue;
        const cont = k === cur;
        if (!cont && (used[k] || 0) >= A.n) continue;
        if (cont && curT >= A.max) continue;
        let u = 0;
        for (const d of 'ehsf') u += Math.max(0, A.g[d]) * (1 - need[d]) * 6;
        u += { dog_walk: .5, exercise_run: .35, hike: .6, cafe_break: like.cafe ? .3 : 0, park_leisure: like.walk ? .25 : 0,
          errand_shop: (like.cook ? .25 : .05) + ERRAND_BASE, social_chat: like.social ? .2 : 0, home_rest: (h >= bed - 1.5 ? .4 : 0) + HOME_BASE }[k] || 0;
        if (k === 'home_rest' && HOME_MEAL.some(([a, b]) => h >= a && h < b)) u += (1 - need.h) * 3;
        if (rest) u += ({ park_leisure: .2, social_chat: .2, hike: .3, cafe_break: .1, errand_shop: .1 }[k] || 0) * REST_BONUS;
        if (cont) u += curT < A.min ? 2 : .25;
        u += (r() - .5) * .16;
        if (u > best) { best = u; act = k; }
      }
      act ||= 'home_rest'; why = 'free';
      if (h < upSlot + PREP - .01) act = 'home_rest';
      const pin = pins.find(([a, b]) => h >= a && h < b); if (pin) act = pin[2]; // 난수 순서를 지키려고 고르기는 그대로 돌린 뒤 덮는다
    }
    if (act !== cur) { used[act] = (used[act] || 0) + 1; cur = act; curT = 0; }
    curT += STEP;
    const g = ACT[act]?.g || (act === 'work_focus' ? { e: -.012, h: 0, s: .02, f: 0 } : { e: 0, h: 0, s: .01, f: 0 });
    for (const d of 'ehsf') need[d] = Math.min(1, Math.max(0, need[d] + DECAY[d] + g[d] + (d === 'e' && h < wake ? .05 : 0)));
    if (act === 'home_rest' && HOME_MEAL.some(([a, b]) => h >= a && h < b)) need.h = Math.min(1, need.h + .3); // 집밥
    slots.push([h, act, why]);
  }
  // 최소 길이(ACT.min)보다 짧게 끝난 집 밖 활동: 뒤나 앞의 빈 집 시간으로 최소 길이까지 늘이고, 자리가 없으면 나가지 않은 것으로 한다.
  //   끼니 시간대나 출근에 밀려 15분짜리 카페, 공원, 산행이 평일 16건, 쉬는 날 17건 있었다 (오가는 시간보다 짧다).
  //   고정한 이야기 칸(PIN)은 그대로 둔다. 난수 순서와 다른 칸은 바뀌지 않는다.
  const pinned = h => pins.some(([a, b]) => h >= a && h < b), spare = k => slots[k] && slots[k][1] === 'home_rest' && slots[k][2] === 'free' && !pinned(slots[k][0]) && slots[k][0] >= upSlot + PREP - .01; // 아침 챙기는 시간은 건드리지 않는다
  for (let i = 0; i < slots.length;) {
    let j = i; while (j < slots.length && slots[j][1] === slots[i][1] && slots[j][2] === slots[i][2]) j++;
    const act = slots[i][1], A = ACT[act];
    if (slots[i][2] === 'free' && A && act !== 'home_rest' && (j - i) * STEP < A.min - .01 && !pinned(slots[i][0])) {
      const need = Math.round(A.min / STEP) - (j - i), inWin = k => A.win.some(([a, b]) => slots[k][0] >= a && slots[k][0] + STEP <= b + .01);
      let f = 0; while (f < need && spare(j + f) && inWin(j + f)) f++;
      let g = 0; while (f + g < need && spare(i - 1 - g) && inWin(i - 1 - g)) g++;
      if (f + g >= need) { for (let k = 0; k < f; k++) slots[j + k][1] = act; for (let k = 1; k <= g; k++) slots[i - k][1] = act; j += f; }
      else for (let k = i; k < j; k++) slots[k][1] = 'home_rest';
    }
    i = j;
  }
  // 쉬는 날의 긴 산행: 고른 산행 칸 뒤의 자유 칸을 목표 길이까지 산행으로 바꾼다 (점심은 산에서). 고정 칸(PIN), 일하는 칸, 15시 이후는 넘지 않는다. 난수 순서는 그대로다.
  let longHike = 0, backEnd = 0; // backEnd: 긴 산행에서 집에 돌아와 있는 시각
  if (rest) {
    const i = slots.findIndex(x => x[1] === 'hike' && x[2] === 'free'), q = hash(n.uuid + ':hikelen') / 4294967296, len = HIKE_LEN.find(([p]) => q < p)[1];
    if (i >= 0 && len) {
      let j = i; while (slots[j + 1] && slots[j + 1][1] === 'hike') j++;
      while ((j + 1 - i) * STEP < len - .01 && slots[j + 1] && slots[j + 1][2] === 'free' && !pinned(slots[j + 1][0]) && slots[j + 1][0] < HIKE_END) slots[++j][1] = 'hike';
      longHike = (j + 1 - i) * STEP;
      const m = longHike > ACT.hike.max + .01 && mountainFor(n, longHike);
      if (m) hikesRest[n.uuid] = m; else longHike = 0;
      // 돌아오는 구간: 긴 산행이 끝난 뒤 집까지 대중교통으로 오는 시간(거리 / 시속 20 km + 15분, 추정)만큼은 다른 곳의 일정을 두지 않고 귀가로 둔다.
      //   전에는 산행이 끝나는 시각에 6 ~ 8 km 떨어진 동네 수다나 장보기가 바로 시작했다. 그 때문에 최소 길이보다 짧게 남는 활동은 나가지 않은 것으로 한다.
      if (m) {
        const hm = HOMES[n.src || n.uuid] || n.anchors.home, back = Math.ceil((Math.hypot((m.lat - hm.lat) * 111, (m.lon - hm.lon) * 88.4) / 20 + .25) / STEP - 1e-9);
        backEnd = slots[j][0] + STEP + back * STEP;
        for (let k = j + 1; k <= j + back && slots[k] && slots[k][2] === 'free' && !pinned(slots[k][0]); k++) slots[k][1] = 'home_rest';
        let e = j + back + 1; const a2 = slots[e]?.[1], A2 = ACT[a2];
        if (A2 && a2 !== 'home_rest' && slots[e][2] === 'free' && slots[e - 1][1] === 'home_rest') {
          let z = e; while (slots[z] && slots[z][1] === a2 && slots[z][2] === 'free') z++;
          if ((z - e) * STEP < A2.min - .01 && !pinned(slots[e][0])) for (let k = e; k < z; k++) slots[k][1] = 'home_rest';
        }
      }
    }
  }
  // 낮잠: 점심 뒤 집에 1시간 15분 넘게 있는 날, 사람마다 정한 몫(NAP)만 1시간 잔다. 다른 칸과 난수 순서는 그대로다.
  {
    const q = hash(n.uuid + ':nap' + (rest ? 'r' : '')) / 4294967296, free = k => slots[k] && slots[k][1] === 'home_rest' && slots[k][2] === 'free' && !pinned(slots[k][0]);
    if (q < NAP[senior ? 1 : 0]) for (let i = 0; i < slots.length; i++) {
      if (slots[i][0] < Math.max(13, backEnd) || slots[i][0] >= 15 || !free(i) || free(i - 1) && slots[i - 1][0] >= Math.max(13, backEnd)) continue; // 산에서 돌아오는 중에는 자지 않는다
      let j = i; while (free(j)) j++;
      if (j - i >= 5) { for (let k = i + 1; k < i + 1 + NAP_H / STEP; k++) slots[k][2] = 'nap'; }
      break;
    }
  }
  // 닿을 수 있는 외출 (100회차): 외출 칸의 길이가 앞 장소에서 그 앵커까지 가는 시간 어림 + 머무는 15분보다 짧으면
  //   뒤나 앞의 빈 집 시간으로 늘이고, 자리가 없으면 나가지 않은 것으로 한다. 전에는 2 km 떨어진 카페 30분(걸어서 35분),
  //   7 km 떨어진 곳의 아침 달리기 30분 같은 칸이 32개(27명) 있어, 깃든 시민이 도착하기 전에 다음 일과로 넘어갔다.
  //   가는 시간: 2.5 km까지 걸어서 시속 4.5 km에 굽은 길 1.3배, 더 멀면 15분 + 시속 17 km (출퇴근 규칙과 같은 값, 추정).
  //   고정한 이야기 칸(PIN), 산행, 끼니는 그대로 둔다. 난수 순서와 다른 칸은 바뀌지 않는다.
  {
    const hm = HOMES[n.src || n.uuid] || n.anchors.home, spot = k => (k === 'home' ? hm : n.anchors[k]);
    const placeOf = a => (a === 'home_rest' ? 'home' : a === 'work_focus' ? 'work' : ACT[a] ? (rest && !wk && ACT[a].an === 'work' ? 'leisure' : ACT[a].an) : null);
    const tripH = (a, b, act) => { const A = spot(a), B = spot(b); if (!A || !B) return 0; let d = Math.hypot((A.lat - B.lat) * 111, (A.lon - B.lon) * 88.4); if (nearAct(n, act)) d = Math.min(d, nearLim(n) / 1000 * .9); return d <= .05 ? 0 : d <= REACH_WALK_KM ? d * 1.3 / 4.5 : .25 + d / 17; };
    for (let i = 0; i < slots.length;) {
      let j = i; while (j < slots.length && slots[j][1] === slots[i][1] && slots[j][2] === slots[i][2]) j++;
      const act = slots[i][1], A = ACT[act], to = placeOf(act), from = !i ? 'home' : slots[i - 1][1] === 'commute_transit' ? (slots.slice(0, i).some(x => x[1] === 'work_focus') ? 'home' : null) : placeOf(slots[i - 1][1]); // 퇴근길 뒤에는 집에서 떠난다
      if (slots[i][2] === 'free' && A && to && from && to !== 'home' && to !== from && act !== 'hike' && act !== 'lunch_local' && !pinned(slots[i][0])) {
        const need = Math.ceil((tripH(from, to, act) + REACH_STAY) / STEP - 1e-9) - (j - i);
        if (need > 0) {
          let f = 0; while (f < need && spare(j + f)) f++;
          let g = 0; while (f + g < need && spare(i - 1 - g)) g++;
          if (f + g >= need) { for (let k = 0; k < f; k++) slots[j + k][1] = act; for (let k = 1; k <= g; k++) slots[i - k][1] = act; j += f; }
          else for (let k = i; k < j; k++) slots[k][1] = 'home_rest';
        }
      }
      i = j;
    }
    // 집에 들르기에는 짧은 틈 (105회차): 두 외출 사이의 빈 집 시간이 집까지 갔다가 다시 나가는 시간 어림보다 짧으면 집에 들르지 않고
    //   앞의 외출을 그만큼 더 한다 (앞 외출이 가장 긴 길이를 넘으면 뒤의 외출을 앞당긴다. 둘 다 안 되면 그대로 둔다).
    //   공원 30분, 집 30분, 다시 공원 같은 하루가 7명에게 있었다 (4주의 2.6%).
    const runAt = k => { let a = k, b = k; while (a > 0 && slots[a - 1][1] === slots[k][1] && slots[a - 1][2] === slots[k][2]) a--; while (b + 1 < slots.length && slots[b + 1][1] === slots[k][1] && slots[b + 1][2] === slots[k][2]) b++; return [a, b + 1]; };
    const outing = k => slots[k] && slots[k][2] === 'free' && ACT[slots[k][1]] && slots[k][1] !== 'home_rest' && placeOf(slots[k][1]) !== 'home';
    for (let i = 1; i < slots.length - 1;) {
      if (!(slots[i][1] === 'home_rest' && slots[i][2] === 'free')) { i++; continue; }
      const [a, b] = runAt(i);
      if (a > 0 && b < slots.length && outing(a - 1) && outing(b) && slots.slice(a, b).every((x, k) => spare(a + k))) {
        const pa = slots[a - 1][1], na = slots[b][1], gap = b - a;
        if (tripH(placeOf(pa), 'home', pa) + tripH('home', placeOf(na), na) > gap * STEP + 1e-6) {
          const [p0] = runAt(a - 1), [, n1] = runAt(b);
          if ((a - p0 + gap) * STEP <= ACT[pa].max + .01 && pa !== 'hike') for (let k = a; k < b; k++) slots[k][1] = pa;
          else if ((n1 - b + gap) * STEP <= ACT[na].max + .01 && na !== 'hike') for (let k = a; k < b; k++) slots[k][1] = na;
        }
      }
      i = b;
    }
  }
  // 같은 행동의 연속 칸을 블록으로 합친다.
  const rows = [];
  for (const [h, act, why] of slots) {
    const last = rows.at(-1);
    // 아침에 잠에서 깬 뒤 집에 있는 시간은 잠 칸과 합치지 않는다. 합치면 칸의 이유가 'sleep'으로 남아 실행 쪽(daily-life.js sleepPeriod)이
    // 집을 나설 때까지 자는 것으로 보았다 (평일 밤잠 8.6시간, 생활시간조사 2024는 7시간 45분). 저녁에 잠드는 쪽은 전처럼 합쳐 실행 쪽 bedHour가 정한다.
    if (last && last[2] === act && !(last[6] === 'sleep' && why !== 'sleep') && (last[6] === 'nap') === (why === 'nap')) { last[1] = h + STEP; continue; }
    const A = ACT[act] || (act === 'work_focus' ? { an: 'work', sp: 1.2, in: 1 } : { an: 'shelter', sp: 1.3, in: 0 });
    if (act === 'hike') hikes[n.uuid] ||= mountainFor(n);
    rows.push([h, h + STEP, act, rest && !wk && A.an === 'work' ? 'leisure' : act === 'hike' && longHike ? 'hikeR' : act === 'hike' && hikes[n.uuid] ? 'hike' : A.an, A.sp, A.in, why === 'free' ? act : why]); // 쉬는 날 점심은 일터 근처가 아니라 나들이 곳
  }
  return homeDinner(rows).map(x => [+x[0].toFixed(2), +x[1].toFixed(2), ...x.slice(2)]);
}
// 집에서 먹는 저녁을 하루 표의 행으로 (75회차). 집밥은 HOME_MEAL 시간대에 집에 있으면 허기가 차는 것으로만 다뤄 행이 없었다:
//   일하지 않는 57명의 평일 표와 112명의 쉬는 날 표에서 저녁 끼니 행은 외식한 사람(8명, 27명)에게만 있었고,
//   일하는 사람만 실행 단계(public/npc/work-day.js varyDay)가 집 저녁 행을 넣어 주었다.
//   16시 뒤에 끼니 행이 없는 하루는 HOME_DINNER 시간대에 집에 머무는 첫 30분을 저녁 식사 행으로 한다 (활동 dinner_local, 장소 집, 이유 meal_home:
//   실행 단계가 쓰는 것과 같은 꼴). 시간대는 work-day.js의 DINNER와 같은 추정이다. 아침과 점심의 집밥은 아직 행이 없다 (단순화).
const HOME_DINNER = [18, 22];
// 실행 단계(public/npc/life-spawn.js nearLeisure)는 공원, 카페, 수다, 개 산책, 달리기를 집이나 지금 자리에서 2 km(65세 이상 1 km) 안의 자리로 당겨 온다. 가는 시간도 그 거리로 센다.
const REACH_WALK_KM = 2.5, REACH_STAY = .25; // 닿을 수 있는 외출: 걸어가는 한계 거리와 도착해서 머무는 가장 짧은 시간 (추정)
function homeDinner(rows) {
  if (rows.some(r => r[2] === 'lunch_local' && r[0] >= 16)) return rows;
  const k = rows.findIndex(r => r[2] === 'home_rest' && r[6] === 'home_rest' && Math.max(r[0], HOME_DINNER[0]) + .5 <= Math.min(r[1], HOME_DINNER[1] + .5));
  if (k < 0) return rows;
  const r = rows[k], a = Math.max(r[0], HOME_DINNER[0]), out = rows.slice(0, k);
  if (a > r[0]) out.push([r[0], a, ...r.slice(2)]);
  out.push([a, a + .5, 'dinner_local', 'home', 1, 1, 'meal_home']);
  if (r[1] > a + .5) out.push([a + .5, r[1], ...r.slice(2)]);
  return out.concat(rows.slice(k + 1));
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
const rel = REPLICAS ? {} : relations(data.citizens); // 사본끼리의 관계는 재지 않는다

let stats = {};
const plans = {}, plansRest = {}, statsR = {};
for (const c of CITIZENS) {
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
  // 산행 행(장소 표시 'hike')의 목적지: 시민마다 고른 실제 산. 런타임이 anchors.hike로 넣는다
  hikes,
  // 쉬는 날 긴 산행(장소 표시 'hikeR')의 목적지: 대중교통으로 가는 더 높은 산. 런타임이 anchors.hikeR로 넣는다
  hikesRest,
  // 어르신 일자리로 구운 사람의 직업 (인물 자료의 직업 칸은 무직): 런타임이 occupation 을 바꾼다
  jobs,
  // 실제 주거 건물에 배정한 집 (scripts/bake-npc-homes.mjs, 추정 배정): 런타임에 anchors.home을 바꾼다
  homes: Object.fromEntries(Object.entries(HOMES).map(([u, h]) => [u, { lat: h.lat, lon: h.lon, label: h.label }])),
}) + '\n');
console.log('relations:', Object.values(rel).flat().reduce((m, r) => (m[r[1]] = (m[r[1]] || 0) + 1, m), {}), 'citizens with none:', Object.values(rel).filter(r => !r.length).length);
console.log('baked plans for', CITIZENS.length, 'citizens ->', OUT, '; total hours by activity:');
for (const [k, v] of Object.entries(stats).sort((a, b) => b[1] - a[1])) console.log(' ', k, v.toFixed(1));
console.log('rest-day plans, total hours by activity:');
for (const [k, v] of Object.entries(statsR).sort((a, b) => b[1] - a[1])) console.log(' ', k, v.toFixed(1));
