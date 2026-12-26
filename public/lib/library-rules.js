// 공공도서관 책 빌리기 규칙: 권수, 반납일, 연장, 연체 정지. 날짜는 게임 날짜 글('YYYY-MM-DD')
//   DAYS: 빌린 날을 넣어 15일(경북도서관, 서울도서관, 광진구 도서관 안내), 그래서 반납일은 14일 뒤
//   EACH: 도서관마다 한 사람 5권(경북도서관). 7권(서울도서관)처럼 더 빌려 주는 곳도 있어 흔한 값 하나로 둠(단순화)
//   TOTAL: 책이음 회원이 여러 도서관에서 함께 빌릴 수 있는 권수 30(경북도서관, 광진구 도서관 안내)
//   MORE: 반납일을 한 번 7일 미룸. 연체한 책이 있으면 못 미룸(서울도서관)
//   연체: 가장 오래 늦은 책의 연체 일수만큼 못 빌리고, 다른 도서관에서도 못 빌림(광진구, 경북도서관).
//     권수까지 곱하는 도서관도 있으나 넣지 않음. 휴관일이 반납일이면 다음 날로 미루는 곳이 있는 것도 넣지 않음(단순화)
import { addDays } from './game-day.js';
export const LOAN = { DAYS: 15, EACH: 5, TOTAL: 30, MORE: 7 };
export const dueOf = today => addDays(today, LOAN.DAYS - 1);
/** 반납일보다 며칠 늦었는가 (아니면 0) */
export const lateDays = (due, today) => Math.max(0, Math.round((Date.parse(today) - Date.parse(due)) / 864e5));
/** 묶음들 가운데 가장 오래 늦은 일수. 묶음: [도서관, 권수, 반납일, 미뤘으면 1, 알린 단계] */
export const worstLate = (loans, today) => loans.reduce((a, r) => Math.max(a, lateDays(r[2], today)), 0);
/** 이 도서관에서 한 권 더 빌릴 수 없는 까닭: 'late' | 'stop' | 'each' | 'total', 빌릴 수 있으면 '' */
export function whyNot({ loans, stop }, place, today) {
  if (worstLate(loans, today)) return 'late';
  if (stop && today < stop) return 'stop';
  const n = list => list.reduce((a, r) => a + r[1], 0);
  return n(loans.filter(r => r[0] === place)) >= LOAN.EACH ? 'each' : n(loans) >= LOAN.TOTAL ? 'total' : '';
}
/** 이 묶음의 반납일을 미룰 수 있는가 */
export const canExtend = (loans, r, today) => !r[3] && !worstLate(loans, today);
