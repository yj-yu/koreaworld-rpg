// 걸음걸이 개성: 사람마다 팔 흔들기, 몸 흔들림, 손 위치가 다르다. 세 단계(근접 아바타, 군중 셰이더, 원거리 군중)가
// 같은 스타일 번호(0~15)를 쓴다. 군중은 새 속성 없이 aAnim.y 소수부 아래 4비트에 번호를 담는다(styPose).
// 근거와 크기:
//   걸으며 휴대폰: 서울 횡단보도 8곳 14,021명 관찰에서 건너는 중 16.4%, 기다리는 중 20.5%
//     (삼성화재 교통안전문화연구소 2026.11). 서울연구원 인포그래픽(2021): 걸으며 쓰는 시민 69%, 30대 이하 80% 넘음,
//     10~30대는 메신저와 SNS, 40대 이상은 통화가 가장 많다. 나이별 비율과 통화 몫은 이 방향만 따른 게임 추정.
//   성격과 걸음(Satchell 외 2017, J Nonverbal Behav, 29명 탐색 연구): 외향성과 친화성이 높을수록 골반 움직임이 크고,
//     성실성이 높을수록 상체 흔들림이 작고 빠르며, 분노와 공격성은 상체와 골반의 비틀림이 크다. 크기는 추정.
//   슬프거나 우울한 걸음(Michalak 외 2009): 팔 흔들기가 작고, 상체가 처지고, 옆 흔들림이 크다.
//   나이가 들면 팔 흔들기가 줄고 보폭이 짧아진다. 무거운 가방을 든 팔은 덜 흔든다.
//   뒷짐(어르신 산책), 추운 날 주머니에 손, 공원 파워워킹 비율은 관찰 통계가 없어 게임 추정이다.

// 스타일 표: [이름, 왼팔 흔들기, 오른팔 흔들기, 달리기 팔(팔꿈치 굽힘) 섞기, 자세 팔 무게(왼, 오른), 옆 흔들림(rad), 보폭 배, 걷는 속도 배, 자세, 고개 숙임(rad)]
// 흔들기 1 = 원래 Walk 클립, 0 = Idle 처럼 늘어뜨림. 보폭 배는 다리 동작 폭이고, 같은 속도면 발걸음이 그만큼 잦아진다(발 미끄러짐 없음).
// 휴대폰을 보며 걸으면 느려지고 보폭이 준다(Schabrun 외 2014, Lamberg와 Muratori 2012: 방향만, 크기는 추정).
// 자세: call 귀에 대고 통화(뼈 텍스처 20행), screen 가슴 앞에서 화면, pocket 바지 앞주머니, behind 뒷짐 (셋은 불러올 때 IK로 만든다)
import { ageK } from './region-ages.js';
export const STYLES = [
  ['plain', 1, 1, 0, [0, 0], 0, 1, 1, '', 0],
  ['reserved', .62, .62, 0, [0, 0], .006, .96, 1, '', .04],
  ['lively', 1.32, 1.32, .08, [0, 0], .02, 1.04, 1, '', -.03],
  ['brisk', 1.12, 1.12, .3, [0, 0], .004, 1.06, 1, '', 0],
  ['power', 1.05, 1.05, .55, [0, 0], .012, 1.08, 1, '', -.02],
  ['pocket', .1, .1, 0, [.92, .92], .012, .97, 1, 'pocket', .03],
  ['shuffle', .42, .42, 0, [0, 0], .032, .86, 1, '', .08],
  ['swagger', 1.18, 1.18, .05, [0, 0], .045, 1.04, 1, '', -.05],
  ['kid', 1.38, 1.38, .18, [0, 0], .02, 1, 1, '', 0],
  ['call', 0, .72, 0, [1, 0], .01, .95, .94, 'call', .06],
  ['screen', 0, .5, 0, [.95, 0], .008, .9, .86, 'screen', .38],
  ['stroll', .8, .8, 0, [0, 0], .022, .95, 1, '', 0],
  ['low', .38, .38, 0, [0, 0], .026, .92, 1, '', .2],
  ['heavy', .7, .7, 0, [0, 0], .03, .97, 1, '', .04],
  ['tired', .55, .55, 0, [0, 0], .018, .93, 1, '', .1],
  ['behind', .08, .08, 0, [.92, .92], .014, .9, 1, 'behind', -.04],
];
export const strideOf = s => STYLES[s & 15]?.[6] || 1;
export const paceOf = s => STYLES[s & 15]?.[7] || 1;
export const STY = Object.fromEntries(STYLES.map((s, i) => [s[0], i]));

// aAnim.y 소수부(.38 * q)에 스타일 번호를 함께 담는다. 자세 q는 64단계로 두고 0.5 경계를 지킨다.
// 셰이더: u = f / .38 * 64, 자세 = u / 64, 번호 = int(fract(u) * 16).
// 스타일을 바꿀 때는 직전 스타일 p와 섞는 무게 w(1에서 0으로, 8단계)를 같은 소수부 아래 자리에 담는다: u = Q + (s + (p + (w8 + .5) / 8) / 16) / 16
// float32 정밀도: y가 2 근처여도 w 단계의 1/6보다 작은 오차 (tests/walk-style.mjs)
export function styPose(q, s = 0, p = s, w = 0) {
  q = Math.min(.999, Math.max(0, +q || 0));
  const Q = q < .5 ? Math.min(31, Math.floor(q * 64)) : Math.min(63, Math.max(32, Math.round(q * 64)));
  const w8 = w > 0 && p !== s ? Math.min(7, Math.max(1, Math.round(w * 7))) : 0;
  return (Q + ((s & 15) + ((w8 ? p & 15 : s & 15) + (w8 + .5) / 8) / 16) / 16) / 64;
}
export function styOf(y) {
  const f = y - Math.floor(y + .5);
  if (!(f > 0)) return 0;
  const u = f / .38 * 64;
  return Math.floor((u - Math.floor(u)) * 16) & 15;
}
// 섞는 중인 직전 스타일과 무게 [p, w]
export function styBlend(y) {
  const f = y - Math.floor(y + .5);
  if (!(f > 0)) return [0, 0];
  const u = f / .38 * 64, a = (u - Math.floor(u)) * 16, b = (a - Math.floor(a)) * 16;
  return [Math.floor(b) & 15, Math.floor((b - Math.floor(b)) * 8) / 7];
}

