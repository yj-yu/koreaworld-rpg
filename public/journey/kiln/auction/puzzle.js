import { source, run, rate, edit, differences } from './revision.js';
import { options } from './probes.js';

export function position(record, turn) {
  const original = source(record);
  if (!original || !Number.isInteger(turn)) return null;
  const start = run(original, original.bids);
  const state = start.before[turn];
  if (!state) return null;
  const moves = options(start, turn, 'single').map(({ row, column }) => ({
    column, row, amount: row[column],
  }));
  if (!moves.length) return null;
  return { original, turn, start, state, moves };
}

export function* attempt(puzzle, column, amount, cache = new Map()) {
  const { original, start, turn, moves } = puzzle;
  const move = moves.find(m => m.column === column && m.amount === amount);
  if (!move) return null;
  const trial = edit(original, start, turn, move.row);
  const change = differences(original, trial);
  const item = change.turns[turn].lots[column];
  const entry = { move, change, item, paused: trial.paused, trial };
  if (trial.paused) return { ...entry, win: false };
  const result = yield* rate(original, trial, cache);
  return { ...entry, win: result.margin > 0, result };
}

// A winning record with a bad hand-picked layout is not a comeback.
// Check both sides with the same automatic hanging rules before publishing.
export function* solve(puzzle) {
  const cache = new Map();
  const baseline = yield* rate(puzzle.original, puzzle.start, cache);
  if (baseline.player.rank === 1) return null;
  const wins = [], losses = [], stops = [];
  for (const { column, amount } of puzzle.moves) {
    const entry = yield* attempt(puzzle, column, amount, cache);
    if (entry.win) wins.push(entry);
    else if (entry.paused) stops.push(entry);
    else losses.push(entry);
    yield wins.length + losses.length + stops.length;
  }
  if (!wins.length) return null;
  wins.sort((a, b) => b.result.margin - a.result.margin ||
    b.result.player.balance - a.result.player.balance ||
    a.move.amount - b.move.amount || a.move.column - b.move.column);
  return { puzzle, baseline, wins, losses, stops, best: wins[0] };
}

export function medal(solution, entry) {
  if (!entry?.win) return 0;
  if (entry.result.margin < solution.best.result.margin) return 1;
  if (entry.result.player.balance < solution.best.result.player.balance) return 2;
  return 3;
}

export function challengeCode({ original, turn }) {
  return ['KAP1', turn, original.code].join('|');
}

export function parseChallenge(text) {
  if (typeof text !== 'string' || text.length > 107) return null;
  const fields = text.split('|');
  if (fields.length !== 3 || fields[0] !== 'KAP1' || !/^[0-5]$/.test(fields[1])) return null;
  const puzzle = position(fields[2], Number(fields[1]));
  return puzzle && challengeCode(puzzle) === text ? puzzle : null;
}

// Compact answer receipts carry only the decision. Recompute the score and
// medal locally, rejecting a receipt for a different catalogue or round.
export function receipt(solution, entry) {
  if (!entry?.win) return null;
  return [challengeCode(solution.puzzle), entry.move.column, entry.move.amount].join('|');
}

export function check(solution, text) {
  if (typeof text !== 'string' || text.length > 112) return null;
  return solution.wins.find(entry => receipt(solution, entry) === text) ?? null;
}

export function play(solution) {
  const history = [];
  const { puzzle } = solution;
  const choices = [...solution.wins, ...solution.losses, ...solution.stops];
  let current = null;
  let hints = 0;
  let best = null;
  function record(entry) {
    if (!entry) return false;
    current = entry;
    if (!history.includes(entry)) history.push(entry);
    if (entry.win && (!best || entry.result.margin > best.result.margin ||
        (entry.result.margin === best.result.margin && entry.result.player.balance > best.result.player.balance))) best = entry;
    return true;
  }
  return {
    get current() { return current; },
    get history() { return history.slice(); },
    get hints() { return hints; },
    get best() { return best; },
    get stars() { return medal(solution, best); },
    choose(column, amount) {
      return record(choices.find(x => x.move.column === column && x.move.amount === amount));
    },
    recall(index) {
      if (!Number.isInteger(index) || !history[index]) return false;
      current = history[index];
      return true;
    },
    reveal() {
      hints = Math.min(3, hints + 1);
      const { move, item } = solution.best;
      const next = { column: move.column };
      if (hints > 1) next.direction = Math.sign(move.amount - puzzle.start.bids[puzzle.turn][move.column]);
      if (hints > 2) Object.assign(next, { amount: move.amount, buyer: item.now.winner });
      return next;
    },
    reset() {
      current = null;
      history.length = 0;
      hints = 0;
    },
  };
}
