import { SEEKING } from '../lib/kr-occupation.js';
import { walkHours, WALK_SURE } from './commute-time.js';
import { occOf } from '../lib/kr-wage.js';
// Weekday and family-day codes per resident, shared activity lookup. A quarter hour
// is one tick. Trips occupy the origin and destination halves of the trip.
export const HOME = 0, WORK = 1, SCHOOL = 2, OUT = 3, LEAVE = 4, ARRIVE = 5, RETURN = 6, BACK = 7, LUNCH = 8, WALK = 9, ACADEMY = 10, CANTEEN = 11, WORSHIP = 12;
const actions = ['home_rest', 'work_focus', 'work_focus', 'errand_shop', 'commute_transit', 'commute_transit', 'commute_transit', 'commute_transit', 'lunch_local', 'park_leisure', 'work_focus', 'lunch_local', 'social_chat'];
const atDestination = [false,true,true,false,false,true,true,false,true,false,false,true,false];
const visible = [false,false,false,true,true,true,true,true,true,true,false,false,false];

// 일하는 사람이 집을 나서는 시(시각대)와 몫(64명 가운데): 통계청 통근 근로자 이동 특성 2024(통신 3사 기지국 이동, 2024-12-20 발표를 전한 보도)
//   출근 6시대 15.7 %, 7시대 31.5, 8시대 28.7, 평균 8시 10분. 9시대는 남 13.3, 여 17.6의 가운데이고, 나머지 9 %를 5시대와 10시대로 나눈 것은 추정이다
//   발표의 '출근 시간'은 집을 나서는 시각으로 읽었다(그래야 퇴근 18시 18분, 근무지 체류 9.1시간과 맞는다). 예전엔 7시대 31.5 %를 7시 전으로 잘못 읽었다
export const LEAVE_HOUR = [[5, 3], [6, 10], [7, 20], [8, 18], [9, 10], [10, 3]];
// 편도 출근 시간(15분 칸)과 몫(64명 가운데): 2020 인구주택총조사 통근 시간 15분 미만 22.0 %, 15~45분 57.0, 45~60분 5.7, 60~90분 11.2, 90분 이상 4.2
//   평균 36분(같은 통신 자료 36.5분, 총조사 30.8분). 사람마다 늘 같고, 일터가 먼 사람에게 긴 시간을 주는 일은 scripts/bake-work-hours.mjs가 한다
export const COMMUTE = [[1, 14], [2, 36], [3, 4], [5, 7], [7, 3]];
// 일터에 머무는 시간(15분 칸): 퇴근 17시대 25.5 %, 18시대 28.5, 19시대 19.0(같은 발표)에 맞춘 식. 일찍 나선 사람이 조금 더 오래 있다.
//   평균 9.6시간으로 발표의 9.1시간보다 길다(점심 외출도 여기에 든다): 몫 셋을 함께 맞추면 이보다 짧아지지 않았다
const SALT = 7;
const staySlots = (hour, v) => Math.round(39 - 1.5 * (hour - 7) + .8 * ((v >> 2) - 7.5));
const share = (table, rank) => { for (const [x, n] of table) if ((rank -= n) < 0) return x; return table.at(-1)[0]; };
const leaveHour = code => share(LEAVE_HOUR, (code * 37) & 63);
export const commuteSlots = code => share(COMMUTE, (code * 45 + 11) & 63);
// The door-to-door walk must fit one whole quarter hour, including the
// street detour. These are the regional walk estimates, not measured routes.
// Count only a real school or workplace, never the fallback at home.
export function shortWalk(t, i, jobs) {
  if (!t.school[i] && (!t.work[i] || t.work[i] === t.home[i] || SEEKING.test(jobs[t.job[i]]))) return false;
  const km = Math.hypot(t.x[i] - t.dx[i], t.z[i] - t.dz[i]) / 1000;
  return km <= WALK_SURE && walkHours(km) <= .25;
}
// 이동의 앞 절반은 떠나는 곳, 뒤 절반은 닿는 곳에 있다. 15분짜리 이동은 떠나는 곳에만 있다
const travel = (from, slots, a, b) => slots > 1 ? [[from + ((slots + 1) >> 1), a], [from + slots, b]] : [[from + slots, a]];
// 역할 부호: 0 동네, 1 평일에 일함, 2 학생, 3 주말에도 일함. 3은 토요일마다 일하고 SUNDAY 몫은 일요일과 공휴일에도 일한다.
// 대신 평일에 하루(일요일에도 일하면 이틀)를 쉰다. 누가 3인지는 scripts/bake-work-hours.mjs가 정한다.
// 일요일이 토요일의 .4인 것은 2023년 근로환경조사(토 26.9 %, 일 10.7 %)
export const WEEKEND = 3, SUNDAY = .4;
export const sundayWorker = code => ((code * 23) & 63) < Math.round(SUNDAY * 64);
function works(code, weekend, dow) {
  const role = (code >> 6) & 3;
  if (role !== WEEKEND) return role === 1 && !weekend;
  const sunday = sundayWorker(code), off = (code & 255) % 5;
  if (weekend) return dow === 6 || sunday;
  return dow !== 1 + off && !(sunday && dow === 1 + (off + 2) % 5);
}
// 근무 시간대(code의 9번째 비트부터): 0 낮, 1 저녁까지, 2 밤새. 자정을 넘는 근무라 96을 넘는 칸까지 적고 schedule이 오늘과 어제에서 잘라 쓴다.
//   저녁조는 13:30~14:45에 시작해 22:15~23:00에, 야간조는 21:30~22:15에 시작해 이튿날 6:30~7:15에 끝난다 (시각은 추정)
export const LATE = 1, NIGHT = 2;
export const shiftOf = code => code >> 8;
// 역할 0(일하지 않음)에 적힌 저녁조 부호는 아침 산책을 하는 어르신이다. 누구인지는 scripts/bake-work-hours.mjs가 정한다.
//   WALK_DAYS 몫의 날에 6:00~7:00에 나가 45~75분 걷는다. 날의 몫과 시각은 추정이다: 나이별 운동 시간대의 공표값은 찾지 못했다
export const WALK_DAYS = .5;
const walker = code => shiftOf(code) === LATE && !((code >> 6) & 3);
const morningWalk = (code, v) => walker(code) && ((v * 27 + 5) & 63) < WALK_DAYS * 64 ? [[24 + v % 5, HOME], [27 + v % 5 + (v >> 2) % 3, WALK]] : [];
// 직장인의 끼니. 예전엔 일하는 사람이 모두 거리로 나와 정오의 거리가 직장인으로 가득 찼다.
//   주로 먹는 곳: 회사 밖 음식점 34.5 %, 편의점 음식 14.0, 구내식당 38.1, 싸 온 도시락 5.7(잡코리아 2020년 7월, 731명), 나머지는 배달로 본다. 2024년 11월 조사(엠브레인 1,000명)의
//   구내식당 보유 60.3 %와 이용 횟수로 셈하면 구내식당은 40 %로 거의 같다. 사람마다 먹는 곳은 늘 같고, 밖에 있는 시간(음식점 45분, 편의점 15분)은 추정이다
export const EAT_OUT = [.345, .14];
export const lunchPlace = code => { const u = ((code * 27 + 9) & 63) / 64; return u < EAT_OUT[0] ? 0 : u < EAT_OUT[0] + EAT_OUT[1] ? 1 : 2; };
const mealRows = (at, code) => [[[at, WORK], [at + 3, LUNCH]], [[at, WORK], [at + 1, LUNCH], [at + 2, CANTEEN]], [[at, WORK], [at + 2, CANTEEN]]][lunchPlace(code)];
function shiftRows(code, day, walk) {
  const v = (code + day * 13) & 63, trip = walk ? 1 : commuteSlots(code), late = shiftOf(code) === LATE;
  const start = late ? 54 + v % 6 : 86 + v % 4, end = late ? 89 + (v >> 4) : start + 36;
  const rows = [[start - trip, HOME], ...travel(start - trip, trip, LEAVE, ARRIVE)];
  if (late) rows.push(...mealRows(71 + v % 5, code));
  return [...rows, [end, WORK], ...travel(end, trip, RETURN, BACK)];
}
function shiftDay(code, day, weekend, dow, walk) {
  const v = (code + day * 13) & 63, known = Number.isInteger(dow), before = known ? (dow + 6) % 7 : undefined;
  const today = works(code, weekend, dow) ? shiftRows(code, day, walk) : [];
  // 어제가 평일인 공휴일이었는지는 모른다: 요일로만 본다
  const night = works(code, known ? before % 6 === 0 : weekend, before) ? shiftRows(code, day - 1, walk).filter(([end]) => end > 96).map(([end, a]) => [end - 96, a]) : [];
  const rows = [...night], next = today[0]?.[0] ?? 96, out = shiftOf(code) === LATE ? 40 + v % 6 : 64 + v % 6;
  if (v % 3 === 0 && out + 3 < next && out > (rows.at(-1)?.[0] ?? 0)) rows.push([out, HOME], [out + 3, OUT]);
  for (const [end, a] of today) { rows.push([Math.min(end, 96), a]); if (end >= 96) break; }
  if (!rows.length || rows.at(-1)[0] < 96) rows.push([96, HOME]);
  return rows;
}
// 쉬는 날의 외출. 서울 모형이 주말 생활인구에 맞춘 값(citizen-sim.js WEEKEND)과 같은 분포를 쓴다: 나가는 몫, 나가는 시각의 평균과 흩어짐, 머무는 시간의 최소와 폭(h).
//   예전엔 모두가 아침 8:30~14:45에 75분, 17:00~20:45에 한 시간씩 나가 오후 4시 거리가 비었다. 가족은 부호가 같아 함께 나간다
//   시작 화면이 이 파일을 받으므로 큰 citizen-sim.js를 불러오지 않고 값을 적어 둔다(같은 값인지는 tests/population-stream.mjs가 본다)
export const WEEKEND_OUT = { o1: [.768, 12.158, 2.664, 1.896, 3.566], o2: [.364, 18.743, .896, 1.854, 1.648] };
// 평일에 일하지 않는 사람의 외출. 나가는 몫은 서울 모형(citizen-sim.js daySchedule)의 은퇴와 가사 시민의 가운데 값이고, 시각을 더 넓게 흩었다 (모두 추정).
//   예전엔 모두가 날마다 꼭 두 번씩(8:30~14:45에 75분, 17:00~20:45에 한 시간) 나가, 오후 4시 반에는 아무도 없고 하루 종일 집에 있는 사람도 없었다
export const WEEKDAY_OUT = [[.62, 10.6, 1.1, .8, 1.2], [.3, 15, 1, .6, .8], [.37, 18.2, 1.3, .6, 1.2]];
// 외출마다 [나가는지, 시각, 길이]를 가르는 해시의 곱과 더하기
const OUT_HASH = [[37, 11, 23, 7, 13, 29], [45, 3, 29, 17, 51, 41], [19, 37, 53, 23, 11, 5]];
function homeDay(v, walk, outs, from, skip = 0) {
  const u = (k, c) => (((v * k + c) & 63) + .5) / 64, spread = x => Math.log(x / (1 - x)) / 1.702, q = h => Math.round(h * 4), rows = [...walk];
  let last = walk[walk.length - 1]?.[0] ?? from;
  outs.forEach(([p, m, s, d, w], i) => {
    const [a1, b1, a2, b2, a3, b3] = OUT_HASH[i + skip];
    if (u(a1, b1) >= p) return;
    const a = Math.max(last + 1, q(m + s * spread(u(a2, b2)))), b = Math.min(94, a + Math.max(3, q(d + w * u(a3, b3))));
    if (b - a >= 3) { rows.push([a, HOME], [b, OUT]); last = b; }
  });
  return [...rows, [96, HOME]];
}
// 일요일 예배와 미사. 2025년 종교인식조사(한국리서치, 18세 이상 전국 웹 조사 22회 합산): 개신교 20 %와 천주교 11 % 가운데 매주 참여하는 63 %와 34 %, 곧 16.3 %가 매주 간다.
//   가족은 부호가 같아 함께 간다. 일요일에 일하는 사람과 저녁, 야간조는 가지 않으므로 가족의 몫 BELIEVER를 그만큼 높게 둔다. 4분의 1은 9시, 나머지는 10시 반에서 11시에 시작하고 75분 동안 안에 있다가 0~1시간 45분 바깥일을 보고 돌아온다 (시각과 길이는 추정).
//   이날 낮의 다른 외출은 하지 않는다. 가끔 가는 사람, 나이별 차이, 토요일 미사, 절은 넣지 않았고 교회의 위치도 자료에 없어 집 둘레로 둔다
export const BELIEVER = .19;
export const believer = code => (((code & 63) * 29 + 17) & 63) < Math.round(BELIEVER * 64);
function sunday(v, walk) {
  const from = v % 4 ? 41 + (v >> 2) % 3 : 35, after = (v * 11 >> 2) % 8;
  const rows = [...walk, [from, HOME], [from + 1, BACK], [from + 6, WORSHIP]];
  if (after) rows.push([from + 6 + after, OUT]);
  return homeDay(v, [...rows, [from + 7 + after, BACK]], [WEEKEND_OUT.o2], 28, 1);
}
const dayOff = (code, v, walk, from, dow) => dow === 0 && believer(code) ? sunday(v, walk) : homeDay(v, walk, [WEEKEND_OUT.o1, WEEKEND_OUT.o2], from);
// dow: 0 일요일 ~ 6 토요일. 없으면 평일은 일하는 날, 쉬는 날은 일요일로 본다
export function schedule(code, day, weekend, vacation, dow, onFoot = false) {
  if (pupil(code) >= 0) return weekend ? dayOff(code, (code + day * 13) & 63, [], 28, dow) : pupilDay(code, day, vacation, dow, onFoot ? 1 : 2);
  if (farmer(code)) return farmDay(code, day, weekend, dow);
  if (shiftOf(code) && !walker(code)) return shiftDay(code, day, weekend, dow, onFoot);
  const work = works(code, weekend, dow), v = (code + day * 13) & 63;
  // w: 날마다 다른 0~63. v는 부호를 따라 고르게 늘어나 나서는 시(時)와 맞물리므로 따로 섞는다
  const w = Math.imul((code & 63) + day * 64 + SALT, 0x9e3779b1) >>> 26, usual = commuteSlots(code), shift = v % 5;
  // Keep the employer's hours. A shorter walk lets the resident leave
  // later and get home earlier, without moving lunch or dismissal.
  const start = leaveHour(code) * 4 + w % 4 + usual, trip = onFoot ? 1 : usual;
  const end = start + staySlots(leaveHour(code), w);
  const lunch = 47 + shift, home = end + trip;
  if (work) {
    const rows = [[start - trip, HOME], ...travel(start - trip, trip, LEAVE, ARRIVE)];
    if (lunch > start + 3) rows.push(...mealRows(lunch, code));
    rows.push([end, WORK], ...travel(end, trip, RETURN, BACK));
    if (v % 3 === 0 && home < 86) {
      // 집에 들렀다가 1~3시간 뒤에 45분~1시간 45분 나간다 (추정). 예전엔 모두 20:45~21:30이라 그 앞뒤로는 아무도 없었다
      const out = Math.min(88, home + 4 + (v * 11 >> 2) % 9);
      rows.push([out, HOME], [Math.min(94, out + 3 + (v * 7 >> 3) % 5), OUT]);
    }
    return [...rows, [96, HOME]];
  }
  const walk = morningWalk(code, v);
  return weekend ? dayOff(code, v, walk, 28, dow) : homeDay(v, walk, WEEKDAY_OUT, 32);
}

