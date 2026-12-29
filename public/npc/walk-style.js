// 걸음걸이 개성: 사람마다 팔 흔들기, 몸 흔들림, 손 위치가 다르다. 거리 시민과 먼 군중이
// 같은 스타일 번호(0~15)를 쓴다.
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

// A passer-by can lower a screen. Calls, dedicated phone gestures and
// another conversation already in progress take precedence over small talk.
const onPhone = a => a.ws === STY.call || a.gesture === 'phone';
export const canAnswerPasserby = a => !onPhone(a) && !a._wt?.focus;
export function streetConversation(a) {
  if (onPhone(a)) return false;
  const b = a.w;
  return !!a._wt?.focus || a.talkT > 0 && b?.w === a && b.talkT > 0 && !onPhone(b);
}

// 자세 q와 스타일 번호를 한 수에 담는다 (npc.js visualPose, PC판이 읽는다). 자세 q는 64단계로 두고 0.5 경계를 지킨다.
// 푸는 법: f = .38 * 이 값, u = f / .38 * 64, 자세 = u / 64, 번호 = int(fract(u) * 16).
// 스타일을 바꿀 때는 직전 스타일 p와 섞는 무게 w(1에서 0으로, 8단계)를 같은 소수부 아래 자리에 담는다: u = Q + (s + (p + (w8 + .5) / 8) / 16) / 16
// float32 정밀도: y가 2 근처여도 w 단계의 1/6보다 작은 오차 (tests/walk-style.mjs)
export function styPose(q, s = 0, p = s, w = 0) {
  q = Math.min(.999, Math.max(0, +q || 0));
  const Q = q < .5 ? Math.min(31, Math.floor(q * 64)) : Math.min(63, Math.max(32, Math.round(q * 64)));
  const w8 = w > 0 && p !== s ? Math.min(7, Math.max(1, Math.round(w * 7))) : 0;
  return (Q + ((s & 15) + ((w8 ? p & 15 : s & 15) + (w8 + .5) / 8) / 16) / 16) / 64;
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
  if (!p.cane && !c.umbrella && !c.conversation) {
    const slot = Math.floor(((c.t || 0) + hr(seed, 2) * 40) / 40);
    // 신호를 기다리는 동안은 1.25배 (서울 건널목 관찰: 건너는 중 16.4%, 기다리는 중 20.5%). 빨간불에 꺼냈다가 파란불이 되면 넣는 사람이 생긴다
    const share = phoneShare(age) * (c.rain ? .5 : 1) * (p.rush ? .6 : 1) * (c.wait ? 1.25 : 1);
    if (hr(seed ^ slot * 2654435761, 3) < share) return hr(seed, 4) < callShare(age) ? STY.call : STY.screen;
  }
  // 우산 없이 비를 맞으면 걸음을 재촉한다 (손으로 머리를 가리는 것은 사람 쪽이 따로)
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

const CARRY = new Set(['kr-office-m', 'kr-office-f', 'kr-youth-f', 'kr-senior-f']);
// 서 있을 때 팔짱 끼는 원형 (가방이나 지팡이를 드는 원형은 뺀다)
export const crossOk = arch => !!arch && !CARRY.has(arch) && arch !== 'kr-senior-m';

// 걸음 스타일을 바꿔도 되는 때: 서 있거나, 팔다리가 몸 옆을 지날 때 (걸음 위상 4분의 1과 4분의 3 근처)
export const switchOk = (phase, walking = true) => !walking || Math.abs(phase % .5 - .25) < .06;

// 긴소매 몫 (추정): 체감온도 8도 아래(겨울옷 철, look.js TEMP_SEA와 같은 경계)는 모두, 8~23도는 85%, 23도 이상은 12%(사무실 셔츠, 햇빛 가리개 토시)
// 실황이나 평년 체감온도가 없으면 달로 (11~3월 겨울, 6~8월 여름: look.js seasonOf)
export const sleeveShare = (t, mo) => !Number.isFinite(t) ? (mo >= 11 || mo <= 3 ? 1 : mo >= 6 && mo <= 8 ? .12 : .85) : t < 8 ? 1 : t < 23 ? .85 : .12;
export const SLEEVE = { value: 1 };
// 겨울옷 부피 (추정): 체감 8도 아래는 패딩, 코트로 윗옷이 2.2 cm 두껍게, 간절기 .6 cm, 여름 0. outfit-batch.js와 PC판이 읽는다
export const padOf = (t, mo) => { const s = sleeveShare(t, mo); return s >= 1 ? .022 : s > .5 ? .006 : 0; };
export const PAD = { value: .022 };
// 패딩(look.js dress의 trim 'puffer')은 가까운 아바타에서 4 cm (추정: 솜, 오리털 칸 두께).
export const puffOf = (t, mo) => { const p = padOf(t, mo); return p >= .022 ? .04 : p; };
export const PUFF = { value: .04, k: 'f' };
// 마스크 (추정): 거리에서 마스크 쓴 몫. 겨울(긴소매 철) 10%, 그 밖 5%, 미세먼지 나쁨이면 +20%p, 매우 나쁨 +35%p (환경부 행동요령에 따르는 사람이 는다고 본 추정)
export const maskShare = (t, mo, air = 0) => Math.min(.6, (sleeveShare(t, mo) >= 1 ? .1 : .05) + (air >= 3 ? .35 : air >= 2 ? .2 : 0));
export const MASK = { value: .1 };
// 이 사람이 지금 마스크를 쓰는가: 사람마다 정해진 해시
export const masked = lk => !!lk && ((Math.abs(lk[0]) % 983) * .0113 + (Math.abs(lk[1]) % 977) * .0097) % 1 < MASK.value;
// 털모자 (추정: 거리 관찰 통계 없음): 체감 5도 아래에서 거리 사람의 8%, 영하 5도 아래 14%. 체감온도가 없으면 12~2월에 8%.
//   이미 모자를 쓴 사람은 그대로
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
// 이 사람이 지금 긴소매인가: 사람마다 정해진 해시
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
