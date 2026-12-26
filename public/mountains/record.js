// The list of climbed summits, kept in the save of the current body (god save, visit.peaks): { done: { id: [first day, times, last day] } }. Pure rules.
import { PEAKS } from './peaks.js';
export const LISTED = PEAKS.filter(p => p.listed).length;
/** Notes a climb on day `no` (days since 1970). One climb a day counts for each top. Returns { first, times, got, all } or null when today's is noted already */
export function climb(kept, id, no) {
  const D = kept.done ||= {}, e = D[id]; if (e && e[2] === no) return null;
  D[id] = e ? [e[0], e[1] + 1, no] : [no, 1, no];
  const got = PEAKS.filter(p => p.listed && D[p.id]).length; return { first: !e, times: D[id][1], got, all: got === LISTED };
}
/** Farther than this from the top it does not count: on the flat top beside the stone, on foot */
export const onTop = (P, t) => Math.hypot(P.x - t.x, P.z - t.z) < 14 && Math.abs(P.y - t.y) < 6;
/** Next summit to go to: the nearest one on the list that is not noted, or null */
export const next = (kept, x, z) => PEAKS.filter(p => p.listed && !kept.done?.[p.id]).map(p => [p, Math.hypot(p.x - x, p.z - z)]).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
