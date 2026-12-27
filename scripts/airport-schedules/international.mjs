// International departures of Incheon and Gimpo for the boards and gates inside the terminals. Pure.
//   Upstream rows (countries/kr/air/schedules.json): [number, airline, from, to, departs, arrives, days '1234567', valid from, valid to, terminal, scope].
//   They come from the public timetables of Incheon International Airport Corporation and Korea Airports Corporation (KOGL Type 1).
import { cities } from './cities.mjs';

// Airlines that check in at Incheon Terminal 2 (airport.kr, December 2026). Upstream leaves the terminal blank.
const T2 = new Set(['KE', 'OZ', 'LJ', 'BX', 'RS', 'DL', 'AF', 'KL', 'AM', 'CI', 'GA', 'MF', 'SK']);
const minutes = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const digits = no => +(/(\d+)[A-Z]?$/.exec(no)?.[1] || 0);

/** Rows of one day, one line per aircraft: [number digits, from, to, departs min KST, days mask (1 Monday .. 64 Sunday), terminal 1 or 2]. */
export function parseInternational(upstream, on) {
  const by = new Map();
  for (const [no, , from, to, dep, , days, start, end, , scope] of upstream.flights) {
    if (scope !== 'international' || !['ICN', 'GMP'].includes(from) || !cities[to]) continue;
    // Gimpo's list ends with its last published season and names charter days one by one: keep the flights that ran for a month or more.
    if (from === 'ICN' ? on < start || on > end : (Date.parse(end) - Date.parse(start)) / 864e5 < 30) continue;
    const key = [from, to, dep].join(), mask = [...days].reduce((m, d) => m | 1 << d - 1, 0);
    const at = by.get(key), n = digits(no);
    if (!n || n > 9999) continue;
    // Codeshares list one aircraft several times. The operating airline has the lowest number.
    if (!at) by.set(key, { no: n, from, to, min: minutes(dep), days: mask, terminal: from === 'ICN' && T2.has(no.slice(0, 2)) ? 2 : 1 });
    else {
      at.days |= mask;
      if (n < at.no) { at.no = n; at.terminal = from === 'ICN' && T2.has(no.slice(0, 2)) ? 2 : 1; }
    }
  }
  return [...by.values()].sort((a, b) => a.from.localeCompare(b.from) || a.min - b.min || a.no - b.no || a.to.localeCompare(b.to))
    .map(f => [f.no, f.from, f.to, f.min, f.days, f.terminal]);
}

/** The table the game reads. dep[ICN1 | ICN2 | GMP2]: flat [departs min KST, city index, number, days mask, ...]. */
export function packInternational(rows, commit) {
  const codes = [...new Set(rows.flights.map(f => f[2]))].sort(), dep = {};
  for (const [no, from, to, min, days, terminal] of rows.flights) (dep[from === 'ICN' ? from + terminal : from + 2] ||= []).push(min, codes.indexOf(to), no, days);
  return {
    src: `Incheon International Airport Corporation and Korea Airports Corporation timetables via iseohyun/transit@${commit.slice(0, 7)}`,
    license: rows.license, release: rows.release,
    est: 'The Incheon terminal follows the airline. Codeshares are counted once. Gates are assigned by the game.',
    cities: Object.fromEntries(codes.map(c => [c, cities[c]])), dep,
  };
}

/** Every reason the table is not what the game expects. An empty list means valid. */
export function internationalProblems(j) {
  const bad = [], say = (ok, what) => { if (!ok) bad.push(what); }, codes = Object.keys(j.cities || {});
  for (const k of ['src', 'license', 'release', 'est']) say(typeof j[k] === 'string' && j[k], k);
  say(codes.every(c => /^[A-Z]{3}$/.test(c) && /^[가-힣 ]+$/.test(j.cities[c][0]) && /^[A-Za-z' ]+$/.test(j.cities[c][1])), 'city names');
  say(['ICN1', 'ICN2', 'GMP2'].every(k => j.dep?.[k]?.length), 'three terminals');
  for (const [key, a] of Object.entries(j.dep || {})) {
    say(a.length % 4 === 0, key + ' list');
    for (let i = 0; i < a.length; i += 4) {
      const [min, to, no, days] = a.slice(i, i + 4);
      say(Number.isInteger(min) && min >= 0 && min < 1440 && (i === 0 || min >= a[i - 4]), `${key} ${i / 4} time`);
      say(!!codes[to] && no > 0 && no < 10000 && days > 0 && days < 128, `${key} ${i / 4} row`);
    }
  }
  return bad;
}
