// 집 점유 형태(자가, 전세, 월세, 무상): 시민 자료의 housing_type은 거처 종류(아파트, 다세대주택 ...)라 점유 형태가 없다.
// 시도와 거처 종류로 시민마다 하나를 고정해서 고른다 (같은 시민은 늘 같은 값, 모형 추정).
// 출처: 국가데이터처 「2025 인구주택총조사 표본조사 결과」(2026-11-24) 표 44 시도별 점유형태(일반가구 구성비 %),
//   표 43 거처종류별 점유형태(전국, 천 가구). 월세는 보증금 있는 월세 + 보증금 없는 월세(사글세 포함).
// 시도와 거처 종류를 함께 나눈 표는 없어서, 거처 종류별 전국 비율에 시도 비율 / 전국 비율을 곱해 다시 맞춘다(한 번 맞춤, 추정).
export const TENURE_KINDS = ['자가', '전세', '월세', '무상'];
export const TENURE_NAT = [57.0, 13.3, 26.0, 3.7];
// 키는 lib/kr-life-economy.js 지역 id (강남은 서울 값)
export const TENURE_SIDO = {
  seoul: [42.0, 21.7, 33.7, 2.5], busan: [58.8, 11.8, 26.1, 3.3], daegu: [60.4, 9.7, 26.5, 3.5], incheon: [59.7, 13.8, 23.5, 3.0],
  gwangju: [60.4, 9.8, 26.4, 3.5], daejeon: [52.6, 12.5, 31.4, 3.4], ulsan: [64.2, 7.6, 24.2, 4.1], sejong: [53.8, 16.8, 26.3, 3.1],
  gyeonggi: [55.7, 16.0, 25.3, 3.0], gangwon: [62.9, 7.8, 22.9, 6.4], chungbuk: [61.8, 8.9, 24.4, 4.9], chungnam: [63.1, 8.4, 23.1, 5.3],
  jeonbuk: [66.9, 7.2, 21.2, 4.6], jeonnam: [70.9, 8.3, 15.0, 5.8], gyeongbuk: [68.2, 5.6, 21.0, 5.2], gyeongnam: [65.8, 7.7, 22.2, 4.3],
  jeju: [55.6, 5.5, 31.2, 7.7],
};
// 표 43 (천 가구): 자가, 전세, 월세(보증금 있는 + 없는), 무상
export const TENURE_TYPE = [
  [/단독/, [2801, 630, 2309, 373]],
  [/아파트/, [8204, 1683, 2092, 284]],
  [/연립/, [286, 58, 90, 22]],
  [/다세대/, [1066, 351, 514, 54]],
  [/비주거용/, [124, 32, 129, 22]],
  [/주택 ?이외/, [335, 245, 717, 77]],
];
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const sidoOf = regId => TENURE_SIDO[regId === 'gangnam' ? 'seoul' : regId] || TENURE_NAT;
// 나이와 가구원 수에 따른 차이 (153회차): 위 표만 쓰면 20대 1인 가구도 60대 부부도 자가가 42% 였다.
//   자가: 2025년 주택소유통계(국가데이터처 2026-11-16) 가구주 30세 미만 9.0%, 50대 65.9, 60대 68.4, 70대 71.2, 1인 가구 32.9, 2인 67.9(소유 449.8만 / 662.4만 가구).
//     30대 36, 40대 58, 80세 이상 68, 3인 이상 75.3(나머지 가구로 계산)은 추정. 전국 값을 서울 자가 42.0% 로 옮겨 거리 시민의 나이와 가구원 수 분포에서 함께 맞춘 로그 승산
//   전세 / 월세: 2026년 3분기 가계동향조사 1인 가구(세계일보 2026-11-29 분석) 20대 18.0 / 75.0, 30대 24.1 / 57.7. 나머지는 서울 합계가 그대로이게
export const OWN_AGE = [-2.33, -1.04, -.18, .26, .54, .81, .61], OWN_SIZE = [-1.16, .51, .65], JEONSE_SOLO = [.47, .82], JEONSE_REST = 1.14;
/** [가구주 나이대(0: 30세 미만 ... 6: 80세 이상), 가구원 수(0: 1인, 1: 2인, 2: 3인 이상)]. 나이나 가구를 모르면 null */
export function homeGroup(n) {
  const ft = String(n?.family_type || ''), age = +n?.age;
  if (!ft || !(age > 0)) return null;
  const sz = /혼자|1인 가구/.test(ft) ? 0 : /^부부 가구$|^배우자와 거주$|2인 가구|^(어머니|아버지|자녀|손자녀|형제자매)와 (거주|동거)/.test(ft) ? 1 : 2;
  const parents = sz && (age < 40 && /부모|어머니|아버지/.test(ft) || (age < 30 && /^[3-9]인/.test(ft) && n.marital_status !== '배우자있음' || age < 40 && /^[2-9]인/.test(ft) && n.marital_status === '미혼')) || age < 19; /* 부모 집: 집 주인은 한 세대 위 */
  return [Math.min(6, Math.max(0, Math.floor((age + (parents ? 31 : 0)) / 10) - 2)), sz];
}
/** 시도(regId)와 거처 종류(ht), 시민(n)의 나이와 가구에서 점유 형태 확률 [자가, 전세, 월세, 무상] (합 1) */
export function tenureMix(regId, ht = '', n = null) {
  const S = sidoOf(regId), T = TENURE_TYPE.find(([re]) => re.test(String(ht || '')))?.[1];
  const w = T ? T.map((v, i) => v * S[i] / TENURE_NAT[i]) : S.slice();
  const g = homeGroup(n);
  if (g) {
    const rent = w[1] + w[2], j = w[1] * (g[1] || g[0] > 1 ? JEONSE_REST : JEONSE_SOLO[g[0]]);
    w[0] *= Math.exp(OWN_AGE[g[0]] + OWN_SIZE[g[1]]);
    [w[1], w[2]] = [rent * j / (j + w[2]), rent * w[2] / (j + w[2])];
  }
  const s = w.reduce((a, b) => a + b, 0);
  return w.map(v => v / s);
}
/** 시민의 점유 형태(TENURE_KINDS 중 하나). 자료에 이미 점유 형태가 적혀 있으면 그대로 */
export function tenureOf(n, regId) {
  const own = n?.tenure || (/자가|전세|월세|사글세|무상/.exec(String(n?.housing_type || ''))?.[0]);
  if (own) return own === '사글세' ? '월세' : own;
  const p = tenureMix(regId, n?.housing_type, n), u = (fnv('ten' + (n?.uuid || n?.name || '')) % 10007) / 10007;
  let c = 0;
  for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return TENURE_KINDS[i]; }
  return TENURE_KINDS[0];
}

