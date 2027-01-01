// Rules of the two market visits (no THREE, no DOM): what the food costs, how a mung bean pancake cooks and when it wants
// turning, and the brass coins of the Tongin lunch box.
// Prices of Gwangjang Market: bindaetteok 6,000 and tteokbokki 5,000 won as a visitor paid in September 2026, small gimbap about
// 3,000 won for ten pieces (2026 price guides). Noodles and mandu are estimates of the usual price there. Hours of the food lanes: 9 to 23, every day.
export const FOOD_OPEN = 9, FOOD_CLOSE = 23;
export const FOODS = {
  bindae: { name: '녹두빈대떡', won: 6000, unit: '한 장', bites: 5, dip: true, cook: 4.2, hot: true },
  gimbap: { name: '꼬마김밥', won: 3000, unit: '열 개', bites: 5, dip: true, cook: 1.6 },
  tteok: { name: '떡볶이', won: 5000, unit: '1인분', bites: 5, cook: 1.8, hot: true },
  noodle: { name: '손칼국수', won: 7000, unit: '한 그릇', bites: 6, cook: 3.4, hot: true, est: true },
  mandu: { name: '왕만두', won: 6000, unit: '한 접시', bites: 5, dip: true, cook: 2.0, hot: true, est: true },
  sundae: { name: '순대', won: 5000, unit: '1인분', bites: 5, dip: true, cook: 1.8, hot: true },
};
export const foodOpen = h => h >= FOOD_OPEN && h < FOOD_CLOSE;

// ---- turning pancakes. A side takes 4 to 5 minutes on a real griddle; here it goes about 25 times faster (a simplification).
export const CAKES = 6, GOLD = [7.2, 9.6], BURN = 12.5, GAP = 2.7, WAGE = { gold: 700, fair: 300 };
/** n cakes ladled on one after the other. on: second at which each is poured */
export const griddle = () => ({ t: 0, next: 0, cakes: Array.from({ length: CAKES }, (_, i) => ({ on: i * GAP, turned: null, grade: '' })) });
/** how brown the side below is at an age of a seconds: 0 batter, 1 golden, 2 burnt */
export const brown = a => a <= 0 ? 0 : a < GOLD[0] ? .85 * a / GOLD[0] : a < GOLD[1] ? .85 + .3 * (a - GOLD[0]) / (GOLD[1] - GOLD[0]) : Math.min(2, 1.15 + .85 * (a - GOLD[1]) / (BURN - GOLD[1]));
export const gradeOf = a => a < GOLD[0] - 2.2 ? 'raw' : a < GOLD[0] ? 'fair' : a <= GOLD[1] ? 'gold' : a < BURN ? 'fair' : 'burnt';
/** Turns the next cake in the row. Too soon ('raw'): it would tear, so it stays. Returns the grade or null */
export function turn(g) {
  const c = g.cakes[g.next]; if (!c) return null; const a = g.t - c.on; if (a <= 0) return null;
  const k = gradeOf(a); if (k === 'raw') return k; c.turned = g.t; c.grade = k; g.next++; return k;
}
/** time goes on. A cake nobody turned is taken off by the cook, returns its index then, else -1 */
export function cook(g, dt) { g.t += dt; const c = g.cakes[g.next]; if (c && g.t - c.on > BURN + 1.5) { c.turned = g.t; c.grade = 'burnt'; return g.next++; } return -1; }
export const griddleDone = g => g.next >= g.cakes.length;
export const wage = g => g.cakes.reduce((s, c) => s + (WAGE[c.grade] || 0), 0);

// ---- Tongin Market lunch box: brass coins of 500 won, at least 10,000 won (20 coins) the first time, coins that are left are paid
// back once 8,000 won are used. Coins are sold 11 to 15 on weekdays, 11 to 16 at the weekend. Closed on Mondays and the third Sunday of
// the month (since April 2026 by a visitor's notes of autumn 2026; older city pages say Tuesday). Coins per dish as seen in autumn 2026.
export const COIN = 500, SET = 20, USED_FOR_REFUND = 8000, SLOTS = 6;
export const DISHES = [
  { id: 'tteok', name: '기름떡볶이', coins: 5 }, { id: 'chicken', name: '닭강정', coins: 5 }, { id: 'jeon', name: '김치전', coins: 5 }, { id: 'japchae', name: '잡채', coins: 5 },
  { id: 'egg', name: '달걀말이', coins: 2 }, { id: 'pumpkin', name: '호박전 두 개', coins: 2 }, { id: 'mandu', name: '만두', coins: 6 }, { id: 'rice', name: '밥', coins: 2 },
];
export const dish = id => DISHES.find(d => d.id === id);
/** d: a Date whose UTC fields are Korean time. '' open, 'day' closed today, 'early', 'late' */
export function coinDesk(d, h) {
  const w = d.getUTCDay(); if (w === 1 || w === 0 && Math.ceil(d.getUTCDate() / 7) === 3) return 'day';
  return h < 11 ? 'early' : h >= (w === 0 || w === 6 ? 16 : 15) ? 'late' : '';
}
export const stallOpen = h => h >= 7 && h < 21;
export const newBox = () => ({ coins: 0, bought: 0, used: 0, food: [] });
export function buyCoins(b) { b.coins += SET; b.bought += SET; return SET * COIN; }
/** '' and the dish is in the box, or why not: 'coins', 'full' */
export function putIn(b, id) {
  const d = dish(id); if (!d) return 'none'; if (b.food.length >= SLOTS) return 'full'; if (b.coins < d.coins) return 'coins';
  b.coins -= d.coins; b.used += d.coins; b.food.push({ id, left: 2 }); return '';
}
export const cheapest = Math.min(...DISHES.map(d => d.coins));
/** won paid back for the coins that are left, 0 while too few are used */
export const refund = b => b.used * COIN >= USED_FOR_REFUND ? b.coins * COIN : 0;
export function giveBackCoins(b) { const w = refund(b); if (w) b.coins = 0; return w; }
/** one bite: takes from the first dish that has some, returns { id, slot } or null */
export function bite(b) { const i = b.food.findIndex(f => f.left > 0); if (i < 0) return null; b.food[i].left--; return { id: b.food[i].id, slot: i, last: !b.food.some(f => f.left > 0) }; }
