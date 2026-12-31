// Yeongcheon Market (영천시장, 서대문구 영천동), numbers only: the line of the lane, what hangs over it, prices and hours. No THREE, so tests can read it.
//   Seen by eye in: Seoul Sarang of September 2023 (mediahub.seoul.go.kr/archives/2009077), the article of 2014 (archives/185240), Kakao road view of
//   June 2026 at both mouths and of July 2026 on the west side. No picture is kept. From those: both gates, the two floors, the cream wall and the
//   blue sheet roofs. Sizes and the red stretch of floor: estimates (추정). The shops and their signs: yeongcheon-signs.js.
const { hypot, atan2, max, min, floor, sin } = Math;
/** middle of the lane, north to south */
export const LINE = [[-1540, -520.5], [-1520.2, -500.8], [-1500.4, -480.2], [-1480.2, -460.3], [-1458.3, -439.3], [-1440.6, -421.9], [-1420.8, -402.8], [-1401.7, -384.2], [-1381.1, -368], [-1362.6, -353.3]];
const LEG = LINE.slice(1).map((b, i) => { const a = LINE[i], l = hypot(b[0] - a[0], b[1] - a[1]); return { a, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; });
export const LONG = LEG.reduce((s, q) => s + q.l, 0);
/** the point s metres from the north end and `off` metres towards the west side (off < 0: east side). yaw: facing the lane from there */
export function at(s, off = 0) {
  let i = 0, d = s; while (i < LEG.length - 1 && d > LEG[i].l) d -= LEG[i++].l;
  const { a, u } = LEG[i], n = [-u[1], u[0]], k = off < 0 ? 1 : -1;
  return { x: a[0] + u[0] * d + n[0] * off, z: a[1] + u[1] * d + n[1] * off, yaw: atan2(n[0] * k, n[1] * k), u, n };
}
/** the nearest place on the line: { s, off } */
export function where(x, z) {
  let best = null, s = 0;
  for (const { a, l, u } of LEG) { const px = x - a[0], pz = z - a[1], t = max(0, min(l, px * u[0] + pz * u[1])), d = hypot(px - u[0] * t, pz - u[1] * t); if (!best || d < best.d) best = { d, s: s + t, off: -px * u[1] + pz * u[0] }; s += l; }
  return best;
}
export const chance = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

/** floor: grey and worn inside, red-brown paint towards the big road and at the north mouth */
export const FLOOR = { half: 2.95, apron: 8, red: [[0, 9], [177, LONG + 9]] };          // apron: how far it runs out to the pavement of the big road
/** outer walls and sheet roofs where the map has no building: [from, to, side, distance] */
export const WALLS = [[1.5, 46, 1, 5.75], [214, 238, 1, 5.75]];
export const SHEETS = [[57, 88.5, 1, 4.95, 7.9], [76, 103, -1, 4.95, 7.7]];
/** stretches that belong to the doughnut shop and the snack counter: [from, to, side] */
export const FRONT = 3.2;          // metres from the middle of the lane to their counters
export const SHOPS = { twist: [2.9, 10.5, -1], snack: [55.4, 61.6, -1] };          // 달인꽈배기 and 영천떡볶이야, where the shop data has them

/** ground the market needs for itself: the lane, my two shops with the queue in front, the fruit at both mouths */
export function taken(x, z, h = 0) {
  const { d, s, off } = where(x, z); if (h > 4.9 || d > 8 || s <= 0 && d > 3 || s >= LONG && d > 5) return false;
  return Math.abs(off) < FLOOR.half || Object.values(SHOPS).some(([a, b, q]) => q * off > 0 && s > a - .4 && s < b + .4) || s < 2 || s > LONG - 1;
}

// faces of public/data/sign-fonts, in the order of sign-brands.json
export const FACE = { heavy: 1, round: 2, brush: 3, serif: 4, square: 5, pen: 6, black: 8, gothic: 9, light: 10, myeongjo: 11, fat: 12, writing: 13, retro: 15 };
/** the open shops on both sides, for shopRow (kit/row.js): one after the other as in yeongcheon-signs.js. Their counters come to 1.85 m from the middle: the photographs show about 3.5 m left to walk. */
export const ROW = { id: 'yeongcheon', line: LINE, half: 3.85, depth: 1.35, out: 1.2, along: 1, fascia: { y: 2.56, h: .78 } };

/** cloth over the lane (CLOTH in yeongcheon-signs.js), read from both ways: boards for kit/signs.js. y(s, off): ground */
export const across = (list, y) => list.flatMap(q => { const p = at(q.s); return [1, -1].map(k => ({ x: p.x, y: y(q.s, 0) + q.y, z: p.z, yaw: atan2(p.u[0] * k, p.u[1] * k), w: q.w, h: q.h, parts: q.parts })); });

// ---- hours and prices. Doughnuts: 2023 prices of the magazine, weekdays 7:00 to 15:30 (koreatodo.com). The market itself 8 to 21 h.
export const marketOpen = h => h >= 8 && h < 21;
/** day: 0 Sunday */
export const twistOpen = (h, day) => day !== 0 && h >= 7 && h < 15.5;
export const SELL = { twist: { name: '꽈배기', n: 3, won: 1000 }, rice: { name: '찹쌀도넛', n: 5, won: 1000 }, bean: { name: '팥도넛', n: 2, won: 1000 } };
export const SNACK = { won: 4000, bites: 6 };          // a plate of rice cakes, estimate
/** the baker turns a rope of dough exactly seven times (article of 2014) */
export const TURNS = 7;
export const grade = n => { const d = Math.abs(n - TURNS); return d < .3 ? 'best' : d < 1 ? 'good' : n < TURNS ? 'loose' : 'tight'; };
