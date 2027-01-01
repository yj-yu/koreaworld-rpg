import { TITLES, songInfo } from '../../journey/busk-core.js';

export const metres = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function programme(snapshot) {
  const { day, origin } = snapshot;
  const songs = new Map();
  const stops = snapshot.shows.map(show => {
    if (!songs.has(show.name)) {
      const { title, bpm, secs } = songInfo(show.name + '|' + day);
      songs.set(show.name, { title, bpm, secs, song: TITLES.indexOf(title) });
    }
    return { ...show, ...songs.get(show.name), d: origin ? metres(origin, show) : Infinity };
  }).sort((a, b) => a.d - b.d);
  const collected = new Set(stops.filter(s => s.heard).map(s => s.song));
  return { ...snapshot, stops, collected, lookup: new Map(stops.map(s => [s.id, s])) };
}

export function search(book, query, filter, song, label) {
  const normalize = text => text.toLowerCase().replace(/\s+/gu, '');
  const term = normalize(query);
  return book.stops.filter(stop => {
    if (song !== -1 && song !== stop.song) return false;
    if (filter === 'cities' && stop.stamped) return false;
    if (filter === 'titles' && book.collected.has(stop.song)) return false;
    if (filter === 'visits' && !stop.heard) return false;
    return !term || normalize([stop.city, stop.district, stop.name, stop.title, label(stop)].join(' ')).includes(term);
  });
}

export function itinerary(origin, stops) {
  let distance = 0, duration = 0, from = origin;
  const legs = stops.map(stop => {
    const d = metres(from, stop);
    from = stop;
    distance += d;
    duration += stop.secs;
    return { stop, d, distance, duration };
  });
  return { legs, distance, duration };
}

// Open path through one venue per group. For a manual selection, each venue
// is its own group. For the song hunt, many venues can play the same song.
// Keep the cheapest prefix for each (set of groups, last venue) pair.
export function shortest(origin, stops, group = s => s.id) {
  if (!origin || !stops.length) return [];
  const groups = new Map();
  for (const s of stops) {
    const key = group(s);
    if (!groups.has(key)) groups.set(key, 1 << groups.size);
  }
  if (groups.size > 8) throw new RangeError('At most eight groups');
  // Any path reaching a venue costs at least its direct distance.
  // A feasible greedy itinerary gives a safe bound, even for a bad order.
  if (stops.length > groups.size) {
    let from = origin, bound = 0;
    const left = new Set(groups.keys());
    while (left.size) {
      let next, best = Infinity;
      for (const stop of stops) {
        if (!left.has(group(stop))) continue;
        const d = metres(from, stop);
        if (d < best) { next = stop; best = d; }
      }
      if (!next) return [];
      left.delete(group(next));
      from = next;
      bound += best;
    }
    stops = stops.filter(s => metres(origin, s) <= bound + 1e-6);
  }
  const bits = stops.map(s => groups.get(group(s)));
  const n = stops.length, all = (1 << groups.size) - 1;
  const costs = new Float64Array((all + 1) * n).fill(Infinity);
  const previous = new Int32Array(costs.length).fill(-1);
  const edges = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    costs[bits[i] * n + i] = metres(origin, stops[i]);
    for (let j = 0; j < i; j++) {
      edges[i * n + j] = edges[j * n + i] = metres(stops[i], stops[j]);
    }
  }
  for (let mask = 1; mask < all; mask++) {
    const base = mask * n;
    for (let i = 0; i < n; i++) {
      const prefix = costs[base + i];
      if (!Number.isFinite(prefix)) continue;
      for (let j = 0; j < n; j++) {
        if (mask & bits[j]) continue;
        const index = (mask | bits[j]) * n + j;
        const cost = prefix + edges[i * n + j];
        if (cost >= costs[index]) continue;
        costs[index] = cost;
        previous[index] = base + i;
      }
    }
  }
  let last = all * n;
  for (let k = last + 1; k < costs.length; k++) if (costs[k] < costs[last]) last = k;
  const result = [];
  while (last !== -1) {
    result.push(stops[last % n]);
    last = previous[last];
  }
  return result.reverse();
}

export function hunt(book, candidates) {
  return shortest(book.origin, candidates.filter(s => !book.collected.has(s.song)), s => s.song);
}
