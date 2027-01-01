// Plan and rules of the Noryangjin fish market (no THREE, no DOM): where the stalls, tables, walls and stairs are, when what is
// open, what the fish cost, how the auction runs. Metres in the frame of the building: x along it to the east, z to the lane in the
// south, y above the ground at its middle. The model of the outside (scripts/blender/gen_a67_noryangjin_fish_market.py) uses the same frame.
//
// From sources: the floors and what is on them, 4.95 m2 a stall, gates South 1 to 3, bays 01 to 36, columns A02 to A15 and C22 by the
// escalator, the colours of the signs, hours, auction times and prices (list with addresses and dates: the pull request of this file).
// Estimates (추정): the rows and aisles, which trade stands where, the rooms of the second floor, the weights, how far a price comes down.
import { numbersOf, EAT } from '../noryangjin-signs.js';
const { floor, max, min, round, hypot, sin, cos } = Math;
export const CENTRE = { x: -3552.7, z: 5745.4, ry: .197 };
const C = cos(CENTRE.ry), S = sin(CENTRE.ry);
export const toWorld = (x, z) => [CENTRE.x + x * C + z * S, CENTRE.z - x * S + z * C];
export const toPlan = (X, Z) => { const a = X - CENTRE.x, b = Z - CENTRE.z; return [a * C - b * S, a * S + b * C]; };
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
export const chance = (...k) => hash(k.join('/')) / 4294967296;

export const F1 = 1.4, C1 = 6.2, F2 = 8.2, C2 = 11.3; // floors and ceilings
export const HALL = { x0: 31, x1: 139.6, z0: -24, z1: 33.1 }, SALE = { x0: -60, x1: 31, z0: -18, z1: 24.2 }, NICHE = { x0: -34, x1: 31, z0: -24, z1: -18 };
export const GATES = [{ n: 1, x: 49 }, { n: 2, x: 80 }, { n: 3, x: 101 }], GW = 1.9;
export const DOCK = { x0: -97, x1: 36, z0: 24.2, z1: 33.6 };
export const ATRIUM = { x0: 92, x1: 108.6, z0: 14, z1: 33.1 };
/** two escalators side by side along x: up from the gate side, down beside it */
export const RISE = { x0: 96, x1: 107.6, lanes: [{ z: 17, up: 1 }, { z: 18.7, up: -1 }], w: 1.1 };
export const risen = x => F1 + (F2 - F1) * min(1, max(0, (x - RISE.x0) / (RISE.x1 - RISE.x0)));
export const PASS = [[-14, -9.5], [1.5, 6.5]]; // openings between the auction hall and the stalls

// ---- stalls. yaw 0 looks south (+z), Math.PI north. kind: live fish, fresh fish on ice, shellfish, frozen and dried
export const W = 2.2, D = 2.3;
export const TRADES = { live: '활어', fresh: '선어', shell: '패류', frozen: '냉동' };
export const SIGNS = Object.fromEntries(Object.keys(TRADES).map(t => [t, numbersOf(t, hash)])); // number and name of every place, see noryangjin-signs.js
const ISLANDS = [[-16.2, 'shell', 'frozen'], [-8.2, 'fresh', 'shell'], [-.2, 'live', 'fresh'], [7.8, 'live', 'live'], [15.8, 'live', 'live'], [23.8, 'live', 'live']];
const BLOCKS = [[39.4, 10], [64.4, 11], [92, 8], [113, 11]];
export const STALLS = [];
function row(z, yaw, trade, blocks) {
  for (const [b, [x, n]] of blocks.entries()) for (let i = 0; i < n; i++) {
    const q = SIGNS[trade][STALLS.filter(s => s.trade === trade).length];
    STALLS.push({ i: STALLS.length, no: q.no, name: q.name, trade, x: x + (i + .5) * W, z, yaw, y: F1, end: i === 0 ? -1 : i === n - 1 ? 1 : 0, b });
  }
}
row(HALL.z0 + D + .1, 0, 'frozen', BLOCKS);
for (const [z, south, north] of ISLANDS) {
  const list = z > 12 ? BLOCKS.filter(b => b[0] !== 92) : BLOCKS;
  row(z + D, 0, south, list); row(z - D, Math.PI, north, list);
}
export const at = (s, a, b) => s.yaw ? [s.x - a, s.z - b] : [s.x + a, s.z + b];
/** what lies on a stall: the same one for everybody, all day */
/** the number as the sign writes it: 065, 2-55 */
export const signNo = s => typeof s.no === 'number' ? String(s.no).padStart(3, '0') : s.no;
export const LAYOUT = { live: 5, fresh: 4, shell: 4, frozen: 3 };
export const variant = s => hash('stall' + s.i) % LAYOUT[s.trade];
export const COLUMNS = []; for (let k = 0; k < 11; k++) for (const z of [-16.2, -.2, 15.8]) { const x = 33 + k * 10; if (!(z > 12 && x > 91 && x < 112)) COLUMNS.push([x, z]); }
for (let k = 0; k < 9; k++) for (const z of [-16.4, -.2, 15.8]) COLUMNS.push([-57 + k * 10, z]);
export const columnName = (x, z) => 'ABCDE'[z > 20 ? 0 : z > 10 ? 1 : z > -10 ? 2 : 3] + String(14 + round((x - 23) / 10)).padStart(2, '0');