// 결정적 난수: 같은 사람은 같은 선택을 한다 (0~1)
const hr = (seed, k) => {
  let h = Math.imul((seed >>> 0) ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// 걸으며 휴대폰을 보는 사람의 몫(어느 순간 기준, 게임 추정). 관찰값 16~20%에 평균이 맞게 나이로 기울인다.
export function phoneShare(age) {
  return age < 10 ? .02 : age < 20 ? .27 : age < 30 ? .29 : age < 40 ? .22 : age < 50 ? .16 : age < 60 ? .12 : age < 70 ? .08 : .04;
}
// 휴대폰을 쓰는 사람 가운데 통화 몫 (40대 이상은 통화가 1위)
export const callShare = age => age < 30 ? .14 : age < 40 ? .28 : age < 50 ? .45 : .6;

const LEISURE = new Set(['park_leisure', 'dog_walk', 'night_fountain', 'social_chat', 'errand_shop']);

// p: { seed, age, male, b5:[O,C,E,A,N] (z), mood 0~3 (0 가장 나쁨), activity, carry, cane, rush }
// c: { tempC, hour, rain, t (게임 초), umbrella, wait (건널목 신호 기다림) }
// 유모차 미는 사람 (추정): 28~42세 중 일과 출퇴근, 운동, 반려견 산책이 아닌 사람의 4%, 낮 9~19시, 비 안 올 때.
// 서울 0~2세 아이는 약 11만 명(주민등록, 2025)이고 28~42세는 약 220만 명이라 열에 한 명꼴로 어린 아이 부모. 그중 지금 밖에서 유모차를 미는 몫은 게임 추정
//   서울 밖은 시도의 0~14세 인구 비율을 서울 값으로 나눈 비(region-ages.js ageK, 행안부 주민등록 2026-11)를 곱한다: 세종 약 2배, 경북 1.06배
//   (0~2세 대신 0~14세 비를 쓴 어림, 추정)
export const STROLLER = 40;
// 낮에 집에서 부모가 보는 아이 몫(2025 인구주택총조사 표본 표 16 시도별 아동보육, 12세 이하 주간 돌봄 중 '부모' 비중, 복수응답 %):
//   어린이집, 유치원에 더 많이 맡기는 시도(제주 41.7, 강원 42.9)는 낮 유모차가 서울(52.6)보다 적다. 12세 이하 전체 비를 0~2세에 쓴 어림(추정)
export const HOME_CARE = { 서울: 52.6, 부산: 49.8, 대구: 50.3, 인천: 54.2, 광주: 46.9, 대전: 48.1, 울산: 50.1, 세종: 49.4, 경기: 53.6, 강원: 42.9, 충북: 47.2, 충남: 47.8, 전북: 43.4, 전남: 44.4, 경북: 47.3, 경남: 45.8, 제주: 41.7 };
export const careK = sido => (HOME_CARE[sido] ? HOME_CARE[sido] / HOME_CARE.서울 : 1);
export const pushesStroller = (seed, age, hour, rain, activity, sido) => !rain && hour >= 9 && hour < 19 && age >= 28 && age <= 42 && ((Math.imul(seed ^ 0x2c1b3c6d, 0x297a2d39) >>> 0) % 1000) < STROLLER * ageK(sido)[0] * careK(sido) && !/commute|work|exercise|hike|dog_walk|run/.test(activity || '');
// 장바구니 끌개 (추정): 60세 이상이 장보러 나왔을 때 여자 30%, 남자 8%, 시장 골목이면 1.5배. 낮 8~19시, 비 안 올 때
export const pullsTrolley = (seed, age, female, hour, rain, activity, market) => !rain && hour >= 8 && hour < 19 && age >= 60 && (market || activity === 'errand_shop') && ((seed >>> 17) % 100) < (female ? 30 : 8) * (market ? 1.5 : 1);
// 앉아서 휴대폰 보는 시간 몫 (추정): 젊을수록 길다. 사람마다 150초 주기에서 그만큼 화면을 보고 나머지는 쉬며 둘러본다
export const seatPhoneShare = age => age < 13 ? .2 : age < 30 ? .65 : age < 45 ? .55 : age < 60 ? .4 : age < 70 ? .25 : .12;
export const seatPhoneOn = (seed, age, t) => ((t + (seed & 255) * .59) % 150) < 150 * seatPhoneShare(age);
// 장 본 봉지 (추정): 전통시장 근처를 걷는 사람의 55%, 그 밖에서 장보러 나온 사람의 30%가 빈손에 봉지를 든다. 낮 8~21시, 비 안 올 때.
// 전통시장 가게는 비닐봉지를 주고(1 검정, 2 흰색), 대형마트와 슈퍼는 2019년부터 일회용 비닐봉지를 못 줘서 장바구니(3)를 든다
export const shopBag = (seed, activity, market, hour, rain) => rain || hour < 8 || hour >= 21 || !(market || activity === 'errand_shop') || ((seed >>> 19) % 100) >= (market ? 55 : 30) ? 0 : market ? ((seed >>> 5) % 10 < 7 ? 1 : 2) : 3;
// 테이크아웃 커피 컵 (추정): 성인 한 해 커피 약 400잔(한국 2023 근사)에 들고 다니는 문화. 20~64세, 비 오면 없음.
// 점심 뒤(12시 반~14시 반) 일터로 돌아가거나 쉬는 사람 30%, 아침 출근길(8~10시) 15%, 카페 들른 사람 45%, 그 밖 낮 4%. 사람마다 고정 해시.
// 아이스(4)와 따뜻한 컵(5): 추운 철(체감 8도 아래)에도 아이스가 40%, 그 밖 75% (이른바 얼죽아, 추정). shopBag과 같은 손(왼쪽)과 소품을 쓴다
export const takeoutCup = (seed, activity, hour, rain, age, cold) => {
  if (rain || !(age >= 20 && age < 65) || hour < 7.5 || hour >= 21) return 0;
  const p = activity === 'cafe_break' ? 45 : hour >= 12.5 && hour < 14.5 && /work_focus|lunch_local|commute_transit/.test(activity) ? 30 : hour < 10 && /work_focus|commute_transit/.test(activity) ? 15 : 4;
  const h = Math.imul(seed ^ 0x6a09e667, 0x85ebca6b) >>> 0;
  return h % 100 >= p ? 0 : ((h >>> 8) % 100 < (cold ? 40 : 75) ? 4 : 5);
};
// 흡연 (현재 흡연율: 아래 SMOKE_AGE 나이, 성별 x SMOKE_SIDO 시도 비). 19세 이상, 사람마다 고정
// 연인 손잡기 (추정): 19~39살 남녀 둘이 일, 출퇴근이 아닌 길을 같이 걸으면 그중 45%를 연인으로 보고(쌍마다 해시), 연인은 80초 주기의 65% 동안 손을 잡는다
export const coupleHold = (sa, sb, ageA, ageB, maleA, maleB, activity, t) => {
  if (maleA === maleB || !(ageA >= 19 && ageA <= 39 && ageB >= 19 && ageB <= 39) || Math.abs(ageA - ageB) > 8 || /commut|work|exercise|run|hike/.test(activity || '')) return false;
  const h = Math.imul((sa ^ sb) >>> 0, 0x85ebca6b) >>> 0;
  return h % 1000 < 450 && (((t + (h >>> 12) % 80) % 80) + 80) % 80 < 52;
};
// 나이, 성별 흡연율(%): 국민건강영양조사 2025(잠정) 일반담배 현재흡연율 [나이 상한, 남, 여]. 19~29 남 25.2, 50대 남 34.4가 가장 높고 70세 이상 16.6
export const SMOKE_AGE = [[30, 25.2, 6.9], [40, 28.2, 7.7], [50, 31.4, 5.0], [60, 34.4, 4.3], [70, 25.6, 2.9], [999, 16.6, 1.4]];
// 시도 흡연율(%): 2025 지역사회건강조사 시도별 현재흡연율(19세 이상, 연령 표준화; Trends in the Prevalence Gap of Current Smoking
//   by City and Province, 2016~2025). 전국 값은 시도 2024 추계인구 가중 평균(16.7)으로 나눈 비를 곱한다. 시도를 모르면 1
export const SMOKE_SIDO = { 서울: 14.9, 부산: 14.8, 대구: 16.6, 인천: 17.3, 광주: 16.9, 대전: 18.0, 울산: 18.6, 세종: 12.4, 경기: 16.2, 강원: 19.5, 충북: 19.6, 충남: 19.8, 전북: 16.4, 전남: 18.2, 경북: 19.4, 경남: 17.0, 제주: 17.2 };
export const SMOKE_NAT = 16.7;
export const smokeK = sido => (SMOKE_SIDO[sido] ? SMOKE_SIDO[sido] / SMOKE_NAT : 1);
export const smokeRate = (age, male, sido) => { if (!(age >= 19)) return 0; const r = SMOKE_AGE.find(a => age < a[0]); return (male ? r[1] : r[2]) / 100 * smokeK(sido); };
export const smokes = (seed, age, male, sido) => age >= 19 && ((Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1) >>> 0) % 1000) < smokeRate(age, male, sido) * 1000;
// 담배 한 모금 주기 11초 (추정): 0~1.8초 손을 입에(빨기), 1.8~2.4초 내림, 2~4초 내뿜음. 반환 [손이 입에 간 정도 0~1, 내뿜음 진행 0~1 또는 -1]
export const smokeBeat = t => { const u = ((t % 11) + 11) % 11, k = u < .5 ? u / .5 : u < 1.8 ? 1 : u < 2.4 ? 1 - (u - 1.8) / .6 : 0, s = k * k * (3 - 2 * k); return [s, u >= 2 && u < 4 ? (u - 2) / 2 : -1]; };
// 앉아서 다리 꼬기 (추정): 앉은 시간 중 다리를 꼰 몫. 관찰 연구는 자주 꼰다는 방향만 준다(성인 절반 이상이 습관적으로 꼰다).
// 사람마다 90초 주기에서 그만큼 꼬았다가 풀고, 위에 올리는 다리는 오른쪽이 조금 많다. 0 안 꼼, 1 왼다리 위, 2 오른다리 위
export const seatCrossShare = (age, female) => age < 13 ? .05 : age < 70 ? (female ? .45 : .3) : .15;
export const seatCross = (seed, age, female, t) => ((t + (seed >>> 8 & 255) * .37) % 90) < 90 * seatCrossShare(age, female) ? ((seed >>> 16) % 10 < 6 ? 2 : 1) : 0;
export function pickStyle(p, c = {}) {
  const seed = p.seed >>> 0, age = Number.isFinite(+p.age) ? +p.age : 35, male = !!p.male;
  const [O = 0, C = 0, E = 0, A = 0, N = 0] = p.b5 || [];
  const act = p.activity || '', T = Number.isFinite(c.tempC) ? c.tempC : 15, h = c.hour ?? 12;
  if (age < 13) return hr(seed, 1) < .75 ? STY.kid : STY.lively;
  if (act === 'exercise_run') return STY.brisk;
  // 휴대폰: 40초 단위로 꺼내고 넣는다. 비 오는 날 우산을 들면 줄어든다.
  if (!p.cane && !c.umbrella) {
    const slot = Math.floor(((c.t || 0) + hr(seed, 2) * 40) / 40);
    // 신호를 기다리는 동안은 1.25배 (서울 건널목 관찰: 건너는 중 16.4%, 기다리는 중 20.5%). 빨간불에 꺼냈다가 파란불이 되면 넣는 사람이 생긴다
    const share = phoneShare(age) * (c.rain ? .5 : 1) * (p.rush ? .6 : 1) * (c.wait ? 1.25 : 1);
    if (hr(seed ^ slot * 2654435761, 3) < share) return hr(seed, 4) < callShare(age) ? STY.call : STY.screen;
  }
  // 우산 없이 비를 맞으면 걸음을 재촉한다 (손으로 머리를 가리는 것은 근거리 아바타가 따로)
  if (c.rain && !c.umbrella && age < 75 && !p.cane) return STY.brisk;
  // 뒷짐: 어르신, 특히 남자가 산책할 때 (추정)
  if (age >= 60 && !p.cane && !p.carry) {
    const s = (male ? .14 : .04) * (LEISURE.has(act) ? 2.3 : 1) * (age >= 70 ? 1.3 : 1);
    if (hr(seed, 5) < s) return STY.behind;
  }
  // 추운 날 주머니에 손 (8도 아래부터 늘어 영하 10도에서 45%, 남자가 더, 추정)
  if (!p.carry && !p.cane) {
    const s = Math.min(.45, Math.max(0, (8 - T) / 40)) * (male ? 1.25 : .75) * (age >= 70 ? .6 : 1);
    if (hr(seed, 6) < s) return STY.pocket;
  }
  // 파워워킹: 공원과 하천변 아침 저녁, 35~74세 (추정)
  if ((act === 'park_leisure' || act === 'hike') && age >= 35 && age < 75 && (h < 9.5 || h >= 17.5 || act === 'hike')) {
    if (hr(seed, 7) < (male ? .25 : .35)) return STY.power;
  }
  if (age >= 75 || (age >= 65 && hr(seed, 8) < .3)) return STY.shuffle;
  if (p.rush || (act === 'commute_transit' && C > .6 && hr(seed, 9) < .6)) return STY.brisk;
  if (p.mood === 0) return STY.low;
  if (h >= 23 || h < 5) return hr(seed, 10) < .5 ? STY.tired : STY.heavy;
  if (male && age < 40 && E > .6 && A < -.4) return STY.swagger;
  if (E + .5 * A > .8) return STY.lively;
  if (E < -.7 || N > 1) return STY.reserved;
  if (C > .9) return STY.brisk;
  if (LEISURE.has(act)) return STY.stroll;
  // 나머지는 몸집과 개인차로 조금씩 다르게
  const r = hr(seed, 11);
  return r < .12 ? STY.heavy : r < .3 ? STY.reserved : r < .42 ? STY.lively : STY.plain;
}

// 원거리 군중: 사람 데이터가 없으면 아키타입과 씨앗으로 사람을 정한다.
const ARCH_AGE = { 'kr-office-m': [34, 1], 'kr-office-f': [32, 0], 'kr-youth-m': [22, 1], 'kr-youth-f': [22, 0], 'kr-worker': [45, 1],
  'kr-child-boy': [9, 1], 'kr-child-girl': [9, 0], 'kr-senior-m': [72, 1], 'kr-senior-f': [70, 0] };
export function crowdPerson(id, seed) {
  const [a0, m] = ARCH_AGE[id] || [35, hr(seed, 20) < .5];
  const z = k => (hr(seed, k) + hr(seed, k + 7) + hr(seed, k + 13) - 1.5) * 2;
  return { seed, age: a0 + (hr(seed, 21) - .5) * (a0 < 15 ? 4 : 14), male: !!m, b5: [z(30), z(31), z(32), z(33), z(34)],
    carry: /office|youth-f|senior-f/.test(id), cane: id === 'kr-senior-m' };
}

// 근접 아바타가 덧입힐 자세. 뒷짐과 통화의 팔은 avatar-motion.js styleReach가 손목 목표점으로 푼다.
// 군중은 같은 번호를 단순화해서 그린다(주머니와 뒷짐은 팔을 늘어뜨린 채로, 단순화).
// a: 팔 [바깥으로, 앞으로, 팔꿈치, 아래팔 목표 위쪽, 안쪽, 뒤쪽] (0 왼팔, 1 오른팔), to,hd [숙임, 돌림, 기울임]
export function nearPose(s, phase) {
  const sway = STYLES[s]?.[5] || 0, roll = sway * Math.sin(2 * Math.PI * phase);
  switch (s) {
    case STY.pocket: return { a: [[.16, .05, .55, -.2, .9, .1], [.16, .05, .55, -.2, .9, .1]], to: [.04, 0, roll], hd: [.06, 0, 0] };
    case STY.behind: return { to: [.1, 0, roll], hd: [-.08, 0, 0] };
    case STY.call: return { to: [0, 0, roll], hd: [.05, 0, .12] };
    case STY.power: return { a: [[0, 0, 1.1, .5], [0, 0, 1.1, .5]], to: [.06, 0, roll] };
    case STY.low: return { to: [.06, 0, roll], hd: [.16, 0, 0] };
    case STY.swagger: return { a: [[.1, 0, 0], [.1, 0, 0]], to: [-.03, .04 * Math.sin(2 * Math.PI * phase), roll], hd: [-.04, 0, 0] };
    case STY.shuffle: return { to: [.13, 0, roll], hd: [-.02, 0, 0] }; // 굽은 등: 윗몸을 숙이고 고개는 앞을 보려 든다 (추정)
    default: return roll ? { to: [0, 0, roll] } : null;
  }
}

// 군중 뼈 행렬 굽기: 걷기 행(아키타입마다 0~15)의 머리, 팔, 다리 뼈를 부모 뼈 기준 상대 행렬로 Idle(16), Run(32~47), 자세 행과 섞어
// 부모부터 차례로 다시 곱한다. 관절은 부모 공간에서 고정이라 몸에서 떨어지지 않는다. 팔꿈치처럼 한 축으로 크게 접히는 관절도
// 부모 기준이면 섞은 뒤 축 길이만 맞춰(걷기 행렬 그대로) 회전으로 돌아오고, 그때 밀린 회전 중심은 관절 좌표로 다시 제자리에 둔다.
// 관절 좌표: 팔은 손잡이 IK가 쓰는 grip 행(뼈 텍스처 432행부터), 머리와 다리는 원래 20장면에서 두 뼈가 같은 곳으로 보내는 점(최소제곱).
// 다리는 Idle 쪽으로 보폭 배만큼 줄이거나 늘린다(보폭이 0.86배면 정강이가 0.86배만 앞뒤로). 가장 짧은 보폭에서 발이 1.5 cm쯤 바닥에 묻힌다(단순화).
// 정점마다 계산하면 정점 하나에 역행렬 십여 개라 무겁다. 불러올 때 CPU로 구워 두고(16 스타일 x 아키타입 x 16장면 x 뼈 13개),
// 셰이더는 원래 뼈 대신 구운 행을 읽기만 한다. 정점 비용은 그대로다.
// 지팡이(kr-senior-m 오른팔)는 원래 걸음 그대로, 가방 든 오른팔(아키타입 기본 소품)은 흔들기를 0.6배로 줄이고 자세를 잡지 않는다.
export const BAKED = [5, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export const ROWS = 20; // 스타일 x 아키타입마다 걷기 16장면 + 서 있기 4장면
const CW = BAKED.length * 3;
const CARRY = new Set(['kr-office-m', 'kr-office-f', 'kr-youth-f', 'kr-senior-f']);
// 서 있을 때 팔짱 끼는 원형 (가방이나 지팡이를 드는 원형은 빼서 군중과 근거리 아바타가 같다)
export const crossOk = arch => !!arch && !CARRY.has(arch) && arch !== 'kr-senior-m';
// 3x4 행 우선 아핀 행렬
const mul = (A, B, o = new Float64Array(12)) => { for (let r = 0; r < 3; r++) { for (let k = 0; k < 4; k++) o[r * 4 + k] = A[r * 4] * B[k] + A[r * 4 + 1] * B[4 + k] + A[r * 4 + 2] * B[8 + k]; o[r * 4 + 3] += A[r * 4 + 3]; } return o; };
function inv(A) {
  const [a, b, c, , d, e, f, , g, h, i] = A, det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), q = 1 / det;
  const R = [(e * i - f * h) * q, (c * h - b * i) * q, (b * f - c * e) * q, (f * g - d * i) * q, (a * i - c * g) * q, (c * d - a * f) * q, (d * h - e * g) * q, (b * g - a * h) * q, (a * e - b * d) * q];
  const t = [A[3], A[7], A[11]], o = new Float64Array(12);
  for (let r = 0; r < 3; r++) { o[r * 4] = R[r * 3]; o[r * 4 + 1] = R[r * 3 + 1]; o[r * 4 + 2] = R[r * 3 + 2]; o[r * 4 + 3] = -(R[r * 3] * t[0] + R[r * 3 + 1] * t[1] + R[r * 3 + 2] * t[2]); }
  return o;
}
// 같은 자리에 반복해서 혼합해도 원본 포즈와 캐시 행렬은 건드리지 않는다.
function blendMatrix(out, A, B, t) {
  for (let i = 0; i < 12; i++) out[i] = A[i] + (B[i] - A[i]) * t;
}
const xf = (M, p) => [0, 1, 2].map(r => M[r * 4] * p[0] + M[r * 4 + 1] * p[1] + M[r * 4 + 2] * p[2] + M[r * 4 + 3]);
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), scl = (a, k) => a.map(v => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), nrm = a => scl(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function rotTo(u, v) {
  u = nrm(u); v = nrm(v); const c = dot(u, v), k = cross(u, v), s = len(k);
  if (s < 1e-6) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = scl(k, 1 / s), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
// 피벗 c를 축으로 회전 R(3x3)을 스키닝 행렬 M(3x4) 왼쪽에 곱한다
function around(M, R, c) {
  const o = new Float64Array(12);
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) o[r * 4 + k] = R[r * 3] * M[k] + R[r * 3 + 1] * M[4 + k] + R[r * 3 + 2] * M[8 + k];
    o[r * 4 + 3] = R[r * 3] * (M[3] - c[0]) + R[r * 3 + 1] * (M[7] - c[1]) + R[r * 3 + 2] * (M[11] - c[2]) + c[r];
  }
  return o;
}
// 두 뼈 행렬이 같은 점으로 보내는 바인드 공간 관절 (원래 20장면 최소제곱)
function jointLS(M, ar, p, c) {
  const m = new Float64Array(9), v = [0, 0, 0];
  for (let f = 0; f < 20; f++) {
    const P = M(ar * 48 + f, p), C = M(ar * 48 + f, c);
    for (let r = 0; r < 3; r++) {
      const a = [P[r * 4] - C[r * 4], P[r * 4 + 1] - C[r * 4 + 1], P[r * 4 + 2] - C[r * 4 + 2]], b = C[r * 4 + 3] - P[r * 4 + 3];
      for (let i = 0; i < 3; i++) { v[i] += a[i] * b; for (let k = 0; k < 3; k++) m[i * 3 + k] += a[i] * a[k]; }
    }
  }
  const inv3 = inv([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0]);
  return xf(inv3, v);
}
const PARENT = { 5: 4, 7: 6, 8: 7, 9: 8, 11: 10, 12: 11, 13: 12, 14: 0, 15: 14, 16: 15, 17: 0, 18: 17, 19: 18 };
// 아키타입 하나의 관절과 자세 행(Idle 첫 장면 기준 스키닝 행렬). 팔 길이 L1을 단위로 목표점을 둔다(아이도 같은 비율).
function rig(M, ar, joints, texWidth) {
  const J = {};
  for (const [L, sb] of [[1, 6], [0, 10]]) {
    const n2 = 2 * ar + (L ? 0 : 1);
    for (let k = 0; k < 3; k++) { const o = (Math.floor(n2 / 8) * texWidth + n2 % 8 * 7 + k) * 4; J[sb + 1 + k] = [joints[o], joints[o + 1], joints[o + 2]]; }
  }
  for (const b of [5, 14, 15, 16, 17, 18, 19]) J[b] = jointLS(M, ar, PARENT[b], b);
  const yi = ar * 48 + 16, pose = {};
  for (const [name, sides] of [['pocket', [6, 10]], ['behind', [6, 10]], ['screen', [6]], ['cross', [6, 10]]]) {
    const P = {};
    for (const sb of sides) {
      const UA = sb + 1, LA = sb + 2, WR = sb + 3, Mi = b => M(yi, b);
      const s = xf(Mi(UA), J[UA]), e = xf(Mi(UA), J[LA]), w = xf(Mi(LA), J[WR]), L1 = len(sub(e, s)), L2 = len(sub(w, e));
      const side = Math.sign(s[0]) || (sb === 6 ? 1 : -1);
      // 팔꿈치 방향과 손목 목표 (모델: +x 옆, +y 위, +z 앞)
      const [eDir, wGoal] = name === 'behind' ? [[side * .38, -.72, -.58], [side * .02 * L1, s[1] - 1.55 * L1, s[2] - .62 * L1]]
        : name === 'pocket' ? [[side * .3, -.94, -.16], [s[0] * .9, s[1] - 1.9 * L1, s[2] + .3 * L1]]
        // 팔짱: 팔꿈치는 아래 조금 앞, 손목은 반대쪽 팔 앞까지 건너간다. 왼팔(side +)이 조금 더 앞에 와서 두 팔뚝이 겹치지 않는다
        : name === 'cross' ? [[side * .3, -.85, .45], [-s[0] * .45, s[1] - .82 * L1, s[2] + (side > 0 ? .7 : .58) * L1]]
        : [[side * .16, -.93, .3], [s[0] * .25, s[1] - .78 * L1, s[2] + 1.15 * L1]];
      const eT = add(s, scl(nrm(eDir), L1)), R1 = rotTo(sub(e, s), sub(eT, s));
      for (const b of [UA, LA, WR]) P[b] = around(P[b] || Mi(b), R1, s);
      const w1 = xf(P[LA], J[WR]), wT = add(eT, scl(nrm(sub(wGoal, eT)), L2)), R2 = rotTo(sub(w1, eT), sub(wT, eT));
      for (const b of [LA, WR]) P[b] = around(P[b], R2, eT);
    }
    pose[name] = P;
  }
  return { J, pose };
}
const pitch = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];

