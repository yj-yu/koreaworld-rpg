// 해 뜨고 지는 시각 (KST 시, 소수). NOAA 근사식(대기 굴절 0.833도 포함), 오차 1~2분.
// 날짜는 실제 달력(한국 날짜), 위치는 위도, 경도. 같은 날, 0.1도 칸은 캐시.
const RAD = Math.PI / 180, C = new Map();
export function sunTimes(lat = 37.5665, lon = 126.978, t = Date.now()) {
  const day = Math.floor((t + 9 * 36e5) / 864e5), key = day * 1e8 + Math.round(lat * 10) * 1e4 + Math.round(lon * 10);
  let r = C.get(key); if (r) return r;
  if (C.size > 64) C.clear();
  // 그 날 KST 정오 기준 율리우스 세기
  const jc = (day + 0.125 - 10957.5) / 36525; // day는 1970-01-01부터 날 수, 정오 KST = UTC 03시, J2000 = 10957.5
  const L0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360, M = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
  const Cq = Math.sin(M * RAD) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * jc) + Math.sin(3 * M * RAD) * 0.000289;
  const lam = L0 + Cq - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * jc) * RAD);
  const eps0 = 23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos((125.04 - 1934.136 * jc) * RAD);
  const dec = Math.asin(Math.sin(eps * RAD) * Math.sin(lam * RAD));
  const y = Math.tan(eps / 2 * RAD) ** 2;
  const eqT = 4 / RAD * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
  const cosH = (Math.cos(90.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
  const ha = Math.acos(Math.max(-1, Math.min(1, cosH))) / RAD, noon = (720 - 4 * lon - eqT) / 60 + 9;
  r = { rise: noon - ha / 15, set: noon + ha / 15, noon };
  C.set(key, r); return r;
}
// 하늘 프리셋 고르기: 시민 생활 시계(h)가 그 날 실제 해의 어느 때인지. 밤은 해 진 뒤 45분(해 아래 약 8.5도)부터.
//   시민박명(해 아래 6도, 약 30분)이 끝날 때까지는 하늘이 가로등 켜진 길보다 밝다.
//   돌려줌 'night' | 'morning' | 'noon' | 'sunset'
const NIGHT = 0.75;
export function sunPhase(h, lat, lon, t) {
  const { rise, set } = sunTimes(lat, lon, t), x = ((h % 24) + 24) % 24;
  return x < rise - NIGHT || x >= set + NIGHT ? 'night' : x < rise + 2.5 ? 'morning' : x >= set - 1.2 ? 'sunset' : 'noon';
}
// 24절기(태양 황경 15도마다, 춘분 0도): 그 한국 날짜(0시~24시 KST) 안에 황경이 15도 눈금을 넘으면 그 절기 이름. 저정밀 식이라
//   경계가 자정 몇 분 안이면 하루 어긋날 수 있음(추정). 2026 입춘 2/4, 하지 6/21, 입추 8/7, 동지 12/22, 2027 입추 8/8과 맞춤(tests/solar-terms.mjs)
export const TERMS = ['춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지', '소한', '대한', '입춘', '우수', '경칩'];
export function sunLon(ms) {
  const jc = (ms / 864e5 - 10957.5) / 36525, L0 = 280.46646 + jc * (36000.76983 + jc * 0.0003032), M = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const Cq = Math.sin(M * RAD) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * jc) + Math.sin(3 * M * RAD) * 0.000289;
  return (((L0 + Cq - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * jc) * RAD)) % 360) + 360) % 360;
}
export function solarTerm(t = Date.now()) {
  const d0 = Math.floor((t + 9 * 36e5) / 864e5) * 864e5 - 9 * 36e5, a = Math.floor(sunLon(d0) / 15), b = Math.floor(sunLon(d0 + 864e5) / 15);
  return a === b ? null : TERMS[b % 24];
}
// 그 해 어떤 절기의 한국 날짜 'MMDD' (없으면 null)
const TD = new Map();
export function termDay(y, name) {
  const k = y + name; if (TD.has(k)) return TD.get(k);
  let r = null;
  for (let ms = Date.UTC(y, 0, 1, 3); ms < Date.UTC(y + 1, 0, 1); ms += 864e5) if (solarTerm(ms) === name) { const d = new Date(ms + 9 * 36e5); r = String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); break; }
  TD.set(k, r); return r;
}
