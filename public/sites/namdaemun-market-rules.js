// Namdaemun Market: hours, goods and haggling, without a browser.
// Hours: shops 9:00 to about 18:00, many closed on Sunday (trvlogue.com/ko/namdaemun-market-guide), street stalls longer: they keep the
//   hours of the game's market sellers (lib/shop-hours.js, 9:30 to 21:30). Wholesale of children's clothes 22:30 to 5:00 on weekday nights
//   (yugacrew.com/crewletter/namdaemun-kids-clothes-market-hours). Every price and every per cent below is an estimate (추정).
import { hash } from '../journey/haggle-core.js';
export { hash };
export const NIGHT = [22.5, 5];
export const LATE = 18; // the shops close, the stalls of the street stay
/** 'day', 'eve' (only the late stalls), 'sun' (Sunday, fewer than half), 'night' (wholesale) or 'shut'. day: the stall hours [from, to] or null on New Year's Day and Chuseok; dow: 0 Sunday to 6 */
export function phase(h, day, dow) {
  if (!day) return 'shut'; if (h >= day[0] && h < day[1]) return dow === 0 ? h < LATE ? 'sun' : 'shut' : h < LATE ? 'day' : 'eve';
  // the night belongs to the day before it: none from Saturday evening to Sunday morning, nor in the small hours after Sunday
  const d = h < NIGHT[1] ? (dow + 6) % 7 : dow;
  return (h >= NIGHT[0] || h < NIGHT[1]) && d !== 6 && d !== 0 ? 'night' : 'shut';
}
export const isOpen = (q, p) => p === 'day' || p === 'eve' && q.late || p === 'sun' && q.sun || p === 'night' && q.night;
// Icons are those that ui/line-icons.js draws in the game's own style.
// kind: [icon, name, [good, won, keepsake?]...]; the third column is what one keeps
export const KINDS = {
  heap: ['🧣', '골라 골라 옷 더미', ['면 티셔츠', 5000], ['꽃무늬 고무줄 바지', 7000], ['두툼한 니트', 10000]],
  rack: ['👘', '걸어 둔 옷', ['체크 셔츠', 15000], ['기모 바지', 12000], ['누빔 점퍼', 25000]],
  hats: ['🛍', '모자', ['털모자', 7000], ['챙 넓은 모자', 10000], ['귀 덮는 모자', 12000]],
  socks: ['🧦', '양말', ['수면 양말', 3000], ['양말 열 켤레 묶음', 10000], ['덧신', 2000]],
  bags: ['🎒', '가방', ['시장 가방', 5000], ['천 가방', 12000], ['등산 배낭', 25000]],
  kids: ['👘', '아동복', ['아이 내복', 12000], ['멜빵바지', 18000], ['아이 한복', 45000]],
  ginseng: ['🌱', '인삼', ['홍삼 사탕', 5000], ['수삼 한 봉', 30000], ['인삼 절편', 25000]],
  gim: ['🌾', '김과 건어물', ['도시락 김 묶음', 5000], ['돌김 백 장', 15000], ['김 선물 상자', 20000]],
  kitchen: ['🍲', '그릇과 냄비', ['뚝배기', 6000], ['양은 냄비', 8000], ['수저 세트', 10000]],
  glasses: ['🔎', '안경', ['안경줄', 5000], ['돋보기', 10000], ['선글라스', 15000]],
  dolls: ['🪭', '한복 인형과 기념품', ['복주머니', 3000], ['부채', 5000], ['한복 인형', 15000]],
  camera: ['📷', '카메라', ['카메라 끈', 15000], ['필름 한 통', 18000], ['중고 필름 카메라', 120000]],
  shoes: ['🛍', '구두', ['구두 깔창', 3000], ['단화', 25000], ['가죽 구두', 45000]],
  snack: ['🍢', '떡볶이와 어묵', ['떡볶이 한 접시', 5000], ['어묵 꼬치와 국물', 1500], ['모둠 튀김', 5000]],
  toys: ['🎁', '장난감', ['말랑이 장난감', 2000], ['비눗방울 총', 5000], ['나무 블록', 12000]],
  scarf: ['🧣', '스카프', ['손수건', 2000], ['꽃무늬 스카프', 10000], ['겨울 목도리', 12000]],
};
/** sold only in its season: [kind, first month, last month, good, won] */
export const SEASON = [['socks', 11, 2, '털장갑', 5000], ['socks', 6, 8, '팔토시', 3000], ['hats', 6, 8, '밀짚모자', 8000], ['heap', 6, 8, '냉장고 바지', 5000], ['scarf', 11, 2, '넥워머', 6000]];
/** eaten at the counter, so never in the bag, and nobody haggles over a plate */
export const EATEN = ['snack'];
export const goodsOf = (kind, month) => [...KINDS[kind].slice(2), ...SEASON.filter(([k, a, b]) => k === kind && (a <= b ? month >= a && month <= b : month >= a || month <= b)).map(r => [r[3], r[4]])];
/** wholesale at night: only children's clothes and racks, five of a kind at 6/10 of the price, no haggling */
export const BULK = { kinds: ['kids', 'rack'], n: 5, rate: .6 };
export const bulk = won => Math.round(won * BULK.rate * BULK.n / 1000) * 1000;

/** how the seller feels today: 0 firm, 1 so so, 2 merry. One can see it on the face, the number is not told. */
export const mood = (stall, day) => hash('mood' + stall + '|' + day) % 3;
export const MOOD = [0, 4, 8];
/** the reasons for a lower price: [[words, per cent]...]. ctx: { hour, open: [from, to], n, cash, days (earlier days with a purchase), wet } */
export function reasons({ hour, open, n = 1, cash = false, days = 0, wet = false }) {
  const r = [['물어봐 준 값', 5]];
  if (hour >= open[0] && hour < open[0] + 1) r.push(['마수걸이 첫 손님', 7]); else if (hour >= open[1] - 1.5 && hour < open[1]) r.push(['문 닫기 전 떨이', 7]);
  if (n >= 3) r.push(['세 개를 한꺼번에', 8]);
  if (cash) r.push(['현금', 5]);
  if (days) r.push(['단골', Math.min(6, days * 2)]);
  if (wet) r.push(['궂은 날 와 준 손님', 4]);
  return r;
}
export const ASKS = [10, 20, 30, 40];
const round = won => Math.max(500, Math.round(won / 500) * 500);
/** one try: { ok, pct, won, fit }. Up to the limit: yes. Up to 6 over it: the seller meets one at the limit. More: the marked price. */
export function haggle(ask, list, why, moodNo) {
  const lim = why.reduce((a, r) => a + r[1], 0) + MOOD[moodNo], pct = ask <= lim ? ask : ask <= lim + 6 ? lim : 0;
  return { ok: pct > 0, met: pct > 0 && ask > lim, pct, won: pct ? Math.min(list, round(list * (1 - pct / 100))) : list, fit: pct > 0 && lim - pct < 10 };
}
/** the stall with the bargain of the day: one of n, and what its first good costs then */
export const bargain = (n, day) => n ? hash('bargain' + day) % n : -1;
export const BARGAIN_WON = 1000;
