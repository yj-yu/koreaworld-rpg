// The rules of the Myeongdong food crawl, without a browser: batches, orders ahead, taste, what the seller remembers.
// Prices of 2026. Ranges read: lobster 15,000 to 20,000, tornado potato 3,000 to 6,000, egg bread and hotteok 1,500 to 3,000
//   (creatrip.com/en/blog/15189, treksplorer.com/myeongdong-night-market-seoul), "a single skewer easily exceeds 5,000"
//   (en.fnnews.com 202603241815363607). Mochi and juice prices are estimates (추정), and so is every time and score here.
const { min, max, round, floor } = Math;
export const FOODS = [
  { id: 'potato', ko: '회오리감자', en: 'Tornado Potato', ja: 'トルネードポテト', zh: '旋风土豆', won: 5000, icon: '🥔', hot: 1, bites: 5, ink: '#5b2b12', bg: '#ffc93c' },
  { id: 'lobster', ko: '랍스터 치즈구이', en: 'Lobster & Cheese', ja: 'ロブスターチーズ焼き', zh: '芝士烤龙虾', won: 18000, icon: '🦞', hot: 1, bites: 5, ink: '#fff3d6', bg: '#a8201a' },
  { id: 'egg', ko: '계란빵', en: 'Egg Bread', ja: 'たまごパン', zh: '鸡蛋面包', won: 3000, icon: '🍳', hot: 1, bites: 3, ink: '#4a2a14', bg: '#ffe7a8' },
  { id: 'hotteok', ko: '씨앗호떡', en: 'Seed Hotteok', ja: 'ホットク', zh: '韩式糖饼', won: 3000, icon: '🥞', hot: 2, bites: 4, ink: '#fff1cf', bg: '#c4561a' },
  { id: 'chicken', ko: '닭꼬치', en: 'Chicken Skewer', ja: 'タッコチ', zh: '烤鸡肉串', won: 5000, icon: '🍢', hot: 1, bites: 5, ink: '#ffe9b8', bg: '#3a2420' },
  { id: 'mochi', ko: '딸기 모찌', en: 'Strawberry Mochi', ja: 'いちご大福', zh: '草莓大福', won: 4000, icon: '🍓', hot: 0, bites: 2, ink: '#b3203c', bg: '#ffe3e8' },
  { id: 'juice', ko: '석류 주스', en: 'Pomegranate Juice', ja: 'ザクロジュース', zh: '鲜榨石榴汁', won: 5000, icon: '🧃', hot: 0, bites: 4, ink: '#fff', bg: '#8c1233' },
];
// Strawberries are a crop of December to May here; the rest of the year the same cart wraps green grapes.
export const GRAPE = { ko: '샤인머스캣 모찌', en: 'Shine Muscat Mochi', ja: 'マスカット大福', zh: '青提大福', icon: '🍇', ink: '#36561c', bg: '#eaf5cf' };
export const berries = month => month === 12 || month <= 5;
// These two are sold by the counters that were here before (city-interact 'street'); the card counts them as well.
export const OTHERS = [['떡볶이', '🌶️'], ['어묵 꼬치', '🍢']];

/** carts of the street model (row of seoul-markets.json `all`) that sell the food above: [cart, food] */
export const CARTS = [[0, 0], [2, 3], [3, 4], [5, 1], [6, 5], [12, 2], [13, 3], [15, 1], [16, 4], [21, 6], [24, 0], [27, 3], [30, 1], [35, 2], [36, 5], [39, 4], [41, 6], [42, 0], [44, 1], [45, 3], [46, 4], [48, 5], [51, 2], [54, 0]];

export const hash = n => ((Math.imul(n + 1, 2654435761) ^ (n + 1) * 97) >>> 0) / 4294967296;

// ---- one batch after another: it cooks, comes out, and cools on the counter
export const COOK = 16, BATCH = 80;
/** t: seconds. answers { left: seconds until the batch comes out (0 when out), fresh: 0 to 1, next: seconds to the next one } */
export function batch(stall, t, out = {}) {
  const p = (t + hash(stall) * BATCH) % BATCH;
  out.left = p < COOK ? COOK - p : 0; out.fresh = p < COOK ? 0 : p < COOK + 14 ? 1 : max(.15, 1 - (p - COOK - 14) / 50); out.next = p < COOK ? COOK - p : BATCH - p + COOK;
  return out;
}
/** the cart people line up at changes every day */
export const favourite = day => floor(hash(day * 7 + 3) * CARTS.length) % CARTS.length;
/** orders ahead of yours. The street is fullest from 18 to 21 h; rain thins it out. */
export function ahead(stall, hour, day, wet = false) {
  const rush = hour >= 18 && hour < 21 ? 1 : hour >= 17 && hour < 22 ? .6 : .3, n = stall === favourite(day) ? 3 + rush * 3 : hash(stall + floor(hour * 2) * 31 + day) * 2.4 * rush;
  return round(n * (wet ? .5 : 1));
}
export const EACH = 5; // seconds of cooking for one order ahead

// ---- taste
const FIT = { // what cold, heat and wet air do to each: cold at 5 degrees or less, heat from 26
  potato: { cold: .1, heat: 0, wet: -.7, dry: .5 }, lobster: { cold: .4, heat: 0, wet: 0, dry: .4 }, egg: { cold: .7, heat: -.2, wet: .3, dry: .2 },
  hotteok: { cold: .9, heat: -.8, wet: .5, dry: 0 }, chicken: { cold: .3, heat: .1, wet: 0, dry: .4 }, mochi: { cold: .3, heat: .2, wet: 0, dry: .3 }, juice: { cold: -.6, heat: .9, wet: -.2, dry: .3 },
};
/** o: { fresh, temp, wet, burnt, late } -> { stars: 1 to 5 in halves, why }. why names the note to show. */
export function taste(id, o) {
  const F = FIT[id], cold = o.temp <= 5, heat = o.temp >= 26, w = (cold ? F.cold : heat ? F.heat : 0) + (o.wet ? F.wet : F.dry);
  const raw = 2.7 + 1.6 * o.fresh + w - (o.burnt ? 1 : 0) - (o.late ? .7 : 0), stars = min(5, max(1, round(raw * 2) / 2));
  const why = o.burnt ? 'burnt' : o.late || o.fresh < .45 ? 'stale' : w >= .7 && (cold || heat || o.wet) ? 'weather' : w <= -.4 ? 'wrong' : 'good';
  return { stars, why };
}
/** how the food in the hand is: 'hot' burns, 'now' is right, 'late' has gone cold. held: seconds since it was handed over */
export const heat = (hot, fresh, held) => hot && fresh > .6 && held < (hot > 1 ? 7 : 3) ? 'hot' : held > 50 ? 'late' : 'now';

/** what a seller says to somebody who has been there n times, the last time days ago */
export const greeting = (n, days) => n === 0 ? 'first' : n >= 3 ? 'regular' : days > 0 ? 'back' : 'again';
/** a regular gets one more bite on every third visit */
export const extra = n => n > 0 && n % 3 === 0;
export const starText = s => '★'.repeat(floor(s)) + (s % 1 ? '☆' : '');