// ---- second floor: restaurants with open fronts round a void, and small shops by the head of the escalator
export const ROOMS = [];
const room = (x0, x1, z0, z1, front) => ROOMS.push({ i: ROOMS.length, name: EAT[ROOMS.length], x0, x1, z0, z1, front, y: F2 });
for (let k = 0; k < 9; k++) room(32 + k * 12, 43.6 + k * 12, -23.6, -10.6, 1);
for (let k = 0; k < 5; k++) room(32 + k * 11.8, 43.4 + k * 11.8, 13.4, 32.6, -1);
for (let k = 0; k < 4; k++) room([33, 47, 61, 75][k], [46.6, 60.6, 74.6, 88.6][k], -6.6, 9.4, k % 2 ? 1 : -1);
/** tables for four, in the frame of the plan. Seats on both long sides (their backs to the walls beside) */
export const TABLES = [];
for (const r of ROOMS) {
  const nx = floor((r.x1 - r.x0 - 1.6) / 3.1), nz = floor((r.z1 - r.z0 - 4.6) / 2.5), z0 = r.front > 0 ? r.z0 + 3.4 : r.z0 + 1.2;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) TABLES.push({ i: TABLES.length, room: r.i, x: r.x0 + .8 + (i + .5) * (r.x1 - r.x0 - 1.6) / nx, z: z0 + (j + .5) * 2.5, y: F2 });
}
export const SEATS = [[-.74, -.36], [-.74, .36], [.74, -.36], [.74, .36]]; // from the middle of the table; they look at it
/** knives, dried fish, salted fish, fried fish: small shops at the top of the escalator */
export const PARTIES = [...new Set(Array.from({ length: 55 }, (_, i) => TABLES[hash('table' + i) % TABLES.length]))]; // tables with two people at them, face to face at the near end
export const SHOPS = [];
for (const [z, yaw] of [[12.2, 0], [21.4, Math.PI], [23.8, 0], [31.6, Math.PI]]) for (let k = 0; k < 8; k++) SHOPS.push({ i: SHOPS.length, kind: ['dried', 'salted', 'knife', 'fried'][(k + (z > 20 ? 1 : 0) + (z > 22 ? 1 : 0)) % 4], x: 115 + k * 2.9, z: z + (yaw ? -1 : 1), yaw, y: F2 });
/** middle block of the second floor in the east: more dried goods, back to back */
for (const [z, yaw] of [[2.4, 0], [.2, Math.PI]]) for (let k = 0; k < 15; k++) SHOPS.push({ i: SHOPS.length, kind: k % 3 ? 'dried' : 'salted', x: 93.5 + k * 2.9, z, yaw, y: F2 });

