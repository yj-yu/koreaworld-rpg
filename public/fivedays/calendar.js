// When a five-day market stands: its days, its hours, the great markets before Seollal and Chuseok, rain and storm. Pure rules.
// Sources: the days, data/fivedays/markets.tsv. A trader of Goseong leaves home at half past six, is at the market by eight and home again between three and four
//   (knnews.co.kr 499131). The lunar days, public/lib/kr-holidays.js.
// Live chicks: from 1 October to 28 February poultry is under the special measures against bird flu, in 2026 they went on until 15 April (mafra.go.kr 577491, 579449):
//   none are on sale before the middle of April or after September (goods.js has the months, BIRDS_FROM the day in April).
// ESTIMATED: the hours of single traders, how many stay away on a wet day, how many more come before a holiday.
import { LUNAR } from '../lib/kr-holidays.js';
import { hash } from '../nature/kit.js';

/** Day of April from which poultry may be brought to a market */
export const BIRDS_FROM = 16;

const KST = 324e5;
const DAY = 864e5;

/** What the rules need of a moment: { year, month, date, day (0 to 365), number (days since 1970), hour } in Korea */
export function dayOf(ms) {
  const t = ms + KST;
  const d = new Date(t);
  const year = d.getUTCFullYear();
  return {
    year, month: d.getUTCMonth() + 1, date: d.getUTCDate(),
    day: Math.floor((t - Date.UTC(year, 0, 1)) / DAY),
    number: Math.floor(t / DAY),
    hour: (t % DAY) / 36e5,
  };
}

/** The date as 2026-12-27, as public/journey writes it */
export const dateKey = ({ number }) => new Date(number * DAY).toISOString().slice(0, 10);

/** The last digit of the date decides. The 31st counts as a day with a 1, as in the news of the game */
export const isMarketDay = (days, date) => days.includes(date % 10);

function untilHoliday({ year, number }) {
  let best = Infinity;
  for (const y of [year, year + 1]) {
    for (const md of (LUNAR[y] || []).slice(0, 2)) {
      const left = Date.UTC(y, md.slice(0, 2) - 1, +md.slice(2)) / DAY - number;
      if (left >= 0 && left < best) best = left;
    }
  }
  return best;
}

/** The great market: the last one or two before Seollal or Chuseok, when the whole county comes. On the holiday itself nobody does */
export const isGreat = now => { const left = untilHoliday(now); return left >= 1 && left <= 8; };
export const isShut = now => untilHoliday(now) === 0;

/** Share of the pitches that are taken today. weather: 'rain', 'snow', 'storm' or anything else */
export function turnout(now, weather) {
  if (isShut(now) || weather === 'storm') return 0;
  const wet = weather === 'rain' ? .62 : weather === 'snow' ? .5 : 1;
  const cold = now.month === 1 || now.month === 2 ? .8 : 1;
  return wet * (isGreat(now) ? 1 : .85 * cold);
}

export const PHASES = ['away', 'unload', 'frame', 'open', 'pack'];
const QUARTER = 4;

/** Hours of one trader: { come, open, pack, leave }. Those with a lorry come first, old women with a bundle by the first bus, and they go home at noon */
export function hoursOf(seed, early, brief) {
  const come = early ? 4.75 + hash(seed, 1, 81) * 1.25 : 6.25 + hash(seed, 1, 81);
  const open = come + (early ? 1.25 : .5) + hash(seed, 2, 81) * .5;
  const pack = brief ? 12.5 + hash(seed, 3, 81) * 2 : 15.25 + hash(seed, 3, 81) * 1.5;
  return { come, open, pack, leave: pack + (brief ? .25 : .75) };
}

/** What a stall looks like at an hour, which only changes with the quarter of an hour */
export function phaseAt({ come, open, pack, leave }, hour) {
  const h = Math.floor(hour * QUARTER) / QUARTER;
  if (h < come || h >= leave) return 'away';
  if (h < (come + open) / 2) return 'unload';
  if (h < open) return 'frame';
  return h < pack ? 'open' : 'pack';
}

/** Hours in which the streets of the market are closed to cars */
export const CLOSED = [4.5, 18];
export const isClosed = hour => hour >= CLOSED[0] && hour < CLOSED[1];
