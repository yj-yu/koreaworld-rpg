// What goes on at a sports ground at a given hour of a given day. Pure rules, no page.
// It is a MODEL, not a fixture list: no real match, side or result is meant. What it keeps to:
//   football: the leagues of 2026 ran from 28 February to 6 December, mostly at 14:00 and 16:30 at the weekend (news.tf.co.kr 2380771, isplus.com isp202610260105),
//     with a stop from the end of May to the beginning of July for the World Cup (Yonhap, 27 February 2026)
//   baseball: from 28 March; weekdays 18:30, Saturday 17:00, Sunday 14:00, in July and August 19:00 and 17:00 (kbthink.com/life/card/kbo-2026.html); Monday is free
// ESTIMATED: which weekend or series is at home, the end of the baseball season, summer evenings in football, how many come, and all hours of municipal grounds.
import { hash } from '../nature/kit.js';

const FOOTBALL = [228, 1206];
const BASEBALL = [328, 1005];
const STOPS = { 2026: [525, 704] };
const HALF = 47 * 60; // a half with what is added to it
const BREAK = 15 * 60;
/** seconds from the kick-off to the end, and when the second half starts */
export const MATCH = { half: HALF, second: HALF + BREAK, end: 2 * HALF + BREAK };
const NINE = 3 * 3600; // a game of nine innings
const EARLY = 5400; // the gates open this long before
const LATE = 1500; // and this long after the end the last have left

/** What the rules need of a moment in Korea: ms is the real time, hour the clock of the game */
export function momentOf(ms, hour) {
  const t = new Date(ms + 9 * 36e5);
  return { year: t.getUTCFullYear(), md: (t.getUTCMonth() + 1) * 100 + t.getUTCDate(), number: Math.floor((ms + 9 * 36e5) / 864e5), wd: t.getUTCDay(), hour };
}
const within = (md, [a, b]) => md >= a && md <= b;
const smooth = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export function inSeason(kind, { year, md }) {
  if (kind === 'baseball') return within(md, BASEBALL);
  return within(md, FOOTBALL) && !(STOPS[year] && within(md, STOPS[year]));
}

/** Hour at which a match of the league starts here today, or null */
export function leagueStart(kind, seed, now) {
  if (!inSeason(kind, now)) return null;
  const { md, wd, number } = now;
  const summer = md >= (kind === 'baseball' ? 701 : 601) && md < 901;
  if (kind === 'baseball') {
    if (wd === 1) return null;
    const week = Math.floor((number + 3) / 7); // Monday first
    const series = week * 2 + (wd >= 5 || wd === 0 ? 1 : 0); // Tuesday to Thursday, Friday to Sunday
    if (hash(seed, series, 3) < .5) return null;
    if (wd === 0) return summer ? 17 : 14;
    if (wd === 6) return summer ? 19 : 17;
    return 18.5;
  }
  if (wd !== 0 && wd !== 6) return null;
  const week = Math.floor((number + 1) / 7); // Saturday and Sunday of one weekend
  if ((week + seed) % 2 || (hash(seed, week, 5) < .5) !== (wd === 6)) return null;
  if (summer) return 19;
  return hash(seed, week, 6) < .5 ? 14 : 16.5;
}

/** Hours at which amateurs meet on a municipal ground today */
export function amateurStarts(kind, { md, wd }) {
  if (kind === 'velodrome') return [];
  if (kind === 'baseball') return wd === 0 && within(md, [315, 1130]) ? [9, 13] : [];
  if (wd === 0) return [10, 14];
  return wd === 6 ? [14] : [];
}

const length = kind => (kind === 'baseball' ? NINE : MATCH.end);
function running(kind, starts, hour) {
  for (const start of starts) {
    const t = (hour - start) * 3600;
    if (t > -EARLY && t < length(kind) + LATE) return t;
  }
  return null;
}

/** How many run on the track of a municipal stadium now, 0 to 9 */
export function joggers({ md, hour }, seed) {
  const cold = md < 301 || md > 1130 ? .45 : 1;
  const busy = Math.max(smooth(hour, 5, 6.5) * (1 - smooth(hour, 8, 9.5)), smooth(hour, 17, 19) * (1 - smooth(hour, 20.5, 22)), .25 * smooth(hour, 8, 10) * (1 - smooth(hour, 17, 18)));
  return Math.round(9 * busy * cold * (.7 + .6 * hash(seed, md, 9)));
}

/** The programme: { does, t, share, lamps, n }.
 *  does: 'league' | 'amateur' | 'training' | 'mowing' | 'jogging' | 'riding' | 'closed'; t: seconds since the start; share: part of the seats of the sample that are taken;
 *  lamps: whether the floodlights are wanted when it is dark; n: how many people run, ride or train */
export function programme({ kind, use, track }, seed, now, rain = false) {
  const rest = { does: 'closed', t: 0, share: 0, lamps: false, n: 0 };
  const { md, wd, hour } = now;
  const league = use === 'league' ? leagueStart(kind, seed, now) : null;
  let t = league === null ? null : running(kind, [league], hour);
  if (t !== null) {
    const full = .55 + .45 * hash(seed, now.number, 4);
    const share = full * smooth(t, -EARLY, -300) * (1 - smooth(t, length(kind), length(kind) + LATE));
    return { ...rest, does: 'league', t, share: rain ? share * .7 : share, lamps: true };
  }
  if (use === 'public') {
    t = rain ? null : running(kind, amateurStarts(kind, now), hour);
    if (t !== null && t > -900 && t < length(kind) + 300) return { ...rest, does: 'amateur', t, share: .05 };
    const warm = within(md, [310, 1120]);
    if (kind === 'velodrome') return !rain && warm && wd > 0 && (hour >= 9.5 && hour < 11.5 || hour >= 14 && hour < 17) ? { ...rest, does: 'riding', t: (hour - 9.5) * 3600, n: 4 + Math.floor(5 * hash(seed, now.number, 8)) } : rest;
    if (kind === 'football' && !rain && warm && (wd === 2 || wd === 4) && hour >= 19 && hour < 21) return { ...rest, does: 'training', t: (hour - 19) * 3600, lamps: true, n: 12 };
  }
  // the grass grows from April to October: it is cut twice a week in the morning, but not on the day of a match
  if (kind !== 'velodrome' && league === null && !rain && within(md, [401, 1031]) && (wd === 2 || wd === 5) && hour >= 8.5 && hour < 11) return { ...rest, does: 'mowing', t: (hour - 8.5) * 3600 };
  const n = use === 'public' && track && !rain ? joggers(now, seed) : 0;
  return n ? { ...rest, does: 'jogging', n } : rest;
}

/** Day and hour of the next match of the league within a fortnight: { number, wd, md, start }, or null */
export function nextMatch({ kind, use }, seed, ms, hour) {
  if (use !== 'league') return null;
  for (let day = 0; day < 15; day++) {
    const now = momentOf(ms + day * 864e5, hour);
    const start = leagueStart(kind, seed, now);
    if (start !== null && (day || start > hour)) return { ...now, start };
  }
  return null;
}
