// 빌린 책의 기록: { 시민 id: { loans: [[도서관, 권수, 반납일, 미뤘으면 1, 알린 단계]], stop: 다시 빌릴 수 있는 날 또는 '' } }
//   같은 도서관에서 같은 날 빌린 책은 한 묶음이다. 알린 단계: 0 아직, 1 반납일이 다가옴, 2 연체
import { addDays, gameDay } from './game-day.js';
import { LOAN, canExtend, dueOf, whyNot, worstLate } from './library-rules.js';
export const LOANS_KEY = 'seoulworld-rpg.library.v1', NAME_MAX = 80;
const day = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));
const fine = r => Array.isArray(r) && r.length === 5 && typeof r[0] === 'string' && r[0] !== '' && Number.isInteger(r[1]) && r[1] > 0 && r[1] <= LOAN.EACH && day(r[2]) && (r[3] === 0 || r[3] === 1) && [0, 1, 2].includes(r[4]);
function read() {
  try {
    const raw = localStorage.getItem(LOANS_KEY);
    if (raw === null) return {};
    const o = JSON.parse(raw);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}
/** 기록에 적는 도서관 이름 */
export const place = name => String(name || '').slice(0, NAME_MAX);
function clean(v, today) {
  return { loans: Array.isArray(v?.loans) ? v.loans.filter(fine) : [], stop: day(v?.stop) && today < v.stop ? v.stop : '' };
}
/** 이 사람(id)이 빌린 책과 정지 */
export const loansOf = (id, today = gameDay()) => clean(read()?.[id], today);
// Use one snapshot per operation. A failed read must never be written
// back as an empty ledger with only the active citizen's new record.
function write(ledger, id, next, today) {
  // A different save or online clock can have a different date. Do not
  // expire other readers' suspensions or strip unrelated record fields.
  const c = clean(next, today), previous = Object.hasOwn(ledger, id) ? ledger[id] : null;
  if (Object.hasOwn(ledger, id) && (!Array.isArray(previous?.loans) || !previous.loans.every(fine)
      || (previous.stop !== '' && !day(previous.stop)))) return false;
  const out = { ...ledger, [id]: { ...previous, ...c } };
  if (!c.loans.length && !c.stop && Object.keys(out[id]).length === 2) delete out[id];
  try { localStorage.setItem(LOANS_KEY, JSON.stringify(out)); return true; } catch { return false; }
}
/** 대출 가능 여부와 저장 결과를 같은 장부로 계산한다. 읽거나 쓰지 못하면 null */
export function requestBook(id, name, today = gameDay()) {
  const ledger = read(), at = place(name);
  if (!ledger || !at) return null;
  const s = clean(ledger[id], today), why = whyNot(s, at, today);
  if (why) return { why, stop: s.stop };
  const due = dueOf(today);
  const same = s.loans.find(r => r[0] === at && r[2] === due && !r[3]);
  if (same) same[1]++; else s.loans.push([at, 1, due, 0, 0]);
  return write(ledger, id, s, today) ? { due } : null;
}
/** 한 권 빌린다. 빌렸으면 반납일, 못 빌리면 null */
export function borrow(id, name, today) {
  return requestBook(id, name, today)?.due ?? null;
}
/** 이 도서관에서 빌린 책을 모두 돌려준다. { n: 권수, late: 가장 늦은 일수, stop } 또는 null. 빌린 도서관에서만 받는다 */
export function giveBack(id, name, today = gameDay()) {
  const ledger = read();
  if (!ledger) return null;
  const s = clean(ledger[id], today), at = place(name), mine = s.loans.filter(r => r[0] === at);
  if (!mine.length) return null;
  const late = worstLate(mine, today), until = late ? addDays(today, late) : '';
  s.loans = s.loans.filter(r => r[0] !== at);
  if (until > s.stop) s.stop = until;
  return write(ledger, id, s, today) ? { n: mine.reduce((a, r) => a + r[1], 0), late, stop: s.stop } : null;
}
/** 이 도서관 책 가운데 미룰 수 있는 것의 반납일을 7일 미룬다. 가장 이른 새 반납일 또는 null */
export function extend(id, name, today = gameDay()) {
  const ledger = read();
  if (!ledger) return null;
  const s = clean(ledger[id], today), hit = s.loans.filter(r => r[0] === place(name) && canExtend(s.loans, r, today));
  if (!hit.length) return null;
  for (const r of hit) { r[2] = addDays(r[2], LOAN.MORE); r[3] = 1; r[4] = 0; }
  return write(ledger, id, s, today) ? hit.map(r => r[2]).sort()[0] : null;
}
/** 새로 알릴 묶음(반납일 하루 전부터, 그리고 연체된 뒤)을 돌려주고 알린 것으로 적는다 */
export function newNotices(id, today = gameDay()) {
  const ledger = read();
  if (!ledger) return [];
  const s = clean(ledger[id], today), hit = [];
  for (const r of s.loans) {
    const step = today > r[2] ? 2 : today >= addDays(r[2], -1) ? 1 : 0;
    if (step > r[4]) { r[4] = step; hit.push(r); }
  }
  return hit.length && write(ledger, id, s, today) ? hit : [];
}
