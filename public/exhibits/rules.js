// When a place is open and how many people walk there. Pure rules on a row of places.js. `day` as in public/visit/east/when.js.
import { restsOn } from '../museums/rules.js';

export function restsToday({ rest }, day) {
  if (!rest) return false;
  return rest.feast ? restsOn({ rest }, day) : day.dow === rest.week;
}
export const hoursOn = ({ hours }, { m }) => (hours ? (m > 10 || m < 3 ? hours.winter : hours.summer) : [0, 24]);
/** 'open' or why nobody goes on board: 'works', 'rest', 'early', 'late' (no more entry), 'shut' */
export function stateOf(site, day) {
  if (site.works) return 'works';
  if (restsToday(site, day)) return 'rest';
  const [a, b] = hoursOn(site, day);
  return day.h < a ? 'early' : day.h >= b ? 'shut' : day.h >= b - (site.hours?.last || 0) ? 'late' : 'open';
}
