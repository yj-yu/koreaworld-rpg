// After four local wins the elder can compare an extra throw with giving
// up the turn. The only uncertainty available here is the public odds.
// No live random generator, clock, player record or previous log is used.
//
// A throw can leave several unused results on the mat. Consider all
// distinct orders on that mat before comparing the next throw. The
// allowance counts successors, not elapsed time or frame rate.
export function forecast({ starts, side, rolls, score, moves, simulate, horizon, limit }) {
  let left = limit;

  function spend() {
    if (left <= 0) return false;
    left--;
    return true;
  }

  function afterThrow(state, depth) {
    let expected = 0;
    for (const [n, probability] of rolls) {
      if (!spend()) return null;
      const next = {
        turn: state.turn,
        pieces: state.pieces,
        winner: state.winner,
        queue: [...state.queue, n],
        canThrow: n >= 4,
      };
      const value = search(next, depth - 1);
      if (value === null) return null;
      expected += value * probability;
    }
    return expected;
  }

  function search(state, depth) {
    if (state.winner >= 0) return score(state);
    if (state.canThrow && depth > 0) return afterThrow(state, depth);
    if (!state.queue.length) return score(state);

    const options = moves(state);
    if (!options.length) {
      // A lone back-do with no piece in play costs the turn. If a
      // bonus is still due, the back-do may become usable afterwards.
      if (state.canThrow) return score(state);
      return search({ ...state, turn: 1 - state.turn, queue: [], canThrow: true }, depth);
    }

    const own = state.turn === side;
    let value = own ? -Infinity : Infinity;
    for (const option of options) {
      if (!spend()) return null;
      const child = simulate(state, option);
      const result = search(child, depth);
      if (result === null) return null;
      value = own ? Math.max(result, value) : Math.min(result, value);
      if (child.winner === state.turn) break;
    }
    return value;
  }

  // Do not favour an early queue slot when a long sequence exceeds
  // the bound. Only a full pass can supersede the previous one.
  let completed = null;
  for (let depth = 1; depth <= horizon; depth++) {
    const values = [];
    for (const state of starts) {
      const value = search(state, depth);
      if (value === null) return completed;
      values.push(value);
    }
    const best = Math.max(...values);
    completed = {
      index: values.findIndex(value => best - value < 1e-9),
      values, depth, work: limit - left,
    };
  }
  return completed;
}
