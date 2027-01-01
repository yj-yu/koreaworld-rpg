// When the halls and yards are busy, and what an auction hall sells at a time of the year. Weekdays from 0 (Sunday), days of the year from 0 (1 January).
// The days of the cattle markets follow the rule of the five-day markets, ../../fivedays/calendar.js.
// ESTIMATED (common knowledge, rounded): all hours; garlic is lifted in May and June, melons of Seongju come from March to July, mandarins from October to February,
// and mixed produce is most in the late harvest and least at the end of winter.
import { dayOf, isMarketDay, isShut } from '../../fivedays/calendar.js';
import { date, within } from '../roadside/calendar.js';
import { dateOf } from '../town/calendar.js';

const SEASON = {
  citrus: [[date(11, 1), date(1, 31), 3], [date(10, 1), date(2, 28), 2]],
  garlic: [[date(5, 25), date(7, 15), 3], [date(7, 16), date(9, 30), 1]],
  melon: [[date(4, 1), date(6, 30), 3], [date(3, 1), date(7, 31), 2]],
  fish: [[date(10, 1), date(2, 28), 3], [date(3, 1), date(9, 30), 2]],
  mixed: [[date(9, 1), date(11, 30), 3], [date(5, 1), date(8, 31), 2], [date(12, 1), date(4, 30), 1]],
};
/** How full a hall is in the season of its goods: 0 to 3 */
export const stock = (goods, day) => SEASON[goods].find(([from, to]) => within(day, from, to))?.[2] || 0;

const between = (hour, from, to) => hour >= from && hour < to;

/** The state of a place as it is drawn: { open, full }. open: people work there; full: goods or cattle, 0 to 3 */
export function stateOf({ kind, goods, days }, env) {
  const { weekday, holiday } = dateOf(env);
  const rest = holiday || weekday === 0;
  const { hour } = env;
  if (kind === 'auction') {
    const trade = !rest && between(hour, 2, 11);
    return { open: trade, full: trade ? stock(goods, env.day) : Math.min(1, stock(goods, env.day)) };
  }
  if (kind === 'cattle') {
    const now = dayOf(env.dayMs);
    const market = !!days && isMarketDay(days, now.date) && !isShut(now) && between(hour, 5, 11);
    return { open: market, full: market ? 3 : 0 };
  }
  if (kind === 'logistics' || kind === 'lorries') return { open: !holiday && (weekday === 0 ? between(hour, 18, 24) : between(hour, 5, 23)), full: 1 };
  return { open: !rest && between(hour, 8, weekday === 6 ? 12 : 18), full: 1 };
}