// raw: 섞지 않고 원래 걷기 행만 채운다(굽는 동안 쓸 자리 표시, 빠름). styles: 이번에 구울 번호들(나눠 굽기)
export function bakeArmStyles(bones, texWidth, ids, joints, { out, styles, arches, raw = false, cache = {} } = {}) {
  const NA = ids.length;
  out ||= new Float32Array(CW * 4 * ROWS * NA * 16);
  const M = (row, b) => { const o = (row * texWidth + b * 3) * 4; return bones.subarray(o, o + 12); };
  if (raw) {
    for (const s of styles || STYLES.keys()) for (let ar = 0; ar < NA; ar++) for (let c = 0; c < ROWS; c++) for (const [k, b] of BAKED.entries()) out.set(M(ar * 48 + c, b), (((s * NA + ar) * ROWS + c) * CW + k * 3) * 4);
    return out;
  }
  const rigs = cache.rigs ||= ids.map((_, ar) => rig(M, ar, joints, texWidth)), relC = cache.rel ||= new Map();
  const rel = (row, j) => { const k = row * 32 + j; let v = relC.get(k); if (!v) relC.set(k, v = mul(inv(M(row, PARENT[j])), M(row, j))); return v; };
  const relP = (k, Pp, Cp) => { let v = relC.get(k); if (!v) relC.set(k, v = mul(inv(Pp), Cp)); return v; };
  // 팔과 다리의 중간 결과만 번갈아 쓴다. 출력 행은 out.set이 복사한다.
  const Q = new Float64Array(12), first = new Float64Array(12), second = new Float64Array(12);
  for (const s of styles || STYLES.keys()) for (const ar of arches || ids.keys()) {
    const [, swL0, swR0, rn, [pwL, pwR], , stride, , poseName, nod] = STYLES[s], base = ar * 48, yi = base + 16;
    const R = rigs?.[ar], carry = CARRY.has(ids[ar]);
    const headPose = R && nod ? { 5: around(M(yi, 5), pitch(nod), xf(M(yi, 4), R.J[5])) } : null;
    const call = poseName === 'call', pose = R?.pose[poseName];
    let chains;
    for (let c = 0; c < ROWS; c++) {
      // 0~15 걷기, 16~19 서 있기(Idle): 서 있을 때는 흔들기와 보폭 없이 자세(주머니, 뒷짐, 휴대폰)와 고개만 입힌다
      const row = (s * NA + ar) * ROWS + c, still = c >= 16;
      // 사슬: [첫 뼈의 부모, 뼈들, 흔들기, 달리기 섞기, 자세 무게, 자세 행렬 맵]
      // 팔짱 (추정): 조용한 걸음(reserved, 내향적인 사람)은 서 있을 때 팔짱을 낀다. 가방이나 지팡이를 든 원형은 빼고
      const cross = still && s === STY.reserved && crossOk(ids[ar]) && R?.pose.cross;
      if (c === 0 || c === 16) chains = [
        [4, [5], 0, 0, nod ? 1 : 0, headPose, false, false, 'n' + nod],
        [6, [7, 8, 9], still ? 1 : swL0, still ? 0 : rn, cross ? 1 : pwL, cross || (call ? null : pose), false, call && !cross, cross ? 'cross' : poseName],
        [10, [11, 12, 13], still ? 1 : swR0 * (carry ? .6 : 1), still ? 0 : rn, cross ? 1 : carry || ids[ar] === 'kr-senior-m' ? 0 : pwR, cross || pose, ids[ar] === 'kr-senior-m', false, cross ? 'cross' : poseName],
        [0, [14, 15, 16], still ? 1 : stride, 0, 0, null, false],
        [0, [17, 18, 19], still ? 1 : stride, 0, 0, null, false],
      ];
      for (const [pb, list, sw, rn2, pw, P, keep, callRow, pk] of chains) {
        const styled = !keep && (sw !== 1 || rn2 || pw) && (pb !== 4 || headPose);
        const needsPose = styled && pw && !callRow;
        let X = styled && M(base + c, pb), Pp = needsPose && M(yi, pb);
        for (const j of list) {
          const Cp = needsPose && (P?.[j] || M(yi, j));
          if (styled) {
            // 부모 기준 상대 행렬은 스타일과 무관하니 한 번만 계산해 둔다
            const W = rel(base + c, j), I = rel(yi, j);
            if (rn2) blendMatrix(Q, W, rel(base + 32 + c, j), rn2);
            blendMatrix(Q, I, rn2 ? Q : W, sw);
            if (pw) blendMatrix(Q, Q, callRow ? rel(base + 20, j) : relP(pk + ar + '|' + j, Pp, Cp), pw);
            for (let k = 0; k < 3; k++) { const l = Math.hypot(Q[k], Q[4 + k], Q[8 + k]), lw = Math.hypot(W[k], W[4 + k], W[8 + k]); for (let r = 0; r < 3; r++) Q[r * 4 + k] *= lw / l; }
            const jv = R.J[j];
            for (let r = 0; r < 3; r++) Q[r * 4 + 3] = jv[r] - (Q[r * 4] * jv[0] + Q[r * 4 + 1] * jv[1] + Q[r * 4 + 2] * jv[2]);
            X = mul(X, Q, X === first ? second : first);
            out.set(X, (row * CW + BAKED.indexOf(j) * 3) * 4);
          } else out.set(M(base + c, j), (row * CW + BAKED.indexOf(j) * 3) * 4);
          Pp = Cp;
        }
      }
    }
  }
  return out;
}
export const BAKE_WIDTH = CW;

