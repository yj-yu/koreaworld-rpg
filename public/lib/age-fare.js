// 나이별 교통카드 요금 (city-interact.json fare.age 표): 개찰구(city-interact)와 휴대폰 지하철 앱이 같이 쓴다.
// 만 6세 미만 무료, 어린이 6~12, 청소년 13~18, 어르신 무임 나이는 시도 표(region[시도][bus|subway] = [[해, 나이]...])가 있으면 그해 값,
// 없으면 도시철도 65세(노인복지법), 버스는 유료. childFree: 그 시도 어린이 무료 수단, youthFree: 청소년(13~18)도 무료인 수단. sgg(시군구 이름)를 주면 A.city 표의 시군구 무료도(from 날짜부터).
// 돌려줌 { cat: 'free'|'child'|'youth', n } 또는 null(어른 요금, 나이 모름 포함)
// 시군구 어린이 무료(A.city[시군구 앞부분] = { childFree, from }), 창원시 2027-01-01부터
const cityFree = (A, K, sgg, t) => !!sgg && !!A.city && Object.entries(A.city).some(([k, v]) => k !== 'note' && sgg.startsWith(k) && v.childFree?.includes(K) && !(v.from > new Date(t + 9 * 36e5).toISOString().slice(0, 10)));
export function ageFareOf(A, kind, age, sido, t = Date.now(), sgg = null) {
  const a = +age;
  if (!(a >= 0) || !A) return null;
  const K = kind === 'busNight' ? 'bus' : kind, RS = A.region?.[sido], R = RS?.[K], y = new Date(t + 9 * 36e5).getUTCFullYear();
  const eAge = R ? (R.filter(([yy]) => yy <= y).at(-1) ?? R[0])[1] : A[kind]?.elder === 0 ? 65 : Infinity;
  const free = a < 6 || a >= eAge || a <= 12 && (!!RS?.childFree?.includes(K) || cityFree(A, K, sgg, t)) || a >= 13 && a <= 18 && !!RS?.youthFree?.includes(K), cat = free ? 'free' : a <= 12 ? 'child' : a <= 18 ? 'youth' : null, n = free ? 0 : A[kind]?.[cat];
  return cat && n != null ? { cat, n } : null;
}

// 전국 시군구(data/gov/korea-gov.json units 중심점, 면적)에서 가장 가까운 곳: 중심까지 거리를 면적의 제곱근으로 나눠 큰 군이 넓게 차지하게(추정, 경계 자료 없음)
export function sggOf(U, la, lo) { let b = null, bd = Infinity; for (const u of U || []) { const q = Math.hypot(u.lat - la, (u.lon - lo) * 0.81) / Math.sqrt(u.area || 100); if (q < bd) { bd = q; b = u; } } return b?.name ?? null; }
// 시군 버스 전면 무료(FB = city-interact.json fare.freeBus { 시군 이름: 시작 날짜 }): 그 날짜부터 누구나 0원
export function freeBusAt(FB, sgg, t = Date.now()) { return flatBusAt(FB, sgg, t) === 0; }
// 시군 버스 한 가지 요금(원) 또는 null: 값이 날짜 글이면 그날부터 0원, [{ from, won }...] 배열이면 지난 것 가운데 마지막 단계(예: 100원 버스, 1,000원 단일요금 뒤 무료)
export function flatBusAt(FB, sgg, t = Date.now()) { const d = sgg && FB?.[sgg], day = new Date(t + 9 * 36e5).toISOString().slice(0, 10); if (typeof d === 'string') return d <= day ? 0 : null; if (!Array.isArray(d)) return null; let w = null; for (const x of d) if (x.from <= day) w = x.won; return w; }
