// Provincial urban rail times at run time: one city's table (2 to 15 KB) is fetched when the player first stands
// at a gate or an entrance of that city, kept while it is used and dropped two minutes after the last question
// or when another city is asked for. Until it arrives, and for a station the table does not know, every answer
// is null and the caller keeps its estimate. Reading: metro-times-core.js.
import { openMetroTimes, flowHours, gateShut } from './metro-times-core.js';
import { dayType } from '../lib/shop-hours.js';
import { gameDay, gameNow } from '../lib/game-day.js';

export const CITIES = ['busan', 'daegu', 'daejeon', 'gwangju'];
const IDLE = 120000;
let read = city => fetch(new URL(`data/metro-times/${city}.json`, document.baseURI)).then(r => (r.ok ? r.json() : null));
let held = null, timer = null, memo = null;

function drop() { held = memo = null; clearInterval(timer); timer = null; }
// Retry on demand only. Crowds and platform boards can query every frame,
// so a pending read owns the slot and failures back off even during use.
async function loadTable(mine) {
  mine.retryAt = Infinity;
  try {
    const data = await read(mine.city);
    if (held !== mine) return;
    if (data) {
      mine.table = openMetroTimes(data);
      return;
    }
  } catch {
    if (held !== mine) return;
  }
  mine.retryAt = Date.now() + mine.delay;
  mine.delay = Math.min(mine.delay * 2, 60000);
}
/** The table of a city, or null while it loads (or if it cannot be had). */
export function metroTimes(city) {
  if (held?.city !== city) {
    drop();
    if (!CITIES.includes(city)) return null;
    const mine = held = { city, table: null, used: 0, retryAt: 0, delay: 5000 };
    timer = setInterval(() => { if (Date.now() - mine.used > IDLE) drop(); }, IDLE / 2);
    timer.unref?.();
  }
  held.used = Date.now();
  if (held.used >= held.retryAt) loadTable(held);
  return held.table;
}
export const releaseMetroTimes = drop;
/** Tests read from disk. */
export const readMetroTimesWith = fn => { read = fn; drop(); };

// Trains after midnight still belong to the day before: before 04:00 on the game clock (h) it is yesterday's table.
export function serviceDay(h) {
  const wd = globalThis.__game?.weekday;
  if (Number.isInteger(wd)) return dayType(0, h < 4 ? (wd + 6) % 7 : wd);
  return dayType(gameNow() - (h < 4 ? 864e5 : 0));
}

/** The gate of a provincial station (metro-path.js regionalStations) at hour h: { first, last } in minutes and
 *  whether it is shut. late: an hour the last train is held to on a special night (0 for none). */
export function gateAt(station, h, late = 0, day = serviceDay(h), towards) {
  const t = station?.regional && metroTimes(station.city)?.hours(station.name, day, station.lines, towards);
  if (!t) return null;
  const last = Math.max(t.last, late * 60);
  return { first: t.first, last, shut: gateShut(h, t.first, last) };
}

/** Boarding hours on this face only. A missing directional row falls
 *  back to the gate estimate in the caller, never to a different line. */
export function platformAt(station, towards, h, late = 0, day = serviceDay(h)) {
  if (!station?.regional || station.city !== towards?.city) return null;
  return gateAt(station, h, late, day, towards.name);
}

/** Timetabled minutes of a ride between two provincial stations on a line both are on. */
export function rideMinutes(from, to) {
  if (!from?.regional || from.city !== to?.city) return null;
  const shared = from.lines.filter(l => to.lines.includes(l));
  return metroTimes(from.city)?.minutes(from.name, to.name, shared.length ? shared : undefined) ?? null;
}

/** For the people at a street entrance { name, city } at hour h: { hours: { down, up } in hours, headway in minutes }. */
// The city table is immutable until drop() clears it and this single entrance.
export function entranceFlow(m, h, day) {
  const t = m?.city && metroTimes(m.city);
  if (!t) return null;
  // Check the cheap date key each frame. Resolve holidays only on a miss.
  const wd = globalThis.__game?.weekday;
  const key = day || (Number.isInteger(wd) ? wd : gameDay(held.used)), early = !day && h < 4;
  if (!memo || memo.name !== m.name || memo.key !== key || memo.early !== early) {
    const d = day || serviceDay(h), open = t.hours(m.name, d);
    memo = { name: m.name, key, early, v: open ? { hours: flowHours(open), headway: t.headway(m.name, d) } : null };
  }
  return memo.v;
}