// 걸음걸이를 바꾸는 순간: 스타일 차이는 대부분 Walk 행을 Idle 쪽으로 줄이거나 늘린 것이라 팔다리가 몸 옆을 지나는 장면(Walk와 Idle이 가장 가까운 두 장면,
// 반 주기 간격)에서 바꾸면 튀는 폭이 가장 작다. 아키타입마다 그 위상을 원래 뼈 텍스처에서 찾아 둔다.
const NEUTRAL = new Map();
export function neutralPhases(bones, texWidth, ids) {
  const M = (row, b) => { const o = (row * texWidth + b * 3) * 4; return bones.subarray(o, o + 12); };
  for (const [ar, id] of ids.entries()) {
    // 1/64 주기 간격으로 장면 사이를 보간해 Walk와 Idle의 차이(손목, 아래팔, 발목, 정강이)를 잰다
    const d = [];
    for (let q = 0; q < 64; q++) {
      const c = q >> 2, c1 = (c + 1) % 16, f = (q & 3) / 4;
      let e = 0;
      for (const [b, wt] of [[8, 1], [9, 2], [12, 1], [13, 2], [15, .5], [16, 1], [18, .5], [19, 1]]) {
        const A = M(ar * 48 + c, b), A1 = M(ar * 48 + c1, b), B = M(ar * 48 + 16, b);
        for (let i = 0; i < 12; i++) e += wt * (A[i] + (A1[i] - A[i]) * f - B[i]) ** 2;
      }
      d.push(e);
    }
    const q1 = d.indexOf(Math.min(...d)), far = d.map((v, q) => Math.min((q - q1 + 64) % 64, (q1 - q + 64) % 64) >= 20 ? v : Infinity), q2 = far.indexOf(Math.min(...far));
    NEUTRAL.set(id, [q1 / 64, q2 / 64]);
  }
  return NEUTRAL;
}
// 지금 위상에서 바꿔도 되는가 (서 있거나, 팔다리가 몸 옆을 지나는 0.06 주기 안). 표를 모르면 언제든 바꾼다
export function switchOk(id, phase, walking = true) {
  const n = walking && NEUTRAL.get(id);
  if (!n) return true;
  const f = phase - Math.floor(phase);
  return n.some(c => { const x = Math.abs(f - c); return Math.min(x, 1 - x) < .03; });
}

