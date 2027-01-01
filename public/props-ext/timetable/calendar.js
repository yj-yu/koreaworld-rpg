// 공휴일은 일요일 시각표로 본다(추정: 코레일은 명절에 따로 만든 임시 시각표를 쓴다).
// 새벽 DAY_START시까지는 전날 밤차가 이어진다. 공휴일 판정도 그 운행일에 한다.
import { tableWeekday } from '../../lib/kr-holidays.js';
import { gameNow } from '../../lib/game-day.js';
export const DAY_START = 3;

/** 요일 0~6. 점검에서 __game.weekday로 고정하면 그 요일 */
export function serviceWeekday(g = globalThis.__game) {
  return Number.isInteger(g?.weekday) ? g.weekday : tableWeekday();
}
/** 게임 시각 h(0~24)를 운행일의 분과 요일로 { min 180~1620, wd }. t는 현재 게임 날짜(ms). */
export function serviceTime(h, wd = globalThis.__game?.weekday, t) {
  const late = h < DAY_START;
  // A public holiday can follow any weekday. Subtract the day before
  // applying the Sunday timetable, never from its remapped weekday.
  const weekday = Number.isInteger(wd)
    ? (late ? (wd + 6) % 7 : wd)
    : tableWeekday((t ?? gameNow()) - (late ? 864e5 : 0));
  return { min: h * 60 + (late ? 1440 : 0), wd: weekday };
}
export const runsOn = (mask, wd) => (mask >> wd & 1) === 1;
