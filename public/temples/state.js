// The state of every piece of a temple for the moment, as short words: a piece is built anew when they change. Pure, tested by tests/temples-shapes.mjs.
import { isBuddhaDay } from '../lib/kr-holidays.js';
import { isDark } from '../countryside/stream/calendar.js';
import { partAt, timetable } from './day.js';
import { kimchiDay, lanternsHang, leafy, snowy } from './season.js';

const WORK = [7, 17]; // hours of the kimchi making
const INCENSE = [5, 19];
const IN_HALL = { dawn: 9, late: 7, evening: 9 }; // pairs of shoes before the hall during a service

/** ms: moment, day: day of the year, hour: 0 to 24, weather: __game.weather. What the rules below ask for */
export function momentOf(ms, day, hour, weather, celsius) {
  const month = new Date(ms + 9 * 36e5).getUTCMonth() + 1;
  return {
    ms, hour, month, winter: month === 12 || month < 3, dark: isDark(day, hour), snow: snowy(weather), leaves: leafy(ms),
    lanterns: lanternsHang(ms), birthday: isBuddhaDay(ms), frozen: Number.isFinite(celsius) ? celsius < -3 : month === 1,
  };
}

/** The part of the day at a temple; live/clock.js holds a part longer while its sounds go on */
export function partNow(place, t) {
  place.table ||= timetable(place.day);
  return partAt(place.table, t.hour);
}

/** part: id of the part of the day that is played */
export function stateOf(piece, t, part) {
  switch (piece.role) {
    case 'burner': return t.hour >= INCENSE[0] && t.hour < INCENSE[1] ? 'lit' : '';
    case 'shoes': return IN_HALL[part] ? 'service' : '';
    case 'spring': return t.frozen ? 'frozen' : '';
    case 'board': case 'brooms': return t.winter ? 'winter' : '';
    case 'kitchen': { const day = kimchiDay(piece.place, t.ms); return day && t.hour >= WORK[0] && (day < 3 || t.hour < WORK[1]) ? 'day' + day : ''; }
    case 'lanterns': return t.lanterns ? (t.dark ? 'lit' : 'hang') : 'away';
    case 'sweep': return t.snow ? 'snow' : t.leaves ? 'leaves' : '';
    default: return '';
  }
}
/** Whether there is anything to build at all in this state */
export const shown = (piece, state) => !(state === 'away' || (state === '' && (piece.role === 'kitchen' || piece.role === 'sweep')));
export const inside = part => IN_HALL[part] || 0;
