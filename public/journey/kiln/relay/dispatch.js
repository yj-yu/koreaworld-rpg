import { advance, course, start } from '../carriage/road.js';

// A crew can trade speed for supplies. Keep the quickest safe run at each
// exact budget. Speed and stress matter until the last street, then reset.
export function quotes(road) {
  const initial = start(road);
  let active = [{ state: initial, script: '' }];
  for (let at = 0; at < road.stops.length; at++) {
    const layer = new Map();
    for (const { state, script } of active) {
      for (let i = 0; i < 4; i++) {
        const next = advance(road, state, i);
        if (!next || next.stress > road.setting.limit) continue;
        const motion = next.speed * (road.setting.limit + 1) + next.stress;
        const key = (motion * (initial.energy + 1) + next.energy) * (initial.pads + 1) + next.pads;
        if (layer.has(key) && layer.get(key).state.ticks <= next.ticks) continue;
        layer.set(key, { state: next, script: script + i });
      }
    }
    active = layer.values();
  }
  const offers = Array.from(active, ({ state, script }) => ({
    energy: initial.energy - state.energy,
    pads: initial.pads - state.pads, ticks: state.ticks, script,
  }));
  offers.sort((a, b) => a.ticks - b.ticks || a.energy - b.energy || a.pads - b.pads);
  const frontier = [];
  for (const offer of offers) {
    if (!frontier.some(prev => prev.energy <= offer.energy && prev.pads <= offer.pads)) frontier.push(offer);
  }
  return frontier;
}

export const shifts = [
  { name: ['새벽 장', 'Dawn market'], energy: 10, pads: 4, order: [0, 1, 2] },
  { name: ['장마 뒤', 'After the rains'], energy: 13, pads: 1, order: [1, 2, 0] },
  { name: ['야간 교대', 'Night shift'], energy: 4, pads: 6, order: [2, 0, 1] },
];

export function roster(book) {
  return book.orders.map(order => shifts.map((_, i) => {
    const road = course(order, i);
    return { road, offers: quotes(road) };
  }));
}

export function dispatcher(grid, shift) {
  const initial = { energy: shift.energy, pads: shift.pads, ticks: 0, used: 0, stage: 0 };
  const memo = new Map();
  function options(state) {
    const route = shift.order[state.stage];
    if (route === undefined) return [];
    return grid.flatMap((row, vessel) => {
      if (state.used & (1 << vessel)) return [];
      const { road, offers } = row[route];
      return offers.filter(q => q.energy <= state.energy && q.pads <= state.pads).map(q => ({
        ...q, vessel, road,
        id: vessel + '/' + q.script,
        next: {
          energy: state.energy - q.energy, pads: state.pads - q.pads,
          ticks: state.ticks + q.ticks, used: state.used | (1 << vessel), stage: state.stage + 1,
        },
      }));
    });
  }
  // Memoize time remaining only. Prefixes reaching the same storehouse
  // with different elapsed times must not share an absolute arrival time.
  function fastest(state) {
    if (state.stage === shift.order.length) return 0;
    const key = (state.used * (shift.energy + 1) + state.energy) * (shift.pads + 1) + state.pads;
    if (!memo.has(key)) {
      memo.set(key, Math.min(...options(state).map(q => q.ticks + fastest(q.next))));
    }
    return memo.get(key);
  }
  function inspect(plan) {
    if (!Array.isArray(plan) || plan.length > shift.order.length) return null;
    let state = initial;
    const legs = [];
    for (const id of plan) {
      const offer = options(state).find(q => q.id === id);
      if (!offer) return null;
      legs.push({ ...offer, loss: offer.ticks + fastest(offer.next) - fastest(state) });
      state = offer.next;
    }
    return { state, legs, done: state.stage === shift.order.length,
      earliest: state.ticks + fastest(state), choices: options(state) };
  }
  return { inspect, best: fastest(initial) };
}
