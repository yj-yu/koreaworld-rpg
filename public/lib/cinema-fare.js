// 영화 관람료(원, 일반관 2D): 나이, 요일, 상영을 시작하는 시각에 따라 다르다. 가게 카드(city-interact)와 시민의 의지(npc/will.js)가 같은 셈을 쓴다.
//   어른: 평일 14,000원, 주말 15,000원, 조조(10시 전) 평일 10,000원, 주말 11,000원. 멀티플렉스 세 곳이 같다(matine.day 2026-10-01 확인)
//   주말 요금은 금요일부터 일요일까지와 공휴일에 받는다(같은 곳)
//   청소년(만 18세까지): 평일 11,000원, 주말 12,000원, 조조 8,000원, 9,000원. 롯데시네마 합정 요금(cinemaguide.kr 2026-07-23 확인), CGV는 주말 조조도 8,000원
//   우대(65세 이상): 요일과 시각에 관계없이 7,000원
//   문화가 있는 날(shop-hours.js cultureDay)의 값이 더 싸면 그 값
// 단순화: 산 시각에 시작하는 상영으로 본다. 지점마다 다른 값, CGV만 있는 브런치와 심야 요금, 장애인 우대, 어린 아기 무료는 넣지 않음
import { cultureDay, dayType } from './shop-hours.js';
import { kstDate } from './kr-holidays.js';
import { gameNow } from './game-day.js';
export const TICKET = '영화 관람권';
// [조조, 그 밖]
export const CINEMA = { early: 10, adult: { wd: [10000, 14000], we: [11000, 15000] }, youth: { wd: [8000, 11000], we: [9000, 12000] }, elder: 7000 };
/** 주말 요금을 받는 날인가 (금, 토, 일, 공휴일). g: 점검에서 정해 둔 요일 */
export const cinemaWeekend = (t = gameNow(), g = globalThis.__game?.weekday) => dayType(t, g) !== 'wd' || (Number.isInteger(g) ? g : kstDate(t).wd) === 5;
/** 관람권이면 낼 값, 다른 물건이면 null. age: 모르면 어른, h: 게임 시각(0~24) */
export function cinemaWon(name, { age, h = 12 } = {}, t = gameNow(), g = globalThis.__game?.weekday) {
  if (name !== TICKET) return null;
  const a = age == null ? NaN : +age;
  if (a >= 65) return CINEMA.elder;
  const who = a >= 0 && a < 19 ? 'youth' : 'adult', won = CINEMA[who][cinemaWeekend(t, g) ? 'we' : 'wd'][h >= 6 && h < CINEMA.early ? 0 : 1];
  return Math.min(won, cultureDay(h, t, g)?.[who] ?? Infinity);
}
