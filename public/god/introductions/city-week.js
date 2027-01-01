import { planDay, startDay, tickets } from './city-calendar.js';

// Only pair the same ordered endpoints. A weekend introduction can
// require extra contacts even though the two endpoints are unchanged.
export function matchWeek(weekday, rest) {
  const key = m => m.start + '/' + m.target;
  const byPair = new Map(rest.map((m, index) => [key(m), index]));
  return weekday.flatMap((m, index) => {
    const j = byPair.get(key(m));
    if (j === undefined) return [];
    return [{ start: m.start, target: m.target, indices: [index, j], missions: [m, rest[j]] }];
  });
}

export function timeline(state) {
  if (!state?.log.length) return null;
  const start = state.log[0].begin;
  const pieces = [];
  const add = (kind, from, to, index) => {
    if (from < to) pieces.push({ kind, from, to, index, contact: state.log[index].to });
  };
  state.log.forEach((leg, i) => {
    if (i) {
      add(leg.ride ? 'ride' : 'walk', state.log[i - 1].end, leg.arrive, i);
      add('wait', leg.arrive, leg.begin, i);
    }
    add('meet', leg.begin, leg.end, i);
  });
  const totals = { walk: 0, ride: 0, wait: 0, meet: 0 };
  for (const p of pieces) totals[p.kind] += p.to - p.from;
  return { start, finish: state.time, elapsed: state.time - start, totals, pieces };
}

export function compareDays(first, second) {
  const tracks = [first, second].map(timeline);
  if (tracks.includes(null) || first.at !== second.at || first.log[0].to !== second.log[0].to) return null;
  const times = [...new Set(tracks.flatMap(t => t.pieces.flatMap(p => [p.from, p.to])))].sort((a, b) => a - b);
  const other = new Map(second.log.map((leg, index) => [leg.to, { leg, index }]));
  const common = first.log.flatMap((leg, i) => {
    const entry = other.get(leg.to);
    if (!entry) return [];
    return [{ contact: leg.to, indices: [i, entry.index], times: [leg.begin, entry.leg.begin],
      difference: entry.leg.begin - leg.begin }];
  });
  function at(minute) {
    if (!Number.isInteger(minute) || minute < times[0] || minute > times.at(-1)) return null;
    return tracks.map(track => {
      if (minute < track.start) return { kind: 'before', remaining: track.start - minute };
      if (minute >= track.finish) return { kind: 'finished', remaining: 0 };
      const p = track.pieces.find(row => row.from <= minute && row.to > minute);
      return { ...p, remaining: p.to - minute };
    });
  }
  const delta = {
    finish: second.time - first.time, elapsed: tracks[1].elapsed - tracks[0].elapsed,
    walk: second.walk - first.walk, wait: second.wait - first.wait, tickets: first.left - second.left,
  };
  return { tracks, times, common, delta, at };
}

// For each ticket budget take the earliest feasible route. The pair
// objective is the earlier of the possible last finishes, then the sum
// of finish times. These are monotone in either route's finish time.
function possibilities(graph, mission) {
  const options = [];
  for (let limit = 0; limit <= tickets; limit++) {
    const state = planDay(graph, mission, { ...startDay(), left: limit });
    if (!state || state.left > 0) continue;
    options.push({ used: limit, time: state.time, walk: state.walk });
  }
  return options;
}

export function rankWeek(a, b) {
  return a.last - b.last || a.sum - b.sum || a.used - b.used || a.walk - b.walk;
}

export function scoreWeek(a, b) {
  return { last: Math.max(a.time, b.time), sum: a.time + b.time,
    used: a.used + b.used, walk: a.walk + b.walk };
}

export function weekChallenge(graph, pair) {
  const [a, b] = pair.missions.map(m => possibilities(graph, m));
  if (!a.length || !b.length) return null;
  const minimum = a[0].used + b[0].used;
  const budget = Math.min(minimum + 1, tickets * 2);
  const options = a.flatMap(first => b.filter(second => first.used + second.used <= budget)
    .map(second => ({ split: [first.used, second.used], result: scoreWeek(first, second) })));
  options.sort((x, y) => rankWeek(x.result, y.result));
  return { minimum, budget, options, best: options[0] };
}

export function combinedRecords(books, budget) {
  const [a, b] = books.map(book => book?.weekRecords() ?? []);
  const options = a.flatMap(first => b.filter(second => first.used + second.used <= budget)
    .map(second => ({ runs: [first, second], result: scoreWeek(first, second) })));
  return options.sort((x, y) => rankWeek(x.result, y.result));
}
