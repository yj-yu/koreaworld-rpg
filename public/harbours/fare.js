// 여객선 뱃삯(원). 노선의 fare는 평일 어른 요금이고 터미널 이용료가 들어 있다 (ports.js). 나이, 사는 곳, 주말과 공휴일에 따라 낼 돈을 셈한다.
//   나이: 중고생(만 12~18세) 10 %, 65세 이상 20 %, 어린이(만 12세 미만) 50 % 할인, 돌 전 아기는 무료. 할인과 할증은 터미널 이용료(어른 1,500원, 어린이 750원)를
//     뺀 운임에 붙는다. 울릉크루즈 운임표(2026-09)와 고려고속훼리 백령 운임(2026-11 정리)이 이 셈과 맞는다.
//   주말, 공휴일: 10 % 할증(인천항 연안여객터미널 운임 안내). 다른 노선도 같다고 본다(추정).
//   인천 i-바다패스: 인천시민은 인천 섬 노선에서 편도 어른 1,500원, 중고생 1,050원, 어린이 600원. 2027년에도 기본 1,500원은 두기로 했고,
//     터미널 이용료와 유류할증료를 시민이 내게 하는 안은 2026-11에 검토 중이라 넣지 않았다.
//   울릉군민: 편도 7,000원(경북도민일보 2025-12-29). 나이 할인은 알 수 없어 한 가지로 둔다(추정).
//   포항시민: 울릉 노선 평일 20 %, 주말 10 % 할인(2026-12-23 협약). 나이 할인과 겹치지 않고 큰 쪽만 준다고 본다(추정).
// 넣지 않은 것: 유류할증료(달마다 바뀜), 다른 시도민 지원(인천은 2026-07부터 멈춤, 울릉 겨울 지원은 1박과 예산 조건), 전남 섬 주민 1,000원(사는 섬을 알 수 없음).
// 크루즈선은 여객선 운임 규칙이 아니라 어른 추정값 그대로 둔다.
export const FERRY = { fee: { adult: 1500, child: 750 }, off: { youth: .1, elder: .2, child: .5 }, rest: .1,
  incheon: { adult: 1500, youth: 1050, elder: 1500, child: 600 }, ulleung: 7000, pohang: { from: '2026-12-23', wd: .2, rest: .1 } };
/** 나이 구분. 나이를 모르면 어른 */
export const ferryAge = age => (age == null || !(+age >= 0) ? 'adult' : age < 1 ? 'baby' : age < 12 ? 'child' : age < 19 ? 'youth' : age >= 65 ? 'elder' : 'adult');
/**
 * 낼 뱃삯 { won, who }. who: 거주지 요금이면 'incheon' | 'ulleung' | 'pohang', 아니면 null
 * l: 노선(ports.js LINES), e: 떠나는 쪽 (0 = a, 1 = b), n: 깃든 시민({ age, region | district }), rest: 주말이나 공휴일인가, day: 'YYYY-MM-DD'
 */
export function ferryFare(l, e = 0, n = null, { rest = false, day = '' } = {}) {
  const base = e && l.back != null ? l.back : l.fare; if (l.ship) return { won: base, who: null };
  const cat = ferryAge(n?.age); if (cat === 'baby') return { won: 0, who: null };
  const home = String(n?.region || n?.district || '').trim(), fee = l.fee?.[e] ? FERRY.fee.adult : 0, own = fee && cat === 'child' ? FERRY.fee.child : fee;
  let off = FERRY.off[cat] ?? 0, who = null;
  const P = FERRY.pohang, city = l.pass === 'ulleung' && /포항시/.test(home) && day >= P.from ? (rest ? P.rest : P.wd) : 0;
  if (city > off) { off = city; who = 'pohang'; }
  let won = Math.round(((base - fee) * (1 - off) * (rest && !l.flat ? 1 + FERRY.rest : 1) + own) / 100) * 100;
  const flat = l.pass === 'incheon' && /^인천/.test(home) ? FERRY.incheon[cat] : l.pass === 'ulleung' && /울릉군/.test(home) ? FERRY.ulleung : Infinity;
  if (flat < won) { won = flat; who = l.pass; }
  return { won, who };
}
