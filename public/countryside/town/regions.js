// How the trade in the centre of a town differs between the counties.
// Common knowledge about the growing areas: onions of Muan and its neighbours and of the west of South Gyeongsang, garlic of Uiseong, Changnyeong, Namhae, Goheung, Seosan,
//   Danyang and Daejeong on Jeju, summer cabbage of the high fields of Gangwon, winter cabbage of Haenam and Jindo.
// ESTIMATED: the days cabbages are sold. Everywhere else they come for the making of winter kimchi in November and early December.
import { date } from '../roadside/calendar.js';

const ONION = new Set('무안군 신안군 함평군 함양군 합천군 영천시 고령군 완주군'.split(' '));
const GARLIC = new Set('의성군 창녕군 남해군 고흥군 서산시 태안군 단양군 서귀포시 군위군'.split(' '));
const HIGH = new Set('평창군 태백시 정선군 강릉시 삼척시 홍천군'.split(' '));
const MILD = new Set('해남군 진도군'.split(' '));

export const rootsOf = ({ county }) => (ONION.has(county) ? 'onion' : GARLIC.has(county) ? 'garlic' : null);

/** First and last day cabbages are sold from the lorry */
export function cabbages({ county }) {
  if (HIGH.has(county)) return [date(7, 25), date(9, 25)];
  return MILD.has(county) ? [date(11, 20), date(2, 20)] : [date(11, 5), date(12, 10)];
}

/** An eup is a market town, a myeon a much smaller place */
export const isEup = town => town.endsWith('읍');
