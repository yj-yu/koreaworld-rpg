export const SECONDS_PER_HOUR = 90;
// 자정 직전 1.8초를 24시로 올림하면 이어하기에서 아직 내지 않은 하루 몫을 건너뛴다.
export const storedLifeHour = h => h >= 23.9995 && h < 24 ? h : +h.toFixed(3);

// 접속 중에는 현실 시각을 읽고, 혼자 하던 시계와 배속은 멈춰 둔다.
// 접속 상태가 바뀌어도 이미 걷고 있는 시민이 새 시간 단위를 쓴다.
export const onlineHour = () => globalThis.__game?.online?.hour;
export const hourSeconds = (local = SECONDS_PER_HOUR) => onlineHour() == null ? local : 3600;

// 9차 (단순화): 시계 하나(90초에 1시간)가 실제 속도의 걷기와 버스에 그대로 걸려 1 km 걷기가 몇 시간이 되던 것.
//   깃든 몸이 걸어서 움직이는 동안은 벽시계 대신 걸은 거리로 (80 m에 1분, 도보 약 4.8 km/h),
//   버스에 앉아 있는 동안은 간 거리 / 16 km/h(서울 시내버스 표정속도 추정, 정류장 정차 포함)와 탈 때 기다림 3분으로 흐른다.
//   서 있거나 실내, 비행은 이제까지처럼 90초에 1시간 (직접 모는 차는 아래 11차). 순간이동(한 번에 30 m 넘게)은 거리에 넣지 않는다 (지하철, 택시는 따로 advClock)
export const WALK_M_PER_MIN = 80, BUS_KMH = 16, BUS_WAIT_MIN = 3;
export const DRIVE_MAX_MS = 90; // 이보다 빠른 자리 바뀜(시속 324 km)은 순간이동으로 본다
export const walkHours = m => m / WALK_M_PER_MIN / 60;
export function lifeTravel(st, riding, aircraft) {
  if (riding) return 'bus';
  if (st.mode === 'walk' && !st.seat && !st.inCar) return st.bike ? 'drive' : 'walk';
  return st.mode === 'drive' && !aircraft ? 'drive' : '';
}
// 걸어서 가면 일과 칸이 끝나기 전에 닿는지 (접속 중에는 현실 시각이라 1.4 m/s)
export const walkLate = (m, hoursLeft) => onlineHour() == null ? walkHours(m) > hoursLeft : m / 1.4 > hoursLeft * 3600;
export function lifeHour(S, dt, effH, px, pz, how) {
  const h = onlineHour();
  if (h != null) return h;
  let step = dt / SECONDS_PER_HOUR;
  const p = S.lifeP, d = p && Number.isFinite(px) ? Math.hypot(px - p[0], pz - p[1]) : 0;
  if (how === 'bus') step = (d < 30 ? d / 1000 / BUS_KMH : 0) + (S.lifeHow === 'bus' ? 0 : BUS_WAIT_MIN / 60);
  else if (how === 'walk' && d < 30 && d > dt * .4) step = walkHours(d);
  // 11차 (단순화): 직접 모는 차, 오토바이, 자전거는 게임 안 속도가 실제 속도라, 굴러가는 동안은 벽시계 그대로 (1초에 1초).
  //   10 km를 시속 30 km로 몰면 시민 시계도 20분. 신호나 막힌 길에 서 있는 동안과 순간이동은 이제까지처럼 (90초에 1시간)
  else if (how === 'drive' && d > dt * .4 && d < Math.max(30, dt * DRIVE_MAX_MS)) step = dt / 3600;
  S.lifeP = Number.isFinite(px) ? [px, pz] : null; S.lifeHow = how;
  return S.simClockH = ((S.simClockH ?? effH()) + step) % 24;
}

export function advanceLife(S, minutes) {
  if (onlineHour() == null && Number.isFinite(S.simClockH) && minutes > 0) S.simClockH = (S.simClockH + minutes / 60) % 24;
}