// 공공임대: 전세, 월세 가구 가운데 공공(LH, 지방 공사 등)이 빌려준 몫(%). 2025 인구주택총조사 표본 표 45 시도별 임대주체.
//   광주 19.8, 전북 19.4, 강원 18.8 높고 울산 9.7, 부산 9.8, 서울 10.3 낮음. 전국 13.3
export const PUBLIC_NAT = 13.3;
export const PUBLIC_SIDO = { seoul: 10.3, busan: 9.8, daegu: 13.5, incheon: 12.1, gwangju: 19.8, daejeon: 12.7, ulsan: 9.7, sejong: 17.0, gyeonggi: 15.5,
  gangwon: 18.8, chungbuk: 17.0, chungnam: 14.6, jeonbuk: 19.4, jeonnam: 14.0, gyeongbuk: 11.0, gyeongnam: 13.2, jeju: 12.6 };
/** 전세, 월세 시민이 공공임대에 사는지 (시민마다 고정, 시도 몫, 추정) */
export function publicRent(n, regId, tn = tenureOf(n, regId)) {
  if (tn !== '전세' && tn !== '월세') return false;
  const p = PUBLIC_SIDO[regId === 'gangnam' ? 'seoul' : regId] ?? PUBLIC_NAT;
  let h = fnv((n?.uuid || n?.name || '') + '#pub'); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = (h ^ (h >>> 16)) >>> 0; /* 점유 형태 해시와 섞이지 않게 */
  return (h % 10007) / 10007 < p / 100;
}
