// 연속 기록: 하루는 빠져도 이어지고, 이틀 넘게 빠지면 1일째부터 다시 센다. 날짜는 KST 'YYYY-MM-DD'.
//   오늘의 목적지(ui/menu.js s.ds), 하루에 세 사람 돕기(god/wish.js, god/visit.js s.ws)가 같은 규칙을 쓴다.
import { gameNow } from './game-day.js';
// 31차: 기본값은 게임 날짜 (시계를 밤에서 아침으로 넘기면 다음 날). 시각을 주면 그 실제 날짜
export const kday = (t = gameNow()) => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
export const gap = (last, today) => last ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : Infinity;
/** 오늘도 해냈을 때의 새 연속 일수 */
export const nextStreak = (last, n, today) => { const g = gap(last, today); return g <= 0 ? Math.max(1, n || 1) : g <= 2 ? (n || 1) + 1 : 1; };
/** 아직 이어지고 있는 연속 일수 (끊겼으면 0) */
export const alive = (last, n, today) => gap(last, today) <= 2 ? n || 0 : 0;
// 오늘의 목적지 보상: 걷거나 타고 오면 GO원, 순간이동으로 바로 내리면 WARP원. 연속이면 하루마다 STEP원씩 더, 6일째부터는 최대로 그대로
export const GO = 20000, WARP = 10000, STEP = 2000, TOP = 6;
export const streakWon = n => STEP * (Math.min(Math.max(1, n || 1), TOP) - 1);