// 농부의 하루. 역할 2(학생)에 저녁조 부호를 적어 나타낸다. 누구인지는 scripts/bake-work-hours.mjs가 정한다.
//   하루 농사일: 농번기 6.7시간, 농한기 3.2시간(한국농촌경제연구원 농촌 주민 조사, 농사짓는 응답자 385명). 2023년 여성농업인 실태조사도 여성 6.2와 2.9, 남성 7.2와 3.6시간이다.
//   농번기는 4 ~ 10월, 농한기는 11 ~ 3월(통계청 고용동향의 구분). 점심은 집에서 먹고, 6 ~ 8월에는 한낮 더위를 피해 늦게 다시 나간다.
//   시각과 한 주에 하루 쉬는 것은 추정이다. 예전엔 농부도 회사원처럼 1년 내내 평일에 9.6시간씩 일하고 주말에 쉬었다
export const FARM_BUSY = [90, 304], FARM_HOT = [151, 243];
export const farmer = code => shiftOf(code) === LATE && ((code >> 6) & 3) === 2;
function farmDay(code, day, weekend, dow) {
  const v = (code + day * 13) & 63, u = (v * 27 + 5) & 63, off = (code & 63) % 7, inside = ([a, b]) => day >= a && day < b;
  // 일요일에 쉬는 사람이 가장 많다: 일곱 가운데 셋은 일요일, 넷은 월요일부터 목요일에 하루
  const free = off < 3 ? 0 : off - 2, busy = inside(FARM_BUSY);
  if (Number.isInteger(dow) ? dow === free : weekend && !free) return weekend ? dayOff(code, v, [], 32, dow) : homeDay(v, [], WEEKDAY_OUT, 32);
  // [나가는 칸, 돌아오는 칸]: 오전과 오후
  const am = busy ? [24 + v % 6, 41 + (u >> 2) % 4] : [36 + v % 5, 42 + (u >> 2) % 4], back = busy ? inside(FARM_HOT) ? 63 : 57 : 56;
  const pm = [back + (v >> 2) % 4, back + (busy ? 11 : 7) + (u >> 4)], rows = [];
  for (const [a, b] of [am, pm]) rows.push([a - 1, HOME], [a, LEAVE], [b, WORK], [b + 1, RETURN]);
  // 저녁 볼일은 다른 일꾼과 같은 몫
  if (v % 3 === 0) { const out = pm[1] + 5 + (u >> 3) % 4; rows.push([out, HOME], [out + 3 + (u >> 4), OUT]); }
  return [...rows, [96, HOME]];
}

