// A deadline, ticket allowance and walking limit must all hold on
// the same route. Separate minima can describe an impossible request.
export const metrics = ['end', 'used', 'gap', 'walk'];

export function fits(result, limits) {
  return metrics.every(key => limits[key] == null || result[key] <= limits[key]);
}

// During indexing all four metrics are present. Avoid allocating a
// record for every pair of itineraries on a busy day.
export function addOutcome(front, end, used, gap, walk) {
  for (let i = front.length - 1; i >= 0; i--) {
    const old = front[i];
    if (old.end <= end && old.used <= used && old.gap <= gap && old.walk <= walk) return;
    if (end <= old.end && used <= old.used && gap <= old.gap && walk <= old.walk) front.splice(i, 1);
  }
  front.push({ end, used, gap, walk });
}

export function criteria() {
  return { limits: {}, target: null, start: null, length: null, status: 'any', sort: 'index' };
}

export function progress(shelf, index, limits) {
  const book = shelf.books.get(index);
  if (!book?.started()) return 'new';
  if (!shelf.done.has(index)) return 'playing';
  return book.satisfies(limits) ? 'met' : 'retry';
}

function eligible(pair, query) {
  if (query.target != null && query.target !== pair.target) return false;
  if (query.start != null && !pair.missions.some(m => m.start === query.start)) return false;
  return query.length == null || pair.length === query.length;
}

function compare(a, b, metric) {
  return a[metric] - b[metric] || a.end - b.end || a.used - b.used || a.gap - b.gap || a.walk - b.walk;
}

export function findContracts(shelf, query) {
  const { limits, status, sort } = query;
  const metric = metrics.includes(sort) ? sort : 'end';
  const matches = [];
  const relax = {};
  const totals = { new: 0, playing: 0, retry: 0, met: 0 };
  let candidates = 0;
  for (const [index, pair] of shelf.rows.entries()) {
    if (!eligible(pair, query)) continue;
    const stage = progress(shelf, index, limits);
    let best;
    const visible = status === 'any' || status === stage;
    if (visible) candidates++;
    for (const outcome of pair.front) {
      if (fits(outcome, limits)) {
        if (!best || compare(outcome, best, metric) < 0) best = outcome;
      } else if (visible && (status === 'any' || status === 'new' || status === 'playing')) {
        // Suggest a single, smallest adjustment while preserving all
        // other constraints. Only show suggestions when no plan fits.
        const over = metrics.filter(k => limits[k] != null && outcome[k] > limits[k]);
        if (over.length === 1) {
          const k = over[0];
          if (relax[k] == null || outcome[k] < relax[k]) relax[k] = outcome[k];
        }
      }
    }
    if (!best) continue;
    totals[stage]++;
    if (visible) matches.push({ index, stage, best });
  }
  if (sort !== 'index') matches.sort((a, b) => compare(a.best, b.best, metric) || a.index - b.index);
  return { matches, totals, candidates, relax: matches.length ? {} : relax };
}

export function nextContract(matches, current) {
  const pos = matches.findIndex(m => m.index === current);
  for (let offset = 1; offset <= matches.length; offset++) {
    const row = matches[(pos + offset) % matches.length];
    if (row.index !== current && row.stage !== 'met') return row.index;
  }
  return null;
}
