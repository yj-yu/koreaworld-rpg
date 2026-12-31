// 거리의 시민을 생활 시뮬레이션 속 사람으로 (번들 밖 모듈, src/npc/index.js가 불러온다).
// 전국 표본의 일과는 워커가 계산한다. 주변 사람만 상세 객체로 만든다.
// 서버 모드, 동기 시험, 자료 로드 실패와 기존 연구 상황판에는 이전 인구 모형을 유지한다.
import { createPopulation, decodeCapacity, copySchedule, stateAt, queryLocal, warmLocal, groupOf, ACT, ROLE, NO_CHUNK, ROLE_GROUP, setTerm, setWeekendDow, setLeave, LEAVE_DAY, ROLE_MIX, setShopOff, SHOP_OFF, setKidAcad, KID_ACAD } from './citizen-sim.js';
import { canPauseForChat, canStop, censusTie, clearForChat, routineTie, sameLevel, sharedHistory, tieCandidates } from './citizen-ties.js';
import { hourSeconds, onlineHour, planOutings, SECONDS_PER_HOUR } from './daily-life.js';
import { createSharedMeals } from './shared-meal.js';
import { streetStories } from './street-stories.js';
import { gameNow } from '../lib/game-day.js';
import { sampleKoPersona } from './ko-personas.js';
import { isSchoolBreak, dayOfYearMs, kstDate } from '../lib/kr-holidays.js';
import { streetWage, shopIncome, occOf } from '../lib/kr-wage.js';
import { SEEKING } from '../lib/kr-occupation.js';
import { kidName } from './kid-names.js';
// 시민 일과에 학교 방학 달력 (day = 올해 day-of-year, 아래 prep): 방학인 날 학생과 아이는 등교하지 않는다
setTerm((day, uni) => isSchoolBreak(dayOfYearMs(day), uni));
// 가게 쉬는 날에 쓰는 요일 (citizen-sim.js shopOff). 요일을 고정한 점검(__game.weekday)에서는 그 요일을 쓴다
const weekdayOf = day => { const p = globalThis.__game?.weekday; return Number.isInteger(p) ? p : new Date(dayOfYearMs(day)).getUTCDay(); };
setWeekendDow(weekdayOf);
// 평일 연차 휴가: 직장인의 5.1%가 그날 쉰다 (citizen-sim.js LEAVE_DAY, 근로자 휴가조사에서 계산한 추정)
setLeave(LEAVE_DAY);
setShopOff(SHOP_OFF);
setKidAcad(KID_ACAD);
// [NSIM] 전국 서버 피드(docs/research/NATION-SIM-GPU.md 8절 1, 2단계). ?nationsim=<wss 주소 또는 1> 또는 localStorage 'nationsim'일 때만 켠다.
// 켜져 있고 피드(window.__game.nationsim)가 사람을 주면 6만 명 모형을 만들지 않고 서버 이동 구간을 군중 자리에 세운다(시각은 세계 시계).
// 피드가 비면 기존 모형으로 돌아간다. 꺼져 있으면 아래 [NSIM] 줄은 하나도 실행되지 않는다.
const nsFlag = () => { try { const v = new URLSearchParams(location.search).get('nationsim') ?? localStorage.getItem('nationsim'); return !!v && v !== '0'; } catch { return false; } };
const NS_ACT = { home: ACT.HOME, work: ACT.WORK, school: ACT.SCHOOL, shop: ACT.OUT, leisure: ACT.OUT, transit: ACT.TRANSIT };
const nsLunch = (role,hour) => hour > 11.3 && hour < 13.7 && (role === ROLE.WORKER || role === ROLE.SHOPKEEPER);

