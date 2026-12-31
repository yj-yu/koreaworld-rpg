// Jungbu dried fish market and Bangsan packaging market: hours, days off, what is sold and for how much. No drawing here (tests/market-jungbu.mjs).
//   Jungbu: some shops from before dawn, most until about 19:00 (visitor guides); closed on the first and third Sunday since March 2026 (banner at gate 1, road view June 2026).
//   Bangsan: weekdays, Saturday until the afternoon, closed on Sundays. The exact hours, all prices and which shop sells what are estimates (추정).
export const HOURS = { jungbu: [5, 19], bangsan: [8, 19], saturday: [8, 15] };
/** day: a Date whose UTC fields show Korean time (K.kst()) */
export function isOpen(part, hour, day) {
  const w = day.getUTCDay(), d = day.getUTCDate();
  if (part === 'jungbu') return !(w === 0 && (d <= 7 || d >= 15 && d <= 21)) && hour >= HOURS.jungbu[0] && hour < HOURS.jungbu[1];
  const [a, b] = w === 6 ? HOURS.saturday : HOURS.bangsan; return w !== 0 && hour >= a && hour < b;
}
// [id, name, won, xp-free note]. Prices per usual pack
export const GOODS = {
  anchovy: { name: '볶음용 멸치 한 봉지', won: 9000, trade: 'dried' }, pollack: { name: '황태채 한 봉지', won: 10000, trade: 'dried' }, squid: { name: '마른오징어 다섯 마리', won: 15000, trade: 'dried' }, laver: { name: '재래김 한 톳', won: 12000, trade: 'dried' },
  shrimp: { name: '건새우 한 봉지', won: 8000, trade: 'dried' }, jwipo: { name: '쥐포 열 장', won: 10000, trade: 'dried' }, kelp: { name: '다시마 한 봉지', won: 5000, trade: 'dried' }, gulbi: { name: '굴비 한 두름', won: 40000, trade: 'dried' },
  roe: { name: '명란젓 한 통', won: 20000, trade: 'dried' }, saeujeot: { name: '새우젓 한 통', won: 15000, trade: 'dried' },
  box: { name: '선물 상자와 리본', won: 4000, trade: 'pack' }, bags: { name: '비닐봉투 백 장', won: 3000, trade: 'pack' }, bubble: { name: '에어캡 한 롤', won: 7000, trade: 'pack' }, mould: { name: '초콜릿 몰드', won: 5000, trade: 'bake' }, flour: { name: '제빵용 밀가루', won: 4500, trade: 'bake' }, wall: { name: '벽지 한 롤', won: 12000, trade: 'paper' },
};
/** the soup stock errand: three things from three different stalls, once a day */
export const STOCK = ['anchovy', 'kelp', 'pollack'];
export const dayOf = d => d.toISOString().slice(0, 10);