// 잠드는 시각. 전에는 모든 시민이 23시 정각에 잠들었다 (밤잠이 평일 7.9시간으로 실제보다 30분쯤 길고, 온 도시가 같은 순간에 잠드는 것).
//   평균은 통계청 2024년 생활시간조사의 10세 이상 평균 취침 시각 23시 28분(2025-07-28 발표)에 맞춘다.
//   나이대별 차이(BED_AGE)와 사람마다의 흩어짐(앞뒤 54분, 삼각 분포)은 공표값이 없어 추정이다: 같은 조사의 나이대별 수면 시간
//   (20대 8시간 26분, 50대 7시간 40분, 60세 이상 7시간 58분)과 젊을수록 늦게 자는 경향만 따랐다. 요일 차이는 넣지 않았다 (단순화).
//   BED_BASE는 10세 이상 나이 구성(추정: 10대 10%, 20대 13%, 30대 14%, 40대 17%, 50대 18%, 60세 이상 28%)에서 평균이 23시 28분이 되게 둔 값.
//   67회차에 20대와 30대의 취침 기준을 각각 12분, 9분 앞당겼다. 야간 근무 중인 날은 아래의 낮 수면 규칙을 따른다.
//   71회차에 40대 .05, 50대 -.15를 모두 -.1로 조정했다. 사본을 포함한 5,125명의 주 수면과 낮잠을 sleepPeriod로 쟀다.
//   scripts/measure-routine-rules.mjs에서 조사 대비 40대 차이는 -0.21시간에서 -0.08시간, 50대는 +0.18시간에서 +0.11시간이 됐다.
//   82회차: 출퇴근 시간을 집과 일터 거리로 정하니 멀리 다니는 30대, 40대가 일찍 일어나 큰 표본 수면이 조사보다 0.13, 0.16시간 짧았다.
//   30대 .1에서 0, 40대 -.1에서 -.2로 6분씩 앞당기고 BED_BASE를 23.69에서 23.72로 올려 평균 23시 28분을 지켰다 (30대 -0.07, 40대 -0.08).
//   97회차: 어르신 일자리 뒤 큰 표본에서 60세 이상이 조사보다 0.17시간 적게 잤다. 60세 이상을 -.75에서 -.9로 9분 앞당기고, 평균 23시 28분을 지키려고
//   20대를 .3에서 .42, 50대를 -.1에서 0으로 늦췄다 (20대 -0.03, 30대 -0.07, 40대 -0.08, 50대 -0.06, 60세 이상 -0.03시간. 모두 추정).
//   185회차: 출근 시각을 통계에 맞춰 일찍 나서는 사람이 늘자 큰 표본 수면이 0.12 ~ 0.18시간 짧아졌다. 20대를 .32, 30대 -.15, 40대 -.3, 50대 -.12로 앞당겼다
//   (평균 23시 28분보다 6분 이르다. 조사와의 차이는 모두 0.05시간 안. 추정).
const BED_BASE = 23.72, BED_AGE = [-.3, -.3, .32, -.15, -.3, -.12, -.9];
const bedHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function bedHour(n) {
  if (n._bed != null) return n._bed;
  const h = bedHash(String(n.uuid ?? n.name ?? '') + ':bed'), tri = ((h & 65535) + (h >>> 16)) / 65535 - 1;
  const bed = BED_BASE + BED_AGE[Math.min(6, Math.floor((n.age ?? 40) / 10))] + tri * .9;
  try { Object.defineProperty(n, '_bed', { value: bed, enumerable: false }); } catch { /* 얼린 객체 */ }
  return bed; // 24를 넘으면 자정 뒤 (24.5 = 0시 30분)
}

// 야간 근무자가 평일에 쉬면 첫 근무 칸이 집으로 바뀌지만 아침 식사 뒤의 주 수면은 그대로다.
// 명시한 주 수면이 있는 날에는 새벽과 저녁에 일반 근무자의 밤잠을 한 번 더 넣지 않는다.
function daySleep(plan) {
  if (!plan?.length || plan[0][6] === 'sleep') return;
  return plan.find(r => r[2] === 'home_rest' && r[6] === 'sleep' && r[0] > 0 && r[0] < 12);
}

// 미리 만든 일과는 수면 이유가 따로 있다. 도시 모형은 야간 근무자의 낮잠 시간도 고려한다.
export function sleepPeriod(n, row, h) {
  if (row[2] !== 'home_rest') return false;
  const shift = daySleep(n.plan);
  if (shift) return row[6] === 'nap' || (h >= shift[0] && h < shift[1]);
  const night = n.plan?.[0]?.[2] === 'work_focus', bed = night ? 0 : bedHour(n);
  if (!night && h < 7 && h < bed - 24) return false; // 자정을 넘겨 자는 사람
  if (row[6] === 'sleep' || row[6] === 'nap') return true; // nap: 구운 일과의 낮잠 행 (scripts/bake-npc-routines.mjs NAP, 추정)
  // 구운 일과에 아침 잠 행이 있으면 그 행이 끝난 뒤의 집 시간은 깨어 있는 시간이다 (전에는 7시 전이면 모두 잠으로 쳤다).
  return night ? h >= 7 && h < 15 : h >= bed || (h < 7 && wakeHour(n.plan) == null);
}

