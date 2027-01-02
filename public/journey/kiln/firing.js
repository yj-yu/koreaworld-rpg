// Festival counters, not physical temperatures, fuel or kiln instructions.
export const controls = [
  { label: ['불씨 유지', 'Embers'], lift: 1, air: 0, fuel: 0 },
  { label: ['장작 한 묶음', 'One bundle'], lift: 3, air: -1, fuel: 1 },
  { label: ['장작 두 묶음', 'Two bundles'], lift: 5, air: -2, fuel: 2 },
  { label: ['바람 넣기', 'Bellows'], lift: 2, air: 2, fuel: 1 },
  { label: ['열기 빼기', 'Vent'], lift: -2, air: 1, fuel: 0 },
];
export const phases = [
  ['예열', 'Warm'], ['건조', 'Dry'], ['달굼', 'Raise'], ['빛내기', 'Glow'],
  ['정점', 'Peak'], ['안정', 'Set'], ['식힘', 'Cool'],
];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function schedule(order) {
  const tall = Number(order.form.height > 135);
  const mouth = order.form.shape.at(-1);
  const peak = 8 + (order.glaze % 3) + tall;
  const targets = [2, 4, peak - 3, peak - 1, peak, peak - 2, peak - 5];
  const oxygen = [-1, 2, 0, 1, -2][order.glaze];
  return phases.map((phase, i) => ({
    phase, heat: targets[i],
    air: i < 2 ? 0 : i === 6 ? 1 : oxygen,
    wind: ((order.seed >> (i * 2)) + mouth) % 3 - 1,
    loss: i < 4 ? 1 : 2,
    weight: i === 4 ? 2 : 1,
  }));
}

export const cold = () => ({ heat: 0, air: 0, fuel: 8, index: 0, penalty: 0 });

export function fire(table, state, id) {
  if (!Number.isInteger(id) || id < 0 || id >= controls.length) return null;
  const item = controls[id];
  const mark = table[state.index];
  if (!mark || item.fuel > state.fuel) return null;
  const air = clamp(state.air + item.air + mark.wind, -3, 3);
  const heat = clamp(state.heat + item.lift - mark.loss + Math.sign(state.air), 0, 14);
  const miss = Math.abs(mark.heat - heat) * 2 + Math.abs(mark.air - air);
  return {
    heat, air, fuel: state.fuel - item.fuel, index: state.index + 1,
    penalty: state.penalty + mark.weight * miss,
  };
}

export function run(table, moves) {
  if (!Array.isArray(moves) || moves.length > table.length) return null;
  let state = cold();
  const log = [];
  for (const id of moves) {
    const next = fire(table, state, id);
    if (!next) return null;
    log.push({ id, state, next });
    state = next;
  }
  return { state, log };
}

export function hearth(order) {
  const table = schedule(order);
  const memo = new Map();
  // Past losses do not restrict later choices. Only this state controls
  // the remaining schedule, so the cache stores additional penalties.
  function rest(state) {
    if (state.index === table.length) return { cost: 0, moves: [], fuel: state.fuel };
    const key = [state.index, state.air, state.heat, state.fuel].join('/');
    if (memo.has(key)) return memo.get(key);
    let best;
    for (let id = 0; id < controls.length; id++) {
      const next = fire(table, state, id);
      if (!next) continue;
      const tail = rest(next);
      const cost = next.penalty - state.penalty + tail.cost;
      if (best && (cost > best.cost || (cost === best.cost && tail.fuel <= best.fuel))) continue;
      best = { cost, moves: [id, ...tail.moves], fuel: tail.fuel };
    }
    memo.set(key, best);
    return best;
  }
  return { table, rest, optimum: rest(cold()) };
}
