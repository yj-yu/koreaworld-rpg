// Rules of a palace visit: hours, last entry, closing days, fares, combined ticket, stamp booklet. Pure, no browser.
// Checked in December 2026 against Seoul city articles (mediahub.seoul.go.kr 2007521, 2011526, 2019035) and press reports on the
// free Wednesdays (Segye 2026-05-26). Not confirmed on the palaces' own pages: treat special openings and event days as missing.
//   Fares are unchanged since 2005 (a rise planned for January 2027 was put on hold in October 2026). The Secret Garden has its own ticket and is not sold here.
//   A closing day that falls on a public holiday is open, and the first ordinary day after it is closed instead.
//   Free: hanbok, up to 24, from 65, the culture day, the days of Seollal and Chuseok.
import { yearHolidays } from '../lib/kr-holidays.js';

const DAY = 864e5, KST = 9 * 36e5, pad = n => String(n).padStart(2, '0');
// hours by month: [first month, last month, closing hour]. They open at 9 and let the last visitor in an hour before closing
const SEASON = [[2, 5, 18], [6, 8, 18.5], [9, 10, 18], [11, 1, 17.5]];
export const PALACES = {
  gyeongbokgung: { name: '경복궁', won: 3000, shut: 2, hours: [[3, 5, 18], [6, 8, 18.5], [9, 10, 18], [11, 2, 17]], weekly: null },
  changdeokgung: { name: '창덕궁', won: 3000, shut: 1, hours: SEASON, weekly: '2026-10-01' },
  changgyeonggung: { name: '창경궁', won: 1000, shut: 1, hours: [[1, 12, 21]], weekly: '2026-10-01' },
  deoksugung: { name: '덕수궁', won: 1000, shut: 1, hours: [[1, 12, 21]], weekly: '2026-08-01' },
  jongmyo: { name: '종묘', won: 1000, shut: 2, hours: SEASON, weekly: '2026-10-01' },
};
export const COMBINED = { won: 6000, months: 6 };          // the four palaces and Jongmyo, once each

// a day as { y, m, d, wd, key, h } on the Korean calendar
const dayOf = t => { const k = new Date(+t + KST); return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(), wd: k.getUTCDay(), key: k.toISOString().slice(0, 10), h: k.getUTCHours() + k.getUTCMinutes() / 60 + k.getUTCSeconds() / 3600 }; };
const holiday = k => yearHolidays(k.y).get(k.key)?.name || '';
export const dayKey = t => dayOf(t).key;

/** '' open, 'weekly' the closing day of the week, 'moved' closed instead of a closing day that was a holiday */
export function shutOn(t, id) {
  const p = PALACES[id], k = dayOf(t); if (holiday(k)) return '';
  if (k.wd === p.shut) return 'weekly';
  for (let i = 1; i < 10; i++) { const b = dayOf(t - i * DAY); if (!holiday(b)) return ''; if (b.wd === p.shut) return 'moved'; }
  return '';
}
/** '' or why nobody pays today: 'culture' (Wednesday), 'festival' (Seollal, Chuseok) */
export function freeOn(t, id) {
  const p = PALACES[id], k = dayOf(t); if (/설날|추석/.test(holiday(k)) && !yearHolidays(k.y).get(k.key).sub) return 'festival';
  return k.wd === 3 && (p.weekly && k.key >= p.weekly || dayOf(+t + 7 * DAY).m !== k.m) ? 'culture' : '';
}
const closeAt = (p, m) => p.hours.find(([a, b]) => a <= b ? m >= a && m <= b : m >= a || m <= b)[2];

/** The state of a palace. now: ms (or Date), hours read on the Korean clock. phase: before, open, last (inside until closing, nobody
 *  new), after, shut. canEnter is what the gate says. next: ms of the next opening when it is not open. */
