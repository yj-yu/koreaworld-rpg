import { besideTrack } from './lines.js';
// A trunk closer than this to the middle of a track would be in the way of the train or of its contact wire.
export const CLEAR = 6.5;

// Drops trees (16 numbers each, x at 12, z at 14) that stand on a railway. Compacts in place, returns the shorter view.
export function clearTrees(a, segments, r = CLEAR) {
  if (!a?.length || !segments?.length) return a;
  let out = 0;
  for (let i = 0; i < a.length; i += 16) {
    if (besideTrack(segments, a[i + 12], a[i + 14], r)) continue;
    if (out !== i) a.copyWithin(out, i, i + 16);
    out += 16;
  }
  return out === a.length ? a : a.subarray(0, out);
}
