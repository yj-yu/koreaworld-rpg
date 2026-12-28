// Buying at a stall: what it offers today, what it costs after a bargain, and what is in the bag. Pure rules but for keep().
//   The bargain is that of public/journey/haggle-core.js (Shift+H beside a stall): the share it took off holds at every stall of that market for the rest of the day.
import { fruitOf } from './regions.js';
import { goodsOf } from './goods.js';

const COIN = 100;

/** Won to pay. cut: share taken off, 0 to 1 */
export const priceOf = (won, cut = 0) => Math.max(COIN, Math.round(won * (1 - cut) / COIN) * COIN);

/** Share off at a market on a day from what the journey noted down */
export const cutOf = (bargain, name, day) => (bargain?.market === name && bargain.day === day ? bargain.share : 0);

/** The things a stall sells in a month, the first one drawn by its seed, so that two stalls of a kind differ */
export function offers(trader, market, month) {
  const all = goodsOf(trader.kind, month);
  const from = trader.kind === 'fruit' && fruitOf(market).length ? 0 : trader.seed % all.length;
  return all.map((_, i) => all[(from + i) % all.length]);
}

/** Puts a purchase into the kept record: { bag: { name: count }, towns: { market: count } }. Answers how many markets have been bought at */
export function keep(kept, name, market) {
  kept.bag ||= {};
  kept.towns ||= {};
  kept.bag[name] = (kept.bag[name] || 0) + 1;
  kept.towns[market] = (kept.towns[market] || 0) + 1;
  return Object.keys(kept.towns).length;
}
