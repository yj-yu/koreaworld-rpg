import { begin, apply, publicTable } from './match.js';
import { points } from './rules.js';
import { advice } from './strategy.js';
import { match, review } from './record.js';

export function margin(table) {
  const [home, guest] = table.boards.map(board => points(board, table.exhibit).total);
  return home - guest;
}

export function opening(theme, seed, opponent, tutor) {
  const config = { players: ['local', opponent], theme, seed };
  const moves = [];
  let state = begin(config);
  while (state.round < 7) {
    const move = advice(publicTable(state), state.actor ? opponent : tutor);
    moves.push(move);
    state = apply(state, move);
  }
  return { config, moves };
}

function reply(state) {
  const role = state.config.players[1];
  while (state.actor === 1) state = apply(state, advice(publicTable(state), role));
  return state;
}

// Solve only a lesson's last two rounds, against the specified deterministic
// opponent. No search into a local player's bids in an ordinary match.
function endings(state) {
  if (state.phase === 'done') return [{ moves: [], lead: margin(state) }];
  const choices = [];
  if (state.phase === 'bid') {
    for (const token of state.hands[0]) choices.push({ type: 'bid', token });
  } else {
    state.lots.forEach((_, lot) => state.boards[0].forEach((piece, cell) => {
      if (piece === null) choices.push({ type: 'place', cell, lot });
    }));
  }
  const results = [];
  for (const move of choices) {
    const next = reply(apply(state, move));
    for (const result of endings(next)) {
      results.push({ moves: [move, ...result.moves], lead: result.lead });
    }
  }
  return results;
}

export function solve(data) {
  const start = review(data.config, data.moves)?.state;
  if (!start || start.phase !== 'bid' || start.round !== 7 || start.count !== 2 ||
      start.config.players[0] !== 'local' || start.config.players[1] === 'local') return null;
  const paths = endings(reply(start)).sort((a, b) => b.lead - a.lead);
  return { initial: margin(start), paths, target: paths[0].lead };
}

export function same(a, b) {
  return a.type === b.type && (a.type === 'bid' ? a.token === b.token : a.cell === b.cell && a.lot === b.lot);
}

export function lesson(args) {
  const data = opening(...args);
  const { initial, paths, target } = solve(data);
  let game, past;
  function reset() {
    game = match(data.config, data.moves);
    past = [];
  }
  function remaining() {
    return paths.filter(path => past.every((move, i) => same(move, path.moves[i])));
  }
  reset();
  return {
    initial, target, reset,
    get game() { return game; },
    get best() { return remaining()[0].lead; },
    get depth() { return past.length; },
    hint: () => remaining()[0].moves[past.length],
    play(move) {
      if (!game.play(move)) return false;
      past.push(move);
      return true;
    },
    undo() {
      if (!past.length) return false;
      past.pop();
      game = match(data.config, data.moves);
      for (const move of past) game.play(move);
      return true;
    },
  };
}
