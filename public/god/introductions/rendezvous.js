import { begin, options, replay, status } from './encounter.js';

export function task(stage, side) {
  return {
    target: stage.target, deadline: stage.close, errands: stage.errands[side],
    passes: stage.passes, breaks: stage.breaks, noBike: stage.noBike,
  };
}

const keys = state => state.path.map(leg => leg.key);
const used = (stage, a, b) => 2 * stage.passes - a.passes - b.passes;
function visited(stage, state) {
  let mask = 0;
  for (const leg of state.path) if (leg.to !== stage.target) mask |= 1 << leg.to;
  return mask;
}

export function assess(stage, paths) {
  if (!Array.isArray(paths) || paths.length !== 2) return null;
  const states = [0, 1].map(i => replay(task(stage, i), paths[i]));
  if (states.some(s => !s)) return null;
  const [a, b] = states;
  const shared = visited(stage, a) & visited(stage, b);
  const conflicts = a.path.filter(l => shared & (1 << l.to)).map(l => l.to);
  const outcomes = states.map((s, i) => status(task(stage, i), s));
  const passes = used(stage, a, b);
  const arrived = outcomes.every(v => v === 'done');
  const time = Math.max(a.time, b.time);
  const gap = Math.abs(a.time - b.time);
  const ok = arrived && !conflicts.length && passes <= stage.passes &&
    time >= stage.open && gap <= stage.tolerance;
  return { states, outcomes, gap, time, conflicts, passes, arrived, ok };
}

// Earlier arrivals cannot dominate later ones here. A slower path may be
// the only one compatible with the other volunteer's hand-off window.
// Preserve the exact minute, guest list, bike count and retained prefix.
function completions(stage, side, original, locked) {
  const request = task(stage, side);
  const start = locked ? replay(request, original) : begin(request);
  const final = [];
  let frontier = [{ state: start, mask: visited(stage, start), keep: locked ? original.length : 0 }];
  while (frontier.length) {
    const next = new Map();
    for (const row of frontier) {
      const { state, mask, keep } = row;
      const result = status(request, state);
      if (result === 'done' && state.time + stage.tolerance >= stage.open) final.push(row);
      if (result !== 'open') continue;
      for (const choice of options(request, state)) {
        if (choice.status !== 'done' && choice.status !== 'open') continue;
        const s = choice.after;
        const guests = s.at === request.target ? mask : mask | (1 << s.at);
        const retained = keep === state.path.length && original[keep] === choice.leg.key ? keep + 1 : keep;
        // All guests belong to distinct tiers, so the mask and current
        // neighbour also determine which mandatory errands are complete.
        const key = [guests, s.at, s.time, s.passes, retained].join('/');
        const old = next.get(key);
        if (!old || old.state.walk > s.walk) next.set(key, { state: s, mask: guests, keep: retained });
      }
    }
    frontier = [...next.values()];
  }
  return final;
}

const order = {
  repair: (a, b) => a.changes - b.changes || a.gap - b.gap || a.time - b.time || a.walk - b.walk,
  sync: (a, b) => a.gap - b.gap || a.time - b.time || a.changes - b.changes || a.walk - b.walk,
  walk: (a, b) => a.walk - b.walk || a.changes - b.changes || a.gap - b.gap || a.time - b.time,
  passes: (a, b) => a.passes - b.passes || a.changes - b.changes || a.gap - b.gap || a.time - b.time,
};

export function solve(stage, paths = [[], []], locks = [false, false]) {
  if (!assess(stage, paths)) return null;
  const second = new Map();
  for (const b of completions(stage, 1, paths[1], locks[1])) {
    const t = b.state.time;
    if (!second.has(t)) second.set(t, []);
    second.get(t).push(b);
  }
  const best = {};
  const objectives = Object.entries(order);
  for (const a of completions(stage, 0, paths[0], locks[0])) {
    const t = a.state.time;
    const low = Math.max(t - stage.tolerance, t < stage.open ? stage.open : 0);
    const high = Math.min(t + stage.tolerance, stage.close);
    for (let minute = low; minute <= high; minute++) {
      const bucket = second.get(minute);
      if (!bucket) continue;
      for (const b of bucket) {
        if (a.mask & b.mask) continue;
        const passes = used(stage, a.state, b.state);
        if (passes > stage.passes) continue;
        const plan = {
          changes: paths[0].length + paths[1].length - a.keep - b.keep,
          keep: [a.keep, b.keep], gap: Math.abs(t - minute), time: Math.max(t, minute),
          walk: a.state.walk + b.state.walk, passes, states: [a.state, b.state],
        };
        for (const [key, compare] of objectives) {
          if (!best[key] || compare(plan, best[key]) < 0) best[key] = plan;
        }
      }
    }
  }
  return best.repair ? best : null;
}