// 구운 일과의 기상 시각: 첫 행이 잠이면 그 끝. 잠 행이 없는 일과(실행 중 만든 일과 등)는 null.
export function wakeHour(plan) {
  const r = plan?.[0];
  return r && r[2] === 'home_rest' && r[6] === 'sleep' && r[0] < 12 ? r[1] : null;
}

// 일과 완료는 하루 동안 유효하다. 자정을 넘긴 뒤 끝난 작업은 새 날의 같은 일정을 완료시키지 않는다.
export function syncDay(life, h) {
  // 접속과 이탈로 시계가 바뀐 것은 자정이 아니다. 탭을 오래 닫은 경우도 KST 날짜로 판정한다.
  const online = onlineHour() != null, day = online ? Math.floor((Date.now() + 9 * 36e5) / 864e5) : null;
  if (!!life.online === online && (life.prevH - h > 12 || online && day > life.dayKst)) {
    life.done = new Set();
    life.k = life.lw = '';
    life.um?.clear();
    life.fxd?.clear(); // 전날 같은 시각에 받은 효과가 오늘 일과의 보상을 막지 않는다.
  }
  // 27차 비평: 접속과 이탈의 시계 바뀜(혼자 시계와 실제 시각 사이)은 건너뛰기가 아니다. 다음 일과 칸에서 '놓친 일과'를 세지 않는다
  if (life.online != null && !!life.online !== online) life.srcJump = 1;
  gameTime(life, h, online);
  life.online = online;
  life.dayKst = day;
  life.prevH = h;
  return life.done;
}

// 24차 비평: 밤 넘기기 한 번(18:00 > 07:27)에 주거비가 두 번(하루 몫의 두 배) 빠졌다. 시계가 자정 언저리에서 앞뒤로 흔들리면
//   syncDay가 날을 두 번 넘긴다.
// 25차 비평: 24차는 실제 시간 30초로 막았는데, T로 빨리 감으면 하루가 실제 30초 안에 지나 둘째 밤의 주거비가 빠졌다 (3밤에 2번).
//   이제 게임 시계로 센다: syncDay가 프레임마다 시계가 앞뒤로 움직인 양을 쌓고(life.gt, 게임 시간), 하루 마감은 지난 마감에서
//   게임 시간 20시간 넘게 지났을 때만. 흔들림(앞뒤 몇 분)은 막고, 실제로 몇 초 만에 지난 게임 하루는 센다.
const DAY_GAP_H = 20;
// 27차 비평: 함께하기를 켜고 끄면 시계가 실제 시각과 혼자 시계 사이를 오가 (켤 때 뒤로 5시간은 +19시간으로) 1분에 게임 24시간이 쌓였다.
//   시계의 출처(src: 실제 시각이면 true)가 바뀐 프레임은 앞뒤 어느 쪽이든 0시간으로 센다.
export function gameTime(life, h, src = onlineHour() != null) {
  const p = life.gtH, same = life.gtSrc === undefined || life.gtSrc === src;
  life.gtH = h;
  life.gtSrc = src;
  // 앞으로 21시간, 뒤로 3시간까지를 움직임으로 본다 (뒤로 크게 가는 시계는 없으므로 그만큼은 앞으로 건너뛴 것)
  if (same && Number.isFinite(p) && Number.isFinite(h)) life.gt = (life.gt || 0) + ((((h - p) % 24) + 27) % 24 - 3);
  return life.gt || 0;
}
export function dayTurn(life) {
  const gt = life.gt || 0;
  if (life.dayEndGt != null && gt - life.dayEndGt < DAY_GAP_H) return false;
  life.dayEndGt = gt;
  return true;
}

// 시민 일과에서 추정한 욕구. 시간당 변화량과 끼니 시각은 모형 가정이다.
// 매 프레임 인구 전체를 저장하지 않고, 화면에 나타난 사람의 그날 일과만 따라간다.
const clamp = x => Math.max(0, Math.min(1, x));
const overlap = (a, b, lo, hi) => Math.max(0, Math.min(b, hi) - Math.max(a, lo));

function start(night) {
  return night ? { ene: .71, hun: .49, soc: .6, fun: .52 } : { ene: .36, hun: .39, soc: .61, fun: .6 };
}