// 학생의 하루. 초등학생은 역할 2, 중학생은 역할 2에 야간조 부호, 고등학생은 역할 0에 야간조 부호를 적어 나타낸다(scripts/bake-work-hours.mjs).
//   예전엔 7세도 18세도 똑같이 14:00~17:00에 학교를 나섰고, 아무도 학원에 가지 않았다.
//   학원에 다니는 몫과 주당 시간: 2025년 초중고 사교육비 조사(2026-03-12 발표) 초 84.4 % 7.4시간, 중 73.0 % 7.2, 고 63.0 % 6.6. 다니는 사람은 정해져 있고 평일 닷새 가운데 나흘 간다.
//   하교 시각(초 13:00~15:15, 중 15:30~16:15, 고 16:30~17:15), 학원에 가는 때와 요일은 추정이다. 자율학습과 주말 학원은 넣지 않았다. 밤 10시 전에 끝난다(서울의 학원 교습 시간 제한)
//   방학에는 같은 사람이 낮에 다닌다. 학원의 위치는 자료에 없어 집 가까이에 있는 것으로 둔다
export const ACADEMY_JOIN = [.844, .73, .63];
export const pupil = code => { const role = (code >> 6) & 3, shift = shiftOf(code); return shift === NIGHT ? role === 2 ? 1 : role ? -1 : 2 : !shift && role === 2 ? 0 : -1; };
// [수업이 끝나는 칸의 처음, 폭], [학원에 들어가는 칸의 처음, 폭], 머무는 칸
const PUPIL = [[52, 10, 60, 6, 8], [62, 4, 68, 6, 9], [66, 4, 74, 4, 10]];
export const goesTo = (code, day, dow) => ((code * 37 + 5) & 63) < Math.round(ACADEMY_JOIN[pupil(code)] * 64) && ((Number.isInteger(dow) ? dow : day) + (code & 63)) % 5 !== 0;
function pupilDay(code, day, vacation, dow, trip) {
  const v = (code + day * 13) & 63, level = pupil(code), [e, ew, a, aw, stay] = PUPIL[level], rows = [], goes = goesTo(code, day, dow);
  const end = e + ((code & 63) * ew >> 6), start = 32 + v % 3;
  if (vacation) {
    if (!goes) return homeDay(v, [], WEEKDAY_OUT, 32);
  } else rows.push([start - trip, HOME], ...travel(start - trip, trip, LEAVE, ARRIVE), [end, SCHOOL], ...travel(end, trip, RETURN, BACK));
  if (goes) {
    const from = vacation ? 40 + v % 16 : Math.max(end + 4, a + v % aw), till = from + stay + (v >> 4) % 2;
    rows.push([from - 1, HOME], [from, BACK], [till, ACADEMY], [till + 1, BACK]);
    if (vacation) return homeDay(v, rows, [WEEKDAY_OUT[2]], 32); // 저녁 외출은 다른 아이와 같다
  } else if (v % 3 === 0) rows.push([end + 6 + (v >> 2) % 8, HOME], [end + 9 + (v >> 2) % 8 + (v >> 5), OUT]);
  return [...rows, [96, HOME]];
}

