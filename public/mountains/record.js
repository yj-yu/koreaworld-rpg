// The current body's visit.peaks.done[id] keeps its original first three
// numbers: first climb day, count, most recent climb day (not the maximum).
// Optional inclusive [start, end] pairs remember other dates still reachable
// when switching between an advanced save and the real Korean online clock.
import { PEAKS } from './peaks.js';
export const LISTED = PEAKS.filter(p => p.listed).length;

function advance(entry, no, realDay) {
  const [first, times, last] = entry;
  if (no === first || no === last) return null;
  const next = [first, times + 1, no];
  // Neither clock can revisit a day before the real one. Retire expired
  // ranges on the next successful save, never on a rejected duplicate.
  let insert = last !== first && last >= realDay;
  function append(start, end) {
    const i = next.length - 1;
    if (i > 2 && next[i] + 1 >= start) next[i] = Math.max(next[i], end);
    else next.push(start, end);
  }
  for (let i = 3; i + 1 < entry.length; i += 2) {
    const start = entry[i], end = entry[i + 1];
    if (start <= no && no <= end) return null;
    if (end < realDay) continue;
    if (insert && last < start) {
      append(last, last);
      insert = false;
    }
    append(Math.max(start, realDay), end);
  }
  if (insert) append(last, last);
  return next;
}

/** One climb per summit and Korean date, counted in days since 1970. */
export function climb(kept, id, no) {
  const done = kept.done ||= {}, previous = done[id];
  const entry = previous ? advance(previous, no, Math.floor((Date.now() + 9 * 36e5) / 864e5)) : [no, 1, no];
  if (!entry) return null;
  done[id] = entry;
  const got = PEAKS.filter(p => p.listed && done[p.id]).length;
  return { first: !previous, times: entry[1], got, all: got === LISTED };
}
/** Farther than this from the top it does not count: on the flat top beside the stone, on foot */
export const onTop = (P, t) => Math.hypot(P.x - t.x, P.z - t.z) < 14 && Math.abs(P.y - t.y) < 6;
/** Next summit to go to: the nearest one on the list that is not noted, or null */
export function next(kept, x, z) {
  let nearest = null, best = Infinity;
  for (const p of PEAKS) {
    if (!p.listed || kept.done?.[p.id]) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    // Keep the first entry on a tie, just as the stable sort did.
    if (d < best) { nearest = p; best = d; }
  }
  return nearest;
}