// 성씨 비율: 2015 인구주택총조사 성씨 통계의 상위 성씨 근사(%), 나머지는 기타 성씨로 고르게
const SUR = [['김', 21.5], ['이', 14.7], ['박', 8.4], ['최', 4.7], ['정', 4.3], ['강', 2.4], ['조', 2.1], ['윤', 2.1], ['장', 2.0], ['임', 1.7], ['한', 1.5], ['오', 1.5], ['서', 1.5], ['신', 1.4], ['권', 1.4], ['황', 1.4], ['안', 1.3], ['송', 1.3], ['전', 1.1], ['홍', 1.1], ['유', 1.1], ['고', 0.9], ['문', 0.9], ['양', 0.9], ['손', 0.9], ['배', 0.8], ['백', 0.8], ['허', 0.6], ['남', 0.5], ['노', 0.5], ['심', 0.5], ['하', 0.5], ['곽', 0.4], ['성', 0.4], ['차', 0.4], ['주', 0.4], ['우', 0.4], ['구', 0.4], ['민', 0.3], ['류', 0.3], ['나', 0.3], ['진', 0.3], ['지', 0.3], ['엄', 0.3], ['채', 0.3], ['원', 0.3], ['천', 0.3], ['방', 0.2], ['공', 0.2], ['현', 0.2]];
const G1 = { m: '민서지현도준영성동재우승태진상정건시예하주', f: '지서민수은하유예채소다혜나윤가현미영아수' };
const G2 = { m: '준호민우현진훈석수빈혁성원재완규영환기철', f: '연윤아은진희영서빈린원경정숙미지현주나수' };
const JOB = ['회사원', '학생', '어린이', '은퇴', '가사', '자영업', '야간 근무'];
// 집에 있는 남성은 '가사'가 아니라 '무직': 가사, 육아 비경제활동인구의 96%가 여성이다 (경제활동인구조사 2026년 1분기)
const jobOf = (ro, sx) => ro === ROLE.HOMEMAKER && !sx ? '무직' : JOB[ro];
// 역할별 나이 범위와 5세 단위 가중치(마지막은 80세 이상). 전체 나이 구성이 서울 주민등록(행정안전부, 2026년 11월)과 같도록
// research/seoulsim/fit-ages.mjs 가 맞춘 추정. 일하는 역할은 74 ~ 79세까지 이어진다 (2026년 5월 고령층 조사: 65 ~ 79세 고용률 47.8%). 148회차.
// 범위는 나이대별 고용률(경제활동인구조사 2025년 11월, 전국)과 차이가 작은 쪽으로 골랐다: 대학생은 26세까지, 집에 있는 사람은 30 ~ 62세(그 뒤는 은퇴). 162회차.
export const AGE = [[20, 74], [13, 26], [5, 12], [62, 87], [30, 62], [25, 79], [20, 64]];
const AGE_W = [.0546, .0546, .0591, .684, .514, .877, 1.12, 1.25, 1, 1.05, 1.12, 1.05, .774, .492, .459, .664, .514];
const ageW = a => AGE_W[Math.min(16, a / 5 | 0)];
// 가게 사장의 10세 단위 몫(%, 20대부터 70대): 비임금근로 부가조사 2026년 8월 농림어업을 뺀 자영업자 487만 명 가운데 50대 143만, 60세 이상 152만(70세 이상 36만).
// 40대 아래의 192만 명을 나눈 것은 추정. 이 역할은 위 가중치를 쓰지 않고, 나머지 역할이 전체 나이 구성을 메운다. 164회차.
export const SHOP_AGE = [3.5, 13, 22.9, 29.4, 23.8, 7.4];
// 밤새 일하는 사람은 젊다: 평균 41.6세 (2024 생활시간조사, 밤 10시 ~ 아침 6시에 4시간 넘게 일하는 사람. 한국노동연구원 노동리뷰 2026년 6월).
// 나이별 비율은 기사에 없어, 다른 역할의 가중치를 젊은 쪽으로 기울여 평균을 맞춘 추정. 171회차.
export const NIGHT_TILT = .01;
export const roleAgeW = (ro, a, w) => ro === ROLE.SHOPKEEPER ? SHOP_AGE[(a / 10 | 0) - 2] / (a < 30 ? 5 : 10) : ro === ROLE.NIGHT ? w(a) * Math.exp(-NIGHT_TILT * (a - 40)) : w(a);
// 나이 표: 뽑은 수를 AGE_N 으로 나눈 나머지의 자리에 있는 나이
const AGE_N = 1009, AGE_T = AGE.map(([a0, a1], ro) => {
  const w = x => roleAgeW(ro, x, ageW);
  let sum = 0, c = 0, a = a0; for (let x = a0; x <= a1; x++) sum += w(x);
  return Uint8Array.from({ length: AGE_N }, (_, i) => { while (a < a1 && c + w(a) / sum <= (i + .5) / AGE_N) c += w(a++) / sum; return a; });
});
// 나이대별 여성 비율: 서울 주민등록(행정안전부, 2026년 11월, 10세 단위, 마지막은 80세 이상). 집에 있는 역할(가사)의 여성 비율은
// 같은 조사의 남녀 고용률(30대 87.0, 74.0, 40대 91.2, 69.8, 50대 87.4, 68.6%)에서 일하지 않는 사람 중 여성의 몫을 셈한 것(60대는 추정). 162회차.
export const FEMALE_AGE = [.487, .49, .535, .501, .506, .509, .524, .551, .607], HOME_FEMALE = [.72, .72, .72, .667, .778, .721, .72, .72, .72];
// 가게 사장의 여성 비율: 비임금근로자 662.5만 명 가운데 여성 246.1만(비임금근로 부가조사 2026년 8월, 무급 가족 종사자 포함). 164회차.
export const SHOP_FEMALE = .371;
// 야간 근무자의 여성 비율: 남성 70.6% (2023 근로환경조사 야간노동자 842명, 뉴시스 2026-03-15). 171회차.
export const NIGHT_FEMALE = .294;
// 업종마다 밤에 일하는 사람이 얼마나 많은지(도소매 1). 같은 조사의 야간노동자 업종(제조 20.1, 보건복지 15.6, 운수 12.2, 음식숙박 10.7, 공공행정 7.8%)을
// 전국 업종별 종사자 몫(public/data/economy/national.json)으로 나눈 값. 나머지 33.6% 는 업종별 값이 없어, 주로 낮에 여는 업종(건설, 금융, 부동산, 전문서비스, 교육, 개인서비스)을
// 도소매, 사업지원(경비, 청소)의 4분의 1로 둔 추정.
// 성별과 나이로 따로 뽑아도(SECTOR_FEMALE, SECTOR_AGE) 업종의 몫이 조사와 같게 풀었다. 순서는 economy 의 sectors
export const NIGHT_SECTOR = [.74, .98, .18, 1, 1.66, 1.4, .75, .25, .3, .22, 1.1, 2.22, .3, 2.67, .95, .26];
// 업종마다 일하는 사람 가운데 여성의 비율. 172회차. 순서는 economy 의 sectors (기반산업, 제조, 건설, 도소매, 운수, 음식숙박, 정보통신, 금융, 부동산, 전문서비스, 사업지원, 공공행정, 교육, 보건복지, 여가, 개인서비스)
// 2025년 상반기 지역별고용조사의 산업중분류별 남녀 취업자(천 명)에서: 도소매 1,505 / 3,110, 음식점 1,347 / 2,145, 공공행정 654 / 1,369, 교육 1,313 / 1,926, 보건복지 2,597 / 3,178,
//   건설은 남성 1,705 를 뺀 나머지. 다른 업종은 발표에 없어, 여성 취업자 합계(약 44.5%)가 맞도록 나눈 추정
export const SECTOR_FEMALE = [.2, .28, .12, .48, .13, .62, .32, .52, .42, .42, .44, .48, .68, .82, .48, .47];
// 업종마다 어느 나이대가 많은지: 34세까지, 35 ~ 54세, 55 ~ 64세, 65세부터. 173회차. 같은 순서
// 2026년 5월 경제활동인구조사의 산업별 취업자(천 명): 전체 29,120, 15 ~ 34세 5,700(청년층 부가조사), 55 ~ 64세 6,007과 65 ~ 79세 4,118(고령층 부가조사), 35 ~ 54세는 뺀 나머지(80세 이상 포함).
// 나이대의 업종 구성비 / 전체 구성비에, 직장인 전체의 업종 몫이 그대로이도록 업종마다 한 값을 곱했다.
// '기타'로만 나온 기반산업, 청년의 부동산, 55세부터의 정보통신은 추정
export const SECTOR_AGE = [
  [.93, 1.06, .7, 1, .86, 1.09, 1.73, 1.02, .34, 1.4, .82, 1.16, .87, .82, 1.54, .99],
  [1.23, 1.15, 1.14, 1.03, 1.06, .88, 1.13, 1.12, .87, 1.09, .83, 1.02, 1.22, .77, .86, .9],
  [1.23, 1.07, 1.75, 1.04, 1.46, 1.02, .41, .96, 1.53, .63, 1.25, .77, .75, .84, .78, 1.09],
  [.69, .67, 1.05, .83, 1.53, .87, .1, .42, 2.57, .46, 1.92, .96, .31, 1.89, .65, 1.39],
];
// 세 역할의 성별이 한쪽으로 쏠린 만큼 같은 나이의 다른 역할에서 덜거나 더해, 나이대 전체 비율이 통계를 따르게 한다 (추정)
const ROLE_AT = Array.from({ length: 100 }, (_, a) => {
  const d = AGE_T.map((t, ro) => ROLE_MIX[ro] * t.reduce((n, x) => n + (x === a), 0) / AGE_N), all = d.reduce((x, y) => x + y, 0);
  return all ? [d[ROLE.HOMEMAKER] / all, d[ROLE.SHOPKEEPER] / all, d[ROLE.NIGHT] / all] : [0, 0, 0];
});
export const femaleShare = (ro, age) => {
  const d = Math.min(8, Math.max(0, age / 10 | 0)), f = FEMALE_AGE[d], hf = HOME_FEMALE[d], [h, s, g] = ROLE_AT[Math.min(99, Math.max(0, age | 0))];
  return ro === ROLE.HOMEMAKER ? hf : ro === ROLE.SHOPKEEPER ? SHOP_FEMALE : ro === ROLE.NIGHT ? NIGHT_FEMALE : Math.min(1, Math.max(0, (f - h * hf - s * SHOP_FEMALE - g * NIGHT_FEMALE) / (1 - h - s - g)));
};
// 가구원수별로 '사는 사람'의 비율(%). 2025 센서스 서울 가구원수별 가구 수(KOSIS DT_1JC1502)에 가구원수를 곱해 사람 기준으로 바꾸고
// (1인 19.3, 2인 25.2, 3인 26.3, 4인 22.4, 5인 이상 6.8), 3, 4인 가구에 반씩 넣는 20세 미만(13.8%)을 뺀 성인 몫. 137회차.
// 가구 기준 비율(1인 40.5%)을 사람에게 그대로 쓰면 혼자 사는 사람이 두 배로 나온다. 20세 미만 배분은 추정.
export const HH = [[1, 22.4], [2, 29.2], [3, 22.5], [4, 18.0], [5, 7.9]];
// 나이대(20대 이하부터 80세 이상까지)와 성별에 따라 혼자 사는 성인의 비율 [남, 여]. 2025 인구주택총조사 등록센서스, 169회차.
//   ALONE_NAT 은 전국: 표 50 성, 연령별 1인 가구 수를 표 12 의 18세 이상 인구로 나눈 값(남녀 인구는 표 12 의 배우자 있음 비율에서 풀었다)
//   ALONE_AGE 는 서울: 표 52 의 서울 1인 가구 나이 구성(24.3, 24.1, 11.8, 11.2, 13.0, 70세 이상 15.6%)을 서울 주민등록 연령 구성으로 나누고,
//   성인 평균이 HH 의 22.4% 가 되게 맞춘 값. 성별과 70대, 80세 이상의 나눔은 표 50 의 전국 비를 쓴 추정이다
export const ALONE_AGE = [[.391, .342], [.370, .224], [.204, .115], [.167, .113], [.180, .180], [.142, .237], [.132, .341]];
export const ALONE_NAT = [[.208, .225], [.263, .180], [.168, .103], [.177, .119], [.183, .195], [.162, .288], [.160, .348]];
export const aloneShare = (age, sx, seoul = true) => (seoul ? ALONE_AGE : ALONE_NAT)[Math.min(6, Math.max(0, (age / 10 | 0) - 2))][sx];
// 나이와 성별에 따른 혼인 상태(%): 2025 인구주택총조사 등록센서스 표 12, 20대 이하부터 80세 이상까지 [남, 여]. 168회차.
// 시도 값은 표 13 의 서울(18세 이상 배우자 있음 남 52.9, 여 49.3 / 미혼 남 39.8, 여 34.6)에 맞춰 두 비율을 함께 옮겼다(나이별 서울 값은 표에 없어 추정)
export const WED_AGE = [[2.4, 5.1], [35.6, 50.9], [66.1, 75.6], [72.4, 77.1], [79.3, 72.4], [83.4, 55.3], [76.6, 21.0]];
export const UNWED_AGE = [[97.4, 94.5], [62.5, 46.0], [27.6, 16.0], [15.6, 6.9], [5.7, 3.5], [2.0, 3.4], [.8, 3.3]];
export const MARITAL_SEOUL = [[.13, .47], [.09, .68]]; // [남, 여] 마다 [배우자 있음, 미혼]의 로그 배율
// 사별과 이혼은 나이별로 합쳐서만 나온다. 사별의 몫은 전국 합계(사별 7.7, 이혼 6.5%)에 맞춘 추정
const WIDOW = [.05, .05, .1, .25, .45, .7, .95];
/** 그 나이와 성별의 [배우자 있음, 미혼] 비율. 나머지는 사별이나 이혼 */
export function maritalShare(age, sx, seoul = true) {
  const d = Math.min(6, Math.max(0, (age / 10 | 0) - 2)), k = seoul ? MARITAL_SEOUL[sx] : [0, 0];
  const w = WED_AGE[d][sx] * Math.exp(k[0]), u = UNWED_AGE[d][sx] * Math.exp(k[1]), t = w + u + Math.max(0, 100 - WED_AGE[d][sx] - UNWED_AGE[d][sx]);
  return [w / t, u / t];
}
/** 거리 시민의 혼인 상태. 배우자가 있으면 같이 산다고 두므로(단순화) 혼자 사는 사람은 배우자가 없고, 그만큼 여럿이 사는 사람이 더 많이 결혼했다 */
export function maritalOf(id, age, sx, alone, seoul = true) {
  if (age < 20) return '미혼';
  const [w, un] = maritalShare(age, sx, seoul), u = mix(id, 168) / 2 ** 32;
  if (!alone && u < w / (1 - aloneShare(age, sx, seoul))) return '배우자있음';
  const v = mix(id, 169) / 2 ** 32, a = un / (1 - w);
  return v < a ? '미혼' : (v - a) / (1 - a) < WIDOW[Math.min(6, (age / 10 | 0) - 2)] ? '사별' : '이혼';
}
// 여럿이 사는 사람이 둘이 사는 비율. 170회차. 장래가구추계 2022 ~ 2052년의 2022년 가구주 나이별 가구 수(전국, 천 가구)에서
//   부부만 / (부부만 + 부부와 자녀): 20대 이하 49 / 122, 30대 305 / 1,273, 40대 245 / 2,256, 50대 655 / 2,464, 60대 1,312 / 2,126, 70대 859 / 1,044, 80세 이상 319 / 363.
//   60세부터는 자녀 집에 살거나 3세대가 사는 부부가 이 표에 빠져 0.86 을 곱했다(2026 고령자 통계: 65세 이상 부부 가구 228.2만, 65세 이상 인구 1,112만에서 어림한 추정).
//   사별했거나 이혼한 사람은 부부 가구가 아닌 여럿 가구 가운데 2인 가구의 비율. 미혼은 부모 집에 사는 사람이 많아 따로 없고, 전체 2인 가구원이 센서스와 같게 맞춘 추정
export const PAIR_WED = [.402, .240, .109, .266, .531, .708, .756], PAIR_LOST = [.79, .62, .46, .51, .52, .47, .50], PAIR_UNWED = .3;
const HH_REST = HH.slice(2);
/** 여럿이 사는 어른의 가구원 수(2 ~ 5). u 는 0 ~ 1 */
export function sizeOf(age, ms, u) {
  const d = Math.min(6, Math.max(0, (age / 10 | 0) - 2)), p = ms === '배우자있음' ? PAIR_WED[d] : ms === '미혼' ? PAIR_UNWED : PAIR_LOST[d];
  return u < p ? 2 : wpick(HH_REST, (u - p) / (1 - p));
}
/** 가구 유형: '부부 가구'는 배우자와 둘이 사는 사람만 */
const houseType = (hsz, ms) => hsz === 2 && ms !== '배우자있음' ? '2인 가구' : FT[Math.min(4, hsz - 1)];
const FT = ['1인 가구', '부부 가구', '3인 가구', '4인 가구', '5인 이상 가구'];
// 일과 활동 → 게임 활동 키(templates.json ib, ui.ak)
export const today = t => {
  const { y, m, d } = kstDate(t);
  return (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5;
};
// 전국 표본은 일하지 않는 어른을 모두 '무직'으로 적는다. 그대로 쓰면 45세 주부도 24세 대학생도 거리에서 일자리를 찾는다고 말한다. 174회차.
// 가사: 비경제활동인구 부가조사(2025년 8월)에서 여성 1,000.5만 명의 57.5 %가 가사, 6.7 %가 육아, 16.0 %가 재학, 10.1 %가 연로. 남성 621.5만 명은 3.8, 26.9, 23.7 %(가사와 육아, 재학, 연로).
//   쉬는 여성 넷에 하나만 연로라고 답하므로 65세가 넘어도 대부분은 살림을 한다. 나이와 가구로 나눈 몫은 합계에 맞춘 추정이다. [남, 여]
//   대학생: 20대 앞쪽과 뒤쪽의 재학 비율은 추정. 은퇴: 남성은 60세, 여성은 65세부터 (남성은 쉬었음이라고 답한 사람도 은퇴로 부른다)
export const IDLE_HOME = [.08, .93], HOME_ALONE = [0, .6], HOME_OLD = [.06, .75], IDLE_STUDY = [.75, .2];
export function idleJob(id, age, female, members) {
  const u = mix(id, 174) % 1000 / 1000, f = +female;
  if (age >= (female ? 65 : 60)) return u < HOME_OLD[f] ? '가사' : '은퇴';
  if (age >= 19 && age < 30 && u < IDLE_STUDY[age < 25 ? 0 : 1]) return '대학생';
  return age >= 30 && u < (members > 1 ? IDLE_HOME : HOME_ALONE)[f] ? '가사' : '무직';
}
// A saved walker and a newly streamed walker must agree on identity,
// family, work and the location attached to each activity.
// 현장 작업복을 입고 거리에 나오는 사람: 짓고, 고치고, 나르고, 조작하는 직업. 승객을 태우는 기사와 식당 일은 뺀다.
// 일터에서 점심을 먹으러 나온 길에는 절반, 출퇴근길에는 갈아입는 사람이 많아 열에 하나 반만 입는다. 볼일을 볼 때는 입지 않는다 (모두 추정)
const FIELD = { 기능원: 1, 장치조작: 1, 단순노무: 1 }, NOT_FIELD = /버스|택시|승용차|기관사|철도운송|주방|패스트푸드|매장|판매|서비스|가사|검표|수금|대리 주차|검침/;
export const WEAR_LUNCH = .5, WEAR_TRIP = .15;
export const fieldJob = job => !!FIELD[occOf(job || '')] && !NOT_FIELD.test(job);
export const inWorkwear = (id, job, act) => fieldJob(job) && (mix(id, 71) >>> 8) / 16777216 < (act === 'lunch_local' ? WEAR_LUNCH : act === 'commute_transit' ? WEAR_TRIP : 0);
// 재킷이나 정장을 입고 나온 30~64세: 잡코리아가 2018년 5월에 물은 직장인 1,117명의 평소 출근복은 정장 14.7 %(남 19.7, 여 10.6), 세미 정장 26.1 %(복수 응답).
// 둘을 더한 값을 사무, 전문, 관리직의 출퇴근길과 점심에 쓴다. 다른 직업과 볼일 보러 나온 길, 쉬는 날의 몫은 추정이다. 예전엔 주말에도, 일하지 않아도 모두 정장이었다
const DESK = { 관리자: 1, 전문가: 1, 사무: 1 };
export const SUIT_DESK = [.458, .367], SUIT_OTHER = .15, SUIT_OFF = .08;
export const inSuit = (id, female, job, act, works) => (mix(id, 73) >>> 8) / 16777216 < (!works || act !== 'lunch_local' && act !== 'commute_transit' ? SUIT_OFF : DESK[occOf(job || '')] ? SUIT_DESK[+female] : SUIT_OTHER);
// 33차 비평: 주부(3인 가구)의 토요일 일과가 0 ~ 24시 'home_rest' 한 칸이라 오후 내내 집에서 쉬었다. 인구 모형의 쉬는 날 외출(restDay)이
//   한 번도 뽑히지 않은 가사 담당 성인의 쉬는 날에는 장보기(오전), 오후의 가족 나들이나 볼일, 저녁 장보기를 넣는다.
//   시각과 길이, 몫은 통계청 생활시간조사에서 가사 담당자의 쇼핑, 가족 돌봄 시간이 주말에도 있다는 경향만 따른 추정이다 (사람과 날마다 다르게).
//   군중 수를 세는 인구 시계(population-clock.js)는 그대로라 이 사람이 길에 보이는 시각과 조금 다를 수 있다 (단순화).
const u32 = (a, b) => (mix(a | 0, b | 0) >>> 0) / 4294967296;
export function restHome(plan, id, day = 0) {
  if (!Array.isArray(plan) || plan.some(r => r[2] !== 'home_rest')) return plan;
  const u = k => u32(+id || 0, day * 7 + k), q = h => Math.round(h * 4) / 4, rows = [], out = (a, b, act) => rows.push([q(a), q(b), act, 'home', 1, 0, act]);
  const m0 = 9.5 + u(1) * 1.5; out(m0, m0 + 1 + u(2) * .75, 'errand_shop'); // 동네 시장, 마트 장보기
  const a0 = 14 + u(3) * 1.5, fam = u(4) < .55; out(a0, a0 + (fam ? 1.75 + u(5) : .75 + u(5) * .5), fam ? 'park_leisure' : 'errand_shop'); // 가족과 공원이나 볼일(은행, 세탁소)
  if (u(6) < .35) { const e0 = 17.25 + u(7) * .5; out(e0, e0 + .5, 'errand_shop'); } // 저녁 찬거리
  const all = []; let t = 0;
  for (const r of rows) { if (r[0] > t) all.push([t, r[0], 'home_rest', 'home', 1, 1, 'home_rest']); all.push(r); t = r[1]; }
  all.push([t, 24, 'home_rest', 'home', 1, 1, 'home_rest']);
  return all;
}
// 표본은 아내에게 남편의 성을 적어 두었다(부부 97,538쌍의 성이 모두 같았다). 한국은 결혼해도 성을 바꾸지 않으므로 아내의 성을 성씨 비율대로 다시 뽑는다.
// 이름은 그대로 두고, 아이는 아버지 성을 따르므로 손대지 않는다. 우연히 같은 성인 부부는 김, 이, 박이 많아 열에 하나쯤 된다
const TWO_SUR = /^(남궁|황보|제갈|사공|서문|선우(?=..))/;
export const ownSurname = (id, name) => wpick(SUR, (mix(id, 75) >>> 8) / 16777216) + name.slice(TWO_SUR.test(name) ? 2 : 1);
// 아이의 이름은 태어난 해에 많이 지은 이름으로 (kid-names.js). 성은 그대로 두고, 형제끼리는 목록에서 떨어진 자리를 뽑아 이름이 겹치지 않게 한다
const kidFull = (id, r) => { const k = TWO_SUR.test(r.name) ? 2 : 1; return r.name.slice(0, k) + kidName(r.name.slice(k), r.age, r.female, u32(id, 76), (u32(r.mother || r.father || id, 77) + id * .618034) % 1); };
export function censusCitizen(r) {
  const {id,age,female,school,anchors,plan} = r, name = female && r.spouse ? ownSurname(id, r.name) : age < 20 ? kidFull(id, r) : r.name;
  const job = school ? JOB[ROLE.STUDENT] : r.work || SEEKING.test(r.job) ? r.job : idleJob(id,age,female,r.members);
  const role = school ? (age<13 ? ROLE.CHILD : ROLE.STUDENT) : r.work ? ROLE.WORKER : job==='대학생' ? ROLE.STUDENT : job==='은퇴' ? ROLE.RETIREE : ROLE.HOMEMAKER;
  const home = anchors.home.label, work = school || r.work ? anchors.work.label : '';
  return {
    ...(r.commute ? { commute:r.commute, walkTo:r.walkTo } : {}),
    uuid:'census:'+id, npc_id:id, syntheticChildCompanion:age<13, displayName:name, age, sex:female?'여자':'남자', occupation:job,
    districtShort:home.split(' ')[1], family_type:r.members+'인 가구',
    ...(r.spouse ? {marital_status:'배우자있음'} : r.mother||r.father ? {marital_status:'미혼'} : {}),
    persona:name+' ('+age+') '+home+' / '+(school ? work : job), plan:/^(가사|주부)$/.test(job) && r.rest ? restHome(plan,id,r.day) : plan, anchors:{...anchors,leisure:anchors.home,shelter:anchors.home}, rel:[],
    sim:{agent:id, replica:0, pop:'census', role, home, work, estimated:true,
      household_id:r.household, unit_no:r.unit, spouse_id:r.spouse||null, mother_id:r.mother||null,
      father_id:r.father||null, home_building_id:r.home, workplace_id:r.work||null, school_id:school||null}
  };
}
const ACTK = ['home_rest', 'work_focus', 'commute_transit', 'errand_shop', 'work_focus'];

const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return Math.imul(h, 0x27d4eb2f) >>> 0; };
const wpick = (arr, u) => { let t = 0; for (const x of arr) t += x[1]; let r = u * t; for (const x of arr) if ((r -= x[1]) < 0) return x[0]; return arr[arr.length - 1][0]; };
const fmtH = h => { const m = Math.round(h * 60) % 1440; return `${(m / 60) | 0}시${m % 60 ? ' ' + (m % 60) + '분' : ''}`; };

