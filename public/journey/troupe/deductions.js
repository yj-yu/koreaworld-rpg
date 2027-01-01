import { inspectBox, inspectLine, validBox } from './box-rays.js';

// At most five possible positions per ray. The final rule applies the
// total bead count across all slices. A clue is propagated only if every
// remaining open position has the same forced value.
export function constraints(box) {
  const all = Array.from({ length: box.size }, (_, index) => index);
  return [...box.rules.filter(rule => rule.token !== '?'), {
    id: -1, cells: all, low: box.count, high: box.count,
  }];
}

function scan(rules, state, stopEarly) {
  const work = [...state];
  const decisions = [];
  let changed;
  do {
    changed = false;
    for (const rule of rules) {
      const { filled, free, blocked } = inspectLine(rule, work);
      if (blocked) return { error: rule.id, decisions, state: work.join('') };
      if (!free) continue;
      const value = filled === rule.high ? 'x' : filled + free === rule.low ? 'o' : null;
      if (value === null) continue;
      for (const at of rule.cells) {
        if (work[at] !== '.') continue;
        work[at] = value;
        changed = true;
        decisions.push({ at, value, id: rule.id, filled, free });
        if (stopEarly) return { state: work.join(''), decisions };
      }
    }
  } while (changed);
  return { state: work.join(''), decisions };
}

export function propagate(box, state) {
  if (!validBox(box, state)) return null;
  return scan(constraints(box), state, false);
}

function choose(box, state) {
  const lines = box.rules.map(rule => inspectLine(rule, state));
  let best = -1, bestWeight = -1;
  for (let at = 0; at < state.length; at++) {
    if (state[at] !== '.') continue;
    let weight = 0;
    for (const id of box.related[at]) {
      const rule = box.rules[id];
      const line = lines[id];
      if (rule.low > line.filled) weight += 1 / line.free;
      if (rule.high < line.free + line.filled) weight += 1 / line.free;
    }
    if (weight > bestWeight) {
      best = at;
      bestWeight = weight;
    }
  }
  return best;
}

function assign(state, at, value) {
  return state.slice(0, at) + value + state.slice(at + 1);
}

// Use a strict node limit for player-designed puzzles. "Stopped" is
// distinct from exhaustive failure so an expensive search cannot claim
// uniqueness or rule out a legal construction.
export function search(box, state = box.base, max = 2, budget = 1800) {
  if (!validBox(box, state) || !Number.isSafeInteger(max) || max < 1 ||
      !Number.isSafeInteger(budget) || budget < 1) return null;
  const rules = constraints(box);
  const pending = [state];
  const answers = [];
  let nodes = 0;
  while (pending.length && nodes < budget && answers.length < max) {
    const result = scan(rules, pending.pop(), false);
    nodes++;
    if (result.error !== undefined) continue;
    const reduced = result.state;
    const at = choose(box, reduced);
    if (at < 0) {
      if (inspectBox(box, reduced).complete) answers.push(reduced);
      continue;
    }
    pending.push(assign(reduced, at, 'x'), assign(reduced, at, 'o'));
  }
  return { nodes, answers, exhausted: pending.length === 0 };
}

export function deduction(box, state) {
  const view = inspectBox(box, state);
  if (!view || view.complete) return null;
  if (view.shortage || view.excess) return { type: 'conflict', id: -1 };
  if (view.errors.length) return { type: 'conflict', id: view.errors[0] };
  const direct = scan(constraints(box), state, false);
  if (direct.error !== undefined) {
    return { type: 'conflict', id: direct.error, chain: direct.decisions };
  }
  const options = search(box, state, 1, 400);
  if (!options.answers.length) {
    return { type: options.exhausted ? 'inconsistent' : 'limit' };
  }
  if (direct.decisions.length) return { type: 'forced', ...direct.decisions[0] };
  const at = choose(box, state);
  const value = options.answers[0][at];
  const rival = search(box, assign(state, at, value === 'x' ? 'o' : 'x'), 1, 200);
  if (!rival.answers.length && rival.exhausted) return { type: 'indirect', at, value };
  return { type: 'example', at, value };
}

// Find a recoverable checkpoint without disturbing the current branch.
export function recover(box, states, cursor) {
  if (!Number.isInteger(cursor) || cursor < 1 || cursor >= states.length) return null;
  for (let i = cursor - 1; i >= 0; i--) {
    const result = search(box, states[i], 1, 100);
    if (result?.answers.length) return i;
    if (cursor - i >= 32) break;
  }
  return 0;
}
