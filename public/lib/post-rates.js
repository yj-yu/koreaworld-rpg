// 우체국 요금(원)과 배달 날짜. 값은 우정사업본부 요금표(2026-07-01부터)와 창구소포 요금표(2025-06-01부터).
//   편지는 규격 봉투 25 g까지, 엽서는 규격 통상엽서. 등기 = 편지 500 + 등기 수수료 2,400, 익일특급은 거기에 1,000원.
//   등기 수수료를 2027-01-01부터 2,700원으로 올리는 안은 2026-12-30까지 의견을 받는 중이라 넣지 않음(고시되면 고칠 것)
//   by: 배달 기한(우편물 송달기준). 접수한 다음 날부터 세고 토요일, 일요일, 공휴일은 세지 않는다.
//   실제로는 기한보다 일찍 오기도 하지만 늘 기한 날에 배달한다고 봄(단순화). track: 배달을 조회할 수 있는 우편이 조회에 보이는 이름
//   jeju: 제주에서 부칠 때 다른 값. 소포는 육지로 가는 다음 날 배달 값이고, 받는 곳은 늘 육지로 봄(단순화)
import { isRestDay } from './kr-holidays.js';
import { addDays, gameDay } from './game-day.js';
export const POST = [
  { id: 'letter', name: '편지 보내기 (보통우편)', won: 500, by: 4 },
  { id: 'reg', name: '편지 보내기 (등기)', won: 2900, by: 3, track: '등기 편지' },
  { id: 'express', name: '편지 보내기 (익일특급)', won: 3900, by: 1, track: '익일특급 편지', jeju: { by: 2 } },
  { id: 'card', name: '엽서 보내기', won: 470, by: 4 },
  { id: 'box', name: '소포 보내기 (일반, 3 kg 이하)', won: 2700, by: 4 },
  { id: 'box3', name: '소포 보내기 (등기, 3 kg 이하)', won: 4000, by: 1, track: '등기소포 3 kg', jeju: { won: 6500 } },
  { id: 'box10', name: '소포 보내기 (등기, 10 kg 이하)', won: 6000, by: 1, track: '등기소포 10 kg', jeju: { won: 8500 } },
];
// 접수 마감과 우체통을 비우는 시각. 이 뒤에 부치면 다음 근무일에 접수된다. 실제로는 우체국과 우체통마다 다름(추정)
export const POST_CUT = 17;
export const postKind = name => POST.find(p => p.name === name);
const rule = (p, sido) => sido === '제주' ? { ...p, ...p.jeju } : p;
/** 우체국 메뉴 이름이면 내는 돈, 아니면 null */
export const postWon = (name, sido) => { const p = postKind(name); return p ? rule(p, sido).won : null; };
const rest = day => isRestDay(Date.parse(day + 'T03:00:00Z'));
/** 접수되는 날: 쉬는 날이거나 마감 뒤면 다음 근무일 */
export function acceptDay(day = gameDay(), h = 12) {
  let d = h >= POST_CUT ? addDays(day, 1) : day;
  while (rest(d)) d = addDays(d, 1);
  return d;
}
/** 배달되는 날 'YYYY-MM-DD' */
export function dueDay(p, { day = gameDay(), h = 12, sido } = {}) {
  let d = acceptDay(day, h);
  for (let n = rule(p, sido).by; n > 0;) { d = addDays(d, 1); if (!rest(d)) n--; }
  return d;
}