export function create(capBuf, o = {}) {
  const cap = decodeCapacity(capBuf), dongs = o.dongs || [];
  // [NSIM] 플래그가 켜져 있으면 모형(P)은 피드가 빌 때 처음 만든다. 꺼져 있으면 지금처럼 바로 만든다
  const nsOn = o.nationsim ?? nsFlag(), mkP = () => createPopulation(cap, { count: o.count || 60000, seed: 2026 }), feed = () => (nsOn && (o.feed?.() ?? globalThis.__game?.nationsim)) || null;
  // P: 지금 쓰는 인구. 서울에서는 PS(서울 모형), 서울 밖에서는 그 지역 합성 인구(region())
  // 브라우저에서는 인구를 워커(pop-worker.js)가 만든다: 메인 스레드는 받기만 한다(서울 6만 명 약 50 ms, 지역 약 60 ms가 화면 밖으로).
  // 워커가 없는 곳(node 시험)에서는 전처럼 바로 만든다
  let W = !o.sync && typeof Worker !== 'undefined' ? (() => { try { return new Worker(new URL('./pop-worker.js', import.meta.url), { type: 'module' }); } catch { return null; } })() : null;
  let censusOn = !!W && !nsOn && o.census !== false;
  let censusKey = '', loadedKey = '', censusRows = {}, censusStats = null, pickReunion;
  // Keep the current walker until the worker resolves the next time or area.
  function retainWalker(a) {
    if (!censusOn || !a.npc?.npc_id) return false;
    if (!censusStats) return true;
    const row = censusRows[a._cid.split(':')[1]]?.find(r => r.id === a.npc.npc_id);
    if (!row) return false;
    a.npc.plan = row.plan;
    // A later trip to class or a shop can use another mode.
    if (row.commute || a.npc.commute) {
      a.npc.commute = row.commute;
      a.npc.walkTo = row.walkTo;
    }
    a.activity = row.act;
    return true;
  }
  function requestCensus(tiles, hour, weekend) {
    const slot = Math.floor(hour * 4) % 96;
    const dow = weekdayOf(day), key = [day, dow, slot, +weekend, ...tiles.map(t => t.join(',')).sort()].join('|');
    pickReunion = undefined; // A new set of vacancies, even if the worker data is unchanged.
    if (key === censusKey) return;
    censusKey = key;
    W.postMessage({t:'census', key, tiles, day, dow, slot, weekend, vacation:isSchoolBreak(dayOfYearMs(day),false)});
  }
  let PS = nsOn || W ? null : mkP(), PSn = null, P = PS, nsList = null, nsH = 12, nsWe = false, wSeoul = false, wReg = null;
  const seoul = () => PS || (W ? (askSeoul(), null) : (PS = mkP()));
  function useS() { if (PSn) { PS = PSn; PSn = null; wK = ''; bump(); if (openBoard) { openBoard = false; btn.onclick(); } } }
  function askSeoul() { if (!wSeoul) { wSeoul = true; W.postMessage({ t: 'seoul', buf: capBuf.slice(0), count: o.count || 60000 }); } }
  function stopWorker() {
    if (!W) return;
    W.onmessage = W.onerror = W.onmessageerror = null;
    W.terminate();
    W = null;
    wReg = null;
  }
  function workerFailed(event) {
    if (!W) return;
    console.warn('Population worker unavailable', event?.message);
    stopWorker();
    censusOn = false;
    censusRows = {};
    censusStats = null;
    psAsk.clear();
    // Keep completed populations. The next prep follows the existing
    // no-worker path, including the usual demand-only regional reads.
    if (PSn) useS();
    else bump();
  }
  if (W) {
    W.onmessage = ({ data: m }) => {
      if (!W) return;
      if (m.t === 'census') {
        if (m.error) {
          console.warn('Population fallback', m.error);
          censusOn = false;
          censusRows = {};
          censusStats = null;
          askSeoul();
        } else if (m.key === censusKey) {
          loadedKey = m.key;
          censusRows = m.rows;
          censusStats = m.stats;
          bump();
        }
        return;
      }
      if (m.t === 'seoul' && !m.P) return workerFailed();
      if (m.t === 'seoul' && m.P) { PSn = m.P; setTimeout(useS, 4e3); } // 주변 일과를 미리 계산한 뒤(warm) 쓴다, 늦어도 4초 뒤
      if (m.t === 'ps') psGot(m.i, m.rows);
      if (m.t === 'region') {
        // The worker sends the national economy just once, possibly with
        // a response that the player has already travelled away from.
        if (m.nat) KR = { nat: m.nat };
        acceptRegion(m);
      }
    };
    W.onerror = W.onmessageerror = workerFailed;
    if (!nsOn && !censusOn) askSeoul();
  }
  const chunkLL = c => o.toLL((P.cap.tx[c] + 0.5) * 500, (P.cap.tz[c] + 0.5) * 500, 5);
  const dongMemo = new Map(), dongOf = (c, ll) => {
    if (typeof c === 'number' && P?.region?.isolated) {
      // The nearest mainland seat can belong to another island's county.
      return P.region.places[P.region.unitOf[c]] ?? null;
    }
    const M = typeof c === 'string' || !P ? dongMemo : (P._dm ||= new Map()); if (M.has(c)) return M.get(c);
    const [la, lo] = ll || chunkLL(c); let best = null, bd = 1e9;
    for (const d of typeof c !== 'string' && P?.region ? P.region.places : dongs) { const q = (d.lat - la) ** 2 + ((d.lon - lo) * 0.79) ** 2; if (q < bd) { bd = q; best = d; } }
    M.set(c, best); return best;
  };
  // ===== 서울 밖 도시의 합성 시민 (public/npc/region-pop.js) =====
  // 플레이어 주변 14 km 창의 실제 건물 수용력(public/korea/cp_*.bin)으로 서울과 같은 인구 모형을 만든다. 모두 추정치다.
  const RW = 28, RS = 8;
  let KR = null, capacity, regSeq = 0, regC = null, annP = null, loaded = false;
  const bump = () => { loaded = true; api.gen++; }; // 지역 자료가 늦게 오면 군중을 한 번 새로 세우게 한다
  const getJ = u => fetch(new URL(u, import.meta.url)).then(r => r.json());
  // ===== 전국 페르소나 (scripts/bake-korea-personas.mjs, Nemotron-Personas-Korea CC BY 4.0) =====
  // 시군구마다 미리 구운 작은 조각(public/korea/ps/<번호>.json)을 그 동네 시민이 처음 필요할 때 워커가 한 번 받는다.
  // 받은 뒤에 새로 서는 시민부터 그 지역 페르소나의 이름, 말투, 사연을 쓴다(이미 선 사람은 그대로, 다시 세우지 않음).
  // 정적 자료만 쓰고 매 프레임 일은 없다. 조각은 최근 PS_MAX(32)개만 들고 있는다 (서울 25개 구가 한 거리에 섞여 다니므로 그보다 크게). 색인이 없으면(굽기 전) 기능은 꺼져 있다.
  const PS_MAX = 32, psRows = new Map(), psAsk = new Set();
  let psIdx = o.kp !== undefined ? o.kp : undefined;
  const psIndex = () => {
    // 지금은 NPC 진화와 전국 확장을 미뤄 두었으므로 기본 꺼짐: ?personas=1일 때만 색인을 받는다 (부하 0)
    if (psIdx !== undefined) return psIdx; psIdx = null;
    let on = false; try { on = new URLSearchParams(location.search).get('personas') === '1'; } catch {}
    if (on && typeof fetch === 'function' && !o.sync) getJ('../data/npc/korea-personas.json').then(j => { psIdx = j?.d ? j : null; }, () => {});
    return null;
  };
  function psGot(i, rows) { psAsk.delete(i); if (!rows) return; psRows.delete(i); psRows.set(i, rows); if (psRows.size > PS_MAX) psRows.delete(psRows.keys().next().value); }
  function psShard(i) {
    const r = psRows.get(i); if (r) return r;
    if (o.kpShard) { psGot(i, o.kpShard(i)); return psRows.get(i) || null; }
    if (!psAsk.has(i)) { psAsk.add(i); if (W) W.postMessage({ t: 'ps', i }); else getJ(`../korea/ps/${i}.json`).then(x => psGot(i, x), () => psGot(i, null)); }
    return null;
  }
  // 그 동네(key '부산-해운대구', '서울-종로구') 페르소나 가운데 같은 성별, 가까운 나이(6살 안) 한 사람 (id로 결정적)
  function personaFor(key, sx, age, id) {
    const I = psIndex(), e = I?.d?.[key]; if (!e) return null;
    const rows = psShard(e[0]); if (!rows?.length) return null;
    let lo = 0, hi = rows.length; while (lo < hi) { const m = (lo + hi) >> 1; if (rows[m][2] < age - 6) lo = m + 1; else hi = m; }
    const c = []; for (let j = lo; j < rows.length && rows[j][2] <= age + 6; j++) if (rows[j][1] === sx) c.push(rows[j]);
    if (!c.length) return null;
    const r = c[(id >>> 3) % c.length];
    return { name: r[0], v: { sex: sx ? '여자' : '남자', marital_status: r[3], education_level: r[4], housing_type: r[6], persona: r[8], professional_persona: r[9], family_persona: r[10], hobbies_and_interests: r[11], cultural_background: r[12], career_goals_and_ambitions: r[13], npk: r[14], npkOcc: r[7] } };
  }
  function cancelRegion() {
    if (!wReg) return;
    wReg = null;
    W?.postMessage({ t: 'cancelRegion' });
    capacity?.cancel();
  }
  function acceptRegion({ k, seq, P, retry }) {
    if (!wReg || wReg.k !== k || wReg.seq !== seq) return;
    wReg = null;
    const previous = regC?.k === k ? regC.P : null;
    regC = { k, P: P || (retry && previous) || null, retryAt: retry ? performance.now() + 20000 : 0 };
    // Recovery can also confirm that a kernel estimate was on empty ground.
    if (regC.P !== previous) { key = ''; bump(); }
  }
  const buildRegion = (mod, cx, cz, tile) => mod.regionPopulation(KR, cx, cz, {
    RW, toLL: (x, z) => o.toLL(x, z, 5), skip: (x, z) => seoul().idx.has(x + ',' + z), tile,
  });
  async function localRegion(request) {
    try {
      const [mod, reader] = await Promise.all([import('./region-pop.js'), import('./capacity-window.js')]);
      if (wReg !== request) return;
      const data = await (capacity ||= reader.capacityWindow(12)).prepare(request);
      if (!data || wReg !== request) return;
      KR = data.KR;
      const P = buildRegion(mod, request.cx, request.cz, data.tile);
      acceptRegion({ ...request, P, retry: data.retry });
    } catch {
      acceptRegion({ ...request, P: null, retry: true });
    }
  }
  // 게임 좌표 -> 위경도는 선형이다(src/main.js toLL): 원점과 축척을 toLL에서 되짚어 워커에 넘긴다
  const origin = () => { const [a0, b0] = o.toLL(0, 0, 9), [a1, b1] = o.toLL(1e6, 1e6, 9); return { lat: a0, lon: b0, kx: 1e6 / (b1 - b0), kz: 1e6 / (a0 - a1) }; };
  function region(tx, tz) {
    if (!o.toLL) return null;
    const cx = Math.round(tx / RS) * RS, cz = Math.round(tz / RS) * RS, k = cx + ',' + cz;
    const current = regC?.k === k ? regC : null;
    if (current && (!current.retryAt || performance.now() < current.retryAt)) {
      cancelRegion();
      return current.P ? current : null;
    }
    if (!W && o.korea && o.regionMod) {
      if (!KR?.units) KR = o.regionMod.buildKR(...o.korea);
      const P = buildRegion(o.regionMod, cx, cz, o.kcap);
      if (P) regC = { k, P };
      return P ? regC : null;
    }
    if (wReg?.k !== k && (W || typeof fetch !== 'undefined')) {
      wReg = { t: 'region', k, cx, cz, RW, seq: ++regSeq };
      if (W) W.postMessage({ ...wReg, O: origin() });
      else localRegion(wReg);
    }
    return current?.P ? current : null;
  }
  let key = '', byChunk = new Map(), day = 0, lastPool = null, pin = null;
  const seg = new Float32Array(70);

  // 주변 청크 목록(tx, tz)의 지금 밖에 보이는 사람을 한 번에 평가한다(이동 220m 또는 30분마다)
  function prep(tiles, hour, weekend) {
    day = today();
    const F = feed(); if (F && nsPrep(F, tiles)) return; nsList = null; // [NSIM]
    if (censusOn) return requestCensus(tiles, hour, weekend);
    if (!seoul()) return; // 서울 인구가 워커에서 오는 중
    const P0 = P; let ch = tiles.map(([x, z]) => PS.idx.get(x + ',' + z)).filter(c => c !== undefined); P = PS;
    if (ch.length || !tiles.length) cancelRegion();
    if (!ch.length && tiles.length) { const m = tiles[tiles.length >> 1], R = region(m[0], m[1]); if (R) { P = R.P; ch = tiles.map(([x, z]) => P.idx.get(x + ',' + z)).filter(c => c !== undefined && P.cap.res[c] + P.cap.jobs[c] > 0); } }
    const k = day + '|' + (P.tag || '') + ch.join(',') + '|' + Math.floor(hour * 2) + (weekend ? 'w' : '');
    // 인구가 바뀌면(서울과 지역 사이, 지역 타일이 늦게 도착) gen을 올린다: src/npc/index.js가 군중 키에 넣어 주변 행인을 새 인구로 바꾼다
    if (P !== annP) { annP = P; if (P0 && !loaded) api.gen++; loaded = false; }
    if (k === key) return; key = k; byChunk = new Map();
    const q = queryLocal(P, ch, day, weekend, hour, { sampleMax: 4096 });
    for (const s of q.sample) (byChunk.get(s.chunk) || byChunk.set(s.chunk, []).get(s.chunk)).push(s);
    for (const l of byChunk.values()) l.sort((a, b) => a.i - b.i);
  }

  // 플레이어 주변 3x3 청크(서울 인구)의 일과를 프레임마다 2 ms씩 미리 계산한다. prep이 그 구역을 처음 질의할 때 한 프레임에 몰리지 않게
  let wJ = null, wK = '';
  // 워커에서 막 온 서울 인구(PSn)는 여기서 다 미리 계산한 뒤에 쓰기 시작한다(useS)
  function warm(tx, tz, weekend) {
    const Q = PSn || PS;
    if (nsList || !Q) return;
    const dd = today(), k = tx + ',' + tz + ',' + dd + (weekend ? 'w' : '') + (PSn ? 'n' : '');
    if (k !== wK) {
      wK = k; const ch = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = Q.idx.get((tx + dx) + ',' + (tz + dz)); if (c !== undefined) ch.push(c); }
      wJ = ch.length ? warmLocal(Q, ch, dd, weekend) : null;
    }
    if (wJ) { const t0 = performance.now(); while (!wJ.next().done) if (performance.now() - t0 > 2) return; wJ = null; }
    useS();
  }

  // [NSIM] 서버 피드의 지금 위치를 청크(500 m) 목록으로 묶는다. 시각은 피드의 세계 시계(UTC, 게임 1시간 = 90초).
  // 피드가 첫 타일을 받는 중이면 모형을 만들지 않고 기다린다(군중은 기존 휴리스틱). 피드가 비면 false(기존 모형으로)
  // 지하 블록이 있으면(--paths --travel table) 지하철 안(g.under)인 사람은 군중에 세우지 않는다.
  function nsPrep(F, tiles) {
    const c = F.clock(), want = new Set(); nsH = c.hour; nsWe = c.weekend;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of tiles) { want.add(x + ',' + z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const m = new Map();
    if (want.size) for (const g of F.segmentsNear((x0 + x1 + 1) * 250, (z0 + z1 + 1) * 250, Math.hypot(x1 - x0 + 1, z1 - z0 + 1) * 250)) {
      const k = Math.floor(g.x / 500) + ',' + Math.floor(g.z / 500); if (want.has(k) && !g.under) (m.get(k) || m.set(k, []).get(k)).push(g);
    }
    if (!m.size && (P || !F.busy?.())) return false;
    for (const l of m.values()) l.sort((a, b) => a.id - b.id);
    nsList = m; key = ''; return true;
  }
  // [NSIM] 서버 시민 g(id, 아키타입 = 역할 x 8 + 변형)의 k번째 대표 사람. 이름, 나이, 가구는 기존 person()과 같은 규칙으로 id에서 결정적.
  // 타일에 신원 블록이 있으면(서버가 아는 집, 일터 위치와 나이대) 집 동, 일터 동, 나이를 그것으로 정한다: 어느 클라이언트에서나 같은 사람이다.
  // 없으면(옛 정적 타일) 집 동은 지금 위치의 동으로 어림한다.
  // 경로 블록이 있으면(서버 --paths) 위치 g.x, g.z는 도로 위 경유점을 따른 자리이고(청크 배정도 그 자리로), 이동 중인 사람의 sim에
  // at(지금 자리)과 route(경유점 [x, z, 구간 비율, ...], 끝은 목적지)를 붙인다. 없으면 예전과 같다.
  // 서울 밖 위치는 가장 가까운 서울 동 대신 전국 시군구(public/data/gov/korea-gov.json 중심점, 플래그가 켜진 뒤 처음 필요할 때 한 번 받는다)로 부른다.
  // 받기 전에는 예전처럼 서울 동으로 어림한다(시험에서는 o.units). 시군구 장소는 { sido, gu: 시군구, name: '' }
  let nsU = o.units || null, nsUL = false; const nsMemo = new Map();
  const nsPlace = (key, ll) => {
    if (nsMemo.has(key)) return nsMemo.get(key);
    const U = nsU || KR?.units; let d = null;
    if (!U && !nsUL && typeof fetch !== 'undefined') { nsUL = true; getJ('../data/gov/korea-gov.json').then(g => { nsU = g.units; nsMemo.clear(); api.gen++; }, () => {}); }
    if (U) { let bd = 1e9; for (const u of U) { const q = (u.lat - ll[0]) ** 2 + ((u.lon - ll[1]) * 0.79) ** 2; if (q < bd) { bd = q; d = u; } } }
    const p = !d || d.short === '서울' ? dongOf(key, ll) : { sido: d.short, gu: d.name, name: '', lat: d.lat, lon: d.lon };
    if (U) nsMemo.set(key, p); return p;
  };
  const nsChunk = (x, z) => { const tx = Math.floor(x / 500), tz = Math.floor(z / 500), ll = o.toLL((tx + 0.5) * 500, (tz + 0.5) * 500, 5); return [nsPlace('n' + tx + ',' + tz, ll), ll]; };
  const pl = d => (d ? [d.sido, d.gu, d.name].filter(Boolean).join(' ') : ''), nm = d => d.name || d.gu;
  // 서버 답(talk.py)의 시군구: 서울이면 같은 구의 동을 그대로 쓰고, 아니면 서버의 이름으로
  const nsReg = (r, d) => (!r ? d : r.sido === '서울' && d?.gu === r.sigungu ? d : { sido: r.sido, gu: r.sigungu, name: '' });
  const WDN = '월화수목금토일', NOWS = { home: '집에 있는 중', work: '일하는 중', school: '학교에 있는 중', shop: '장을 보는 중', leisure: '나들이 중' }, NOWT = { home: '집으로', work: '일터로', school: '학교로', shop: '가게로', leisure: '나들이' };
  // KO-Personas-Full-51M 전국 통계 표(6.5 KB): 17개 시도별 성별 x 직업(KSCO-7), 산업(KSIC-16), 취미 32종, 경어체, 날씨 대피 탄력성
  let koTables = o.koTables || null;
  if (!koTables && !o.sync && typeof fetch !== 'undefined') getJ('../data/npc/ko-personas-tables.json').then(t => { if (t?.provinces) koTables = t; }, () => {});
  const koOf = (sido, sx, age, seed, ro) => (koTables && age >= 19 ? sampleKoPersona(koTables, { sido: sido || '서울', sex: sx, age, seed, employed: ro === ROLE.WORKER || ro === ROLE.SHOPKEEPER || ro === ROLE.NIGHT }) : null);
  function nsPerson(g, k, hour, pool, ans) {
    const ro = Math.min(g.archetype >> 3, 5), a = NS_ACT[g.activity] ?? ACT.OUT, ak = ACTK[a], id = g.id * 64 + k, known = g.hx !== undefined, b = known && !k ? Math.min(g.age, 13) : -1;
    // Only the original agent owns the server card. Replicas have their own seeded identities.
    const srvKp = !k && ans?.ko_persona;
    let [hd, [la, lo]] = known ? nsChunk(g.hx, g.hz) : nsChunk(g.x, g.z), [wd, [wla, wlo]] = known ? nsChunk(g.wx, g.wz) : [null, [la, lo]];
    if (ans) { hd = nsReg(ans.region, hd); if (known) wd = nsReg(ans.work_region, wd); }
    const seoulHome = (hd?.sido || '서울') === '서울', I = ident(id, ro, pool, b, srvKp, seoulHome), { r, sx, sex, age, hsz, ms, v } = I;
    const name = srvKp?.name || I.name;
    const kp = srvKp || koOf(hd?.sido || '서울', sx, age, r, ro);
    const hl = pl(hd), wl = pl(wd), away = wd && wl !== hl, h0 = Math.floor(hour), kid = ro === ROLE.CHILD || ro === ROLE.STUDENT;
    const job = srvKp?.ksic16 ? `${srvKp.ksic16} ${srvKp.ksco7}` : (!kid && kp?.employed ? kp.occupation : jobOf(ro, sx));
    const row = (t0, t1, x) => [t0, t1, ACTK[x], x === ACT.HOME ? 'home' : x === ACT.OUT ? 'leisure' : x === ACT.TRANSIT ? 'shelter' : 'work', x === ACT.TRANSIT ? 1.3 : 1, x === ACT.HOME || x === ACT.WORK || x === ACT.SCHOOL ? 1 : 0, ACTK[x]];
    let plan = [row(h0, h0 + 1, a)], talk = '';
    plan[0][5] = 0;
    if (ans?.plan?.length) { // 서버의 오늘 일정(구간 시각, 초)을 게임 계획 행으로. 같은 활동이 이어지면 합친다
      plan = [];
      for (const s of ans.plan) {
        const t0 = Math.max(0, s.t0 / 3600), t1 = Math.min(24, s.t1 / 3600), x = NS_ACT[s.act] ?? ACT.OUT, last = plan[plan.length - 1];
        if (t1 <= t0) continue; if (last && last[2] === ACTK[x]) last[1] = t1; else plan.push(row(t0, t1, x));
      }
      const P = ans.plan, prim = P.filter(s => s.act === 'work' || s.act === 'school'), go = P.find(s => s.act === 'transit' && s.t0 > 0), outs = P.filter(s => s.act === 'shop' || s.act === 'leisure').slice(0, 2), c = ans.context || {}, n = ans.now || {};
      const ev = c.event === 'holiday' ? '공휴일' : c.event ? c.event_name || '축제 날' : '', wx = { rain: '비', snow: '눈', heat: '폭염' }[c.weather];
      talk = ` 오늘은 ${WDN[c.weekday % 7] || ''}요일${ev ? ', ' + ev : ''}${wx ? ', ' + wx : ''}입니다.`
        + (prim.length ? ` ${go ? fmtH(go.t0 / 3600) + '에 집을 나서 ' : ''}${away ? nm(wd) + (kid ? ' 학교' : '') + '에서' : kid ? '학교에서' : '일터에서'} ${fmtH(prim[0].t0 / 3600)}부터 ${fmtH(prim[prim.length - 1].t1 / 3600)}까지 ${kid ? '지냅니다' : '일합니다'}.` : P.length < 2 ? ' 하루 종일 집에서 지냅니다.' : '')
        + (outs.length ? ` ${outs.map(s => `${fmtH(s.t0 / 3600)}부터 ${fmtH(s.t1 / 3600)}까지 ${s.act !== 'shop' ? '여가' : prim.length && s.t0 > 39600 && s.t0 < 50400 ? '점심' : '장보기'}`).join(', ')} 일정이 있습니다.` : '')
        + (NOWS[n.act] || NOWT[n.dest] ? ` 지금은 ${n.act === 'transit' ? NOWT[n.dest] + ' 가는 중' : NOWS[n.act]}입니다.` : '');
    }
    const kpHob = kp?.hobbies?.length ? kp.hobbies.join(' ') : '';
    const npc = Object.assign({}, v, {
      uuid: 'nsim:' + g.id + ':' + k, displayName: name, age, sex, occupation: job, districtShort: hd?.gu || v.districtShort, marital_status: ms, family_type: houseType(hsz, ms),
      ...(kpHob && (srvKp || !v.hobbies_and_interests) ? { hobbies_and_interests: kpHob } : {}),
      ...(kp ? { koPersona: kp } : {}),
      persona: (known
        ? `${kid ? `${name} ${job}${ro === ROLE.CHILD ? '는' : '은'} ${hl || '이 동네'}에 사는 ${age}살입니다.` : `${name} 씨는 ${hl || '이 동네'}에 사는 ${age}세 ${job}입니다.`}${away && !talk ? ` ${nm(wd)}${kid ? ' 학교에 다닙니다.' : '에서 일합니다.'}` : ''}`
        : `${kid ? `${name} ${job}${ro === ROLE.CHILD ? '는' : '은'} ${age}살입니다.` : `${name} 씨는 ${age}세 ${job}입니다.`}${talk ? '' : ` 지금 ${hl || '이 동네'} 근처에 나와 있습니다.`}`) + talk,
      plan, rel: [], sim: { agent: g.id, replica: k, role: ro, home: hl, work: known ? wl : '', nsim: true, estimated: true, ...(kp ? { ksco: kp.ksco || kp.ksco7 || '', register: kp.register || kp.speech_register || '', weatherElast: kp.weatherElast ?? kp.weather_shelter_elast, mpc: kp.mpc } : {}), ...(ans ? { server: ans } : {}), ...(g.path ? { at: [g.x, g.z], route: g.path } : {}) },
      anchors: { ...(v.anchors || {}), home: { lat: la, lon: lo, label: `${hl} ${known ? '집' : '동네'}` }, work: { lat: wla, lon: wlo, label: away ? `${nm(wd)} ${kid ? '학교' : '일터'}` : `${hl} 동네` } },
    });
    const u = ((r >>> 8) % 1e4) / 1e4; let grp = 4; for (let j = 0, acc = 0; j < 5; j++) if ((acc += ROLE_GROUP[ro][j]) > u) { grp = j; break; }
    origins?.set(npc,feed()?.communityId?.() ?? null);
    return { npc, grp, ar: arOf(age, sx === 1, grp), act: a === ACT.TRANSIT ? 'commute_transit' : nsLunch(ro,hour) ? 'lunch_local' : 'errand_shop' };
  }

  // 일과를 게임 계획 행으로: [시작, 끝, 활동, 앵커, 속도, 실내, 이유] (routines.json과 같은 형식)
  function planOf(i, weekend, seed = P.seeds[i], age = 30, anchors) {
    const rows = [], size = copySchedule(P, i, day, weekend, seg);
    // 30분 간격 표본에서는 짧은 이동과 점심이 빠졌다. 위치와 일과표의 경계를 일치시킨다.
    for (let t = 0; t < size; t += 5) {
      const a = seg[t + 2], ak = ACTK[a], dest = seg[t + 4], last = rows.at(-1);
      let key = a === ACT.HOME ? 'home' : a === ACT.WORK || a === ACT.SCHOOL ? 'work' : 'leisure';
      if (a === ACT.OUT || a === ACT.TRANSIT || a === ACT.SCHOOL && dest !== P.work[i]) {
        key = dest === P.home[i] ? 'home' : dest === P.work[i] ? 'work' : 'visit' + dest;
        if (anchors && !anchors[key]) {
          const [lat, lon] = chunkLL(dest), d = dongOf(dest);
          anchors[key] = { lat, lon, label: d?.name || d?.gu || anchors.home.label };
        }
      }
      if (last && last[2] === ak && last[3] === key) { last[1] = seg[t + 1]; continue; }
      rows.push([seg[t], seg[t + 1], ak, key, a === ACT.TRANSIT ? 1.3 : 1, +(a !== ACT.TRANSIT && a !== ACT.OUT), ak]);
    }
    return planOutings(rows, seed, day, age);
  }

  // 업종과 월급: 경제 모듈의 구별 업종 고용(public/data/economy/base.json, 2023 사업체조사 기반)에서 일터 구의 업종을 뽑는다.
  // 자영업은 가게 업종(구별 점포 수)에서, 월급은 업종 평균 × 구 보정(추정). 아직 못 읽었으면 역할 이름만 쓴다.
  let EB = null; o.econ !== false && typeof fetch !== 'undefined' && fetch(new URL('../data/economy/base.json', import.meta.url)).then(r => r.json()).then(b => { EB = b; }, () => {});
  const TAIL = { [ROLE.WORKER]: ' 직장인', [ROLE.SHOPKEEPER]: ' 가게 사장', [ROLE.NIGHT]: ' 야간 근무자' };
  const gauss = r => Math.sqrt(-2 * Math.log(((mix(r, 151) >>> 0) + 1) / 4294967297)) * Math.cos((mix(r, 152) >>> 0) / 4294967296 * 2 * Math.PI);
  function industry(ro, wd, r, age, fem) {
    const B = P.region ? KR?.nat : o.econBase || EB; if (!B || !wd || !TAIL[ro]) return null;
    const g = B.guNames.indexOf(P.region ? wd.prov : wd.gu); if (g < 0) return null;
    const S = B.sectors.length, A = SECTOR_AGE[age < 35 ? 0 : age < 55 ? 1 : age < 65 ? 2 : 3], w = B.sectors.map((_, s) => (ro === ROLE.SHOPKEEPER ? (B.shopSector[s] ? B.O0[g * S + s] : 0) : B.E0[g * S + s] * (ro === ROLE.NIGHT ? NIGHT_SECTOR[s] : 1) * A[s] * (fem ? SECTOR_FEMALE[s] : 1 - SECTOR_FEMALE[s])));
    let t = 0; for (const x of w) t += x; if (!(t > 0)) return null;
    let u = ((r >>> 7) % 10007) / 10007 * t, s = 0; while (s < S - 1 && (u -= w[s]) >= 0) s++;
    const mean = B.w0[s] / 12 * (B.guWage[g] || 1) / 1e4;
    return { short: B.short[s], job: B.short[s] + TAIL[ro], wage: ro === ROLE.SHOPKEEPER ? shopIncome(mean, gauss(r)) : streetWage(mean, age, fem, gauss(r)) };
  }

  /**
   * 군중 자리 s에 설 사람. voice: 같은 동네의 실제 페르소나(대화 말투, 취향만 빌린다). pool: 구 페르소나 목록.
   * 반환: { npc, grp, act } 또는 null(모형 시민이 없으면 기존 군중 그대로)
   */
  function resident(r) {
    const {age,female,school,act} = r;
    const npc = censusCitizen(r);
    const grp = school ? (age<13 ? 3 : 1) : r.work ? (inWorkwear(r.id,r.job,act) ? 2 : 0) : 4;
    const ar = arOf(age,female,grp);
    return {npc,grp,ar:/office/.test(ar) && !inSuit(r.id,female,r.job,act,!!r.work) ? (female ? 'kr-youth-f' : 'kr-youth-m') : ar,act};
  }
  function who(tx, tz, s, hour, weekend, pool, reserved) {
    if (nsList) { if (pool) lastPool = pool; const l = nsList.get(tx + ',' + tz); return l?.length ? nsPerson(l[s % l.length], Math.floor(s / l.length), nsH, pool) : null; } // [NSIM]
    if (censusOn) {
      if (pin && !pin.out && P && pin.c === P.idx.get(tx+','+tz)) {
        pin.out = 1;
        return person(pin.i, pin.k, hour, weekend, pool, pin.act === ACT.TRANSIT);
      }
      // Existing walkers may finish the transition, but never fill a new
      // slot from a schedule for a different hour or neighbourhood.
      if (loadedKey !== censusKey) return null;
      const rows = censusRows[tx+','+tz];
      let r;
      if (reserved && rows?.length && o.reunionPicker) {
        if (pickReunion === undefined) pickReunion = o.reunionPicker(weekend);
        r = pickReunion?.(rows,reserved);
      }
      r ||= reserved ? rows?.find(p => !reserved.has(p.id)) : rows?.[s];
      if (r && reserved) reserved.add(r.id);
      return r ? resident(r) : null;
    }
    if (!P) return null;
    const c = P.idx.get(tx + ',' + tz), list = c !== undefined && byChunk.get(c);
    if (pool) lastPool = pool;
    // 상황판에서 찾아가기를 누른 시민은 그 청크의 첫 군중 자리에 세운다
    if (pin && pin.c === c && !pin.out) { pin.out = 1; return person(pin.i, pin.k, hour, weekend, pool, pin.act === ACT.TRANSIT); }
    if (!list || !list.length) return null;
    const a = list[s % list.length];
    return person(a.i, Math.floor(s / list.length), hour, weekend, pool, a.act === ACT.TRANSIT);
  }

  // 모형 시민 i의 k번째 대표 사람(이름, 나이, 가구, 일과는 id에서 결정적)
  function person(i, k, hour, weekend, pool, moving) {
    const id = i * 64 + k, ro = P.role[i], I0 = ident(id, ro, pool, -1, null, !P.region), { age, sx, sex, hsz } = I0, home = P.home[i], work = P.work[i];
    const hd = dongOf(home), pk = age >= 19 && hd && personaFor(P.region ? `${hd.gu}-${hd.name}` : `서울-${hd.gu}`, sx, age, I0.r), name = pk ? pk.name : I0.name, v = pk ? { ...I0.v, ...pk.v } : I0.v, wd = work !== NO_CHUNK && dongOf(work), [hla, hlo] = chunkLL(home), [wla, wlo] = work !== NO_CHUNK ? chunkLL(work) : [hla, hlo];
    const kp = !pk ? koOf(P.region ? (hd?.prov || hd?.gu) : '서울', sx, age, I0.r, ro) : null;
    const ind = industry(ro, wd, mix(id, 2026), age, sx === 1), job = ind ? ind.job : (kp?.employed ? kp.occupation : jobOf(ro, sx)), hl = `${hd?.gu || ''} ${hd?.name || ''}`.trim();
    const anchors = { ...(v.anchors || {}), home: { lat: hla, lon: hlo, label: `${hl} 집` }, work: { lat: wla, lon: wlo, label: wd ? `${wd.name} ${ro === ROLE.STUDENT || ro === ROLE.CHILD ? '학교' : '일터'}` : `${hl} 동네` } };
    const plan = planOf(i, weekend, I0.r, age, anchors);
    const kid = ro === ROLE.CHILD || ro === ROLE.STUDENT, wks = plan.filter(p => p[2] === 'work_focus' && p[0] < (kid ? 17 : 20)), w0 = wks[0]?.[0], w1 = wks[wks.length - 1]?.[1], out = plan.find(p => p[0] > 4 && p[2] === 'commute_transit' && p[1] <= (w0 ?? 24));
    const story = kid
      ? `${name} ${job}${ro === ROLE.CHILD ? '는' : '은'} ${hl}에 사는 ${age}살입니다.${wks.length ? ` ${fmtH(w0)}부터 ${fmtH(w1)}까지 ${wd?.name || '동네'} 학교에 다닙니다.` : ''}`
      : `${name} 씨는 ${hl}에 사는 ${age}세 ${job}입니다.${wks.length ? ` ${out ? fmtH(out[0]) + '에 집을 나서 ' : ''}${wd?.name || '근처'}에서 ${fmtH(w0)}부터 ${fmtH(w1)}까지 일합니다.` : ' 낮에는 주로 동네에서 지냅니다.'}${!ind ? '' : ro === ROLE.SHOPKEEPER ? ` ${ind.short} 업종 ${wd?.gu || ''} 가게로 한 달에 약 ${ind.wage}만원을 법니다(추정).` : ` ${ind.short} 업종 ${wd?.gu || ''} 일터에서 월급을 약 ${ind.wage}만원 받습니다(추정).`}`;
    const kpHob = kp?.hobbies?.length ? kp.hobbies.join(' ') : '';
    const ms = (pk && pk.v.marital_status) || I0.ms;
    const npc = Object.assign({}, v, {
      uuid: 'sim:' + (P.tag ? P.tag + ':' : '') + id, displayName: name, age, sex, occupation: job, districtShort: hd?.gu || v.districtShort, marital_status: ms, family_type: houseType(hsz, ms),
      ...(kpHob && !v.hobbies_and_interests ? { hobbies_and_interests: kpHob } : {}),
      ...(kp ? { koPersona: kp } : {}),
      persona: story, plan, rel: [], sim: { agent: i, replica: k, role: ro, pop: P.tag || '', home: hl, work: wd ? `${wd.gu} ${wd.name}` : '', industry: ind?.short || kp?.ksic || '', wageMan: ind?.wage || 0, ...(kp ? { ksco: kp.ksco, register: kp.register, weatherElast: kp.weatherElast, mpc: kp.mpc } : {}), estimated: true },
      anchors,
    });
    // 화면 아키타입(templates.json ar)은 나이와 성별로: 아동, 청년, 사무(남성 현장직은 kr-worker), 노년
    const grp = groupOf(P, i), ar = arOf(age, sx === 1, grp);
    return { npc, grp, ar, act: moving ? 'commute_transit' : plan.find(r => hour >= r[0] && hour < r[1])?.[2] || 'errand_shop' };
  }
  // id와 역할에서 이름, 나이, 성별, 가구 크기, 말투를 빌릴 페르소나 v (결정적)
  // band >= 0: 서버 나이대(0 = 0-9세, 1 = 10-14세, ..., 13 = 70세 이상) 안에서 고른다 [NSIM]
  function ident(id, ro, pool, band = -1, card, seoul = true) {
    const r = mix(id, 2026), [a0, a1] = band > 0 ? [band * 5 + 5, band < 13 ? band * 5 + 9 : 88] : [0, 9];
    const age = Number.isInteger(card?.age) && card.age >= 0 ? card.age : band < 0 ? AGE_T[ro][r % AGE_N] : a0 + (r % (a1 - a0 + 1));
    const sx = card?.sex === '여자' ? 1 : card?.sex === '남자' ? 0 : band < 0 ? +(((((r >>> 9) & 1) ^ 1) * 512 + ((r >>> 10) & 511)) / 1024 < femaleShare(ro, age)) : (r >>> 9) & 1, sex = sx ? '여자' : '남자';
    const g1 = G1[sx ? 'f' : 'm'], g2 = G2[sx ? 'f' : 'm'], name = wpick(SUR, ((r >>> 11) % 1e4) / 1e4) + g1[(r >>> 3) % g1.length] + g2[(r >>> 17) % g2.length];
    const hu = ((r >>> 13) % 1e3) / 1e3, pa = aloneShare(age, sx, seoul), ms = maritalOf(id, age, sx, age >= 20 && hu < pa, seoul), hsz = age < 20 ? 3 + ((r >>> 5) & 1) : hu < pa ? 1 : sizeOf(age, ms, (hu - pa) / (1 - pa));
    const same = (pool || []).filter(p => p.sex === sex), v = (same.length ? same : pool || [])[(r >>> 4) % Math.max(1, (same.length ? same : pool || []).length)] || {};
    return { r, age, sx, sex, name, hsz, ms, v };
  }
  const arOf = (age, f, grp) => age < 14 ? (f ? 'kr-child-girl' : 'kr-child-boy') : age < 30 ? (f ? 'kr-youth-f' : 'kr-youth-m') : age >= 65 ? (f ? 'kr-senior-f' : 'kr-senior-m') : !f && grp === 2 ? 'kr-worker' : f ? 'kr-office-f' : 'kr-office-m';
  // ===== 거리의 사회생활: 아는 사람끼리 마주치면 멈춰 인사하고 잠깐 이야기한다 =====
  // 관계는 인구 구조에서 정한다: 같은 모형 시민의 짝 대표(같은 집, 같은 일과)는 가족, 같은 일터 청크는 동료,
  // 같은 학교 청크는 학교 친구, 같은 집 청크는 4쌍 중 1쌍만 아는 이웃. 만남은 so.log에 남는다(상황판 CSV).
  const so = { t: 0, acc: 0, n: { fam: 0, cow: 0, sch: 0, nb: 0 }, log: [], cd: new Map(), say: [], live: 0, J: null };
  fetch(new URL('../data/npc/social.json', import.meta.url)).then(r => r.json()).then(j => { so.J = j; }, () => {});
  const kidR = ro => ro === ROLE.STUDENT || ro === ROLE.CHILD;
  function tie(p, q) {
    const a = p.agent, b = q.agent;
    if (p.pop === 'census' || q.pop === 'census') return censusTie(p,q);
    if (p.nsim || q.nsim) return p.nsim && q.nsim && a === b && p.replica >> 1 === q.replica >> 1 ? 'fam' : 0; // [NSIM] 서버 시민은 집, 일터를 모른다: 가족만
    if ((p.pop || '') !== (q.pop || '') || (p.pop || '') !== (P?.tag || '')) return 0; // 서울 시민과 다른 지역 시민은 서로 모른다
    if (a === b && p.replica >> 1 === q.replica >> 1) return 'fam';
    // 같은 일터(학교) 청크 안에서도 같은 팀(반)만: 모형 시민 번호 해시로 6팀(4반)에 나눈다
    if (P.work[a] !== NO_CHUNK && P.work[a] === P.work[b] && kidR(p.role) === kidR(q.role)) { const m = kidR(p.role) ? 4 : 6; if (mix(a, 11) % m === mix(b, 11) % m) return kidR(p.role) ? 'sch' : 'cow'; }
    if (P.home[a] === P.home[b] && !(mix(Math.min(a * 64 + p.replica, b * 64 + q.replica), Math.max(a * 64 + p.replica, b * 64 + q.replica)) & 3)) return 'nb';
    return 0;
  }
  const interrupted = (a, peer, leading = false) => !canStop(a) || a.hl || a.fell || a._rd || a._rb || a.stall || a.sit || a._escort && !leading ||
    a.cmp && a.cmp !== peer?.npc?.uuid || a._np?.meal || a.talkT > 0 || a.grT > 0 || a.specT > 0;
  // Companions snap to a sidewalk or approach over flat ground. Never
  // move a walker from the viaduct to somebody on the street below.
  const assigned = (a, peer) => a.ab || a.sit || a.stall || a._rd || a._rb || a._escort ||
    a.cmp && a.cmp !== peer?.npc?.uuid;
  const onStreet = a => !a.ch?.sky && !a.ch?.wy;
  const free = (a, t) => !assigned(a) && !a._np && onStreet(a) && !a._cp && !a.st && !(a.wt > 0) && !(a.wv > 0) && !interrupted(a) && a.activity !== 'exercise_run' && !((a._mt || -1e9) > t - 60);
  // The approach uses a short straight walk. Only reserve it on continuous,
  // unobstructed pavement. Actors further apart can meet as their paths converge.
  const meetings = [];
  const meals = createSharedMeals();
  let stories;
  // A short-lived follow-up belongs to this pair, never their display names or actor objects.
  const recent = new Map();
  // Only the local world persists. A network visit has a separate session
  // ledger. Never copy a player's journal, a world clock or a room's data.
  const streetKey = 'seoulworld-rpg.street-pairs.v1';
  const kstDay = t => Math.floor((t + 9*3600000) / 86400000);
  // A local date can be ahead of the device. At real midnight its time
  // of day wraps, even though the same game date is still being played.
  // Only trust a clock hint with its original rows. This detects edits
  // and accidental mismatches, not a deliberately recomputed checksum.
  function clockCheck(at,day,rows) {
    const s = JSON.stringify([at,day,rows]);
    let h = 0;
    for (let i=0; i<s.length; i++) h = mix(h,s.charCodeAt(i));
    return h;
  }
  let raw, saved, dirtyAt, lastLocal = 0, deviceDay;
  if (!nsOn) try {
    raw = localStorage.getItem(streetKey);
    if (raw !== null) {
      saved = raw.length <= 65536 && JSON.parse(raw);
      if (saved?.version !== 1 || !Array.isArray(saved.rows)) raw = undefined;
      else if (Array.isArray(saved.clock) && saved.clock.length === 3) {
        const [at,day,check] = saved.clock;
        if (Number.isSafeInteger(at) && Number.isSafeInteger(day) && day >= 0 &&
            kstDay(at) > day && check === clockCheck(at,day,saved.rows)) {
          lastLocal = at; deviceDay = day;
        }
      }
    }
  } catch { raw = undefined; }
  function localTime(wall = Date.now()) {
    const at = gameNow(wall);
    return lastLocal > at && kstDay(wall) > deviceDay && kstDay(at) === kstDay(lastLocal) ? lastLocal : at;
  }
  // Startup may precede the saved citizen's clock. Leave the local ledger
  // uncommitted until a completed encounter. Rooms always get their own.
  let local, history, preview, previewDay;
  // Actors carry only this generation number, never a room ID or ledger.
  const origins = nsOn ? new WeakMap() : null;
  let visit = 0, channel, instance, paired = false;
  const cards = new WeakMap();
  function meetingCard(n) {
    const prev = cards.get(n);
    if (prev && prev.visit !== visit && prev.book === n.met) n.met = prev.original;
    if (!n.met || prev?.book !== n.met) {
      const original = n.met;
      n.met = {...original};
      cards.set(n,{visit,original,book:n.met});
    }
    return n.met;
  }
  function currentRoom() {
    const online = globalThis.__game?.online;
    return online?.inSession || onlineHour() != null ? online?.status?.()?.room ?? '' : null;
  }
  function changeWorld(before,all,community) {
    const room = currentRoom();
    if (channel === room && instance === community) return false;
    // Disconnecting also ends the visit. A new server may reuse every
    // replica ID, and a return to the same room is a new visit.
    const prev = visit++;
    channel = room; instance = community;
    stories?.reset();
    if (history !== local) history.clear();
    // The feed reports a KST calendar already. Device timestamps are UTC.
    history = nsOn ? sharedHistory(null,0,0) : room !== null ? sharedHistory() : local;
    if (!prev) return false;
    meals.clear();
    if (nsOn) o.leaveCommunity?.();
    recent.clear(); so.cd.clear(); so.say.length = so.log.length = so.acc = so.live = 0;
    for (const k in so.n) so.n[k] = 0;
    minds.clear();
    // Only our own links. Leave unrelated seats, destinations and actors alone.
    function detach(a) {
      if (a._wt?.visit === prev) endWalk(a);
      const c = cards.get(a.npc);
      if (c && a.npc.met === c.book) {
        a.npc.met = c.original; cards.delete(a.npc); a._mt = undefined;
      }
    }
    if (before && before !== all) before.forEach(detach);
    all.forEach(detach);
    paired = false;
    return true;
  }
  function flushStreet() {
    stories?.flush();
    if (dirtyAt === undefined || raw === undefined) return;
    try {
      // A newer tab or a reset owns the slot now.
      if (localStorage.getItem(streetKey) !== raw) return;
      // A room may already have reset gameNow to real time, even before
      // changeWorld runs. Flush only the local ledger on its own timeline.
      const snapshot = local.save(Math.max(gameNow(),dirtyAt));
      if (kstDay(lastLocal) > deviceDay)
        snapshot.clock = [lastLocal,deviceDay,clockCheck(lastLocal,deviceDay,snapshot.rows)];
      const data = JSON.stringify(snapshot);
      localStorage.setItem(streetKey,data);
      raw = data; dirtyAt = undefined;
    } catch { /* Still usable in memory. */ }
  }
  if (raw !== undefined) globalThis.addEventListener?.('pagehide',flushStreet);
  // Hash the midpoint's 250 m square. No coordinates or addresses in saves.
  const place = (a,b) => mix(Math.floor((a.x+b.x)/500),Math.floor((a.z+b.z)/500));
  // A local preview can predate the restored game day. Rebuild once on
  // that change, and commit to the timeline only on a completed exchange.
  function localBook(now) {
    if (local || !saved) return local;
    const day = kstDay(now);
    if (previewDay !== day) {
      previewDay = day;
      preview = sharedHistory(saved,now);
    }
    return preview;
  }
  function onBreak(a,seconds=0) {
    if (!canPauseForChat(a) || a._rush || a._jog || a._hurryLeft > 0 || a._arc || a.npc.walkTo) return false;
    return inPlan(a,seconds);
  }
  function inPlan(a,seconds,h = o.hr?.()) {
    return a.npc.plan?.some(r => h >= r[0] && h < r[1] && r[2] === a.activity &&
      (r[1]-h)*hourSeconds() >= seconds);
  }
  // No kind means read only. Only a completed exchange or walk can write.
  function pairHistory(pair,kind) {
    if (!kind && !history && !saved) return;
    const {ua,ub} = pair, stamp = nsOn && feed()?.clock?.(), p = place(pair.a,pair.b);
    const wall = Date.now();
    const now = stamp ? Math.round((24*stamp.day + stamp.hour)*3600000) :
      !nsOn && channel === null ? localTime(wall) : gameNow(wall);
    const ledger = history || localBook(now) || sharedHistory();
    const past = (kind !== 'walk' || pair.entry) && ledger.recall(ua,ub,now,p,!kind && pair.personal);
    if (!kind) return past;
    // A confirmed pair can recall an earlier exchange. Leave the
    // ledger, names, order and counts out of the desktop observation.
    if (pair.entry && (past?.talks || past?.walks))
      pair.entry.earlier = past.walks ? past.talks ? 'both' : 'walk' : 'talk';
    if (!history) { history = local = ledger; saved = preview = undefined; }
    const topic = kind === 'talk' && pair.k === 'nb' ? pair.topic : undefined;
    const personal = kind === 'talk' && pair.k === 'nb' && pair.personal && onBreak(pair.a) && onBreak(pair.b);
    const added = history.record(ua,ub,now,p,kind,topic,personal);
    if (added && kind === 'talk') {
      pair.complete = true;
      // The second real exchange can already change how they leave, even
      // if yesterday's plans took them in different directions.
      if (personal) pair.close = history.recognize(ua,ub,now,p) === 'friend';
    }
    if (history === local && (added || topic !== undefined && past?.talks && past.topic !== topic)) {
      dirtyAt = Math.max(dirtyAt ?? 0,now);
      if (now !== lastLocal) { lastLocal = now; deviceDay = kstDay(wall); }
    }
    return past;
  }
  // A guest answers after the first pair has finished. An introduction
  // gives the other listener a face to recognise, never a private talk.
  function introduceGuest(m) {
    const {a,b,c,guest:g} = m, listener = g.friend === a ? b : a;
    if (!local || history !== local || !g.personal || !onBreak(a) || !onBreak(b) || !onBreak(c) ||
        tie(c.npc.sim,listener.npc.sim) || !clearForChat(c,listener,o.coll) ||
        !clearPath(c,listener,Math.hypot(c.x-listener.x,c.z-listener.z))) return;
    const wall = Date.now(), now = localTime(wall);
    if (!local.introduce(g.id,listener.npc.uuid,now,place(c,listener))) return;
    dirtyAt = Math.max(dirtyAt ?? 0,now);
    if (now !== lastLocal) { lastLocal = now; deviceDay = kstDay(wall); }
  }
  function clearPath(a, b, d) {
    if (!Number.isFinite(a.y) || !Number.isFinite(b.y) || Math.abs(a.y - b.y) > .45 + d * .15) return false;
    const steps = Math.ceil(d / .35);
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const y = a.y + (b.y - a.y) * t + .9;
      if ((o.ok && !o.ok(x, z)) || o.coll?.push?.({ x, z, y }, .22, y)) return false;
    }
    return true;
  }
  function meet(a, b, k, d, key, learned=false, close=false) {
    if (!clearPath(a, b, d)) return false;
    const personal = !nsOn && channel === null && onBreak(a) && onBreak(b);
    const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, gap = d <= 1.65 ? d : 1.1;
    a.st = { x: a.x, z: a.z, yaw: Math.atan2(ux, uz), s: 1, peer: b };
    b.st = { x: a.x + ux * gap, z: a.z + uz * gap, yaw: Math.atan2(-ux, -uz), s: 1, peer: a };
    a.wt = b.wt = 6;
    a.ph = b.ph = 0;
    const m = { a, b, k, key, learned, close, personal, sa: a.st, sb: b.st, na: a.npc, nb: b.npc, ua:a.npc.uuid, ub:b.npc.uuid, visit, until: so.t + 5 };
    meetings.push(m);
    if (gap === d) converse(m);
    return true;
  }
  const pairKey = (u, v) => u < v ? u + '|' + v : v + '|' + u;
  function recordEncounter(a, b, k, pending = false) {
    const row = [new Date().toISOString(), (o.hr?.() ?? 12).toFixed(2), a.npc.uuid, a.npc.displayName, b.npc.uuid, b.npc.displayName, k, a.npc.districtShort || '', Math.round(a.x), Math.round(a.z)];
    // The public CSV includes a conversation once it begins. Resident
    // recall requires a reply or five metres of walking together.
    if (pending) row.pending = true;
    so.log.push(row);
    if (so.log.length > 5000) so.log.shift();
    return row;
  }
  // The first person asked for directions. This preserves the order of
  // the exchange without creating a tie, sharing news or counting a reunion.
  function guided(a, b, kind) {
    if (kind === 'cv' || kind === 'mk' || kind === 'exit') recordEncounter(a, b, 'ask_' + kind);
  }
  // The original Seoul cast follows routines, not the population worker.
  // Keep the same encounter log and history without claiming a second
  // path, stopping somebody twice or copying the player's social graph.
  function routinePair(a,b) {
    const na = a.npc, nb = b.npc, k = routineTie(na,nb);
    if (k) return {a,b,na,nb,k,ua:'cast:'+na.uuid,ub:'cast:'+nb.uuid,visit,routine:true};
  }
  function noteRoutine(w,kind) {
    if (!here(w) || w.ua !== 'cast:'+w.na.uuid || w.ub !== 'cast:'+w.nb.uuid ||
        routineTie(w.na,w.nb) !== w.k) return;
    w.entry = recordEncounter(w.a,w.b,w.k + (kind === 'walk' ? '_walk' : ''));
    so.n[w.k] = (so.n[w.k] || 0) + 1;
    pairHistory(w,kind);
  }
  // A greeting finishes before tick() sees a room switch in that frame.
  const here = w => w.visit === visit && channel === currentRoom() &&
    instance === (nsOn ? feed()?.communityId?.() ?? null : null);
  function greet(g,now) {
    const {a,b,first} = g, reply = a === first ? b : a;
    if (!visit || a.gm > now || b.gm > now || !so.J?.passing) return;
    const m = routinePair(a,b);
    if (!m || !here(m) || !clearPath(a,b,Math.hypot(a.x-b.x,a.z-b.z))) return;
    const lines = so.J.passing[m.k]?.[pairHistory(m) ? 1 : 0];
    if (!lines?.[0] || !lines[1]) return;
    first.gl = g.line = lines[0];
    first.gm = g.until = now + 2.4;
    g.partner = m;
    m.answer = lines[1]; m.reply = reply;
    g.exchange = finishGreeting;
    return true;
  }
  function finishGreeting(g,live,left,now) {
    const m = g.partner, {a,b,first} = g, {reply,answer} = m;
    if (!live || !here(m) || a.npc !== m.na || b.npc !== m.nb ||
        first.gm !== g.until || first.gl !== g.line ||
        (m.until ? reply.gm !== m.until || reply.gl !== answer : reply.gm > now)) {
      if (first.gm === g.until && first.gl === g.line) first.gm = 0;
      if (m.until && reply.gm === m.until && reply.gl === answer) reply.gm = 0;
      g.exchange = null;
      return;
    }
    // A skipped interval cannot supply the missing answer.
    if (!m.until && left >= .35 && g.duration-left >= .62) {
      reply.gl = answer;
      reply.gm = m.until = now + 1.9;
    }
    if (left > 0) return;
    g.exchange = null;
    if (m.until && clearPath(a,b,Math.hypot(a.x-b.x,a.z-b.z))) noteRoutine(m,'talk');
  }
  function exchangeNews(a, b, k, key) {
    so.cd.set(key, so.t + (so.J.cool || 150));
    o.shareNews?.(a.npc, b.npc);
    so.n[k]++;
    recordEncounter(a, b, k);
    for (const [p, q] of [[a, b], [b, a]]) {
      const met = meetingCard(p.npc);
      met[q.npc.displayName] = (met[q.npc.displayName] || 0) + 1;
    }
  }
  function converse(m) {
    const { a, b, k } = m, J = so.J, gp = J.gap || 1.9, L = J.lines[k];
    const h = mix(a.hs0 ^ Math.floor(so.t / 60), b.hs0 | 0);
    const fill = (x, p) => x.replace('{n}', p.npc.displayName.slice(1)).replace('{g}', a.npc.districtShort || '동네');
    const duration = .3 + 3 * gp + (J.bubble || 1.9);
    m.talking = true; m.until = so.t + duration;
    a.wt = b.wt = duration + .25;
    a._mt = b._mt = so.t;
    a.wv = 1.4;
    so.cd.set(m.key, so.t + (J.cool || 150));
    so.n[k]++;
    m.entry = recordEncounter(a, b, k, true);
    // Select a matched reply for each prompt. A colleague asks about lunch
    // near midday and about leaving work in the evening (estimated windows).
    const hour = o.hr?.();
    let [intro, topic] = exchange(k, L, h, hour ?? 12);
    const last = recent.get(m.key);
    const again = last && last.until > so.t;
    const follow = again && k === 'fam' && L.again?.[last.topic];
    const swap = again && last.speaker === (follow ? m.ub : m.ua);
    const [first, second] = swap ? [b,a] : [a,b];
    const past = k === 'nb' && pairHistory(m);
    const previous = again ? last.topic : past?.topic;
    const hello = past?.lastHere === 'walk'
      ? ['여기 오니까 지난번 생각 안 나세요?', '그날은 나란히 걷는 것만으로도 참 편했어요.']
      : past?.lastHere === 'talk' ? ['어, 안녕하세요! 여기서 또 뵙네요.', '네, 반가워요.'] : null;
    // Sharing a building says nothing about someone's children or name.
    if (k === 'nb' && intro === 1 && (m.learned || !past?.talks)) intro = 0;
    const topics = m.learned ? Math.min(2,L.c.length) : L.c.length;
    topic %= topics;
    if (topic === previous) topic = (topic + 1) % topics;
    // The respondent may have changed plans during the approach. Ask only
    // about their current break. Remember one topic code for any activity.
    // All meals share lunch_local. Use the same lunch window as npc-story.
    const subject = second.activity === 'lunch_local' && (hour < 10 || hour >= 16) ? 'meal' : second.activity;
    const during = m.personal && k === 'nb' && !again && (previous == null || hello && previous !== L.c.length) &&
      first.activity !== second.activity && inPlan(second,duration,hour) && L['during_' + subject];
    m.first = first;
    // Keep a promised reply or an activity-specific exchange ahead of local news.
    if (!follow && !during && !nsOn && channel === null && k !== 'sch' && o.cam && o.toLL) {
      const picnic = m.personal && inPlan(a,duration+15) && inPlan(b,duration+15);
      m.story = (stories ||= streetStories(o,() => P,dongOf)).prepare(first,second,kstDay(localTime()),k,picnic);
    }
    // A local story takes the place of the question and answer. Only
    // remember a family or neighbour topic the pair actually discussed.
    if (!follow && !m.story) m.topic = during ? L.c.length : topic;
    const pair = m.story?.lines || during;
    (follow || [hello?.[0] ?? L.a[intro], hello?.[1] ?? L.b[intro],
      pair ? pair[0] : L.c[topic], pair ? pair[1] : L.d[topic]]).forEach((line, j) => {
      so.say.push({ a: j % 2 ? second : first, s: fill(line, j % 2 ? first : second), t0: so.t + .3 + j * gp, meeting: m });
    });
    // The live card can show a meeting in progress. Undo that provisional
    // count on an interruption or a same-day repeat, even on a reused slot.
    m.cards = [[meetingCard(m.na),m.nb.displayName],[meetingCard(m.nb),m.na.displayName]];
    for (const [card,name] of m.cards) card[name] = (card[name] || 0) + 1;
  }
  function exchange(k, L, h, hour) {
    let intro = h % L.a.length;
    if (k === 'cow') intro = hour >= 11 && hour < 14 ? 0 : hour >= 17 && hour < 21 ? 1 : 2;
    return [intro, (h >>> 8) % L.c.length];
  }
  // Reserve the third mark without turning either listener or changing
  // their clocks. Only an arrival can extend the original exchange.
  function welcome(m) {
    const { a, b, c, sc, guest: g } = m;
    g.joined = true;
    const x = (a.x + b.x + sc.x) / 3, z = (a.z + b.z + sc.z) / 3;
    m.sa.yaw = Math.atan2(x - a.x, z - a.z); m.sb.yaw = Math.atan2(x - b.x, z - b.z);
    const J = so.J, lines = J.lines[g.kind].join, len = J.bubble || 1.9;
    const [hello, reply] = lines[mix(c.hs0 | 0, Math.floor(so.t)) % lines.length];
    const t = g.end + .18, answer = t + Math.max(len, J.gap || 1.9);
    g.hello = t; g.answer = answer;
    so.say.push({ a: c, to: g.friend, s: hello, t0: t, meeting: m },
      { a: g.friend, to: c, s: reply, t0: answer, meeting: m });
    m.until = answer + len;
    a.wt = b.wt = c.wt = m.until - so.t + .25;
    c._mt = so.t;
  }
  function updateGuest(m, all) {
    const { a, b, c, sc, guest: g } = m;
    if (c.st === sc && c.npc === g.person && c.npc.uuid === g.id && all.includes(c) &&
        canListen(c) && !phoneBusy(g.friend) &&
        Math.abs(c.y - a.y) < 1 && Math.abs(c.y - b.y) < 1) {
      const d = Math.hypot(c.x - sc.x, c.z - sc.z);
      if (g.joined && d < .45) {
        // Joining a group only queues the greeting. Count the two people
        // who actually exchanged it, once, even on a long frame. The
        // other listener need not know the guest. Never replay skipped lines.
        if (!g.recorded && so.t < m.until && (g.heard === undefined ? so.t >= g.hello : g.heard && so.t >= g.answer)) {
          const p = g.friend, gap = Math.hypot(c.x - p.x, c.z - p.z);
          const clear = gap <= 2 && sameLevel(c, p) && clearPath(c, p, gap);
          if (g.heard === undefined) g.heard = clear && so.t < g.hello + (so.J.bubble || 1.9);
          else {
            g.recorded = true;
            if (clear) {
              if (g.personal) g.exchanged = true;
              else exchangeNews(c, p, g.kind, g.key);
            }
          }
        }
        return;
      }
      if (!g.joined && so.t < g.end) {
        if (d > .15) return;
        if (clearPath(c, a, Math.hypot(a.x - c.x, a.z - c.z)) &&
            clearPath(c, b, Math.hypot(b.x - c.x, b.z - c.z))) return welcome(m);
      }
    }
    // The guest may now have another task. Release only our reservation.
    if (c.st === sc) { c.st = 0; c.wt = 0; }
    if (g.joined) {
      m.sa.yaw = g.left; m.sb.yaw = g.right;
      m.until = g.end;
      a.wt = b.wt = Math.max(0, g.end - so.t + .25);
    }
    m.c = m.guest = null;
  }
  function finishTalk(m) {
    m.finished = true;
    m.entry.pending = false;
    recent.delete(m.key);
    if (m.topic != null) {
      if (recent.size >= 128) recent.delete(recent.keys().next().value);
      recent.set(m.key, {speaker:m.first.npc.uuid, topic:m.topic, until:so.t + 600});
    }
    m.story?.complete();
    o.shareNews?.(m.na,m.nb);
  }
  function updateMeetings(all) {
    for (let i = meetings.length - 1; i >= 0; i--) {
      const m = meetings[i], { a, b, sa, sb } = m;
      const present = m.visit === visit && a.st === sa && b.st === sb && a.npc === m.na && b.npc === m.nb &&
        m.na.uuid === m.ua && m.nb.uuid === m.ub && canListen(a) && canListen(b) && all.includes(a) && all.includes(b);
      const close = present && m.talking && Math.hypot(a.x-b.x,a.z-b.z) <= 2 && sameLevel(a,b);
      // A guest adds two more lines. The original pair can finish their
      // own reply independently, but skipping its entire window earns nothing.
      const end = m.guest?.end ?? m.until;
      if (close && so.t < end && so.t >= end - (so.J.bubble || 1.9)) m.replied = true;
      if (close && m.replied && !m.finished && so.t >= end) finishTalk(m);
      if (close && m.c) updateGuest(m, all);
      if (present && so.t < m.until) {
        if (close) continue;
        if (!m.talking) {
          if (Math.hypot(b.x - sb.x, b.z - sb.z) > .15) continue;
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d >= .65 && d <= 1.8 && clearPath(a, b, d)) { converse(m); continue; }
        }
      }
      m.closed = true;
      for (const [p, seat] of [[a, sa], [b, sb], [m.c, m.sc]]) {
        if (!p) continue;
        if (p.st !== seat) continue;
        p.st = 0; p.wt = 0;
      }
      meetings.splice(i, 1);
      // The meeting marks block onBreak until the two speakers are free again.
      if (close && m.finished) {
        const past = pairHistory(m,'talk');
        if (m.guest?.exchanged) introduceGuest(m);
        const eating = !m.c && m.story?.action === 'meal' && onBreak(a,15) && onBreak(b,15) &&
          meals.start(a,b,m.story.mealDone);
        if (!eating && !m.c && (m.complete || past)) leaveTogether(m,past,m.close);
      }
      if (m.cards && !m.complete) for (const [card,name] of m.cards) if (--card[name] === 0) delete card[name];
    }
  }
  const bubs = [], V = o.cam?.position.clone();
  function bubble(i) {
    if (bubs[i]) return bubs[i];
    const e = document.createElement('div');
    e.style.cssText = 'position:fixed;left:0;top:0;z-index:25;pointer-events:none;max-width:200px;padding:4px 10px;border-radius:14px;background:#fffffff2;color:#1f2937;font:600 12px system-ui,sans-serif;box-shadow:0 2px 8px #0003;white-space:nowrap;display:none';
    document.body.appendChild(e); return bubs[i] = e;
  }
  // Test the destination as well as the two starting points. The near
  // shoulder may be occupied, over a kerb or just inside the camera.
  function shoulder(a, sd, far) {
    const x = a.x + Math.cos(a.yaw || 0) * sd, z = a.z - Math.sin(a.yaw || 0) * sd;
    const place = { x, z, y:a.y };
    if (!far(place) || o.ok && !o.ok(x,z)) return;
    const y = a.y + .9;
    if (o.coll?.push({x,z,y}, .22, y) || !clearPath(a,place,.75)) return;
    return place;
  }
  // A route can outlive either walker. Keep one clock per pair and bind
  // it to the two people, even if a crowd slot gets a new occupant.
  function startWalk(a, b) {
    paired = true;
    a._cp = b; b._cp = a;
    // Both cached walking targets may still point to the same spot.
    if (!a._arc && !b._arc && !a.xg && !b.xg && !a._crossWalk && !b._crossWalk) a._tv = b._tv = -1;
    a._wt = b._wt = { a, b, na: a.npc, nb: b.npc, ua: a.npc.uuid, ub: b.npc.uuid, visit,
      checked: so.t, next: so.t + 4 + (a.hs0 % 9) };
  }
  // The conversation is over. Both already chose the same stretch of
  // pavement. Leave routes, speed and positions intact, even on a bend.
  const samePath = (a,b) => a.ch && a.ch === b.ch && a.pts && a.pts === a.ch.p &&
    a.pts === b.pts && a.vi === b.vi && a.d === b.d && Math.abs(a.d) === 1 &&
    onStreet(a) && !a.ch.bridge && !a.ch.deck && !a.ch.trail;
  const along = (a,s) => a.x*s.ux + a.z*s.uz;
  function markLeg(a,b) {
    const i = a.vi*2, j = i-2*a.d, p = a.pts;
    const dx = p[i]-p[j], dz = p[i+1]-p[j+1], len = Math.hypot(dx,dz);
    if (!(len >= 5)) return null;
    const s = {ch:a.ch,vi:a.vi,d:a.d,ux:dx/len,uz:dz/len,ax:a.x,az:a.z,bx:b.x,bz:b.z};
    s.fromA = along(a,s); s.fromB = along(b,s); s.end = p[i]*s.ux+p[i+1]*s.uz;
    return s;
  }
  function leaveTogether(m,past,friend=false) {
    const {a,b} = m;
    // A familiar corner makes a shared break less awkward. After a real
    // walk, even different errands can start with a few steps together.
    const familiar = m.k === 'fam' || a.activity === 'social_chat' || past?.familiar || past?.talks >= 2;
    if (!friend && !m.story?.action && !past?.walks && (!familiar || a.activity !== b.activity)) return;
    if (!samePath(a,b) || !canPauseForChat(a) || !canPauseForChat(b) || a._arc || b._arc) return;
    const s = markLeg(a,b);
    if (!s) return;
    if (m.moving && (Math.abs(s.fromA-s.fromB) > 1.2 ||
        Math.abs((a.x-b.x)*s.uz-(a.z-b.z)*s.ux) < .5)) return;
    // Only the verified straight section, stopping short of the junction.
    const front = Math.max(s.fromA,s.fromB), span = Math.min(14,s.end-front);
    if (span < 7.5) return;
    s.end = front + span - 1.5;
    // A server replica's plan is on the feed clock, independent of the
    // player's display. Compare the remaining break in real seconds.
    s.server = !!a.npc.sim?.nsim;
    const source = s.server && feed(), clock = source?.clock?.();
    const scale = s.server ? (source?.hourSeconds?.() ?? SECONDS_PER_HOUR) : hourSeconds();
    s.hour = s.server ? clock?.hour : o.hr?.(); s.day = clock?.day; s.until = 24;
    for (const q of [a,b]) {
      const row = q.npc.plan?.find(r => s.hour >= r[0] && s.hour < r[1]);
      // Only a scheduled outing can be shown as a lunch break. A midday
      // label alone never frees somebody from school, work or a commute.
      const lunch = s.server && row?.[2] === ACTK[ACT.OUT] && q.activity === 'lunch_local' &&
        nsLunch(q.npc.sim.role,s.hour);
      if (!row || (row[2] !== q.activity && !lunch) || q._rush || q._jog || q._hurryLeft > 0 || q.npc.walkTo) return;
      s.until = Math.min(s.until,row[1]);
      if ((s.until-s.hour)*scale < 6 ||
          !clearPath(q,{x:q.x+span*s.ux,z:q.z+span*s.uz,y:q.y},span)) return;
    }
    startWalk(a,b);
    s.first = a.activity; s.second = b.activity;
    a._wt.onWalk = m.story?.walked;
    a._wt.step = s; a._wt.ask = m.first; a._wt.topic = m.topic;
    a._wt.learned = m.learned;
    return true;
  }
  // Only sample the pairs already checked twice a second. A waiting pair,
  // a repositioned crowd slot or one walker catching up earns no walk.
  function walkStep(w,d2) {
    const {a,b,step:s} = w;
    if (w.visit !== visit) return false;
    if (!s?.until && w.walked) return true;
    const clear = d2 <= 2.6**2 && samePath(a,b) && !a.st && !b.st && !a._np && !b._np &&
      !interrupted(a,undefined,w.routine) && !interrupted(b,w.routine ? a : undefined) && !phoneBusy(a) && !phoneBusy(b);
    if (!clear || !s || s.ch !== a.ch || s.d !== a.d || s.vi !== a.vi ||
        (a.x-s.ax)**2+(a.z-s.az)**2 > 2.25 || (b.x-s.bx)**2+(b.z-s.bz)**2 > 2.25) {
      if (s?.until) return false;
      w.step = clear ? markLeg(a,b) : null;
      return true;
    }
    const x = along(a,s), y = along(b,s);
    if (s.until) {
      const clock = s.server && feed()?.clock?.(), h = s.server ? clock?.hour : o.hr?.();
      if (clock?.day !== s.day || !(h >= s.hour && h < s.until) || Math.max(x,y) >= s.end ||
          a.activity !== s.first || b.activity !== s.second || a._g || b._g || a._nq || b._nq ||
          a._rush || b._rush || a.wt > 0 || b.wt > 0) return false;
    }
    s.ax = a.x; s.az = a.z; s.bx = b.x; s.bz = b.z;
    if (!w.walked && Math.min(x-s.fromA,y-s.fromB) >= 5) {
      w.walked = true;
      if (w.routine) {
        noteRoutine(w,'walk');
        return true;
      }
      if (w.entry) w.entry.pending = false;
      w.onWalk?.();
      pairHistory(w,'walk');
    }
    return true;
  }
  // Only a designated follower needs a lookup, every half second. Its
  // leader may escort this one person while both keep their original route.
  const outings = new WeakMap();
  let sample = 0;
  function follow(b,all) {
    const a = o.leader?.(b.cmp);
    if (!a || a === b || !a._escort || a.cmp || a.npc?.uuid !== b.cmp ||
        !a.activity || b.activity !== a.activity || !all.includes(a)) return;
    let w = outings.get(b);
    if (!w || w.seen !== sample-1 || so.t-w.at > 1 || w.visit !== visit || w.a !== a ||
        w.na !== a.npc || w.nb !== b.npc || w.activity !== b.activity) {
      w = routinePair(a,b);
      if (!w) return;
      w.activity = b.activity;
      outings.set(b,w);
    }
    w.seen = sample; w.at = so.t;
    if (w.walked) return;
    const d = Math.hypot(a.x-b.x,a.z-b.z);
    if (!(d <= 2.6) || !sameLevel(a,b) || !clearPath(a,b,d)) { w.step = null; return; }
    walkStep(w,d*d);
  }
  const sameWalk = w => w.a.npc === w.na && w.b.npc === w.nb &&
    w.na.uuid === w.ua && w.nb.uuid === w.ub && w.a._cp === w.b && w.b._cp === w.a;
  // A verified shared stretch can join different errands. Each must
  // keep its own plan. Other walking pairs must still match activities.
  const onPlan = (a,b,w) => w?.step?.until ?
    w.a.activity === w.step.first && w.b.activity === w.step.second : a.activity === b.activity;
  function checkWalk(a, all) {
    const b = a._cp, w = a._wt;
    if (w?.checked === so.t) return;
    // A replacement link may have arrived before its own clock. Retire
    // only the preceding conversation, leaving the new partner intact.
    if (w && b && (w.a === a ? w.b : w.a) !== b) {
      a._wt = undefined;
      return;
    }
    if (b?._cp === a && a.npc && b.npc && onPlan(a,b,w) && !assigned(a, b) && !assigned(b, a) && sameLevel(a, b) && all.includes(b) &&
        w === b._wt && (!w || sameWalk(w))) {
      const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
      if (d < 64 && (!w || walkStep(w,d))) {
        // A street scene can also leave two walkers on the same route.
        if (!w) return startWalk(a, b);
        w.checked = so.t;
        // Allow a short wait at a crossing or behind other pedestrians.
        if (d <= 3.5 ** 2 || a.xg || b.xg || a._crossWalk || b._crossWalk) w.apart = null;
        else if (w.apart == null) w.apart = so.t;
        if (w.apart == null || so.t - w.apart < 6) return;
      }
    }
    endWalk(a);
  }
  function endWalk(a) {
    const b = a._cp, w = a._wt;
    if (w?.step?.until && sameWalk(w)) {
      for (const q of [a,b]) if (!q._arc && !q._np && !q._rd && !q.st && q.ch === w.step.ch) q._tv = -1;
    }
    a._cp = a._wt = undefined;
    if (b?._cp === a) b._cp = b._wt = undefined;
  }
  const phoneBusy = a => a.wsPh || a.gesture === 'phone';
  const canListen = a => !interrupted(a) && !assigned(a) && !phoneBusy(a) && !a._np && !a._cp &&
    !a._g && !a._nq && onStreet(a) && !a.re?.hot && !(a.dgT > 0);
  function together(a, b, all) {
    return a._wt && a._wt === b._wt && sameWalk(a._wt) && onPlan(a,b,a._wt) && sameLevel(a, b) &&
      !a.st && !b.st && !assigned(a, b) && !assigned(b, a) && !interrupted(a, b) && !interrupted(b, a) &&
      Math.hypot(a.x - b.x, a.z - b.z) <= 2.6 && all.includes(a) && all.includes(b);
  }
  // Both must choose the reunion. Use the same joint chance as an ordinary
  // neighbour, tilted toward closer friends. Neither draw depends on the
  // current order or a crowd slot that may have been recycled.
  function willing(a,b,t,threshold) {
    const x = a.agent*64 + (a.replica || 0), y = b.agent*64 + (b.replica || 0);
    return mix(x,mix(y,t))%1000 < threshold && mix(y,mix(x,t))%1000 < threshold;
  }
  function reunions(visible,book,now,room,radius2) {
    const J = so.J, turn = Math.floor(so.t) + Math.floor((now+9*3600000)/86400000);
    for (const [u,a] of visible) {
      const peers = book.peers(u);
      if (!peers || !a || !free(a,so.t) || !canListen(a)) continue;
      for (const v of peers) {
        const b = visible.get(v);
        if (!b || !free(b,so.t) || !canListen(b)) continue;
        const d2 = (a.x-b.x)**2 + (a.z-b.z)**2;
        if (d2 > radius2 || d2 < .7**2) continue;
        const key = u+'|'+v;
        if (so.cd.get(key) > so.t) continue;
        const p = place(a,b), bond = book.recognize(u,v,now,p);
        if (!bond) continue;
        const k = tie(a.npc.sim,b.npc.sim), close = bond === 'friend' || bond === 'old';
        if (k && (k !== 'nb' || !close)) continue;
        // Do not let the ordinary neighbour pass retry a declined invitation.
        const d = Math.sqrt(d2);
        so.cd.set(key,so.t + 2);
        if (d-1.1 > 4*(b.spd ?? 1.2) || !onBreak(a,6) || !onBreak(b,6) || !clearForChat(a,b,o.coll)) continue;
        const available = a.activity === 'social_chat' || b.activity === 'social_chat';
        const chance = (J.p.nb ?? .5) * (available || close ? 1.5 : 1);
        if (!willing(a.npc.sim,b.npc.sim,turn,Math.sqrt(chance)*1000)) {
          so.cd.set(key,so.t + (J.cool || 150));
          continue;
        }
        // Close friends already walking side by side can keep moving.
        // After a week apart, stop for a proper exchange first.
        if (bond === 'friend' && d <= 1.8 && samePath(a,b) && clearPath(a,b,d) &&
            leaveTogether({a,b,moving:true,learned:!k,topic:book.recall(u,v,now,p)?.topic},null,true)) {
          a._mt = b._mt = so.t;
          so.cd.set(key,so.t + (J.cool || 150));
        } else {
          const seconds = .3 + 3*(J.gap || 1.9) + (J.bubble || 1.9) + Math.max(0,d-1.1)/(b.spd || 1.2);
          if (!onBreak(a,seconds) || !onBreak(b,seconds) || !meet(a,b,'nb',d,key,!k,close)) continue;
        }
        if (--room <= 0) return 0;
        break;
      }
    }
    return room;
  }
  function tick(all, dt) {
    const before = so.all;
    so.t += dt; so.all = all;
    // A fast server reconnect can happen between two half-second social checks.
    const community = nsOn ? feed()?.communityId?.() ?? null : null;
    const changed = (instance !== community || meetings.length || meals.active || paired || so.acc + dt >= .5)
      && changeWorld(before,all,community);
    if (!changed) mindPoll(dt);
    const J = so.J; if (!J) return;
    if (meals.active) meals.tick(all,dt,canListen);
    if (meetings.length) updateMeetings(all);
    // 말풍선: J.bubble 초 동안만 머리 위에 띄운다
    if (so.say.length) so.say = so.say.filter(q => {
      const active = so.t < q.t0 + (J.bubble || 1.9);
      if (!q.walkWith) return active && !q.meeting.closed && (!q.to || q.meeting.c);
      if (q.a._wt !== q.walk || phoneBusy(q.a) || phoneBusy(q.walkWith) || !together(q.a,q.walkWith,all)) return false;
      if (q.reply && active && so.t >= q.t0) q.heard = true;
      if (!active && q.heard && q.walk.visit === visit) o.shareNews?.(q.walkWith.npc,q.a.npc);
      return active;
    });
    let bi = 0;
    for (const q of so.say) {
      if (so.t < q.t0 || !V) continue;
      const a = q.a; V.set(a.x, (a.y || 0) + (a.hM || 1.6) + 0.55, a.z);
      if (V.distanceTo(o.cam.position) > 40) continue;
      V.project(o.cam); if (Math.abs(V.z) > 1 || Math.abs(V.x) > 0.95 || Math.abs(V.y) > 0.95) continue;
      const e = bubble(bi++); e.textContent = q.s; e.style.display = '';
      e.style.transform = `translate(${((V.x + 1) / 2 * innerWidth) | 0}px,${((1 - V.y) / 2 * innerHeight) | 0}px) translate(-50%,-100%)`;
    }
    for (let i = bi; i < bubs.length; i++) bubs[i].style.display = 'none';
    if (changed || (so.acc += dt) < 0.5) return; so.acc = 0;
    paired = false;
    // Only the local half-second scan can see contacts. Ambiguous slots
    // are skipped instead of greeting the wrong copy of a citizen.
    const now = !nsOn && channel === null && (local || saved) ? localTime() : null;
    const book = now !== null && localBook(now);
    const visible = book?.hasContacts && book.activeAt(now) ? new Map() : null;
    const L = [];
    sample++;
    for (const a of all) {
      if (a.cmp && !a.isCrowd) follow(a,all);
      if (a._cp || a._wt) checkWalk(a, all);
      if (a.isCrowd && a.npc?.sim && !a.ab) {
        L.push(a); a.npc.ties = [];
        if (visible) visible.set(a.npc.uuid,visible.has(a.npc.uuid) ? null : a);
      }
    }
    // 함께 걷기: 새로 나타난 시민이 가족(또는 같은 팀, 같은 반)과 같이 나왔으면, 플레이어 눈에 띄지 않는 거리(J.hideR m 밖)에서
    // 한 사람을 다른 사람 옆으로 옮겨 같은 길을 나란히 걷게 한다. 나란히 걷는 짝은 가끔 짧게 이야기한다.
    // 거리만 보면 카메라 35 m 앞, 눈에 보이는 사람도 가족 옆으로 순간이동했다: 시야 확인(o.unseen, npc.js ridersUnseen)도 함께 본다
    const cp = o.cam?.position, far = a => (!cp || (a.x - cp.x) ** 2 + (a.z - cp.z) ** 2 > (J.hideR || 35) ** 2) &&
      (!o.unseen || o.unseen(a.x, a.z, Number.isFinite(a.y) ? a.y : undefined));
    for (const a of L) {
      if (a._sj) continue; a._sj = 1;
      if (a.marketWalk || a._g || a._nq || !free(a, so.t) || !far(a)) continue;
      for (const b of L) {
        if (b === a || b.marketWalk || b._g || b._nq || a.activity !== b.activity || !free(b, so.t)) continue;
        const k = tie(a.npc.sim, b.npc.sim); if (!k || k === 'nb' || (mix(a.hs0 | 0, b.hs0 | 0) % 100) / 100 >= (J.walk?.[k] ?? 0)) continue;
        const sd = (b.hs0 & 1 ? 1 : -1) * 0.75;
        if (!far(b) || !sameLevel(a,b)) continue;
        const place = shoulder(a,sd,far) || shoulder(a,-sd,far);
        if (!place) continue;
        // Research replays can supply a pace for just one of the pair.
        a.spd ??= b.spd;
        b.spd ??= a.spd;
        Object.assign(b, { pts: a.pts, ch: a.ch, pCh: a.pCh, vi: a.vi, d: a.d, ln: a.ln, sw: a.sw, zone: a.zone, x: place.x, z: place.z, y: null, _tv: -1, wt: 0 });
        startWalk(a, b);
        // Start the measurement after placement. It earns no shared distance.
        walkStep(a._wt,sd*sd);
        so.n[k]++;
        a._wt.entry = recordEncounter(a, b, k + '_walk', true);
        break;
      }
    }
    for (const a of L) {
      const w = a._wt; if (w?.a !== a || !w.b.npc?.sim) continue;
      paired = true;
      const b = w.b;
      // Let the reader lower the phone on a natural step before talking.
      // An ongoing call or a crossing can postpone the turn.
      w.focus = w.until > so.t;
      if (w.next > so.t + 2 || cp && (a.x - cp.x) ** 2 + (a.z - cp.z) ** 2 > 1600 || !together(a, b, all)) continue;
      if (a.y != null && b.y != null && !clearPath(a, b, Math.hypot(a.x - b.x, a.z - b.z))) continue;
      w.focus = true;
      if (w.next >= so.t || phoneBusy(a) || phoneBusy(b) || a.wsB > 0 || b.wsB > 0) continue;
      // The pair keeps one topic list, even when the crowd order changes.
      // Draw without replacement and let the last listener speak first.
      const ask = w.ask === a ? b : a, reply = ask === a ? b : a;
      const lines = J.lines[tie(a.npc.sim, b.npc.sim) || 'nb'];
      if (w.lines !== lines || !w.topics.length) {
        w.lines = lines;
        w.topics = w.learned ? [0,1] : lines.c.map((_, i) => i);
      }
      const n = w.topics.length;
      let i = mix(ask.hs0 | 0, Math.floor(so.t)) % n;
      if (w.topics[i] === w.topic) i = (i + 1) % n;
      const topic = w.topic = w.topics[i];
      w.topics[i] = w.topics[n - 1]; w.topics.pop();
      w.ask = ask;
      w.next = so.t + (J.walkTalk || 20) + (ask.hs0 % 7);
      w.until = so.t + (J.gap || 1.9) + (J.bubble || 1.9);
      so.say.push({ a: ask, walkWith: reply, walk:w, s: lines.c[topic].replace('{g}', ask.npc.districtShort || '동네'), t0: so.t },
        { a: reply, walkWith: ask, walk:w, reply:true, s: lines.d[topic], t0: so.t + (J.gap || 1.9) });
    }
    // 셋이 되는 대화: 이야기 중인 두 사람 곁(6 m 안)을 지나던 아는 사람이 다가와 삼각형으로 선다 (F-formation, Kendon 1990).
    // 두 사람도 셋의 가운데를 보도록 돌아선다. 끼어드는 확률은 관계별 만남 확률의 절반 (추정)
    for (const m of meetings) {
      if (!m.talking || m.c || m.joinT > so.t || so.t > m.until - 2.5) continue;
      m.joinT = so.t + 2;
      const { a, b } = m, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d;
      for (const c of L) {
        if (c === a || c === b || !free(c, so.t) || (c.x - mx) ** 2 + (c.z - mz) ** 2 > 36) continue;
        if (c.npc.uuid === a.npc.uuid || c.npc.uuid === b.npc.uuid) continue;
        const first = tie(c.npc.sim, a.npc.sim), k = first || tie(c.npc.sim, b.npc.sim);
        if (!k || !J.lines[k]?.join?.length || !canListen(c) ||
            (mix(c.hs0 | 0, Math.floor(so.t / 2)) % 1000) / 1000 >= (J.p[k] ?? .5) * .5) continue;
        const friend = first ? a : b, key = pairKey(c.npc.uuid, friend.npc.uuid);
        if (so.cd.get(key) > so.t || phoneBusy(friend)) continue;
        const sd = (c.x - mx) * nx + (c.z - mz) * nz < 0 ? -1 : 1, r = Math.sqrt(Math.max(.5, 1.21 - d * d / 4));
        const x = mx + nx * sd * r, z = mz + nz * sd * r, y = (a.y + b.y) / 2;
        const dist = Math.hypot(x - c.x, z - c.z);
        if (dist - .15 > (c.spd ?? 1.2) * (m.until - so.t) || o.ok && !o.ok(x, z) ||
            !clearPath(c, { x, z, y }, Math.max(.4, dist))) continue;
        const personal = m.personal && onBreak(c);
        c.st = m.sc = { x, z, yaw: Math.atan2(mx - x, mz - z), s: 1, peer: friend };
        c.wt = m.until - so.t + .25;
        m.c = c; m.joinT = Infinity;
        m.guest = { person: c.npc, id: c.npc.uuid, friend, key, kind: k, personal,
          end: m.until, left: m.sa.yaw, right: m.sb.yaw };
        break;
      }
    }
    so.live = meetings.length * 2;
    let room = (J.maxMeet || 4) - (so.live >> 1);
    const R2 = Math.min(J.meetR || 11, 4.5) ** 2;
    if (visible && room > 0) room = reunions(visible,book,now,room,R2);
    const candidate = tieCandidates(L);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      if (candidate) {
        j = candidate(i);
        if (j === L.length) break;
      }
      const a = L[i], b = L[j], k = tie(a.npc.sim, b.npc.sim); if (!k) continue;
      a.npc.ties.push([b.npc.displayName, k]); b.npc.ties.push([a.npc.displayName, k]);
      if (room <= 0 || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > R2 || !free(a, so.t) || !free(b, so.t)) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < .7 || d - 1.1 > 4 * (b.spd ?? 1.2)) continue;
      const u = a.npc.uuid, v = b.npc.uuid;
      if (!u || !v || u === v || !canListen(a) || !canListen(b)) continue;
      const key = pairKey(u, v);
      if (so.cd.get(key) > so.t) continue;
      if (so.cd.size > 4000) for (const [k2, t2] of so.cd) if (t2 < so.t) so.cd.delete(k2);

      // 약속을 잡은 외출은 아는 사람에게 말을 걸기 쉽고 이동 중에는 덜 멈춘다.
      const available = a.activity === 'social_chat' || b.activity === 'social_chat';
      const busy = a.activity === 'commute_transit' || b.activity === 'commute_transit';
      const chance = (J.p[k] ?? .5) * (busy ? .4 : available ? 1.5 : 1);
      if ((mix(a.hs0 | 0, Math.floor(so.t)) % 1000) / 1000 >= chance) so.cd.set(key, so.t + (J.cool || 150));
      else if (meet(a, b, k, d, key)) room--;
      else so.cd.set(key, so.t + 2);
    }
  }
  // 시민 상황판(public/npc/npc-board.js): 메뉴의 '시민 상황판' 타일이 숨은 #sim-btn을 누른다
  let board = null;
  const btn = typeof document === 'undefined' ? {} : document.getElementById('sim-btn') || document.body.appendChild(Object.assign(document.createElement('button'), { id: 'sim-btn', hidden: true, type: 'button' }));
  let openBoard = false;
  btn.onclick = () => {
    if (!api.P) { openBoard = true; return; }
    return import('./npc-board.js').then(m => (board ||= m.create(api)).toggle());
  };
  // 콘솔 연구용: __seoulsim.so.log (만남 기록), __seoulsim.so.n (관계별 횟수)
  // ===== 마음 층 서버 (선택, research/seoulsim/society/mind-service.mjs) =====
  // ?minds=<http 주소> 또는 localStorage 'minds'일 때만 켠다. 10초마다 화면의 모형 시민(id, 이름, 나이, 직업, 활동, 장소)을 보내면
  // 서버가 기억과 성찰을 가진 마음으로 올리고(LLM 또는 규칙) 생각을 돌려준다. 상황판은 그 생각을 먼저 보여 준다.
  const mindsUrl = (() => { try { return new URLSearchParams(location.search).get('minds') || localStorage.getItem('minds') || ''; } catch { return ''; } })().replace(/\/+$/, '');
  const minds = new Map(); let mindT = 0, mindBusy = false;
  const ACTM = { home_rest: 'home', work_focus: 'work', commute_transit: 'transit' };
  function mindPoll(dt) {
    if (!mindsUrl || mindBusy || (mindT += dt) < 10) return; mindT = 0;
    const ppl = (so.all || []).filter(a => a.npc?.sim).slice(0, 120); if (!ppl.length) return;
    const ids = ppl.map(a => a.npc.uuid), profiles = Object.fromEntries(ppl.map(a => [a.npc.uuid, { name: a.npc.displayName, age: a.npc.age, job: a.npc.occupation, activity: a.npc.age < 20 && a.activity === 'work_focus' ? 'school' : ACTM[a.activity] || 'out', place: a.npc.sim.home }]));
    mindBusy = true;
    const requested = visit;
    const c = feed()?.clock?.(); // [NSIM] 서버 피드가 있으면 세계 시계의 게임 시간(서버 다리와 같은 시각)
    fetch(mindsUrl + '/tick', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: c ? c.day * 24 + c.hour : (o.hr?.() ?? 12) + day * 24, ids, profiles }) })
      .then(r => r.json()).then(j => { if (visit !== requested) return; for (const [k, v] of Object.entries(j)) minds.set(k, v); if (minds.size > 2000) minds.delete(minds.keys().next().value); }, () => {}).finally(() => { mindBusy = false; });
  }
  // [NSIM] 공유 서버가 이미 보낸 복제 0의 생각은 별도 요청 없이 쓴다. 직접 조회는 ?minds 설정 때만 허용한다.
  // 서버가 마음 서버와 이어져 있으면 답(ans.mind)의 생각, 기억 수, 바뀐 일정을 쓰고, 아니면 마음 서버에 같은 id와 서버 사실로 직접 묻는다.
  // 생각은 persona 끝에 붙고 상황판(minds)에도 들어간다. 답이 없으면 사람은 그대로다
  const NS_MIND = { home: 'home', work: 'work', school: 'school', transit: 'transit' };
  function nsMind(q, ans, act, F, current) {
    const n = q.npc, c = F.clock?.(), t = c ? c.day * 24 + c.hour : (o.hr?.() ?? 12) + day * 24;
    const got = ans?.mind ? Promise.resolve(ans.mind) : fetch(mindsUrl + '/tick', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: globalThis.AbortSignal?.timeout?.(3000),
      body: JSON.stringify({ t, ids: [n.uuid], profiles: { [n.uuid]: { name: n.displayName, age: n.age, job: n.occupation, activity: NS_MIND[act] || 'out', place: n.sim.home, nsim: n.sim.agent } } }) })
      .then(r => r.json()).then(j => j[n.uuid] || null);
    return got.then(m => { if (typeof m?.thought !== 'string' || !m.thought || m.thought.length > 160 || !current()) return; n.sim.mind = m; n.persona += ` 지금 속으로 '${m.thought}' 하고 생각합니다.`; minds.set(n.uuid, m); if (minds.size > 2000) minds.delete(minds.keys().next().value); }, () => {}).then(() => current() ? q : null);
  }
  // Only a direct question looks this up. Keep the words and even the
  // topic here. The existing feed takes a numeric ID, never a text message.
  async function neighborFacts(n,subject) {
    if (!n?.sim || !so.all?.some(a => a.npc === n)) return;
    if (!nsOn) {
      if (n.sim.nsim || channel !== null || subject !== 'company' || !(local || saved) ||
          globalThis.__game?.online?.inSession || onlineHour() != null) return;
      const now = localTime();
      if (localBook(now)?.hasFriend(n.uuid,now)) return {companion:true};
      return;
    }
    const F = feed(), requested = visit, community = F?.communityId?.(), id = n.sim.agent;
    if (!community || instance !== community || origins.get(n) !== community || !F.ask || !n.sim.nsim || n.sim.replica !== 0 ||
        !Number.isSafeInteger(id) || id < 0 || n.uuid !== 'nsim:'+id+':0') return;
    try {
      const a = await F.ask(id,1200);
      if (visit === requested && feed() === F && F.communityId() === community && a?.id === id &&
          a.mind?.id === n.uuid && so.all?.some(actor => actor.npc === n)) return a.mind;
    } catch { /* A disconnected resident still has the usual local reply. */ }
  }
  // Only the locally possessed copy gets this storage key. The visible
  // actor and every request to the server keep the numeric replica ID.
  function visitingId(n) {
    if (!origins?.has(n)) return;
    const source = origins.get(n);
    if (source !== (feed()?.communityId?.() ?? null)) return;
    return source ? (n.streetId || n.uuid) + '@' + source : n.uuid;
  }
  // A saved life can be far from its old street. Only the live world
  // that issued this slot may identify the resident behind it.
  async function resumeVisitor(uuid,pool,name,card) {
    const match = /^nsim:(0|[1-9]\d{0,9}):(0|[1-9]\d{0,3})@([a-f0-9]{32})$/.exec(uuid);
    if (!match || +match[1] > 0xffffffff) return null;
    const id = +match[1], replica = +match[2], F = feed(), requested = visit;
    const current = () => F && F === feed() && F.communityId?.() === match[3] && (!requested || requested === visit);
    if (!current() || card && replica) return null;
    let g = F.agent?.(id);
    const valid = () => g?.id === id && Number.isInteger(g.archetype) && g.archetype >= 0 && g.archetype <= 255 &&
      Object.hasOwn(NS_ACT,g.activity) && Number.isFinite(g.x) && Number.isFinite(g.z) &&
      (g.hx === undefined || [g.hx,g.hz,g.wx,g.wz].every(Number.isFinite) && Number.isInteger(g.age) && g.age >= 0);
    const model = ans => nsPerson(g,replica,F.clock?.()?.hour ?? nsH,lastPool || pool,ans).npc;
    if (g && !valid()) return null;
    let n = g && model();
    // A primary representative met through nsTalk may have a server
    // persona. Older slots only have the displayed name as a cross-check.
    const needCard = () => card === true || (!replica && card == null && name && n?.displayName !== name);
    if (!n || needCard()) {
      if (!F.ask) return null;
      let a;
      try { a = await F.ask(id,1200); } catch { return null; }
      if (!current() || a?.id !== id || !a.archetype || !a.now || !a.home?.length || !a.work?.length || !a.age_band) return null;
      g = { id, archetype:a.archetype.id, activity:a.now.act, x:a.now.x, z:a.now.z,
        hx:a.home[0], hz:a.home[1], wx:a.work[0], wz:a.work[1], age:a.age_band.band };
      if (!valid()) return null;
      if (!n) n = model();
      if (needCard()) {
        if (!a.ko_persona?.name || a.ko_persona.name !== name) return null;
        n = model(a);
      }
    }
    // Recreate the street identity without changing any visible actor.
    if (!current() || visitingId(n) !== uuid || name && name !== n.displayName) return null;
    n.streetId = n.uuid;
    n.uuid = uuid;
    return n;
  }
  const api = { retainWalker, guided, greet, neighborFacts, visitingId, resumeVisitor, get census() { return censusStats; }, get censusOn() { return censusOn; },
    dispose() {
      meals.clear();
      flushStreet(); globalThis.removeEventListener?.('pagehide',flushStreet);
      preview?.clear(); local?.clear(); history?.clear(); recent.clear(); visit++;
      stopWorker(); capacity?.cancel(); wReg = PSn = null; censusRows = {};
    },
    gen: 0, minds, prep, warm, who, person, tick, region, get P() { return P ||= seoul(); }, get cap() { return (P || seoul())?.cap; }, get seoul() { return seoul(); }, so, dongOf, planOf, chunkLL, stateAt: (i, h, we) => stateAt(P ||= seoul(), i, day, we, h, seg, [0, 0, 0, 0]), get day() { return day; }, get pool() { return lastPool; }, set pin(v) { pin = v; }, get pin() { return pin; }, o, estimated: true,
    get nsim() { return nsList ? { on: true, hour: nsH, weekend: nsWe, chunks: nsList.size, pop: !!P } : null; }, // [NSIM] 콘솔용
    // [NSIM] 클릭, 대화용: 서버 시민 id의 k번째 대표 사람(피드의 최신 구간에서, 부를 때만 계산). 피드가 없거나 모르는 id면 null
    nsAgent(id, k = 0) { const g = feed()?.agent?.(id); return g ? nsPerson(g, k, feed().clock?.().hour ?? nsH, lastPool) : null; },
    // [NSIM] 대화용: 서버에 그 시민을 물어(feed.ask, 부를 때만 한 번) 시군구 이름, 오늘 일정, 날의 상황으로 더 자세한 사람을 만든다.
    // 답이 없으면(정적 타일, 끊김, 시간 초과) nsAgent와 같은 사람. 피드가 없으면 null. 반환은 Promise.
    nsTalk(id, k = 0) {
      const F = feed(); if (!F) return Promise.resolve(null);
      const requested = visit, community = F.communityId?.();
      const current = () => (!requested || requested === visit) && F === feed() && community === F.communityId?.();
      return Promise.resolve(F.ask ? F.ask(id) : null).catch(() => null).then(a => {
        if (!current() || (a?.id != null && a.id !== id)) return null;
        const g = F.agent?.(id) || (a && { id: a.id, archetype: a.archetype.id, activity: a.now.act, x: a.now.x, z: a.now.z, hx: a.home[0], hz: a.home[1], wx: a.work[0], wz: a.work[1], age: a.age_band.band });
        const q = g ? nsPerson(g, k, F.clock?.().hour ?? nsH, lastPool, a || null) : null;
        if (!q || k || (a?.mind?.id && a.mind.id !== q.npc.uuid)) return q;
        return mindsUrl || (community && a?.mind?.id === q.npc.uuid) ? nsMind(q, a, a?.now?.act ?? g.activity, F, current) : q;
      });
    } };
  if (typeof window !== 'undefined') window.__seoulsim = api;
  return api;
}
