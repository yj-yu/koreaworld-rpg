import { appointments, startDay, take, tickets } from './city-calendar.js';
import { fingerprint } from './city-chain.js';
import { signatures } from './hangul.js';

export const drift = [-60, -45, -30, -15, 0, 15, 30, 45, 60];

// Retain slower alternatives. A dominated ticket can still be the one
// shown on a receipt. The same witness can have several public breaks.
export function photoRoutes(graph, start, length) {
  if (!Number.isInteger(start) || !graph.people[start] || ![3, 4, 5].includes(length)) return [];
  const routes = [];
  const seen = new Set();
  for (const day of [0, 1]) {
    function visit(state) {
      if (state.log.length === length) {
        const key = day + '/' + state.log.map(m => m.key).join('/');
        if (!seen.has(key)) {
          seen.add(key);
          routes.push({ ...state, day, key });
        }
        return;
      }
      for (const move of appointments(graph, day, start, state)) {
        if (!move.late) visit(take(state, move));
      }
    }
    visit(startDay());
  }
  return routes;
}

function evidence(graph, routes) {
  const cards = [];
  function card(field, cost, read, step = -1) {
    const values = routes.map(row => read(row, row.log[step]));
    if (new Set(values).size > 1) cards.push({ field, step, cost, values });
  }
  card('day', 1, r => r.day);
  card('tickets', 1, r => tickets - r.left);
  card('walk', 2, r => r.walk);
  card('wait', 2, r => r.wait);
  card('finish', 3, r => r.time);
  for (let step = 0; step < routes[0].log.length; step++) {
    card('activity', 1, (_, m) => m.window.activity, step);
    card('ride', 1, (_, m) => m.ride, step);
    card('initials', 2, (_, m) => signatures(graph.people[m.to], m.kind)[0], step);
    card('district', 1, (_, m) => graph.people[m.to].district, step);
    card('minutes', 2, (_, m) => m.trip.minutes, step);
    card('start', 3, (_, m) => m.begin, step);
    card('witness', 4, (_, m) => m.to, step);
    card('slot', 3, (_, m) => Number(m.key.split('.')[1]), step);
  }
  return cards;
}

export function expose(graph, routes, frame, printed, targetKey) {
  if (!Number.isInteger(frame) || !Number.isInteger(printed) || frame < 0 || frame >= routes[0]?.log.length) return null;
  const rows = routes.filter(row => drift.includes(printed - row.log[frame].begin));
  const answer = rows.findIndex(row => row.key === targetKey);
  if (answer < 0 || rows.length < 2) return null;
  const cards = evidence(graph, rows);
  const id = fingerprint([graph.rosterKey, frame, printed, rows.map(r => r.key), cards]);
  return { frame, printed, rows, cards, answer, id };
}

// Any of the printed clock offsets can be true. Prefer contact sheets
// with multiple plausible offsets, not just alternative passenger names.
export function cameraCase(graph, start, length, edition = 0) {
  if (!Number.isInteger(edition) || edition < 0 || edition > 2) return null;
  const routes = photoRoutes(graph, start, length);
  if (routes.length < 5) return null;
  let best;
  const first = fingerprint([start, length, graph.rosterKey]) % length;
  for (let n = 0; n < length; n++) {
    const frame = (first + n) % length;
    const buckets = new Map();
    for (const row of routes) {
      const begin = row.log[frame].begin;
      for (const d of drift) {
        const printed = begin + d;
        if (!buckets.has(printed)) buckets.set(printed, { frame, printed, rows: [], offsets: new Set() });
        const bucket = buckets.get(printed);
        bucket.rows.push(row);
        bucket.offsets.add(d);
      }
    }
    for (const b of buckets.values()) {
      if (b.rows.length < 5 || b.offsets.size < 2) continue;
      const rank = Math.min(8, b.rows.length) * b.offsets.size + Math.min(100, b.rows.length) / 100;
      if (!best || rank > best.rank) best = { ...b, rank };
    }
  }
  if (!best) return null;
  const { frame, printed, rows } = best;
  const offset = fingerprint([start, length, printed]) % rows.length;
  const target = rows[(offset + Math.floor(edition * rows.length / 3)) % rows.length];
  return expose(graph, routes, frame, printed, target.key);
}

export function splitCost(card, remaining) {
  const buckets = new Map();
  for (const i of remaining) {
    const v = card.values[i];
    buckets.set(v, (buckets.get(v) ?? 0) + 1);
  }
  const worst = Math.max(...buckets.values());
  return { worst, outcomes: buckets.size, efficiency: (remaining.length - worst) / card.cost };
}

// Exact least-cost proof for one known route, used only in the debrief.
// Each bit is a rival. Pick a hard-to-exclude rival and branch over
// receipts that contradict it. Equivalent masks need only the cheapest.
export function cheapestProof(puzzle, target = puzzle.answer) {
  const { rows, cards } = puzzle;
  if (!Number.isInteger(target) || !rows[target]) return null;
  const bits = rows.map((_, i) => 1n << BigInt(i));
  const options = new Map();
  cards.forEach(({ values, cost }, i) => {
    let mask = 0n;
    values.forEach((v, j) => { if (v !== values[target]) mask |= bits[j]; });
    if (mask && (!options.has(mask) || options.get(mask).cost > cost)) options.set(mask, { i, cost, mask });
  });
  const byRival = bits.filter((_, i) => i !== target).map(bit => ({
    bit, choices: [...options.values()].filter(o => o.mask & bit),
  })).sort((a, b) => a.choices.length - b.choices.length);
  const memo = new Map([[0n, { cost: 0, cards: [] }]]);
  function cover(mask) {
    if (memo.has(mask)) return memo.get(mask);
    let best = null;
    const { choices } = byRival.find(r => r.bit & mask);
    for (const option of choices) {
      if (best && option.cost >= best.cost) continue;
      const tail = cover(mask & ~option.mask);
      if (!tail) continue;
      const cost = option.cost + tail.cost;
      if (!best || cost < best.cost) best = { cost, cards: [option.i, ...tail.cards] };
    }
    memo.set(mask, best);
    return best;
  }
  return cover(((1n << BigInt(rows.length)) - 1n) & ~bits[target]);
}
