// 택시 시계외 할증: 탄 시도(또는 서울)의 경계 밖을 달리는 몫만큼 OUT.p 더 받음. 서울시 중형택시 요금 체계(news.seoul.go.kr/traffic/archives/1659):
//   시계외 구간 20 %, 심야 할증과 겹치면 합해 최대 60 %, 광명시(통합사업구역)는 시계외 아님. 다른 시도의 사업구역 밖 할증도 20 %로 어림(추정).
//   시군구는 data/gov/korea-gov.json units(중심점, 면적: lib/age-fare.js sggOf와 같은 셈)로 가름, 길은 곧은 선을 OUT_N 칸으로 나눠 봄(추정).
export const OUT_N = 10;
// 가장 가까운 시군구 단위(중심점 거리 / sqrt(면적)) 또는 null
export function unitOf(U, la, lo) { let b = null, bd = Infinity; for (const u of U || []) { const q = Math.hypot(u.lat - la, (u.lon - lo) * 0.81) / Math.sqrt(u.area || 100); if (q < bd) { bd = q; b = u; } } return b; }
// 출발 [la, lo]에서 도착까지 곧은 선 가운데 탄 시도 밖(면제 시군 제외) 몫 0..1
export function outShare(U, a, b, exempt = []) {
  const o = unitOf(U, a[0], a[1]); if (!o) return 0;
  let n = 0;
  for (let k = 1; k <= OUT_N; k++) { const f = (k - .5) / OUT_N, u = unitOf(U, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); if (u && u.short !== o.short && !(o.short === '서울' && exempt.includes(u.name))) n++; }
  return n / OUT_N;
}
// 요금: 미터 요금 base(할증 전)에 시계 안 몫은 심야 배율 nk, 밖 몫은 min(max, nk + p). 100원 단위
export function outFare(base, nk, sh, O = { p: .2, max: 1.6 }) { return Math.round(base * (nk * (1 - sh) + Math.min(O.max, nk + O.p) * sh) / 100) * 100; }
