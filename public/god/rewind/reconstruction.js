import { consistent, answerOf, conflict } from './deduction.js';

// A board contains proposed clock times, in witness order then site order.
// Negative space is unknown. Every operation preserves a partial permutation
// on each track. Moving a card onto another swaps the cards atomically.
export function reconstruction(n) {
  if (![3, 4, 5].includes(n)) throw RangeError('board size');
  let slots = Array(n * 2).fill(null);
  const past = [], future = [];
  let saved = null;

  function apply(next) {
    if (next.every((t, i) => t === slots[i])) return false;
    past.push(slots);
    if (past.length > 64) past.shift();
    slots = next;
    future.length = 0;
    return true;
  }
  function locate(track, time) {
    if (!Number.isInteger(time) || time < 0 || time >= n) return null;
    const start = track * n;
    const found = slots.indexOf(time, start);
    return found < 0 || found >= start + n ? null : found - start;
  }
  function assign(track, time, card) {
    if (track !== 0 && track !== 1) return false;
    if (!Number.isInteger(time) || time < 0 || time >= n) return false;
    if (card !== null && (!Number.isInteger(card) || card < 0 || card >= n)) return false;
    const old = locate(track, time);
    const next = slots.slice();
    const start = track * n;
    if (old !== null) next[start + old] = card === null ? null : slots[start + card];
    if (card !== null) next[start + card] = time;
    return apply(next);
  }
  function transfer(from, to) {
    if (!from.length) return false;
    to.push(slots);
    slots = from.pop();
    return true;
  }
  return {
    locate, assign,
    read: () => slots.slice(),
    undo: () => transfer(past, future),
    redo: () => transfer(future, past),
    clear: () => apply(Array(n * 2).fill(null)),
    forgetHistory() { past.length = 0; future.length = 0; },
    canUndo: () => !!past.length,
    canRedo: () => !!future.length,
    save() { saved = slots; },
    saved: () => saved?.slice(),
    recall: () => saved ? apply(saved) : false,
  };
}

export function assumptions(slots) {
  return slots.flatMap((b, a) => b === null ? [] : [{ op: 'at', a, b }]);
}

// Only collected testimony enters this analysis. In particular a consistent
// guess may differ from the actual story. Show a counterexample in that case
// rather than telling the player which guess to keep.
export function review(rows, facts, slots) {
  const claims = assumptions(slots);
  const possible = consistent(rows, facts);
  const fits = consistent(possible, claims);
  if (!fits.length) {
    return { status: 'clash', core: conflict(rows, facts.concat(claims)) };
  }
  if (claims.length !== slots.length) {
    return { status: 'unfinished', count: fits.length };
  }
  if (possible.length === 1) return { status: 'verified' };
  const other = possible.find(row => row.some((time, i) => time !== slots[i]));
  return {
    status: 'alternative',
    example: Array.from({ length: slots.length / 2 }, (_, t) => answerOf(other, t)),
  };
}

// Explain the first consequence that is forced without any assumptions.
// An unsupported card on the board must never justify another suggestion.
export function implication(rows, facts, slots) {
  const left = consistent(rows, facts);
  if (!left.length) return null;
  for (let a = 0; a < slots.length; a++) {
    const b = left[0][a];
    if (slots[a] === b || !left.every(row => row[a] === b)) continue;
    const contrary = { op: 'absent', a, b };
    const core = conflict(rows, [...facts, contrary]);
    return {
      point: { op: 'at', a, b },
      reasons: core.filter(fact => fact !== contrary),
    };
  }
  return null;
}