// ---- hours. Official ones of the market: live fish day and night, fresh 01:30 to 22, frozen 03:30 to 22, shellfish 01 to 22, every day.
export const OPEN = { live: [0, 24], fresh: [1.5, 22], frozen: [3.5, 22], shell: [1, 22], eat: [9, 23], shop: [8, 22] }; // eat, shop: 추정
export const isOpen = (k, h) => h >= OPEN[k][0] && h < OPEN[k][1];
// Auctions: ordinary fresh fish 00:00, shellfish 01:00, choice fresh fish 01:30, live and frozen fish 03:00, over by about 05:00. None on Sundays,
// on 1 January and for three days at the two great holidays (the holidays are left out here).
export const SALES = [{ id: 'common', h: 0, to: 1, name: '대중 선어 경매' }, { id: 'shell', h: 1, to: 1.5, name: '패류 경매' }, { id: 'choice', h: 1.5, to: 3, name: '고급 선어 경매' }, { id: 'live', h: 3, to: 5, name: '활어 경매' }];
/** d: a Date whose UTC fields are Korean time */
export const saleDay = d => d.getUTCDay() !== 0 && !(d.getUTCMonth() === 0 && d.getUTCDate() === 1);
export const saleAt = (d, h) => saleDay(d) ? SALES.find(s => h >= s.h && h < s.to) || null : null;
/** where the stand of the auctioneer and the board are, along x */
export const SITES = { live: 18, fresh: -42 }, siteOf = sale => sale?.id === 'live' ? SITES.live : SITES.fresh;
/** boxes stand on the floor of the auction hall from the evening before to the end of the sale */
export const lotsOut = (d, h) => h < 5.2 ? saleDay(d) : h >= 22 && saleDay(new Date(+d + 864e5));
// One lot every 20 seconds of the clock that everybody shares: called for 13, shown sold for 7.
export const LOT = 20, CALL = 13;
export const LOTS = {
  common: [['고등어', '10 kg', 24000, 62000], ['갈치', '10 kg', 90000, 210000], ['오징어', '20마리', 48000, 110000], ['참조기', '10 kg', 60000, 150000]],
  shell: [['소라', '5 kg', 35000, 56000], ['바지락', '10 kg', 22000, 41000], ['전복', '5마리', 19000, 31000], ['가리비', '10 kg', 38000, 69000]],
  choice: [['민어', '1 kg', 21000, 48000], ['삼치', '10 kg', 45000, 98000], ['병어', '10마리', 80000, 190000], ['대게', '6마리', 90000, 150000]],
  live: [['광어', '1 kg', 5600, 9200], ['참돔', '1 kg', 8200, 13400], ['방어', '1 kg', 6860, 22310], ['우럭', '1 kg', 8800, 14600]],
};
/** the lot that is on the board at t seconds: { n, name, unit, won, cap, sold, k } */
export function lotAt(sale, t) {
  const n = floor(t / LOT), k = t - n * LOT, [name, unit, lo, hi] = LOTS[sale.id][hash('lot' + n) % 4], r = (chance(n, 'a') + chance(n, 'b')) / 2;
  return { n, name, unit, lo, hi, won: round((lo + (hi - lo) * r) / 100) * 100, cap: 11 + hash('cap' + n) % 88, sold: k >= CALL, k };
}
/** a guess of the price of a lot, in steps: how good it was */
export const choices = l => { const right = chance(l.n, 'c') * 3 | 0; return [0, 1, 2].map(i => i === right ? l.won : max(100, round(l.won * (1 + (i - right) * .27) / 100) * 100)); };

// ---- fish that is sold alive at the counters. won: for 1 kg to somebody who walks in; auction average of 광어 6,900 and 참돔 10,200 won/kg.
// Winter prices of 2026 as read; those with est are guesses from them.
export const FISH = {
  flat: { name: '광어', won: 28000, kg: [1.4, 2.4] }, rock: { name: '우럭', won: 32000, kg: [.9, 1.6], est: 1 }, bream: { name: '참돔', won: 34000, kg: [1.3, 2.2] },
  yellow: { name: '방어', won: 36000, kg: [2, 3], months: [11, 12, 1, 2], est: 1 }, sea: { name: '농어', won: 30000, kg: [1.3, 2.2], months: [4, 5, 6, 7, 8, 9], est: 1 }, crab: { name: '킹크랩', won: 75000, kg: [2, 2.8], steam: 1 },
};
export const YIELD = .45; // what is left of a fish when it is sliced
const month = d => d.getUTCMonth() + 1, dayKey = d => d.toISOString().slice(0, 10);
/** what this stall offers today: three or four fish with their weight and price */
export function offer(s, d) {
  const day = dayKey(d), some = Object.keys(FISH).filter(k => !FISH[k].months || FISH[k].months.includes(month(d)));
  const list = some.filter((k, i) => i < 2 || chance(day, s.i, k) < .72).slice(0, 4);
  return list.map(k => { const F = FISH[k], kg = round((F.kg[0] + (F.kg[1] - F.kg[0]) * chance(day, s.i, k, 'kg')) * 10) / 10, rate = round(F.won * (.94 + .16 * chance(day, s.i, k, 'w')) / 1000) * 1000; return { k, name: F.name, kg, rate, won: round(kg * rate / 1000) * 1000 }; });
}
/** asking for a better price. n: how often already. Down by 4 to 7 % twice at most, or a gift; the third time the seller has had enough */
export function haggle(s, d, n) {
  if (n >= 2) return { off: 0, say: '더는 안 돼요. 남는 게 없어요!', end: true };
  const r = chance(dayKey(d), s.i, 'deal', n);
  if (r < .28) return { off: 0, gift: n === 0, say: n ? '에이, 이게 끝이에요!' : '값은 못 깎고, 대신 멍게 하나 얹어 줄게요!', end: n > 0 };
  return { off: .04 + .03 * chance(dayKey(d), s.i, 'off', n), say: n ? '아이고, 진짜 마지막이에요!' : '첫 손님이니까 조금 빼 줄게요!', end: false };
}
export const priceOf = (o, off) => max(1000, floor(o.won * (1 - off) / 1000) * 1000);
// Upstairs: a table with side dishes 5,000 won a head, spicy soup of the bones 10,000 won, steaming a crab 15,000 won (4,000 to 6,000 and up in the guides; soup and steaming 추정)
export const TABLE_FEE = 5000, SOUP_FEE = 10000, STEAM_FEE = 15000, BITES = 8, SPOONS = 4, KEEP_HOURS = 24;

