import { begin, options, replay, routes, status } from './encounter.js';

// A bulletin can impose errands, closures or a deadline only from the
// checkpoint onwards. Until then the two journeys have identical rules.
export function forecast(event) {
  const shared = { passes: event.passes, errands: [], deadline: Infinity, target: 16 };
  const requests = event.outcomes.map(o => ({ ...o, passes: event.passes }));
  const cache = new Map();
  function best(state) {
    const id = [state.at, state.time, state.passes, state.path.length].join('/');
    if (cache.has(id)) return cache.get(id);
    let result = null;
    if (state.path.length === event.fork) {
      const legs = requests.map(r => routes(r, state)[0]);
      if (legs.every(Boolean)) {
        const margins = legs.map((s, i) => requests[i].deadline - s.time);
        result = { margin: Math.min(...margins), total: margins[0] + margins[1],
          trunk: [], tails: legs.map(s => s.path.slice(event.fork).map(l => l.key)) };
      }
    } else {
      for (const { leg, after } of options(shared, state)) {
        const solution = best(after);
        if (!solution) continue;
        if (!result || solution.margin > result.margin ||
          (solution.margin === result.margin && solution.total > result.total)) {
          result = { ...solution, trunk: [leg.key, ...solution.trunk] };
        }
      }
    }
    // Walking distance is deliberately outside the objective. Store only
    // instructions from here, never a journey with another visitor's prefix.
    cache.set(id, result);
    return result;
  }
  const advance = (i, start, keys) => {
    let state = start;
    for (const key of keys) {
      state = options(requests[i], state).find(m => m.leg.key === key)?.after;
      if (!state) return null;
    }
    return state;
  };
  function inspect(trunk, tails) {
    if (!Array.isArray(trunk) || trunk.length > event.fork ||
      !Array.isArray(tails) || tails.length !== 2 ||
      !tails.every(t => Array.isArray(t) && t.length <= 6 - event.fork)) return null;
    const start = replay(shared, trunk);
    if (!start) return null;
    if (trunk.length < event.fork) {
      if (tails.some(t => t.length)) return null;
      return { start, choices: options(shared, start), branches: [], margin: null };
    }
    const branches = requests.map((r, i) => {
      const state = advance(i, start, tails[i]);
      return state && { state, choices: options(r, state), result: status(r, state), slack: r.deadline - state.time };
    });
    if (!branches.every(Boolean)) return null;
    const margin = branches.every(b => b.result === 'done') ? Math.min(...branches.map(b => b.slack)) : null;
    return { start, branches, margin };
  }
  function guide(trunk, tails, side) {
    const view = inspect(trunk, tails);
    if (!view || ![0, 1].includes(side)) return null;
    const branch = view.branches[side];
    if (branch && best(view.start)) {
      const keys = tails[side];
      for (let n = keys.length; n >= 0; n--) {
        const state = advance(side, view.start, keys.slice(0, n));
        const next = routes(requests[side], state)[0];
        if (next) return { side, undo: keys.length - n, leg: next.path[state.path.length],
          arrival: next.time };
      }
    }
    for (let n = trunk.length; n >= 0; n--) {
      const state = replay(shared, trunk.slice(0, n));
      const plan = best(state);
      if (plan) return { side: null, undo: trunk.length - n, margin: plan.margin,
        leg: options(shared, state).find(m => m.leg.key === plan.trunk[0])?.leg };
    }
    return null;
  }
  return { inspect, guide, optimum: () => structuredClone(best(begin(shared))) };
}

// A revision is either a single move, a rewind on one branch, a
// checkpoint revision clearing both branches, or recall of a solved plan.
function follows(previous, next, solved) {
  if (solved) return true;
  const [before, branches] = previous;
  const [after, tails] = next;
  const same = (a, b) => a.length === b.length && a.every((key, i) => b[i] === key);
  const revision = (a, b) => b.length < a.length
    ? b.every((key, i) => a[i] === key)
    : b.length === a.length + 1 && a.every((key, i) => b[i] === key);
  if (!same(before, after)) return revision(before, after) && tails.every(t => !t.length);
  return branches.some((t, i) => revision(t, tails[i]) && same(branches[1 - i], tails[1 - i]));
}

export function dispatch(event, saved = undefined) {
  const solver = forecast(event);
  let plan = [[], [[], []]];
  const history = [];
  const future = [];
  let record = null;
  if (saved !== undefined) {
    const requireValid = valid => {
      if (!valid) throw new RangeError('Invalid bulletin history');
    };
    const inspect = frame => {
      requireValid(Array.isArray(frame) && frame.length === 2);
      const result = solver.inspect(...frame);
      requireValid(result);
      return result.margin;
    };
    requireValid(Array.isArray(saved) && saved.length === 3);
    const [frames, cursor, proof] = saved;
    requireValid(Array.isArray(frames) && frames.length > 0 && frames.length <= 65 &&
      Number.isInteger(cursor) && cursor >= 0 && cursor < frames.length);
    if (proof !== null) {
      const margin = inspect(proof);
      requireValid(margin !== null);
      record = { plan: structuredClone(proof), margin };
    }
    for (let i = 0; i < frames.length; i++) {
      const margin = inspect(frames[i]);
      requireValid(margin === null || (record && record.margin >= margin));
      requireValid(!i || follows(frames[i - 1], frames[i], margin !== null));
    }
    const copy = structuredClone(frames);
    history.push(...copy.slice(0, cursor));
    plan = copy[cursor];
    future.push(...copy.slice(cursor + 1).reverse());
  }
  function save() {
    if (!history.length && !future.length && !record && !plan[0].length) return null;
    return structuredClone([[...history, plan, ...future.slice().reverse()], history.length, record?.plan ?? null]);
  }
  function replace(next) {
    const result = solver.inspect(...next);
    if (!result) return false;
    history.push(plan);
    if (history.length > 64) history.shift();
    future.length = 0;
    plan = next;
    if (result.margin !== null && (!record || result.margin > record.margin)) {
      record = { plan, margin: result.margin };
    }
    return true;
  }
  function move(side, key) {
    const [trunk, tails] = plan;
    if (trunk.length < event.fork && side === null) return replace([[...trunk, key], tails]);
    if (trunk.length !== event.fork || ![0, 1].includes(side)) return false;
    return replace([trunk, tails.map((t, i) => i === side ? [...t, key] : t)]);
  }
  function back(side, count = 1) {
    const [trunk, tails] = plan;
    if (!Number.isInteger(count) || count < 1) return false;
    if (side === null) return count <= trunk.length && replace([trunk.slice(0, -count), [[], []]]);
    return [0, 1].includes(side) && count <= tails[side].length &&
      replace([trunk, tails.map((t, i) => i === side ? t.slice(0, -count) : t)]);
  }
  function swap(from, to) {
    if (!from.length) return false;
    to.push(plan);
    plan = from.pop();
    return true;
  }
  return {
    save, move, back, undo: () => swap(history, future), redo: () => swap(future, history),
    recall: () => !!record && replace(record.plan),
    guide: side => solver.guide(...plan, side),
    snapshot: () => ({ ...solver.inspect(...plan), canUndo: !!history.length, canRedo: !!future.length,
      high: record?.margin, optimum: record ? solver.optimum().margin : null }),
  };
}
