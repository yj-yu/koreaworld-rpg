// K-패스(전국 대중교통비 환급, 국토교통부, 2024-05 시작; 2026-01부터 '모두의 카드' 정액 환급 같이)
// 한 달 동안 교통카드로 낸 시내버스, 도시철도 요금에서 다음 달에 돌려준다. 시스템이 정률형과 정액형(모두의 카드) 가운데 큰 쪽을 준다.
//  정률형: 월 15번 이상 탔을 때 60번까지 낸 요금의 일정 비율. 일반 20 %, 청년(만 19~34세), 어르신(만 65세 이상) 30 %.
//    출퇴근 시차 이용(05:30~06:30, 09:00~10:00, 16:00~17:00, 19:00~20:00)은 2026-12까지 30 %p 더 (카드고릴라 2026-11-30 정리, 대한민국 정책브리핑).
//  정액형 일반 모두의 카드: 한 달 이용금액이 기준금액을 넘으면 넘는 몫을 모두 돌려줌. 수도권 62,000(청년, 어르신 55,000), 일반 지방권 55,000(50,000).
//    인구감소지역은 더 낮음: 우대지원지역 50,000(45,000), 특별지원지역 45,000(40,000) (카드고릴라 2026-12 정리). 플러스형(GTX 등)은 뺌.
//    권역은 탄 곳이 아니라 주민등록 주소지로 정함(모두의카드 지역 기준금액 안내, 2026-12 확인). 깃든 시민은 사는 시군구(kpassHome)로,
//    주소가 없는 나의 캐릭터와 시도를 모르는 시민은 그달 탄 곳으로 봄(추정). 시군 이름은 아동수당과 같은 표(kr-paycheck.js caDecline).
//    그 안내의 우대 목록(44곳)에 없는 부산, 대구의 자치구 5곳은 일반 지방권으로 둠(국토교통부 원문 명단은 못 봄, 추정).
//    2026-10 인구감소지역 재지정(92곳)이 이 권역에 언제 반영되는지는 확인하지 못해 앞 명단 그대로 둠
//  다자녀, 저소득 비율은 깃든 시민 자료에 없어 쓰지 않음. 만 12세 이하는 대상 아님.
//  청소년(만 13~18세)은 2026-12-01부터 일반과 같은 정률 20 %, 정액 기준금액 (카드고릴라 2026-12 정리).
//  서울 기후동행패스(2026-09-01부터 기후동행카드를 바꿈, 서울시 미디어허브 Q&A): 서울시민은 모두의 카드 위에 청년 나이를 만 39세까지 넓힘.
//    깃든 시민은 주소로, 주소를 모르면 그달 서울에서 한 번이라도 탔을 때 서울시민으로 봄 (단순화). 따릉이 연계는 아직 없음.
//  실제 환급은 다음 달 카드사 마일리지, 청구 할인으로 들어오지만 게임은 다음 달 첫 승차 때 지갑에 넣는다 (단순화).
import { caDecline } from './kr-paycheck.js';
export const KPASS = {
  minTrips: 15, maxTrips: 60,
  rate: { gen: .2, young: .3, elder: .3, teen: .2 },
  teenFrom: '2026-12',
  peak: { add: .3, until: '2026-12-31', h: [[5.5, 6.5], [9, 10], [16, 17], [19, 20]] },
  cap: { metro: { gen: 62000, young: 55000, elder: 55000, teen: 62000 }, local: { gen: 55000, young: 50000, elder: 50000, teen: 55000 },
    pref: { gen: 50000, young: 45000, elder: 45000, teen: 50000 }, special: { gen: 45000, young: 40000, elder: 40000, teen: 45000 } },
  metroSido: ['서울', '인천', '경기'],
  seoulPass: { from: '2026-09', youngMax: 39 },
};
const kst = t => { const d = new Date(t + 9 * 36e5); return { m: d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'), day: d.toISOString().slice(0, 10) }; };
export const monthKey = (t = Date.now()) => kst(t).m;
// 사는 곳 -> { zone: 기준금액 권역(KPASS.cap 키), seoul: 서울시민인가 }. n: 깃든 시민. 시도를 알 수 없으면 null (탄 곳으로 봄)
const SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)/;
export function kpassHome(n) {
  const at = String(n?.region || n?.district || '').trim(), sido = SIDO.exec(at)?.[1];
  if (!sido) return null;
  const low = /^(부산|대구)/.test(at) && !/군위군/.test(at) ? '' : caDecline(at);
  return { zone: low || (KPASS.metroSido.includes(sido) ? 'metro' : 'local'), seoul: sido === '서울' };
}
// 나이 -> 환급 구분 (null이면 대상 아님)
// home: kpassHome 값. s(그달 기록)를 주면 서울 기후동행패스 청년 나이(만 39세까지)도 본다
export const kpassCat = (age, s, home = null) => !(age >= 19) ? (age >= 13 ? ((s?.m ?? monthKey()) >= KPASS.teenFrom ? 'teen' : null) : age >= 0 ? null : 'gen') : age <= ((home ? home.seoul : s?.seoul) && s?.m >= KPASS.seoulPass.from ? KPASS.seoulPass.youngMax : 34) ? 'young' : age >= 65 ? 'elder' : 'gen';
// 출퇴근 시차 시간(게임 시각 h)이고 그 날짜에 아직 운영 중이면 참
export const peakShift = (h, t = Date.now()) => kst(t).day <= KPASS.peak.until && KPASS.peak.h.some(([a, b]) => h >= a && h < b);
// 한 번 탄 것을 더한다. s: { m, trips: [[원, 시차?]...], won, metro }. 달이 바뀌었으면 { done: 지난달 s }를 돌려준다
export function kpassAdd(s, won, h, sido, t = Date.now()) {
  const m = monthKey(t); let done = null;
  if (!s || s.m !== m) { if (s?.trips?.length) done = s; s = { m, trips: [], won: 0, metro: false }; }
  if (won > 0) { if (s.trips.length < 200) s.trips.push([won, peakShift(h, t) ? 1 : 0]); s.won += won; }
  if (KPASS.metroSido.includes(sido)) s.metro = true;
  if (sido === '서울') s.seoul = true;
  return { s, done };
}
// 지난달 환급 금액 { won, kind: 'rate'|'cap'|null, n }
export function kpassRefund(s, cat, home = null) {
  if (!s || !cat || !s.trips?.length) return { won: 0, kind: null, n: s?.trips?.length || 0 };
  const n = s.trips.length, base = KPASS.rate[cat] ?? KPASS.rate.gen;
  const rate = n >= KPASS.minTrips ? s.trips.slice(0, KPASS.maxTrips).reduce((a, [w, p]) => a + w * (base + (p ? KPASS.peak.add : 0)), 0) : 0;
  const capW = KPASS.cap[home?.zone ?? (s.metro ? 'metro' : 'local')][cat] ?? KPASS.cap.local.gen, cap = Math.max(0, s.won - capW);
  const r = Math.max(rate, cap), won = Math.floor(r / 10) * 10;
  return { won, kind: won <= 0 ? null : cap > rate ? 'cap' : 'rate', n };
}
