import { connections, days, lookup, nextOpening } from './venues.js';
import { advance, maxWear, ride } from './circuit.js';

// Travel with a fixed purse. A stop can be used to repair gear or
// wait out a ferry delay. Earnings and purchases require a player's choice.
// Keep a Pareto frontier at each stop and date. A cheaper itinerary may
// leave the stage too damaged to perform on arrival.
export function routes(state) {
  const calendar = Array.from({ length: days + 1 }, () => new Map());
  const result = new Map();
  function offer(row) {
    if (row.day > days || row.cost > state.coins || row.wear > maxWear) return;
    const slots = calendar[row.day];
    const prev = slots.get(row.at) || [];
    if (prev.some(old => old.cost <= row.cost && old.wear <= row.wear)) return;
    const keep = prev.filter(old => old.cost < row.cost || old.wear < row.wear);
    slots.set(row.at, [...keep, row]);
  }
  offer({ at: state.at, day: state.day, wear: state.wear, cost: 0, steps: [] });
  for (const stops of calendar) {
    for (const [at, rows] of stops) {
      for (const row of rows) {
        const { steps, wear, cost, day } = row;
        const night = nextOpening(lookup.get(at), day + Math.ceil(Math.max(0, wear + 3 - maxWear) / 5));
        const candidate = { ...row, night };
        const record = result.get(at) || {};
        for (const kind of ['fast', 'cheap', 'show']) {
          if (kind === 'show' && !night) continue;
          if (!record[kind] || earlier(candidate, record[kind], kind)) record[kind] = candidate;
        }
        result.set(at, record);
        offer({ at, day: day + 1, cost, wear: Math.max(0, wear - 5), steps: [...steps, 'mend'] });
        for (const edge of connections(at)) {
          const trip = ride({ ...state, at, day }, edge);
          offer({ at: edge.to, day: day + trip.days, cost: cost + trip.cost, wear: wear + trip.wear,
            steps: [...steps, 'go:' + edge.to] });
        }
      }
    }
  }
  return result;
}

function earlier(a, b, kind) {
  const fields = {
    cheap: ['cost', 'day', 'wear'],
    fast: ['day', 'cost', 'wear'],
    show: ['night', 'cost', 'day', 'wear'],
  }[kind];
  for (const key of fields) if (a[key] !== b[key]) return a[key] < b[key];
  return false;
}

export function follow(state, route, wait) {
  let current = state;
  const actions = route.steps.slice();
  if (wait && route.night) {
    for (let day = route.day; day < route.night; day++) actions.push('mend');
  }
  for (const action of actions) {
    current = advance(current, action);
    if (!current) return null;
  }
  return current;
}