// 군중 정점 셰이더: 걷기 행의 머리, 팔, 다리 뼈는 구운 텍스처 uW에서 읽는다(스타일 번호는 aAnim.y, styPose).
// 손잡이를 잡은 팔(aFade.w)은 원래 뼈와 IK 그대로. 옆 흔들림은 상체(배~손목)를 허리 높이 기준으로 걸음 주기에 맞춰 좌우로 기울인다.
export function walkStyleShader(sh, styleTex, archCount) {
  if (!styleTex || !sh.vertexShader.includes('void bM(int b')) return;
  sh.uniforms.uW = styleTex; sh.uniforms.uSw = SWAY;
  // 긴소매: 반팔 원형(작업복, 캐주얼 윗옷)의 팔 맨살(피부 분류이면서 팔 본 7, 8, 11, 12)을 윗옷 색으로 칠한다. uSlv = 지금 긴소매 몫(sleeveShare), 사람마다 해시
  // 손목 둘레(손 본 9, 13이 주인이고 둘째가 아래팔인 정점)도 함께 칠한다: 반팔 원형(3, 4, 6, 7, 8번)은 아래팔 고리가 둘뿐이라 손목 고리를 빼면 소매가 팔뚝 가운데서 끝나 가까이서 맨팔로 보였다. 정장과 후드(0, 1, 2, 5번)는 손목 고리가 소매 끝동과 겹쳐 그대로 둔다
  const SK = 'bc=_k==1?_lk(aLk.x):', KK = 'int _k=int(aCls+.5);';
  if (sh.vertexShader.includes(SK) && sh.vertexShader.includes(KK)) {
    sh.uniforms.uSlv = SLEEVE; sh.uniforms.uPad = PAD; sh.uniforms.uMsk = MASK;
    sh.vertexShader = sh.vertexShader.replace(KK, KK + 'int _ar=int(aAnim.z+.25);bool _slv=_k==1&&(_b0==7||_b0==8||_b0==11||_b0==12||(_b0==9||_b0==13)&&_b1==_b0-1&&(_ar==3||_ar==4||_ar>5))&&fract(mod(abs(aLk.z),997.)*.0137+mod(abs(aLk.x),991.)*.0071)<uSlv;bool _tgt=_k==1&&(_b0==14||_b0==15||_b0==17||_b0==18)&&uPad>.02;bool _msk=fract(mod(abs(aLk.x),983.)*.0113+mod(abs(aLk.y),977.)*.0097)<uMsk;')
      .replace(SK, 'bc=_k==1?(_slv?(aLk.y<0.?vec3(.94,.86,.68):instanceColor.rgb):_tgt?vec3(.012,.012,.015):_lk(aLk.x)):')
      // 겨울 스타킹: 다리 본(14, 15, 17, 18)의 맨살은 겨울옷 철(uPad .022 이상)에 검정 계열 (look.js TIGHTS, 근거리 아바타와 같은 색, 추정)
      // 휴대폰(분류 9, npc-geo): 통화와 화면 보기 걸음일 때만 왼손에 보인다
      // 겨울옷 부피: 윗옷과 긴소매를 본 공간 법선 쪽으로 uPad(m)만큼 부풀린다 (PAD, 추정)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nif(_k==3||_slv)transformed+=normal*uPad;if(_k==8&&!_msk||_k==9&&_sty()!=${STY.call}&&_sty()!=${STY.screen})transformed=vec3(0.,1.2,0.);`)
      .replace('#include <common>', '#include <common>\nuniform float uSlv;uniform float uPad;uniform float uMsk;');
  }
  const hasFade = sh.vertexShader.includes('attribute vec4 aFade;');
  const wrap = `uniform sampler2D uW;uniform float uSw[16];
void bM0(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2);
float _sf(){float f=aAnim.y-floor(aAnim.y+.5);return f<=0.?0.:fract(f/.38*64.)*16.;}
int _sty(){return int(_sf())&15;}
vec2 _stp(){float b=fract(_sf())*16.;return vec2(float(int(b)&15),floor(fract(b)*8.)/7.);}
void _bw(int x,int ya,int c,int c1,float f,out vec4 r0,out vec4 r1,out vec4 r2){
r0=mix(texelFetch(uW,ivec2(x,ya+c),0),texelFetch(uW,ivec2(x,ya+c1),0),f);
r1=mix(texelFetch(uW,ivec2(x+1,ya+c),0),texelFetch(uW,ivec2(x+1,ya+c1),0),f);
r2=mix(texelFetch(uW,ivec2(x+2,ya+c),0),texelFetch(uW,ivec2(x+2,ya+c1),0),f);}
void bM(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2){
int c=y0-(y0/48)*48;
if(c<${ROWS}&&(b==5||b>=7&&b!=10)${hasFade ? '&&(b<7||b>13||aFade.w==0.)' : ''}){
int ar=y0/48,x=(b==5?0:b<10?b-6:b-7)*3,c1=y1-(y1/48)*48;
_bw(x,(_sty()*${archCount | 0}+ar)*${ROWS},c,c1,f,r0,r1,r2);
vec2 _pw=_stp();
if(_pw.y>0.){vec4 q0,q1,q2;_bw(x,(int(_pw.x)*${archCount | 0}+ar)*${ROWS},c,c1,f,q0,q1,q2);r0=mix(r0,q0,_pw.y);r1=mix(r1,q1,_pw.y);r2=mix(r2,q2,_pw.y);}
return;}
bM0(b,y0,y1,f,r0,r1,r2);
}
void bM0(int b`;
  sh.vertexShader = sh.vertexShader.replace('void bM(int b', wrap);
  const pivot = sh.vertexShader.includes('vec3 _h3=') ? '_h3.z' : '.95';
  sh.vertexShader = sh.vertexShader.replace('transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));',
    `transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));
if(aAnim.y>.5&&aAnim.y<1.5){vec2 _sp=_stp();float _sa=mix(uSw[_sty()],uSw[int(_sp.x)],_sp.y);
if(_sa!=0.){float _sq0=_b0>=1&&_b0<=13?1.:0.,_sq1=_b1>=1&&_b1<=13?1.:0.;_sa*=sin(6.2832*fract(aAnim.x))*(_b1==_b0?_sq0:_w0*_sq0+(1.-_w0)*_sq1);
float _sc=cos(_sa),_sn=sin(_sa);vec2 _sd=vec2(transformed.x,transformed.y-${pivot});transformed.xy=vec2(_sd.x*_sc-_sd.y*_sn,${pivot}+_sd.x*_sn+_sd.y*_sc);}}`);
  // 굽은 등 (추정): 75세 이상(셔플 걸음)은 윗몸을 엉덩이 높이에서 앞으로 7도쯤 숙이고 걷고 선다. 다리와 발은 그대로
  // 짝다리 (근거리 아바타와 같은 생각, 추정): 서 있는 군중(모드 0)은 7~14초마다 몸무게를 한쪽 다리로 옮긴다. 발은 그대로 두고
  // 골반까지는 높이에 비례해 3 cm 옆으로 밀고(디딘 다리 쪽으로 비스듬히), 윗몸은 반대로 조금 기울여 머리가 발 위에 남게 한다.
  // 사람마다 주기와 위상은 서 있는 자리(인스턴스 위치)에서 뽑아 서 있는 동안 바뀌지 않는다
  if (sh.vertexShader.includes('uniform float uT')) sh.vertexShader = sh.vertexShader.replace('transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));',
    `transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));
if(aAnim.y>=0.&&aAnim.y<.5){float _wz=fract(sin(dot(floor(instanceMatrix[3].xz*2.),vec2(12.9898,78.233)))*43758.5453),_ws=clamp(sin(6.2832*(uT/(7.+_wz*7.)+_wz))*3.,-1.,1.);
float _wy=transformed.y/${pivot};transformed.x+=.03*_ws*clamp(_wy,0.,1.)-.025*_ws*max(0.,transformed.y-${pivot});}
if(aAnim.y>-.5&&_sty()==${STY.shuffle}){float _kq0=_b0>=1&&_b0<=13?1.:0.,_kq1=_b1>=1&&_b1<=13?1.:0.,_ka=.12*(_b1==_b0?_kq0:_w0*_kq0+(1.-_w0)*_kq1);
if(_ka>0.){float _kc=cos(_ka),_kn=sin(_ka),_ky=transformed.y-${pivot};transformed.yz=vec2(${pivot}+_ky*_kc-transformed.z*_kn,_ky*_kn+transformed.z*_kc);}}`);
}
const SWAY = { value: STYLES.map(s => s[5]) };
// 긴소매 몫 (추정): 체감온도 8도 아래(겨울옷 철, look.js TEMP_SEA와 같은 경계)는 모두, 8~23도는 85%, 23도 이상은 12%(사무실 셔츠, 햇빛 가리개 토시)
// 실황이나 평년 체감온도가 없으면 달로 (11~3월 겨울, 6~8월 여름: look.js seasonOf)
export const sleeveShare = (t, mo) => !Number.isFinite(t) ? (mo >= 11 || mo <= 3 ? 1 : mo >= 6 && mo <= 8 ? .12 : .85) : t < 8 ? 1 : t < 23 ? .85 : .12;
export const SLEEVE = { value: 1 };
// 겨울옷 부피 (추정): 체감 8도 아래는 패딩, 코트로 윗옷이 2.2 cm 두껍게, 간절기 .6 cm, 여름 0. 군중 셰이더와 근거리 아바타(outfit-batch PAD)가 같은 값을 쓴다
export const padOf = (t, mo) => { const s = sleeveShare(t, mo); return s >= 1 ? .022 : s > .5 ? .006 : 0; };
export const PAD = { value: .022 };
// 패딩(look.js dress의 trim 'puffer')은 가까운 아바타에서 4 cm (추정: 솜, 오리털 칸 두께). 먼 군중은 PAD 그대로라 20 m 밖에서는 1.8 cm 얇지만 눈에 띄지 않는다
export const puffOf = (t, mo) => { const p = padOf(t, mo); return p >= .022 ? .04 : p; };
export const PUFF = { value: .04, k: 'f' };
// 마스크 (추정): 거리에서 마스크 쓴 몫. 겨울(긴소매 철) 10%, 그 밖 5%, 미세먼지 나쁨이면 +20%p, 매우 나쁨 +35%p (환경부 행동요령에 따르는 사람이 는다고 본 추정)
export const maskShare = (t, mo, air = 0) => Math.min(.6, (sleeveShare(t, mo) >= 1 ? .1 : .05) + (air >= 3 ? .35 : air >= 2 ? .2 : 0));
export const MASK = { value: .1 };
// 셰이더 _msk와 같은 해시: 20 m에서 근거리 아바타로 바뀌어도 마스크가 같다
export const masked = lk => !!lk && ((Math.abs(lk[0]) % 983) * .0113 + (Math.abs(lk[1]) % 977) * .0097) % 1 < MASK.value;
// 털모자 (추정: 거리 관찰 통계 없음): 체감 5도 아래에서 거리 사람의 8%, 영하 5도 아래 14%. 체감온도가 없으면 12~2월에 8%.
//   가까운 아바타(20 m 안)만 쓴다. 먼 군중은 머리카락 색 그대로다 (단순화: 모자 색을 어두운 쪽으로 두어 바뀌는 순간이 덜 보이게 했다). 이미 모자를 쓴 사람은 그대로
export const beanieShare = (t, mo) => !Number.isFinite(t) ? (mo === 12 || mo <= 2 ? .08 : 0) : t < -5 ? .14 : t < 5 ? .08 : 0;
export const BEANIE = { value: 0 };
const BEANIES = ['#1b1c20', '#1b1c20', '#2a2d36', '#3b3f47', '#22304a', '#6b6f76', '#5a2a2e', '#d8d2c4'];
// 쓰는 사람이면 모자 색, 아니면 null. 마스크, 긴소매와 다른 해시라 서로 묶이지 않는다
export const beanieOf = lk => { if (!lk) return null; const h = ((Math.abs(lk[0]) % 941) * .0171 + (Math.abs(lk[2]) % 967) * .0083) % 1; return h < BEANIE.value ? BEANIES[Math.floor(Math.abs(lk[0]) * .618 + Math.abs(lk[2]) * .414) % 8] : null; };
// 목도리 (추정: 거리 관찰 통계 없음): 체감 5도 아래 12%, 영하 5도 아래 20%, 체감온도가 없으면 12~2월 12%. 털모자와 같은 단순화(가까운 아바타만)에 더해
//   머리뼈에 붙어 고개를 숙이면 함께 기운다. 저사양(모바일)에서는 그리기 호출 예산 때문에 뺀다 (단순화)
export const scarfShare = (t, mo) => !Number.isFinite(t) ? (mo === 12 || mo <= 2 ? .12 : 0) : t < -5 ? .2 : t < 5 ? .12 : 0;
export const SCARF = { value: 0 };
const SCARVES = ['#3b3f47', '#8a8d92', '#c9b79a', '#7a2a2e', '#22304a', '#1b1c20', '#5b6b4a', '#b9a48a'];
export const scarfOf = lk => { if (!lk) return null; const h = ((Math.abs(lk[0]) % 953) * .0149 + (Math.abs(lk[2]) % 947) * .0067) % 1; return h < SCARF.value ? SCARVES[Math.floor(Math.abs(lk[0]) * .382 + Math.abs(lk[2]) * .236) % 8] : null; };
// 이 사람(군중 aLk 세 값)이 지금 긴소매인가: 셰이더와 같은 해시라 20 m에서 근거리 아바타로 바뀌어도 같다
export const longSleeve = lk => !!lk && ((Math.abs(lk[2]) % 997) * .0137 + (Math.abs(lk[0]) % 991) * .0071) % 1 < SLEEVE.value;

