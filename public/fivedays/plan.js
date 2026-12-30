// Who stands where on a market day: pure rules, tested by tests/fivedays-plan.mjs.
//   A trader keeps the same pitch from one market day to the next as far as the season lets him, so the kinds are drawn from the place and the month, and only
//   who stays at home is drawn from the date.
import { hash } from '../nature/kit.js';
import { BIRDS_FROM, hoursOf, isMarketDay, phaseAt, turnout } from './calendar.js';
import { onSale } from './goods.js';
import { ALWAYS, FEW, KINDS } from './kinds.js';
import { atSea, fame, fruitOf } from './regions.js';

export const seedOf = (market, no) => Math.floor(hash(market.x, market.z, no) * 1e6);

function weights(market, month) {
  return Object.entries(KINDS).filter(([kind]) => kind === 'fruit' || onSale(kind, month)).map(([kind, { share }]) => {
    let w = share * fame(kind, market);
    if (kind === 'fish' && atSea(market)) w *= 1.7;
    if (kind === 'fruit' && fruitOf(market).length) w *= 1.3;
    // seedlings fill the market for the weeks round the planting of peppers
    if (kind === 'seedlings') w *= month === 4 || month === 5 ? 1.6 : .35;
    return [kind, w];
  });
}

/** Kind of every pitch of a market in a month, in the order of the pitches */
export function kindsOf(market, count, month) {
  const list = weights(market, month);
  const sum = list.reduce((s, [, w]) => s + w, 0);
  const used = {};
  const free = kind => (used[kind] || 0) < (FEW[kind] || Infinity);
  const must = ALWAYS.filter(k => list.some(([kind]) => kind === k));
  const step = Math.max(1, Math.floor(count / must.length));
  const out = [];
  for (let no = 0; no < count; no++) {
    // the ones that every market has are spread over it
    let kind = no % step === 0 ? must[no / step] : null;
    for (let t = 0; !kind || !free(kind); t++) {
      let at = hash(seedOf(market, no), month, 40 + t) * sum;
      kind = list.find(([, w]) => (at -= w) < 0)?.[0] || 'greens';
    }
    used[kind] = (used[kind] || 0) + 1;
    out.push(kind);
  }
  return out;
}

/**
 * Stalls of a market today: [{ no, kind, seed, hours }] of the traders who came. now: dayOf(), weather: the mode of the weather in the game
 */
export function tradersOf(market, count, now, weather) {
  if (!isMarketDay(market.days, now.date)) return [];
  const share = turnout(now, weather);
  if (!share) return [];
  const out = [];
  kindsOf(market, count, now.month).forEach((kind, no) => {
    const seed = seedOf(market, no);
    const { lorry, brief } = KINDS[kind];
    if (kind === 'chicks' && now.month === 4 && now.date < BIRDS_FROM) return;
    if (!(no < ALWAYS.length) && hash(seed, now.number, 42) > share) return;
    out.push({ no, kind, seed, hours: hoursOf(seed ^ now.number, !!lorry, !!brief) });
  });
  return out;
}

/** What stands at the pitch of a trader at an hour: { phase, goods } with goods, how full the table is, 0 to 2, or null when nobody is there */
export function stateOf(trader, hour) {
  const phase = phaseAt(trader.hours, hour);
  if (phase === 'away') return null;
  const { open, pack } = trader.hours;
  const sold = (hour - open) / (pack - open);
  return { phase, goods: phase !== 'open' ? 0 : sold < .6 ? 2 : 1 };
}

/** Lorries wait at the kerb from the morning until the last trader has gone, as many as traders have one */
export function hasLorry({ traders, states }, i) {
  let n = 0;
  traders.forEach((t, k) => { if (KINDS[t.kind].lorry && states[k]) n++; });
  return i < Math.ceil(n / 3);
}
