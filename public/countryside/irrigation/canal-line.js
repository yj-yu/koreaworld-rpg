// What of a canal can be laid once the roads and buildings round it are loaded: one stretch, or two with a culvert under the road between them.
const STEP = 1;
const CULVERT = 10;  // metres under a road at most
const SHORTEST = 8;  // metres on each side of a culvert
const ALONE = 14;    // and of a canal without one

/**
 * length: metres, free(t): nothing stands at t along the line, road(t): a road crosses there
 * { runs: [[from, to], ...], culvert: [from, to] or null } or null. A generator, because every look asks the colliders
 */
export function* lay(length, free, road) {
  const open = [];
  let start = null;
  const n = Math.floor(length / STEP);
  for (let k = 0; k <= n + 1; k++) {
    const t = -length / 2 + k * STEP;
    const ok = k <= n && free(t);
    if (ok) start ??= t;
    else if (start !== null) {
      open.push([start, t - STEP]);
      start = null;
    }
    if (k % 6 === 5) yield;
  }
  for (let i = 1; i < open.length; i++) {
    const [p, q] = [open[i - 1], open[i]];
    const wide = q[0] - p[1];
    if (wide <= CULVERT && p[1] - p[0] >= SHORTEST && q[1] - q[0] >= SHORTEST && road((p[1] + q[0]) / 2)) return { runs: [p, q], culvert: [p[1], q[0]] };
  }
  const best = open.sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
  return best && best[1] - best[0] >= ALONE ? { runs: [best], culvert: null } : null;
}

/** The first of the lines at these distances on which a canal can be laid well: most of its length, or else the longest. at(v) answers [free, road] for the line at v */
export function* beside(length, distances, at) {
  const reach = line => line.runs.reduce((sum, [a, b]) => sum + b - a, 0);
  let best = null;
  let where = 0;
  for (const v of distances) {
    const [free] = at(v);
    if (![-.3, 0, .3].some(q => free(q * length))) continue;
    const line = yield* lay(length, ...at(v));
    if (!line || best && reach(line) <= reach(best)) continue;
    [best, where] = [line, v];
    if (reach(line) > length * .8) break;
  }
  if (best) at(where);
  return best;
}

/** Places along a run where a slab lets people over to the field, never more than `apart` metres from the next */
export function crossings([from, to], apart = 15) {
  const n = Math.max(1, Math.round((to - from) / apart));
  return Array.from({ length: n }, (_, k) => from + (to - from) * (k + .5) / n);
}