// 일행 걸음 배 (Moussaid 외 2010, PLoS ONE 5(4) e10047, 낮은 밀도 직선 맞춤 v = 1.26 - .04 n m/s): 혼자(n 1) 대비, 따라오는 동료 c명이면 n = c + 1. 6명 넘으면 더 느려지지 않게 둔다
// 건너기 전 좌우 살피기 (추정): 어린이(학교 교통안전 교육) 85%, 65세 이상 60%, 그 밖 40%, 화면을 보며 걷는 사람은 그 몫의 1/3
// (주의 분산 보행자는 좌우를 덜 살핀다는 관찰 연구의 방향만 따름; 몫 자체는 추정). 사람마다 정해진 버릇이라 seed 해시
export const crossLook = (seed, age = 35, screen = false) => {
  const s = (age < 13 ? .85 : age >= 65 ? .6 : .4) * (screen ? 1 / 3 : 1);
  return hr(seed >>> 0, 31) < s;
};
// Seconds between the walk light coming on and the first step, for people who stood waiting: .3 to 1.5 s, plus .35 s for every row
// further back at the kerb. The spread follows the size seen in studies of pedestrian start-up; the numbers are estimates.
export const kerbDelay = (seed, row = 0) => .3 + 1.2 * hr(seed >>> 0, 47) + .35 * row;
export const grpPace = c => c > 0 ? (1.26 - .04 * (Math.min(c, 5) + 1)) / 1.22 : 1;
