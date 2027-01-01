// For a straight segment check each intersected 40 m cell instead of sampling
// only the endpoints. At a corner, reject a diagonal hop across water.
import { MAX_STOPS } from '../../public/journey/tour-core.js';
import { earth, metres } from './district-tour-sources.mjs';

export function dryLeg(a, b, land) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const sx = Math.sign(dx), sz = Math.sign(dz);
  let i = Math.floor(a.x / 40), j = Math.floor(a.z / 40);
  const endI = Math.floor(b.x / 40), endJ = Math.floor(b.z / 40);
  const dry = (x, z) => land(x * 40 + 20, z * 40 + 20);
  while (dry(i, j)) {
    if (i === endI && j === endJ) return true;
    const tx = i === endI ? Infinity : ((i + (sx > 0 ? 1 : 0)) * 40 - a.x) / dx;
    const tz = j === endJ ? Infinity : ((j + (sz > 0 ? 1 : 0)) * 40 - a.z) / dz;
    if (tx === tz && !(dry(i + sx, j) && dry(i, j + sz))) return false;
    if (tx <= tz) i += sx;
    if (tz <= tx) j += sz;
  }
  return false;
}

const unique = stops => new Set(stops.map(s => s.kind)).size;
const main = site => ['discovery', 'album', 'view', 'market'].includes(site.source);
const before = (a, b) => a.d - b.d || a.lat - b.lat || a.lon - b.lon;

// Compare every permutation, fixing the nearest stop.
// The shortest geometric loop itself must be dry, even if a longer one is safe.
function shortest(stops, distances) {
  let chosen, length = Infinity;
  function visit(path, left, sum) {
    if (sum >= length) return;
    const last = path.at(-1);
    if (!left.length) {
      const total = sum + distances[last][path[0]];
      if (total < length - 1e-7) { length = total; chosen = path; }
      return;
    }
    for (const next of left) visit([...path, next], left.filter(i => i !== next), sum + distances[last][next]);
  }
  visit([stops[0]], stops.slice(1), 0);
  return { order: chosen, length };
}

export function chooseLoop({ center, anchors, sites }, land, reject) {
  const points = [];
  for (const s of sites) {
    if (!land(s.x, s.z)) reject(s, 'water');
    else if (points.some(t => metres(t, s) < 10)) reject(s, 'duplicate');
    else points.push(s);
  }
  if (points.length < 3 || unique(points) < 2) return { reason: 'insufficient variety', count: points.length };
  points.sort(before);
  const distances = points.map(a => points.map(b => metres(a, b)));
  const compatible = points.map((a, i) => points.map((b, j) =>
    a.name !== b.name && distances[i][j] >= 300 && earth(a, b) >= 300 && earth(b, a) >= 300));
  const dry = points.map(() => []);
  const edge = (i, j) => dry[i][j] ??= dry[j][i] ??= dryLeg(points[i], points[j], land);

  // A route needs a land connection back to the city. Propagate reachability
  // through other verified town sites, including ones outside the final tour.
  // The average of two town centres may be in a bay (Changwon). Keep the
  // radius from that average, but connect to an actual in-game region.
  const starts = land(center.x, center.z) ? [center] : anchors;
  const linked = points.map(s => starts.some(a => dryLeg(a, s, land)));
  const queue = points.flatMap((_, i) => linked[i] ? [i] : []);
  for (const i of queue) {
    for (let j = 0; j < points.length; j++) {
      if (!linked[j] && edge(i, j)) { linked[j] = true; queue.push(j); }
    }
  }
  function route(indices) {
    const stops = indices.map(i => points[i]);
    if (unique(stops) < 2) return;
    const { order, length } = shortest(indices, distances);
    if (!order.every((i, n) => edge(i, order[(n + 1) % order.length]))) return;
    // Prefer compact circuits with different playable activities. For two
    // equally varied selections, favour shorter trips and a central start.
    const playable = stops.filter(main);
    const score = (length <= 12000 ? 100 : 0) + 10 * unique(playable) +
      4 * unique(stops) + playable.length - length / 6000 - stops[0].d / 12000;
    return { order, length, score };
  }
  let best;
  for (let i = 0; i < points.length; i++) if (linked[i]) {
    for (let j = i + 1; j < points.length; j++) if (compatible[i][j] && edge(i, j)) {
      for (let k = j + 1; k < points.length; k++) {
        if (!compatible[j][k] || !compatible[i][k]) continue;
        const pick = route([i, j, k]);
        if (pick && (!best || pick.score > best.score)) best = pick;
      }
    }
  }
  if (!best) return { reason: 'separation or water', count: points.length, linked: queue.length };
  // Extend a viable triangle only when the extra stop adds variety or
  // gameplay, without turning a short local trip into a long one.
  while (best.order.length < MAX_STOPS) {
    let next = best;
    for (let i = 0; i < points.length; i++) {
      if (!best.order.every(j => compatible[i][j])) continue;
      const pick = route([...best.order, i].sort((a, b) => a - b));
      if (pick && pick.score > next.score) next = pick;
    }
    if (next === best) break;
    best = next;
  }
  return { stops: best.order.map(i => points[i]), length: best.length };
}