export function ticketState(now = gameNow(), palace = 'gyeongbokgung') {
  const p = PALACES[palace]; if (!p) return null; const t = +now, k = dayOf(t), shut = shutOn(t, palace), close = closeAt(p, k.m), last = close - 1;
  const phase = shut ? 'shut' : k.h < 9 ? 'before' : k.h < last ? 'open' : k.h < close ? 'last' : 'after', midnight = Math.floor((t + KST) / DAY) * DAY - KST;
  let next = null; if (phase !== 'open') { let i = phase === 'before' ? 0 : 1; while (i < 12 && shutOn(midnight + i * DAY + 432e5, palace)) i++; next = midnight + i * DAY + 9 * 36e5; }
  // Jongmyo walks with a guide on Monday, Thursday and Friday, except in July and August
  const guided = palace === 'jongmyo' && !shut && [1, 4, 5].includes(k.wd) && !holiday(k) && k.m !== 7 && k.m !== 8;
  return { palace, name: p.name, phase, canEnter: phase === 'open', shut, open: 9, close, last, free: freeOn(t, palace), won: p.won, guided, next, day: k.key };
}
/** What this visitor pays: { won, why }. why: '', culture, festival, hanbok, young, old */
export function fareOf(state, { age = null, hanbok = false } = {}) {
  const why = state.free || (hanbok ? 'hanbok' : age != null && age <= 24 ? 'young' : age != null && age >= 65 ? 'old' : ''); return { won: why ? 0 : state.won, why };
}
/** The date of today with the clock of the game */
export function gameNow(real = Date.now(), h = globalThis.__game?.clockH?.()) { return Number.isFinite(h) ? Math.floor((real + KST) / DAY) * DAY - KST + h * 36e5 : real; }
export const clock = h => `${pad(Math.floor(h))}:${pad(Math.round(h % 1 * 60))}`;

// ---- tickets in the pocket. kept: { day: { palace: date }, shown: { palace: date }, combi: { d: date, used: [palace] }, pass: date }
const later = (key, months) => { const [y, m, d] = key.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10); };
export const combiLeft = (kept, today) => kept.combi && today < later(kept.combi.d, COMBINED.months) ? Object.keys(PALACES).filter(p => !kept.combi.used.includes(p)) : [];
/** '', 'day' (bought for today), 'pass' (the reward for the palace page) or 'combi' */
export function holds(kept, palace, today) { return kept.day?.[palace] === today ? 'day' : kept.pass >= today ? 'pass' : combiLeft(kept, today).includes(palace) ? 'combi' : ''; }
export function buyDay(kept, palace, today) { (kept.day ||= {})[palace] = today; }
export function buyCombi(kept, today) { kept.combi = { d: today, used: [] }; }
/** At the gate. free: this visitor pays nothing. Returns what was shown or '' */
export function show(kept, palace, today, free = false) {
  if (kept.shown?.[palace] === today) return 'again'; const how = free ? 'free' : holds(kept, palace, today); if (!how) return '';
  if (how === 'combi') kept.combi.used.push(palace); (kept.shown ||= {})[palace] = today; return how;
}

// ---- stamps. Three pages; a full page brings something
export const PAGES = [
  { id: 'palace', name: '네 궁궐과 종묘', of: ['gyeongbokgung', 'changdeokgung', 'changgyeonggung', 'deoksugung', 'jongmyo'], xp: 300, won: 0 },
  { id: 'lane', name: '골목과 절', of: ['bukchon', 'insadong', 'ikseon', 'unhyeongung', 'jogyesa'], xp: 200, won: 5000 },
  { id: 'town', name: '시장과 성곽', of: ['tongin', 'gwangjang', 'namsangol', 'naksan'], xp: 200, won: 10000 },
];
export const PASS_DAYS = 30;
export const pageOf = id => PAGES.findIndex(p => p.of.includes(id));
/** Presses a stamp. tilt and ink are kept, so that a page always looks as it was made. Returns { first, page, full, all } */
export function press(kept, id, today, { tilt = 0, ink = 1 } = {}) {
  const S = kept.stamps ||= {}, first = !S[id], page = pageOf(id); if (first) S[id] = [today, Math.round(tilt * 100) / 100, Math.round(ink * 100) / 100];
  const P = PAGES[page], full = first && P.of.every(q => S[q]) && !kept.full?.[P.id]; if (full) { (kept.full ||= {})[P.id] = today; if (P.id === 'palace') kept.pass = dayKey(Date.parse(today + 'T03:00:00Z') + PASS_DAYS * DAY); }
  return { first, page, full, all: full && PAGES.every(q => kept.full[q.id]) };
}
