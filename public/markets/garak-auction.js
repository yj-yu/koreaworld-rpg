// The auctions of Garak Market (가락시장) as rules: when which goods are sold, which lot stands on the board now, how the price climbs, how near a guess was.
//   No drawing and no state: everything follows from the clock, so every player sees the same lot and the same price at the same moment.
//   Hours follow the press: leafy vegetables from about 19:00, radish 22:30, cabbage 23:00, fruit from 02:00, apples and pears about 08:00; a lot is
//   sold within a few seconds by thirty bidders on hand-held keys. Weights and prices are estimates (추정), and nobody but licensed dealers may bid:
//   the player watches and guesses.
const { floor, round, abs, max } = Math, r = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return v - floor(v); };
export const LOT = 18, ASK = 9, CALL = 14;       // seconds: a lot, how long one may guess, when the bell rings
export const SALES = [
  { id: 'leaf', from: 19, to: 22.5, name: '잎채소', lots: [['상추 4킬로', 9000, 26000], ['깻잎 2킬로', 14000, 34000], ['시금치 4킬로', 9000, 24000], ['대파 10킬로', 13000, 28000]] },
  { id: 'root', from: 22.5, to: 23, name: '겨울무', lots: [['무 20킬로', 9000, 21000]] },
  { id: 'cabbage', from: 23, to: 24.5, name: '배추', lots: [['배추 10킬로 그물망', 7000, 16000], ['양배추 8킬로', 6000, 13000]] },
  { id: 'fruit', from: 2, to: 6, name: '과일', lots: [['감귤 5킬로', 11000, 26000], ['딸기 2킬로', 17000, 39000], ['토마토 5킬로', 12000, 27000], ['단감 10킬로', 19000, 38000]] },
  { id: 'apple', from: 8, to: 9.5, name: '사과와 배', lots: [['사과 10킬로', 32000, 68000], ['배 15킬로', 34000, 66000]] },
];
export const saleAt = h => SALES.find(s => h >= s.from && h < s.to || h + 24 >= s.from && h + 24 < s.to) || null;
/** hours until the next sale begins */
export const nextSale = h => SALES.map(s => [(s.from - h + 24) % 24, s]).sort((a, b) => a[0] - b[0])[0];
/** the lot of this moment. t: seconds of a clock all players share, h: hour of the game */
export function lotAt(h, t) {
  const sale = saleAt(h); if (!sale) return null; const n = floor(t / LOT), k = t - n * LOT, [name, lo, hi] = sale.lots[floor(r(n, 1) * sale.lots.length)], price = round((lo + (hi - lo) * (r(n, 2) + r(n, 3)) / 2) / 100) * 100, go = max(0, Math.min(1, (k - ASK) / (CALL - ASK)));
  return { n, k, sale, name, price, boxes: 12 + floor(r(n, 4) * 70), stage: k < ASK ? 'ask' : k < CALL ? 'call' : 'sold', shown: round(price * (.55 + .45 * (1 - (1 - go) ** 2)) / 100) * 100, dealer: 100 + floor(r(n, 5) * 880), choices: options(n, price) };
}
function options(n, price) { const step = max(300, round(price * .22 / 100) * 100), at = floor(r(n, 6) * 3); return [0, 1, 2].map(i => price + (i - at) * step); }
/** points for a guess */
export const score = (guess, price) => { const d = abs(guess - price) / price; return d < .001 ? 15 : d < .25 ? 4 : 0; };