export function duetBook(stage, resume = null) {
  let history = [{ paths: [[], []], locks: [false, false] }];
  let cursor = 0;
  const current = () => history[cursor];
  const medals = new Set();
  // Retain a witness for each earned medal even if its path is no
  // longer in the undo stack. Imports derive the medals by replay.
  const proofs = [];
  function earned(paths, result) {
    if (!result.ok) return;
    const count = medals.size;
    medals.add('meet');
    if (!result.gap) medals.add('sync');
    if (!result.passes) medals.add('walk');
    if (medals.size > count) proofs.push(paths);
  }
  if (resume !== null) {
    const [frames, position, wins] = resume;
    if (!Array.isArray(frames) || !frames.length || frames.length > 101 ||
        !Number.isInteger(position) || position < 0 || position >= frames.length ||
        !Array.isArray(wins) || wins.length > 3) throw new RangeError('Invalid pair history');
    for (const paths of wins) {
      const result = assess(stage, paths);
      if (!result?.ok) throw new RangeError('Incomplete rendezvous');
      earned(structuredClone(paths), result);
    }
    history = frames.map(frame => {
      if (!Array.isArray(frame) || frame.length !== 2) throw new RangeError('Invalid pair frame');
      const [paths, locks] = frame;
      const result = assess(stage, paths);
      if (!result || result.passes > stage.passes || result.conflicts.length ||
          !Array.isArray(locks) || locks.length !== 2 ||
          locks.some((v, i) => typeof v !== 'boolean' || (v && !paths[i].length))) {
        throw new RangeError('Invalid pair choices');
      }
      const copy = paths.map(path => [...path]);
      earned(copy, result);
      return { paths: copy, locks: [...locks] };
    });
    cursor = position;
  }
  function push(paths, locks) {
    const result = assess(stage, paths);
    if (!result || result.passes > stage.passes || result.conflicts.length) return false;
    history.splice(cursor + 1);
    history.push({ paths, locks });
    if (history.length > 101) history.shift();
    cursor = history.length - 1;
    earned(paths, result);
    return true;
  }
  function snapshot() {
    const { paths, locks } = current();
    return { ...assess(stage, paths), locks: [...locks], medals: [...medals],
      undo: cursor > 0, redo: cursor + 1 < history.length };
  }
  function trim(i, position) {
    const { paths, locks } = current();
    if ((i !== 0 && i !== 1) || locks[i] || !Number.isInteger(position) ||
        position < 0 || position >= paths[i].length) return false;
    return push(paths.with(i, paths[i].slice(0, position)), locks);
  }
  function advance(i, key) {
    const { paths, locks } = current();
    if ((i !== 0 && i !== 1) || locks[i]) return false;
    return push(paths.with(i, [...paths[i], key]), locks);
  }
  function lock(i) {
    const { paths, locks } = current();
    if ((i !== 0 && i !== 1) || !paths[i].length) return false;
    return push(paths, locks.with(i, !locks[i]));
  }
  function hint(priority) {
    if (!Object.hasOwn(order, priority)) return null;
    const source = current();
    const plan = solve(stage, source.paths, source.locks)?.[priority];
    if (!plan) return null;
    const keep = [...plan.keep];
    const route = plan.states.map(keys);
    const changed = keep.map((n, i) => source.paths[i].length - n);
    return {
      ...plan, changed,
      next: plan.states.map((s, i) => s.path[keep[i]] || null),
      // Remove the two invalid tails as one undoable change. The player
      // must still make the new introductions one step at a time.
      rewind() {
        if (source !== current() || !changed.some(Boolean)) return false;
        return push(route.map((path, i) => path.slice(0, keep[i])), source.locks);
      },
    };
  }
  return {
    snapshot, advance, trim, lock, hint,
    save: () => structuredClone([history.map(h => [h.paths, h.locks]), cursor, proofs]),
    reset: () => push([[], []], [false, false]),
    undo() { if (!cursor) return false; cursor--; return true; },
    redo() { if (cursor === history.length - 1) return false; cursor++; return true; },
  };
}
