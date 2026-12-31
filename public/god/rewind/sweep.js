import { shortest, trace, transition } from './route.js';
import { streets } from './streets.js';

// Extra ten-second ticks above the fastest legal walk, followed by the
// squares worth 2, 3, 4 and 5 points. Each can be reached separately,
// but never all four, even when the signals or step-free route change.
const searches = {
  bicycle: [8, 42, 5, 20, 41],
  ticket: [6, 7, 15, 35, 33],
  thermos: [8, 0, 6, 32, 14],
  parcel: [4, 39, 5, 14, 31],
  kite: [4, 32, 35, 47, 21],
  photo: [6, 1, 3, 9, 43],
  milk: [10, 37, 3, 43, 6],
  radio: [4, 34, 7, 20, 2],
  ball: [4, 42, 20, 24, 44],
  lantern: [4, 32, 13, 17, 34],
  apron: [10, 16, 33, 41, 46],
  map: [12, 5, 48, 42, 34],
};

export function sweep(caseId, phase = 0, noStairs = false) {
  if (!Object.hasOwn(searches, caseId)) throw RangeError('unknown investigation');
  const [extra, ...indices] = searches[caseId];
  const sites = indices.map((index, i) => ({ index, value: i + 2 }));
  const route = trace(streets[caseId], phase, noStairs);
  const { map, options } = route;
  const budget = route.best + extra;
  const markers = new Uint8Array(map.tiles.length);
  sites.forEach(({ index }, i) => { markers[index] = 1 << i; });
  const scores = Array.from({ length: 1 << sites.length }, (_, mask) =>
    sites.reduce((sum, site, i) => sum + ((mask >> i) & 1) * site.value, 0));
  const trail = [{ ...route.current(), mask: 0 }];
  const current = () => trail[trail.length - 1];

  // Bucket by arrival time. With the same evidence and sightings, arriving
  // earlier can only help, even when the next crossing is red. Expand at
  // most 49 x 3 x 16 states. Break equal scores by earliest finish.
  function plan(from) {
    const buckets = Array.from({ length: budget + 1 }, () => []);
    const visited = new Uint8Array(map.tiles.length * 3 * scores.length);
    buckets[from.elapsed].push(from);
    let best = null;
    for (const bucket of buckets) {
      for (const state of bucket) {
        const key = state.index + map.tiles.length * (state.seen + 3 * state.mask);
        if (visited[key]) continue;
        visited[key] = 1;
        if (state.index === map.end) {
          if (!best || scores[state.mask] > scores[best.mask]) best = state;
          continue;
        }
        for (let dir = 0; dir < 4; dir++) {
          const next = transition(map, state, dir, options);
          if (next.error || next.elapsed > budget) continue;
          next.mask = state.mask | markers[next.index];
          next.first = state.first ?? dir;
          buckets[next.elapsed].push(next);
        }
      }
    }
    return best;
  }

  function read() {
    const { index, seen, elapsed, mask, wait } = current();
    return {
      index, seen, elapsed, mask, wait, points: scores[mask],
      steps: trail.length - 1, complete: index === map.end,
    };
  }

  function move(dir) {
    const here = current();
    if (here.index === map.end) return 'arrived';
    const next = transition(map, here, dir, options);
    if (next.error) return next.error;
    const finish = shortest(map, next, options);
    if (!finish || finish.elapsed > budget) return 'deadline';
    next.mask = here.mask | markers[next.index];
    trail.push(next);
    return null;
  }

  function undo() {
    if (trail.length === 1) return false;
    trail.pop();
    return true;
  }

  return {
    map, sites, budget, best: scores[plan(current()).mask], read, move, undo,
    hint: () => current().index === map.end ? null : plan(current()).first,
    reset() { trail.length = 1; },
  };
}