// 근무에 맞춰 옮긴 끼니는 실제 행에서만 먹는다. 고정 시각 집밥은 일과에 그 끼니가 없을 때만 쓴다.
// 단시간 근무 직후 16시 전에 붙은 귀가 칸은 저녁 시간대로 세지 않는다.
export const homeMealSlot = r => r[3] === 'home' && r[6] === 'meal_home' &&
  (r[2] === 'breakfast_local' || r[2] === 'lunch_local' || r[2] === 'dinner_local' && r[0] >= 16);
export function plannedMeal(plan, t) {
  if (t === 8) return plan?.some(r => r[2] === 'breakfast_local' && homeMealSlot(r));
  // 외식은 저녁에도 lunch_local이다. 직접 결제한 뒤 시간을 넘겨도 같은 끼니를 집밥으로 또 사지 않는다.
  if (t === 12.5) return plan?.some(r => r[6] === 'work_lunch' ||
    r[2] === 'lunch_local' && r[0] < 16 && (r[6] === 'meal_home' || r[6] === 'lunch_local'));
  if (t === 18.5) return plan?.some(r => r[6] === 'work_dinner' || r[2] === 'dinner_local' && homeMealSlot(r) ||
    r[2] === 'lunch_local' && r[0] >= 16 && r[6] === 'lunch_local');
  return false;
}

// 아침을 거르는 사람 (111회차). 2024년 국민건강영양조사의 아침식사 결식률(보도로 읽음): 10대 35.5%, 20대 62.1%, 30대 46.8%,
//   40대 39.1%, 50대 25.3%, 70세 이상 4.9%. 60대와 10세 미만은 2024년 값이 보도에 없어 2022년 같은 조사의 묶음(50~64세 20.4%, 65세 이상 6.4%;
//   1~2세 2%, 3~5세 7.9%, 6~11세 14.2%)에서 어림한 추정이다: 60대 11%, 10세 미만 9% (113회차).
//   조사는 하루 단위지만 여기서는 사람의 습관으로 단순화한다: 같은 사람은 날마다 같다 (나이대의 비율은 조사와 같아진다).
//   거르는 사람은 고정 시각 집밥의 아침을 먹지 않는다. 일과에 아침 행이 따로 있으면(이른 근무 앞) 그 행은 그대로 먹는다.
//   112회차: 거르는 사람의 허기 값이 8시부터 점심까지 0에 붙어 상황판에 굶는 사람처럼 보였다. 습관이 된 사람은 오전 허기가 약하다고 보고
//   점심 앞까지 BF_FLOOR 아래로 내려가지 않게 한다 (값은 공표 자료가 없는 추정).
const BF_SKIP = [.09, .355, .621, .468, .391, .253, .11, .049, .049], BF_FLOOR = .2;
export const skipsBreakfast = n => n?.age != null && (bedHash(String(n.uuid ?? n.name ?? '') + ':breakfast') >>> 0) / 4294967296 < BF_SKIP[Math.min(8, Math.floor(n.age / 10))];

