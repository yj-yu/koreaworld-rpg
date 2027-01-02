// Ski runs as the land cover knows nothing of them: it calls the open ones fields. No crop, haystack or greenhouse stands on a run.
//   The circles come from data/landmark-tree-clear.json (scripts/ski/resort.py); the streamer hands on what stands in the
//   fourth place: 1 for a run in the packed file of a build, the note of the row while developing. The trodden yard of an open-air stage
//   is marked in the same way (its note begins with 맨땅): no plant at all grows there.
const CELL = 100;
let from = null, grid = null;

/** is (x, z) on a mapped ski run? circles: streamer.treeClear, [x, z, r, 1 or the note of a run] */
export const BARE = /^(스키|맨땅)/;
export const isRun = c => c[3] === 1 || BARE.test(c[3]);
export function onSkiRun(circles, x, z) {
  if (!circles?.length) return false;
  if (from !== circles) {
    from = circles; grid = new Map();
    for (const c of circles) if (isRun(c)) for (let i = Math.floor((c[0] - c[2]) / CELL); i <= Math.floor((c[0] + c[2]) / CELL); i++) for (let j = Math.floor((c[1] - c[2]) / CELL); j <= Math.floor((c[1] + c[2]) / CELL); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
  }
  return !!grid.size && !!grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL))?.some(c => (c[0] - x) ** 2 + (c[1] - z) ** 2 < c[2] * c[2]);
}
