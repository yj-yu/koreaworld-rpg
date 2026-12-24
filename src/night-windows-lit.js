// night window occupancy (main thread, tests): split from night-windows.js so the worker bundle does not carry it. Re-exported there.
export const WINDOW_LIGHT_RATES = {
  noon: [0, 0, 0, 0.20], sunset: [0.48, 0.15, 0.72, 0.90],
  night: [0.20, 0.20, 0.22, 0.86], morning: [0.14, 0.06, 0.54, 0.62],
};

// 한국 시간(KST 0~24시)별 추정 점등률 곡선 [주거 기본, 주거 편차, 업무/상가 위층, 1층 상가] (실측 아님, 추정)
// 업무: 평일 19:30에 절반쯤, 21시에 4할쯤 켜지고 23시 무렵 대부분 소등(일부 야근 층 잔류), 주말은 크게 감광
// 주거: 19~22:30 피크 후 23~02시 점진 취침, 새벽 최소 점등, 06~08:30 기상
const CURVE = [
  [0, 0.22, 0.16, 0.11, 0.50], [1, 0.10, 0.10, 0.08, 0.30], [2, 0.05, 0.06, 0.06, 0.22],
  [5, 0.04, 0.05, 0.06, 0.18], [6.5, 0.15, 0.08, 0.24, 0.34], [7.5, 0.18, 0.08, 0.48, 0.58],
  [9, 0.04, 0.03, 0.18, 0.30], [10, 0, 0, 0, 0.20], [16.5, 0, 0, 0, 0.20],
  [18, 0.36, 0.14, 0.70, 0.88], [19.5, 0.54, 0.16, 0.55, 0.94], [21, 0.56, 0.16, 0.40, 0.92],
  [22.5, 0.50, 0.16, 0.22, 0.86], [23, 0.42, 0.16, 0.13, 0.78], [24, 0.22, 0.16, 0.11, 0.50],
];
// 쉬는 날(토, 일, 공휴일) 프리셋 점등률: 업무 층은 대부분 소등(windowRatesForHour weekend와 같은 식)
export const restRates = r => [r[0], r[1], +Math.min(r[2], 0.05 + r[2] * 0.22).toFixed(3), r[3]];
// 저녁 집, 1층 가게 불은 날이 어두워지면 켠다: 그 날 해 지는 시각(set, KST 시)이 곡선이 가정한 SET_REF보다 늦으면 저녁 오름을 늦추고
// 이르면 당긴다(14~20시 다 옮기고 22시까지 줄여 0, 최대 -1.5 ~ +2시간). 업무 층은 근무 시각이라 그대로 (추정)
export const SET_REF = 18;
const at = h => { let a = CURVE[0], b = CURVE[CURVE.length - 1]; for (let i = 1; i < CURVE.length; i++) if (h <= CURVE[i][0]) { a = CURVE[i - 1]; b = CURVE[i]; break; } const t = b[0] > a[0] ? (h - a[0]) / (b[0] - a[0]) : 0; return [1, 2, 3, 4].map(k => a[k] + (b[k] - a[k]) * t); };
// 아침 집 불(4~10시)은 날이 밝으면 덜 켬: 해 뜬 지 30분 넘으면 RISE_LIT 몫만 (깨어 있는 집이라도 창 밝기만으로 충분, 추정)
export const RISE_LIT = .4;
// 빈집(미거주 주택) 비율 %: 2025 인구주택총조사(등록센서스) 표 46 시도별. 곡선은 서울(3.9 %) 기준이라 다른 시도 주거 창은 (100 - v) / (100 - 3.9)배 (추정)
export const VACANT = { 서울: 3.9, 부산: 9.5, 대구: 7.7, 인천: 7.7, 광주: 8.8, 대전: 6.3, 울산: 8.0, 세종: 8.7, 경기: 6.0, 강원: 13.4, 충북: 11.7, 충남: 12.7, 전북: 12.9, 전남: 15.2, 경북: 13.2, 경남: 11.1, 제주: 14.6 };
export const occK = sd => (VACANT[sd] != null ? (100 - VACANT[sd]) / (100 - VACANT.서울) : 1);
export function windowRatesForHour(hour, weekend = false, set = NaN, rise = NaN, occ = 1) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  let [rb, rs, of, rt] = at(h);
  if (Number.isFinite(set)) { const d = Math.max(-1.5, Math.min(2, set - SET_REF)), w = h >= 14 && h <= 20 ? 1 : h > 20 && h < 22 ? (22 - h) / 2 : 0; if (w) { const e = at(h - d * w); rb = e[0]; rs = e[1]; rt = e[3]; } }
  if (Number.isFinite(rise) && h >= 4 && h < 10) { const lt = Math.max(0, Math.min(1, h - rise - .5)), k = 1 - (1 - RISE_LIT) * lt; rb *= k; rs *= k; }
  if (weekend) {
    of = Math.min(of, 0.05 + of * 0.22); // 주말 오피스 대부분 소등(당직,관리 층만 일부 잔류)
    if (h >= 5.5 && h <= 8.5) rb *= 0.6; // 주말 이른 아침 주거 점등 완만
  }
  rb *= occ; rs *= occ; // 빈집 몫 (occK)
  return [+rb.toFixed(3), +rs.toFixed(3), +of.toFixed(3), +rt.toFixed(3)];
}

export function sample(seed, bay, floor) {
  let h = Math.imul(seed + 1, 73856093) ^ Math.imul(bay, 19349663) ^ Math.imul(floor, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) & 65535) / 65536;
}

export function windowLightProbability(kind, tod, seed, weekend = false) {
  const [base, spread, office, retail] = typeof tod === 'number' ? windowRatesForHour(tod, weekend) : (WINDOW_LIGHT_RATES[tod] ?? WINDOW_LIGHT_RATES.noon);
  if (kind === 'office') return office;
  if (kind === 'retail') return retail;
  return base + spread * sample(seed, 0, -17);
}

/** Use the building footprint vertex-average for the seed and the accumulated perimeter UV bay. */
export function isWindowLit(kind, tod, seed, bay, floor, weekend = false) {
  return sample(seed, bay, floor) < windowLightProbability(kind, tod, seed, weekend);
}