// bed: 잠드는 시각(bedHour, 24를 넘으면 자정 뒤). 주지 않으면 예전처럼 23시 (외출 고르기는 사람을 모르고 일과만 받는다).
// wake: 일어나는 시각. 구운 일과에 잠 행이 있으면 그 끝(wakeHour), 없으면 예전처럼 7시.
function advance(v, night, a, b, row, shift, bed = 23, wake = 7, plan, noBf, din) {
  const act = row[2];
  const eat = homeMealSlot(row), home = act === 'home_rest' || eat;
  const work = act === 'work_focus', run = act === 'exercise_run';
  // 낮잠도 같은 수면 회복률로 계산한다. 중간에 빙의하면 실제로 잔 시간만 반영한다.
  const sleep = !home || eat ? 0 : row[6] === 'nap' ? b - a : night ? overlap(a, b, shift?.[0] ?? 7, shift?.[1] ?? 15)
    : overlap(a, b, Math.max(0, bed - 24), wake) + overlap(a, b, bed, 24);
  const awake = b - a - sleep;
  // 집과 일터에서 먹는 끼니도 반영한다. 실제 외출 식사와 겹치면 1에서 포화된다.
  let meal = act === 'lunch_local' || eat ? awake : 0;
  if (home && !eat || work) {
    for (const h of night ? [1, 6.5, 15, 20] : [7, 12.5]) {
      if (noBf && h === 7) continue;
      const part = overlap(a, b, h, h + .5);
      if (part && !plannedMeal(plan, h === 6.5 || h === 7 ? 8 : h === 20 ? 18.5 : h)) meal += part;
    }
    // 저녁은 18시 30분에서 20시 사이에 집이나 일터에 있는 첫 30분에 먹는다. 전에는 18시 30분 정각의 30분뿐이라
    // 19시 넘어 퇴근한 사람은 저녁을 거른 것으로 계산됐다 (일과 굽기 scripts/bake-npc-routines.mjs의 HOME_MEAL 저녁 시간대와 같게 둠, 모형 가정).
    //   din: 행을 잘게 나누어 계산할 때 그 행의 저녁 30분이 시작하는 시각 (dailyNeeds가 넘긴다. 없으면 이 구간의 첫 30분).
    if (!night && b > 18.5 && a < 20 && !plannedMeal(plan, 18.5)) meal += din == null ? Math.min(.5, overlap(a, b, 18.5, 20)) : din < 20 ? overlap(a, b, din, Math.min(din + .5, 20)) : 0;
  }
  v.ene = clamp(v.ene + sleep * .105 + awake * (run ? -.17 : act === 'cafe_break' ? .12 : home ? -.018 : -.058));
  v.hun = clamp(v.hun + meal * 1.8 - awake * (run ? .2 : .135) - sleep * .035);
  if (noBf && b <= 12.5) v.hun = Math.max(v.hun, BF_FLOOR);
  v.soc = clamp(v.soc + awake * (act === 'social_chat' ? .64 : work ? .011 : -.036));
  v.fun = clamp(v.fun + awake * (work ? -.055 : act === 'commute_transit' ? -.03 : home ? .012 : .2));
  return v;
}

// 활동을 정할 때와 상황판, 빙의 시작 때 같은 시계와 욕구를 쓴다.
export function dailyNeeds(n, h) {
  return needsAt(n, h);
}

// 일과를 연이어 관찰하는 쪽만 만든다. 원래 시민이나 저장 파일에는 쓰지 않는다.
// 끼니 배치는 뒤쪽 행도 참조하므로 현재 행이 같아도 전체 일과를 확인한다.
export function createNeedsReader() {
  const seen = new WeakMap();
  function matches(rows, plan) {
    if (rows.length !== plan.length) return false;
    for (let i = 0; i < rows.length; i++) {
      const a = rows[i], b = plan[i];
      if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[3] !== b[3] || a[4] !== b[6]) return false;
    }
    return true;
  }
  return (n, h, owner = n) => {
    const plan = n.plan;
    if (!Array.isArray(plan) || !plan.length || !Number.isFinite(h)) return dailyNeeds(n, h);
    let point = seen.get(owner);
    if (!point || !matches(point.rows, plan)) {
      // 겹치는 두 행은 같은 시간대를 두 번 지나므로 처음부터 계산한다.
      for (let i = 1; i < plan.length; i++) if (plan[i][0] < plan[i - 1][1]) return dailyNeeds(n, h);
      point = { rows: plan.map(r => [r[0], r[1], r[2], r[3], r[6]]) };
      seen.set(owner, point);
    }
    return needsAt(n, h, point);
  };
}

function needsAt(n, h, point) {
  const shift = daySleep(n.plan), night = !!shift || n.plan?.[0]?.[2] === 'work_focus';
  const bed = night ? 23 : bedHour(n), wake = wakeHour(n.plan) ?? 7;
  const noBf = !night && skipsBreakfast(n);
  const resume = point?.base && h >= point.at && bed === point.bed && noBf === point.noBf;
  const v = resume ? { ...point.base } : start(night);
  const rows = n.plan || [], first = resume ? point.index : 0;
  for (let i = first; i < rows.length; i++) {
    const row = rows[i];
    const [a, b] = row;
    if (a >= h) break;
    // 114회차: 긴 행을 한 번에 계산하면 허기가 0에 붙어 있던 시간의 소모까지 끼니에서 빼서, 같은 하루가 행을 나눈 방식에 따라 달라졌다
    //   (17시부터 자정까지 집에 있는 한 행과 저녁 행이 따로 있는 일과의 19시 허기 0.63과 0.83). 15분씩 끊어 계산한다.
    const end = Math.min(b, h), din = Math.max(a, 18.5);
    for (let t = resume && i === first ? point.at : a; t < end - 1e-9;) {
      const u = Math.min(end, Math.floor(t * 4 + 1 + 1e-9) / 4);
      // 마지막 구간은 매번 같은 경계부터 다시 계산한다. 그 중간에 멈춘 값을
      // 이어 쓰면 포화 시점이 달라진다. 만남과 관계의 가산점도 넣기 전이다.
      if (point && u === h && (!resume || t !== point.at || i !== first)) {
        point.at = t; point.index = i; point.base = { ...v };
        point.bed = bed; point.noBf = noBf;
      }
      advance(v, night, t, u, row, shift, bed, wake, n.plan, noBf, din);
      t = u;
    }
  }
  const met = Object.values(n.met || {}).reduce((sum, x) => sum + x, 0);
  v.soc = clamp(v.soc + .06 * (n.ties?.length || 0) + .12 * met);
  return v;
}