// ---- what stops a walker: prisms for traffic-ext/moving-solids.js, side = x, ahead = z
const box = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o });
const WALL = { in: true }, THING = { in: true, see: true, guard: .5 };
/** ground(x, z): height of the ground in the plan. Returns lists of prisms; the stairs come apart because they run along x */
export function solidParts(ground) {
  const P = [], w = (...a) => P.push(box(...a, WALL)), t = (...a) => P.push(box(...a, THING)), H = HALL, A = ATRIUM;
  // floors. The slab over the first floor is its ceiling too
  for (const q of [H, SALE, NICHE]) P.push(box(q.x0, q.x1, q.z0, q === H ? 33.6 : q.z1, -9, F1));
  P.push(box(H.x0 + 5, H.x1, 24, 33.6, -9, F1));
  const slab = (x0, x1, z0, z1) => P.push(box(x0, x1, z0, z1, C1, F2, { in: true, room: true }));
  slab(H.x0, A.x0, H.z0, H.z1); slab(A.x1, H.x1, H.z0, H.z1); slab(A.x0, A.x1, H.z0, A.z0); slab(SALE.x0, SALE.x1, SALE.z0, 33.6); slab(NICHE.x0, NICHE.x1, NICHE.z0, NICHE.z1);
  P.push(box(H.x0, H.x1, H.z0, H.z1, C2, C2 + .3, { in: true, room: true }));
  // outer walls, both floors, with the gates left open below
  for (const [y0, y1] of [[-3, C2]]) { w(H.x0 - .4, H.x1 + .4, H.z0 - .6, H.z0, y0, y1); w(H.x1, H.x1 + .5, H.z0, 33.6, y0, y1); }
  w(H.x0 - .4, H.x0, H.z0, 33.6, C1, C2);
  { let x = 36; for (const g of [...GATES, null]) { w(x, g ? g.x - GW : H.x1, 33.1, 33.6, -3, C2); if (g) { w(g.x - GW, g.x + GW, 33.1, 33.6, F1 + 2.75, C2); x = g.x + GW; } } }
  { let z = H.z0; for (const [a, b] of [...PASS, [33.6, 33.6]]) { if (a > z) w(H.x0 - .4, H.x0, z, min(a, 24.2), -3, C1); z = b; } }
  w(31, 36.4, 24.2, 24.6, -3, C1); w(36, 36.4, 24.2, 33.6, -3, C1);
  w(SALE.x0 - .4, SALE.x0, SALE.z0, 24.2, -3, C1); w(SALE.x0, NICHE.x0, SALE.z0 - .4, SALE.z0, -3, C1); w(NICHE.x0 - .4, NICHE.x0, NICHE.z0, NICHE.z1, -3, C1); w(NICHE.x0, H.x0, NICHE.z0 - .4, NICHE.z0, -3, C1);
  w(DOCK.x0, SALE.x0, 23.6, 24.2, -3, C1); w(DOCK.x0 - .4, DOCK.x0, 23.6, 33.6, -3, C1);
  for (const [x, z] of COLUMNS) w(x - .45, x + .45, z - .45, z + .45, F1, C1);
  for (let n = 2; n < 16; n++) { const x = 23 + (n - 14) * 10; w(x - .52, x + .52, 32.28, 33.32, -3, C1); }
  // ramps from the gates to the pavement, steps and tongues of the loading deck
  for (const g of GATES) { const y = ground(g.x, 38.8); if (y < F1) P.push(box(g.x - 2.6, g.x + 2.6, 33.6, 38.8, -9, F1, { rise: [33.6, F1, 38.8, y] })); }
  for (const q of TONGUES) { P.push(box(q.x - 1.3, q.x + 1.3, 24.2, 29.6, -9, F1)); const y = ground(q.x + 2, 27.4); if (y < F1 - .1) P.push(box(q.x + 1.3, q.x + 2.7, 24.2, 26.6, -9, F1, { rise: [24.2, F1, 26.6, y] })); }
  // stalls: a whole run of them is one block, tables one by one
  const runs = new Map(); for (const s of STALLS) { const k = s.z + '/' + s.b, r = runs.get(k); if (r) { r[0] = min(r[0], s.x); r[1] = max(r[1], s.x); } else runs.set(k, [s.x, s.x, s]); }
  for (const [a, b, s] of runs.values()) { const [, z] = at(s, 0, -.02), [, q] = at(s, 0, -D); t(a - W / 2, b + W / 2, min(z, q), max(z, q), F1, F1 + 1.0); }
  // second floor: rooms, tables, shops, rail round the void
  for (const r of ROOMS) {
    const f = r.front > 0 ? r.z1 : r.z0, b = r.front > 0 ? r.z0 : r.z1, m = (r.x0 + r.x1) / 2;
    w(r.x0 - .1, r.x0 + .1, r.z0, r.z1, F2, C2); w(r.x1 - .1, r.x1 + .1, r.z0, r.z1, F2, C2);
    w(r.x0, r.x1, b - .1, b + .1, F2, C2); t(r.x0 + .3, r.x1 - 2.2, min(b, b + r.front * 2.4), max(b, b + r.front * 2.4), F2, F2 + 1.05);
    t(r.x0, m - 1.1, f - .08, f + .08, F2, F2 + .9); t(m + 1.1, r.x1, f - .08, f + .08, F2, F2 + .9);
  }
  for (const q of TABLES) t(q.x - .42, q.x + .42, q.z - .72, q.z + .72, F2, F2 + .74);
  for (const s of SHOPS) { const z = s.yaw ? s.z + .55 : s.z - .55; t(s.x - 1.35, s.x + 1.35, z - .6, z + .6, F2, F2 + 1.0); }
  t(A.x0 - .1, A.x0, A.z0, A.z1, F2, F2 + 1.1); t(A.x0, A.x1, A.z0 - .1, A.z0, F2, F2 + 1.1); t(A.x1, A.x1 + .1, A.z0, 16.2, F2, F2 + 1.1); t(A.x1, A.x1 + .1, 19.5, A.z1, F2, F2 + 1.1);
  return P;
}
export const TONGUES = [-82, -62, -42, -22, -2, 18].map(x => ({ x }));
/** the escalators, for a body whose bow is +x: side = -z */
export function stairParts() {
  const P = [], { x0, x1, lanes, w } = RISE;
  for (const l of lanes) {
    const s = -l.z; P.push({ low: F1 - .1, top: F2, pts: [[s - w / 2, x0], [s + w / 2, x0], [s + w / 2, x1], [s - w / 2, x1]], rise: [x0, F1, x1, F2], in: true, see: true });
    P.push({ low: F2 - .5, top: F2, pts: [[s - w / 2, x1], [s + w / 2, x1], [s + w / 2, ATRIUM.x1 + .1], [s - w / 2, ATRIUM.x1 + .1]], in: true, see: true });
    for (const o of [-1, 1]) for (let k = 0; k < 6; k++) { const a = x0 - .4 + k * (ATRIUM.x1 - x0 + .4) / 6, b = a + (ATRIUM.x1 - x0 + .4) / 6, e = s + o * (w / 2 + .1); P.push({ low: k ? risen(a) - .6 : F1, top: risen(b) + .95, pts: [[e - .1, a], [e + .1, a], [e + .1, b], [e - .1, b]], in: true, see: true, guard: .3 }); }
  }
  return P;
}
/** where a point of the plan is: 'hall', 'sale', 'up', 'dock' or '' */
export function placeAt(x, y, z) {
  const inside = q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1;
  if (y > F2 - 1.2 && y < C2 && inside(HALL)) return 'up';
  if (y < F1 - .6 && !(inside(DOCK)) || y > C1) return y > C1 && y < F2 && inside(ATRIUM) ? 'hall' : '';
  return inside(HALL) && !(x < 36 && z > 24.2) ? 'hall' : inside(SALE) || inside(NICHE) ? 'sale' : inside(DOCK) ? 'dock' : '';
}
export const near = (a, b, c, d) => hypot(a - c, b - d);