// One resident's day as routine rows: [from h, to h, activity, place, crowd, indoors, activity]
// 두 시간 넘는 외출은 한 가지 일이 아니다: 장보기, 카페, 공원으로 나눈다 (순서와 길이는 추정)
const LONG_OUT = ['errand_shop','cafe_break','park_leisure'];
export function dayRows(steps) {
  let start = 0;
  return steps.flatMap(([end,a]) => {
    if (a === OUT && end - start*4 > 8) {
      const from = start*4, n = Math.min(3, Math.round((end-from)/6)), cut = i => (from + Math.round((end-from)*i/n))/4;
      start = end/4;
      return Array.from({length:n}, (_,i) => [cut(i), cut(i+1), LONG_OUT[i], 'home', 1, 0, LONG_OUT[i]]);
    }
    const moving = a >= LEAVE && a <= BACK;
    const row = [start, end/4, actions[a], a === ACADEMY ? 'leisure' : (moving ? a <= ARRIVE : atDestination[a]) ? 'work' : 'home', moving ? 1.3 : 1, +!visible[a], actions[a]];
    start = end/4;
    return [row];
  });
}

// clock.bin: 40만 명의 평일 부호, 쉬는 날 부호, 근무 시간대. 셋째 줄이 없는 예전 파일은 모두 낮 근무로 읽는다
// The built game reads only the head: how many people have each code (two rows of 768 u32, scripts/pack-chunks-v2.mjs). The codes of
// the people near the player then come with their home tiles (put, codeBlock).
export function clock(bytes, walks) {
  const total = 400000, CODES = 768, head = bytes.length === CODES * 8;
  if (!head && bytes.length !== 2 * total && bytes.length !== 3 * total) throw Error('Invalid census length');
  // A daily timeline is a pure function of its code. Precount once, then
  // advance exactly the same population in one operation per code.
  const shift = bytes.subarray(2 * total);
  const sets = head ? [new Uint16Array(total), new Uint16Array(total)] : [bytes.subarray(0,total), bytes.subarray(total,2*total)].map(set => Uint16Array.from(set, (code,i) => code + 256 * (shift[i] || 0)));
  const sizes = sets.map((set, k) => {
    if (head) return new Uint32Array(bytes.slice(k * CODES * 4, (k + 1) * CODES * 4).buffer);
    const n = new Uint32Array(CODES);
    for (const code of set) n[code]++;
    return n;
  });
  // rows: weekday, day off and shift bytes of the people of one tile, in the order of the tile
  function put(index, rows) {
    const n = index.length;
    if (rows?.length !== 3 * n) throw Error('Invalid census codes');
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) sets[k][index[i]] = rows[k * n + i] + 256 * rows[2 * n + i];
  }
  // The optional index stores counts only. Both copies of the same
  // household member derive their route from the same integer anchors.
  // Only codes with a short walk get a second schedule.
  const groups = [];
  if (walks) {
    for (let c = 0; c < CODES; c++) {
      for (let k = 0; k < 2; k++) {
        const n = walks[k]?.[c];
        if (!Number.isInteger(n) || n < 0 || n > sizes[k][c]) throw Error('Invalid walk count');
      }
      if (walks[0][c] || walks[1][c]) groups.push(c);
    }
  }
  const lookup = new Uint8Array(CODES * (walks ? 2 : 1));
  let prev, stats, plans, codes;
  function advance({ day, slot, weekend, vacation, dow }) {
    const key = [day,+weekend,+vacation,dow].join('/');
    if (key === prev && stats.slot === slot) return stats;
    const index = weekend ? 1 : 0;
    if (key !== prev) {
      codes = sets[index];
      plans = Array.from({ length: CODES }, (_, c) => schedule(c, day, weekend, vacation, dow));
      for (const c of groups) plans[c + CODES] = schedule(c, day, weekend, vacation, dow, true);
    }
    const counts = new Uint32Array(actions.length);
    for (let c = 0; c < CODES; c++) {
      const a = plans[c].find(([end]) => slot < end)[1];
      lookup[c] = a;
      counts[a] += sizes[index][c];
    }
    for (const c of groups) {
      const n = walks[index][c];
      const a = plans[c + CODES].find(([end]) => slot < end)[1];
      lookup[c + CODES] = a;
      counts[lookup[c]] -= n;
      counts[a] += n;
    }
    prev = key;
    stats = { total, day, slot, weekend, vacation, home: counts[HOME], school: counts[SCHOOL]+counts[ACADEMY],
      work: counts[WORK]+counts[CANTEEN], outside: counts[OUT]+counts[LUNCH]+counts[WALK]+counts[WORSHIP], transit: counts[4]+counts[5]+counts[6]+counts[7] };
    return stats;
  }
  const codeAt = (i, walk) => codes[i] + (walk && walks ? CODES : 0);
  const stateAt = (i, walk) => lookup[codeAt(i, walk)];
  const plan = (i, walk) => dayRows(plans[codeAt(i, walk)]);
  return { head, put, stateAt, advance, plan, codesOf: index => sets.map(set => set[index]), get stats() { return stats; } };
}