// 출근, 등교, 이동은 그대로 두고 외출 때만 고른다. 같은 시민은 같은 날 같은 선택을 한다.
// 118회차: 끼니 시간대의 외출이 거의 늘 외식이 되어, 외식을 한 번이라도 한 사람의 날이 한 주 평균 49%였다.
//   국민건강영양조사(질병관리청 '우리나라 성인의 식생활 현황', 보도로 읽음)의 하루 1회 이상 음식점 식사 비율은 2016년 42.9%, 2021년 30.1%,
//   2023년 33.6%다(성인, 배달과 단체급식은 따로). 끼니 시간대에 배가 고파도 음식점에 가는 것은 MEAL_Q의 확률로만 한다.
//   119회차: 일과 일 사이의 외출(직장과 학교의 점심시간)은 전처럼 늘 끼니다. 118회차 값으로는 점심에 나온 직장인의 37%가 밥 대신
//   공원과 장보기에 갔다. 이 외출에는 구내식당과 급식이 섞여 있어 조사의 음식점 비율과 바로 견줄 수 없다 (단체급식 비율은 찾지 못함).
//   MEAL_Q는 일 사이가 아닌 외출에만 쓰인다. 값 0.82는 급식이 없는 주말에 끼니를 밖에서 먹은 사람의 날이 조사의 33.6%가 되게 둔 것이다
//   (주말 33.5%. 주말의 음식점 비율이 한 주 평균과 같다는 가정에 기댄 추정). 평일은 52.1%이고 조사보다 높은 만큼이 급식인지는
//   확인하지 못했다. 허기가 바닥이면 늘 먹으러 간다.
const MEAL_Q = .82;
const isWork = (rows, i, d) => { let r = rows[i + d]; if (r?.[2] === 'commute_transit') r = rows[i + 2 * d]; return r?.[2] === 'work_focus'; };
export function planOutings(rows, seed, day, age) {
  const shift = daySleep(rows), night = !!shift || rows[0]?.[2] === 'work_focus', v = start(night);
  const social = (seed & 255) / 255, athletic = ((seed >>> 8) & 255) / 255;
  let last;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], [a, b] = r;
    if (r[2] === 'errand_shop') {
      const lunch = a >= 11 && a < 14, dinner = a >= 17 && a < 21;
      const choice = ((Math.imul(seed ^ day, 0x9e3779b1) + Math.imul(i, 0x85ebca6b)) >>> 0) / 4294967296;
      let act = 'errand_shop';
      const dine = ((Math.imul(seed ^ day, 0x27d4eb2f) + Math.imul(i + 1, 0x165667b1)) >>> 0) / 4294967296 < MEAL_Q;
      const brk = isWork(rows, i, -1) && isWork(rows, i, 1);
      if (((lunch || dinner) && v.hun < .55 && (dine || brk)) || v.hun < .12) act = 'lunch_local';
      else if (v.ene < .36 && age >= 19) act = 'cafe_break';
      else if (v.soc < .36 + social * .32 && choice < social) act = 'social_chat';
      else if (v.ene > .68 && athletic > .6 && a < 10 && b - a > .3) act = 'exercise_run';
      else if (v.fun < .4 || choice < .28 || last === act) act = 'park_leisure';
      r[2] = r[6] = last = act;
      r[4] = act === 'exercise_run' ? 1.9 : act === 'park_leisure' ? .88 : 1;
    }
    // 116회차: dailyNeeds와 같이 15분씩 끊어 계산한다 (긴 행 하나가 허기 바닥 시간의 소모를 다음 끼니에서 빼지 않게)
    const din = Math.max(a, 18.5);
    for (let t = a; t < b - 1e-9;) { const u = Math.min(b, Math.floor(t * 4 + 1 + 1e-9) / 4); advance(v, night, t, u, r, shift, 23, 7, undefined, false, din); t = u; }
  }
  return rows;
}
