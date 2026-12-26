// 오늘 어떤 열차가 다니는지. 시각표의 요일 비트는 1 << 요일(0 일요일)이다.
//   공휴일은 일요일 시각표로 본다(추정: 코레일은 명절에 따로 만든 임시 시각표를 쓴다).
//   새벽 DAY_START시까지는 전날 밤차가 이어지는 시간이라 전날 요일, 1440분을 더한 시각으로 본다.
import { isRestDay, lifeWeekday } from '../../lib/kr-holidays.js';
export const DAY_START = 3;

/** 요일 0~6. 점검에서 __game.weekday로 고정하면 그 요일 */
export function serviceWeekday(g = globalThis.__game) {
  const w = Number.isInteger(g?.weekday) ? g.weekday : lifeWeekday();
  return w % 6 && !Number.isInteger(g?.weekday) && isRestDay() ? 0 : w;
}
/** 게임 시각 h(0~24)를 운행일의 분과 요일로 { min 180~1620, wd } */
export function serviceTime(h, wd = serviceWeekday()) {
  const late = h < DAY_START; return { min: h * 60 + (late ? 1440 : 0), wd: late ? (wd + 6) % 7 : wd };
}
export const runsOn = (mask, wd) => (mask >> wd & 1) === 1;
