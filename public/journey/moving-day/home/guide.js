import { candidate, survey } from './floor.js';

// Prefer existing positions, even when a request would allow a dozen
// equivalent alternatives. A depth limit on probes keeps hints responsive.
function search(stage, current, limit) {
  const { items, plan, wishes } = stage;
  const empty = items.map(() => null);
  const choices = items.map((_, i) => {
    const places = [];
    for (let tile = 0; tile < plan.cells.length; tile++) {
      for (let turn = 0; turn < 4; turn++) {
        const option = candidate(stage, empty, i, tile, turn);
        if (option.error || option.view.checks.includes(false)) continue;
        if (current[i]?.[0] === tile && current[i][1] === turn) places.unshift([tile, turn]);
        else places.push([tile, turn]);
      }
    }
    return places;
  });
  // A relation constrains placement only when the other item is in place.
  const links = items.map(() => []);
  for (const [kind, a, b] of wishes) {
    if (!['apart', 'touch', 'across'].includes(kind)) continue;
    links[a].push(b);
    links[b].push(a);
  }
  function solve(board, pending) {
    if (!pending.length) return board;
    function rank(i) {
      const known = links[i].filter(other => board[other]).length;
      return choices[i].length / (1 + 10 * known + links[i].length);
    }
    const index = pending.reduce((a, b) => rank(a) <= rank(b) ? a : b);
    const rest = pending.filter(i => i !== index);
    for (const [tile, turn] of choices[index]) {
      if (--limit < 0) return null;
      const move = candidate(stage, board, index, tile, turn);
      if (move.error || move.view.checks.includes(false)) continue;
      const solved = solve(move.board, rest);
      if (solved) return solved;
    }
    return null;
  }
  return solve(empty, items.map((_, i) => i));
}

const defaults = new WeakMap();

export function suggestion(stage, board) {
  if (survey(stage, board).complete) return null;
  let target = search(stage, board, 2400);
  if (!target) {
    if (!defaults.has(stage)) {
      defaults.set(stage, search(stage, stage.items.map(() => null), 12000));
    }
    target = defaults.get(stage);
  }
  if (!target) return null;
  return stepToward(stage, board, target);
}

export function stepToward(stage, board, target) {
  // Reuse the same target across consecutive hints to prevent cycling.
  // If every destination is occupied, unpacking can resume after boxing
  // one misplaced item. Removing an item can never disconnect a doorway.
  let removal = null;
  for (let i = 0; i < target.length; i++) {
    const [tile, turn] = target[i];
    if (board[i]?.[0] === tile && board[i][1] === turn) continue;
    if (!candidate(stage, board, i, tile, turn).error) return { i, tile, turn, target };
    if (board[i]) removal = { i, tile: -1, turn: 0, target };
  }
  return removal;
}
