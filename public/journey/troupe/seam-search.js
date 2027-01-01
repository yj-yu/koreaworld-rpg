import { layout, locate, turnPiece } from './patchwork.js';

// Each remaining piece and every uncovered square is a required
// column. Choose the smallest column first. No assumption of uniqueness.
export function candidates(pattern, state) {
  const free = p => !state.used.has(p.i) && p.cells.every(at => state.board[at] < 0);
  let fewest = null;
  function consider(list) {
    const choices = [];
    for (const p of list) if (free(p)) {
      choices.push(p);
      if (fewest && choices.length >= fewest.length) return;
    }
    fewest = choices;
  }
  for (const piece of pattern.pieces) {
    if (!state.used.has(piece.i)) consider(pattern.byPiece[piece.i]);
    if (!fewest?.length && fewest) return [];
  }
  for (const at of pattern.slots) {
    if (state.board[at] === -1) consider(pattern.byTile[at]);
    if (!fewest?.length && fewest) return [];
  }
  return fewest || [];
}

export function stitchSearch(pattern, placements, budget = 2200, maxSolutions = 1) {
  const initial = layout(pattern, placements);
  if (!initial || !Number.isInteger(budget) || budget < 1 ||
      !Number.isInteger(maxSolutions) || maxSolutions < 1) return null;
  const stack = [initial];
  const solutions = [];
  let nodes = 0;
  while (stack.length && nodes < budget && solutions.length < maxSolutions) {
    const state = stack.pop();
    nodes++;
    if (state.complete) {
      solutions.push(state);
      continue;
    }
    const choices = candidates(pattern, state);
    for (let i = choices.length - 1; i >= 0; i--) {
      const placement = choices[i];
      const board = state.board.slice();
      for (const at of placement.cells) board[at] = placement.i;
      const used = new Set(state.used);
      used.add(placement.i);
      stack.push({
        rows: state.rows.concat(placement), board, used,
        complete: used.size === pattern.pieces.length,
      });
    }
  }
  return { nodes, solutions, exhausted: !stack.length };
}

export function sewingHint(pattern, placements) {
  const state = layout(pattern, placements);
  if (!state || state.complete) return null;
  const result = stitchSearch(pattern, placements);
  if (result.solutions.length) {
    const next = result.solutions[0].rows[placements.length];
    return { type: 'add', next, forced: candidates(pattern, state).length === 1 };
  }
  if (!result.exhausted) return { type: 'limit' };
  // Search the most recent seams first and try to preserve older work.
  // Never discard someone's progress on an inconclusive search.
  for (let index = placements.length - 1; index >= 0; index--) {
    const rest = placements.filter((_, i) => i !== index);
    if (stitchSearch(pattern, rest, 300).solutions.length) return { type: 'lift', next: placements[index] };
  }
  return { type: 'undo' };
}

export function sewingTable(pattern, initial = []) {
  let state = layout(pattern, initial);
  if (!state) return null;
  let selected = pattern.pieces.find(p => !state.used.has(p.i))?.i ?? 0;
  let angle = 0;
  const past = [], future = [];
  function select(i, orientation = 0) {
    if (!Number.isInteger(i) || !pattern.pieces[i]?.forms.some(f => f.angle === orientation)) return;
    selected = i;
    angle = orientation;
  }
  function snapshot() { return { state, selected, angle }; }
  function restore(source, target) {
    if (!source.length) return false;
    target.push(snapshot());
    ({ state, selected, angle } = source.pop());
    return true;
  }
  function change(rows) {
    const next = layout(pattern, rows);
    if (!next) return false;
    past.push(snapshot());
    if (past.length > 120) past.shift();
    future.length = 0;
    state = next;
    return true;
  }
  function preview(at) {
    const p = locate(pattern, selected, angle, at);
    if (p.error) return p;
    if (p.cells.some(tile => state.board[tile] !== -1 && state.board[tile] !== selected)) return { error: 'overlap' };
    return p;
  }
  function place(at) {
    const next = preview(at);
    if (next.error) return next.error;
    const existing = state.rows.find(p => p.i === selected);
    if (existing && existing.at === at && existing.angle === angle) return 'same';
    change([...state.rows.filter(p => p.i !== selected), next]);
    select(pattern.pieces.find(p => !state.used.has(p.i))?.i ?? selected);
    return null;
  }
  function lift(i) {
    const old = state.rows.find(p => p.i === i);
    if (!old) return false;
    change(state.rows.filter(p => p !== old));
    select(i, old.angle);
    return true;
  }
  return {
    get state() { return state; },
    get piece() { return pattern.pieces[selected]; },
    get angle() { return angle; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    select, preview, place, lift,
    turn(flip = false) { angle = turnPiece(pattern.pieces[selected], angle, flip); },
    reset() {
      if (state.rows.length) change([]);
      select(0);
    },
    undo: () => restore(past, future),
    redo: () => restore(future, past),
  };
}
