// One cross section of a road side: the paved band beside the kerb and the cycle track in it.
import { FOOT, TRACK } from './areas.mjs';
const { max, min } = Math;

export const LEAST = .8, MOST = 9; // metres. Wider is a square or the mouth of a side street, not a footway.
const JOIN = 1.6;   // a planted strip or a row of kerb stones this wide still belongs to one pavement
const SHARED = 1.8; // a cycle track alone and at least this wide is a path shared with people on foot
export const reachOf = c => c <= 2 ? 8 : 4; // how far beyond the game's kerb the pavement of a road may begin

// spans: [kind, from, to] in metres from the centre line. half: half the carriageway of the game.
// Gives { from, w, at, track } in metres, at and track from the inner edge of the band; null: nothing at all;
// false: something is here that is not a clear footway beside this road.
export function section(spans, c, half) {
  const S = spans.filter(s => s[2] - s[1] > .3);
  if (!S.length) return null;
  const first = S.find(s => s[2] > half - 1 || s[1] > half * .5);
  if (!first || first[1] > half + reachOf(c) || first[1] < half * .5) return false; // too far off, or across the road
  let to = first[2], foot = 0, a = Infinity, b = -Infinity;
  const from = first[1];
  for (const [kind, f, t] of S) {
    if (f < from || f > to + JOIN) continue;
    to = max(to, t);
    if (kind === FOOT) foot += t - f;
    if (kind === TRACK) { a = min(a, f); b = max(b, t); }
  }
  const w = to - from;
  if (w < LEAST || w > MOST || !foot && w < SHARED) return false;
  // Two tracks with a pavement between them are not one wide track.
  const track = b - a > 0 && b - a < 4.5 ? b - a : 0;
  return { from, w, at: track ? a - from : 0, track, shared: !foot };
}