// Codes of the people of 2 x 2 tiles in one file: u32 number of tiles, for each i32 x, z and u32 people, then the rows of put()
export const codeBlock = key => 'c' + key.split('_').map(v => Math.floor(v / 2)).join('_');
export function decodeCodes(buf) {
  const h = new Int32Array(buf, 0, 1 + 3 * new Int32Array(buf, 0, 1)[0]), out = new Map();
  let at = h.byteLength;
  for (let i = 1; i < h.length; i += 3) { out.set(h[i] + '_' + h[i+1], new Uint8Array(buf, at, 3 * h[i+2])); at += 3 * h[i+2]; }
  if (at !== buf.byteLength) throw Error('Invalid census codes');
  return out;
}

// 나이와 성별에 맞춘 일자리. 표본은 20대가 모두 같은 비율로 일하고(20 ~ 24세 57.6 %, 조사 42.3), 60세가 되면 취업자가 뚝 줄었다(남 82.7 -> 49.8 %).
//   조사: 경제활동인구조사 2025년 11월 고용동향(20 ~ 50대)과 고령층 부가조사 2026년 5월(55 ~ 79세). 조사에 맞게 [나이 미만, 남, 여]의 몫만
//   일하지 않는 사람에게 일을 주거나(+) 일하는 사람을 쉬게 한다(-). 20대와 60 ~ 74세를 5세 묶음의 남녀로 나눈 몫은 추정이다.
//   일과 일터는 같은 4 km 타일에서 일하는 같은 성별, 비슷한 나이의 사람에게서 빌린다. 집과 일터가 한 타일이라 표본 파일을 다시 굽지 않는다.
export const JOB_FIT = [[20, 0, 0], [25, -.43, -.05], [30, .25, .48], [40, .25, -.015], [50, .48, -.061], [60, .29, -.029], [65, .53, .342], [70, .31, .215], [75, .19, .13], [200, 0, 0]];
// 일을 찾는 사람. 표본은 60대의 실업률이 6 %를 넘는다(조사는 60세 이상 1.2 %). 조사의 실업률(2025년 11월: 20 ~ 24세 4.8 %, 25 ~ 29세 5.8, 30대 2.9, 40대 1.8, 50대 1.4)에
//   맞게 [나이 미만, 계속 찾는 몫]만 남기고, 나머지는 일을 찾지 않는 사람이 된다(대학생, 가사, 은퇴는 idleJob이 정한다)
export const SEEK_FIT = [[20, 1], [25, .46], [30, 1], [40, .85], [50, .92], [60, .76], [200, .225]];
const roll = (n, k) => { let h = Math.imul(n ^ k, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; };
const peers = age => age < 35 ? 0 : age < 60 ? 1 : 2; // 일을 빌리는 나이 묶음
// 농부. 표본에서는 취업자의 0.0 %만 농사를 지었다(조사 4.5 %: 2026년 1 ~ 10월 평균 130만 명, 20대 3.5만, 30대 4.8만, 40대 7.7만, 50대 16.5만, 60세 이상 97.4만).
//   면, 읍, 구가 없는 시의 동에 사는 사무, 장치조작, 단순노무 일꾼 가운데 [나이 미만, 면, 읍, 동]의 몫이 농부가 된다. 나이별 수와 동에 사는 농가 32.3 %(2025년 농림어업총조사)에
//   맞췄고, 면과 읍을 나눈 몫은 추정이다. 작목은 농가 비율(논벼와 식량작물 50.9 %, 채소 20.5, 과수 17.1)을 따르고 나머지는 축산과 화훼로 나눴다(추정).
//   논밭의 위치는 자료에 없어 집에서 200 ~ 900 m 떨어진 곳으로 둔다(추정). 한 집은 같은 땅에서 같은 농사를 짓는다
export const FARM_FIT = [[20, 0, 0, 0], [30, .16, .08, .02], [40, .13, .07, .015], [50, .16, .08, .017], [60, .28, .14, .033], [200, .95, .55, .17]];
export const CROPS = [['곡식작물 재배원', .509], ['채소작물 재배원', .714], ['과수작물 재배원', .885], ['육우 사육자', .94], ['화훼작물 재배원', .97], ['돼지 사육자', 1]];
let dongList, land, crops, canFarm;
function farm(t, { job, dong }) {
  if (dong !== dongList) {
    dongList = dong; land = dong.map(d => /면$/.test(d) ? 1 : /읍$/.test(d) ? 2 : /구\s|^(서울|부산|대구|인천|광주|대전|울산)/.test(d) ? 0 : 3);
    crops = CROPS.map(([j, u]) => [job.indexOf(j), u]).filter(([j]) => j >= 0);
    canFarm = job.map(j => !SEEKING.test(j) && /^(사무|장치조작|단순노무)$/.test(occOf(j)));
  }
  if (!crops.length) return t;
  for (let i = 0; i < t.id.length; i++) {
    const where = land[t.dong[i]], age = t.sexage[i] & 127;
    if (!where || !t.work[i] || !canFarm[t.job[i]] || roll(t.id[i], 0x3c6ef35f) / 4294967296 >= FARM_FIT.find(r => age < r[0])[where]) continue;
    const home = t.household[i], u = roll(home, 0x7f4a7c15) / 4294967296, turn = roll(home, 0x19660d) / 4294967296 * 2 * Math.PI, far = 200 + roll(home, 0x3c6ef) % 700;
    // 집이 있는 타일 안에 머문다: 넘으면 반대쪽 땅으로. 옛 일터 타일의 줄도 같은 땅을 가리킨다
    const at = (v, d) => { const w = Math.round(v + d); return Math.floor(w / 4000) === Math.floor(v / 4000) ? w : Math.round(v - d); };
    t.dx[i] = at(t.x[i], far * Math.cos(turn)); t.dz[i] = at(t.z[i], far * Math.sin(turn));
    t.work[i] = t.home[i]; t.job[i] = crops.find(c => u < c[1])[0];
  }
  return t;
}
// 성별과 나이에 맞는 직업. 표본에서는 일하는 여성의 7.4 %가 장치와 기계를 다루고(통계 2.2 %) 서비스직은 12.9 %(18.6 %)뿐이며, 남성은 사무직이 20.7 %(15.0 %)였다.
//   여성은 장치조작과 기능원, 남성은 전화 상담원, 비서, 사무 보조원, 경비원의 일부가 모자란 일로 옮긴다. 일터의 자리는 그대로다.
//   직업 대분류 남녀 비율(ko-personas-tables.json kscoNat)과 2025년 상반기 지역별고용조사의 중분류(여성 조리와 음식 8.9 %, 돌봄과 보건 5.7, 매장 판매 6.9. 남성 3.8, -, 4.3.
//   15 ~ 29세 조리와 음식 12.2, 50대 6.1)에 맞췄다. 나이별 몫과 직업 이름의 무게는 추정이다
const NEW_JOBS = {
  food: { '한식 조리사': 5, '음식 서비스 종사원': 3, '분식 조리사': 1, '커피 조리사': 1 }, cafe: { '음식 서비스 종사원': 4, '커피 조리사': 4, '음료 서비스 종사원': 2 },
  care: { '요양 보호사': 5, '간병인': 1, '노인 및 장애인 돌봄 서비스 종사원': 2, '그 외 돌봄 및 보건 서비스 종사원': 2 }, sale: { '그 외 상점 판매원': 6, '매장 계산원': 4 },
  hair: { 미용사: 7, '피부 관리사': 3 }, help: { '주방 보조원': 1 }, drive: { '택시 운전원': 4, '경\u00b7소형 화물차 운전원': 4, '승용차 및 승합차 운전원': 2 }, build: { '내장 목공': 3, '상\u00b7하수 배관공': 3, '그 외 자동차 정비원': 4 },
};
// [나이 미만, 옮기는 몫(여성: 장치조작과 기능원, 사무 보조. 남성: 사무 보조, 경비원), 갈 곳의 무게]
export const JOB_SWAP = [
  [[30, .8, .35, { drive: 1, build: .5, cafe: 6, sale: 3 }], [60, .8, .35, { food: 3, sale: 2.5, drive: 2.5, build: 2 }], [200, .8, .35, { food: 1.5, sale: 2.5, drive: 4, build: 2 }]],
  [[30, .67, .4, { cafe: 6, sale: 3, hair: 1 }], [40, .67, 0, { food: 2, care: .5, sale: 4, hair: 3.5 }], [50, .67, 0, { food: 2, care: 2.5, sale: 3, hair: 2, help: .5 }],
    [60, .67, 0, { food: 2, care: 3.3, sale: 2.7, hair: 1, help: 1 }], [200, .67, 0, { food: .8, care: 6.2, sale: 2.2, hair: .3, help: .5 }]],
];
let swapList, leaves, goals;
const draw = (u, table) => { let s = u * Object.values(table).reduce((a, b) => a + b, 0); for (const k in table) if ((s -= table[k]) < 0) return k; return Object.keys(table)[0]; };
function swapJobs(t, { job }) {
  if (job !== swapList) {
    swapList = job; goals = {}; for (const g in NEW_JOBS) for (const j in NEW_JOBS[g]) goals[j] = job.indexOf(j);
    // 1: 사무 보조, 2: 경비원, 3: 장치조작과 기능원
    leaves = job.map(j => SEEKING.test(j) ? 0 : /^(전화 상담원|일반 비서|관리 비서|사무 보조원)$/.test(j) ? 1 : /경비원$/.test(j) ? 2 : /^(장치조작|기능원)$/.test(occOf(j)) ? 3 : 0);
  }
  for (let i = 0; i < t.id.length; i++) {
    const from = leaves[t.job[i]], f = t.sexage[i] >> 7, age = t.sexage[i] & 127;
    if (!from || !t.work[i] || from === (f ? 2 : 3)) continue;
    const [, a, b, to] = JOB_SWAP[f].find(r => age < r[0]), u = k => roll(t.id[i], k) / 4294967296;
    if (u(0x5be0cd19) >= (from === (f ? 3 : 1) ? a : b)) continue;
    const j = goals[draw(u(0x1f83d9ab), NEW_JOBS[draw(u(0x6b08e647), to)])];
    if (j >= 0) t.job[i] = j;
  }
  return t;
}
let jobList, borrow, seek, idle;
function fitJobs(t, jobs) {
  // 구직자의 예전 일과 군 복무는 빌려주지 않고, 병사는 쉬게 하지 않는다
  if (jobs !== jobList) { jobList = jobs; seek = jobs.map(j => SEEKING.test(j)); borrow = jobs.map((j, n) => !seek[n] && !/병사$/.test(j)); idle = jobs.indexOf('무직'); }
  const cell = v => Math.floor(v / 4000), lend = Array.from({ length: 6 }, () => []), wait = [];
  for (let i = 0; i < t.id.length; i++) {
    const age = t.sexage[i] & 127, f = t.sexage[i] >> 7;
    if (idle >= 0 && seek[t.job[i]] && roll(t.id[i], 0x51ed270b) / 4294967296 >= SEEK_FIT.find(r => age < r[0])[1]) { t.work[i] = 0; t.job[i] = idle; continue; }
    if (age < 20 || age > 79) continue;
    const share = JOB_FIT.find(r => age < r[0])[1 + f], picked = roll(t.id[i], 0x2c1b3c6d) / 4294967296 < Math.abs(share);
    if (!t.work[i]) { if (share > 0 && picked && !t.school[i]) wait.push(i); continue; }
    if (!borrow[t.job[i]]) continue;
    // 집 타일과 일터 타일에 모두 적힌 사람도 같은 번호로 정하므로 두 곳의 답이 같다. 옛 일터의 좌표는 어느 타일의 줄인지 알려 주므로 남긴다
    if (share < 0 && picked && idle >= 0) { t.work[i] = 0; t.job[i] = idle; }
    else lend[2 * peers(age) + f].push(i);
  }
  for (const i of wait) {
    const x = cell(t.x[i]), z = cell(t.z[i]), pool = lend[2 * peers(t.sexage[i] & 127) + (t.sexage[i] >> 7)];
    let best = -1, near = Infinity;
    // 몇 사람 가운데 일터가 집에서 가장 가까운 사람의 일을 빌린다
    for (let k = 0, hit = 0; k < 12 && hit < 4 && pool.length; k++) {
      const j = pool[roll(t.id[i], 0x9e37 + k) % pool.length];
      if (cell(t.dx[j]) !== x || cell(t.dz[j]) !== z) continue;
      hit++;
      const d = Math.hypot(t.dx[j] - t.x[i], t.dz[j] - t.z[i]);
      if (d < near) { near = d; best = j; }
    }
    if (best >= 0) { t.work[i] = t.work[best]; t.job[i] = t.job[best]; t.dx[i] = t.dx[best]; t.dz[i] = t.dz[best]; }
  }
  return t;
}
// meta: 표본 색인. 주지 않으면 파일에 적힌 그대로다
export function decodeTile(buf, meta) {
  const n = buf.byteLength / 65;
  if (!Number.isInteger(n)) throw Error('Invalid census tile');
  let offset = 0;
  const get = T => {
    const a = new T(buf,offset,n);
    offset += a.byteLength;
    return a;
  };
  const [index,id,x,z,dx,dz,household,spouse,mother,father,home,work] = Array.from({length:12}, () => get(Int32Array));
  const [job,dong,school,unit,...chars] = Array.from({length:8}, () => get(Uint16Array));
  const tile = { index,id,x,z,dx,dz,household,spouse,mother,father,home,work,job,dong,school,unit,chars,sexage:get(Uint8Array) };
  if (meta) {
    swapJobs(farm(fitJobs(tile, meta.job), meta), meta);
    if (meta.walks) {
      tile.walk = new Uint8Array(n);
      for (let i = 0; i < n; i++) tile.walk[i] = +shortWalk(tile, i, meta.job);
    }
  }
  return tile;
}

export const tileKey = (x,z) => Math.floor(x/8)+'_'+Math.floor(z/8);
// Geometry in the census uses integer metres. Round before dividing so
// projection error at exactly -4000 or 4000 m cannot select a neighbour.
export function homeCell(p,toX,toZ) {
  return tileKey(Math.round(toX(p.lon))/500, Math.round(toZ(p.lat))/500);
}
export function localRows(tile, meta, sim, requested, result) {
  const t = tile;
  for (let i=0; i<t.id.length; i++) {
    const a = sim.stateAt(t.index[i], t.walk?.[i]);
    if (!visible[a] || (t.sexage[i]&127)<7) continue;
    const away = atDestination[a];
    const x = Math.floor((away?t.dx:t.x)[i]/500), z = Math.floor((away?t.dz:t.z)[i]/500);
    const key = x+','+z;
    if (!requested.has(key)) continue;
    const list = result[key] ||= [];
    if (list.length >= 128) continue;
    list.push(censusRow(t,meta,sim,i,a));
  }
}

// The player can be away, asleep or outside the street visibility cap.
export function censusRow(t,meta,sim,i,a = sim.stateAt(t.index[i], t.walk?.[i])) {
  const O = meta.origin, id = t.id[i];
  const point = (x,z,label) => ({ lat: O.lat-z/O.kz, lon: O.lon+x/O.kx, label });
  const dong = meta.dong[t.dong[i]], school = meta.school[t.school[i]], job = meta.job[t.job[i]];
  // 표본은 '전직 ..., 현재 구직중'인 사람에게도 직장을 적어 둔다. 다니는 직장이 아니므로 비운다(출근 부호는 clock.bin에서 뺐다)
  const work = SEEKING.test(job) ? 0 : t.work[i], [dx,dz] = !work && !t.school[i] ? [t.x[i],t.z[i]] : [t.dx[i],t.dz[i]];
  // OUT is one clock code but dayRows can split it into a shop, cafe and
  // park visit. Give new and returning walkers the same phase as their plan.
  const plan = sim.plan(t.index[i], t.walk?.[i]);
  let act = actions[a];
  if (a === OUT) {
    const hour = sim.stats?.slot / 4;
    const phase = plan.find(r => r[0] <= hour && hour < r[1])?.[2];
    if (LONG_OUT.includes(phase)) act = phase;
  }
  return { id, age:t.sexage[i]&127, female:t.sexage[i]>127, job, school,
    name:String.fromCharCode(...t.chars.map(c => c[i]).filter(Boolean)), household:t.household[i],
    ...(t.walk?.[i] && (a === LEAVE || a === RETURN) && (school || work) ? { commute: 'walk', walkTo: a === LEAVE ? [dx,dz] : [t.x[i],t.z[i]] } : {}),
    spouse:t.spouse[i], mother:t.mother[i], father:t.father[i], home:t.home[i], work,
    unit:t.unit[i]>>3, members:t.unit[i]&7, act, plan, day:sim.stats?.day, rest:sim.stats?.weekend,
    anchors:{ home:point(t.x[i],t.z[i],dong), work:point(dx,dz,meta.schoolName[t.school[i]] || (work?job:dong)) } };
}
