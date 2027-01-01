import { axes, form, hue, harmonious, points } from './rules.js';

// Once a shelf is full the only contributions are six independent lines
// and the three star bonuses. Tabulate a line including its two edges.
const triples = new Uint8Array(9 ** 3);
for (let i = 0; i < triples.length; i++) {
  const pieces = [Math.floor(i / 81), Math.floor(i / 9) % 9, i % 9];
  for (const kind of [hue, form]) {
    const [a, b, c] = pieces.map(kind);
    triples[i] += Number(a === b) + Number(b === c) + 3 * Number(harmonious(pieces, kind));
  }
}

function fullScore(board, exhibit) {
  let total = 0;
  for (const line of axes) {
    total += triples[board[line[0]] * 81 + board[line[1]] * 9 + board[line[2]]];
  }
  for (const slot of exhibit.focus) {
    if (exhibit.kind(board[slot]) === exhibit.match) total += 4;
  }
  return total;
}

function empty() {
  return { total: -1, best: null, count: 0, ways: 0 };
}

function consider(result, board, total) {
  result.count++;
  if (total > result.total) {
    result.total = total;
    result.best = board.slice();
    result.ways = 1;
  } else if (total === result.total) result.ways++;
}

// A prefix locks the decisions already made. Equal pieces are
// interchangeable, so count each distinct final display once. Keep
// independent optima for every possible cell of the next piece.
export function* arrange(study, prefix) {
  const { pieces, cells, exhibit } = study;
  const board = build(pieces, prefix);
  if (!board) return null;
  const stock = Array(9).fill(0);
  for (const piece of pieces.slice(prefix.length)) stock[piece]++;
  const free = board.flatMap((value, i) => value === null ? [i] : []);
  const available = stock.flatMap((n, i) => n > 0 ? [i] : []);
  const all = empty();
  const destinations = board.map(() => empty());
  const prefixes = board.map(() => empty());
  const histogram = new Uint32Array(73);
  const nextPiece = pieces[prefix.length];
  const original = prefix.every((cell, i) => cell === cells[i]);
  function evaluate() {
    const total = fullScore(board, exhibit);
    consider(all, board, total);
    histogram[total]++;
    for (const i of free) {
      if (board[i] === nextPiece) consider(destinations[i], board, total);
    }
    if (original) {
      for (let i = prefix.length; i < 9; i++) {
        if (board[cells[i]] !== pieces[i]) break;
        consider(prefixes[i], board, total);
      }
    }
  }
  // Iterative traversal lets the renderer pause between batches without
  // keeping a recursive generator stack for every possible placement.
  const cursor = Array(free.length).fill(0);
  let depth = 0;
  while (depth >= 0) {
    if (depth === free.length) {
      evaluate();
      if (all.count % 2048 === 0) yield all.count;
    } else {
      while (cursor[depth] < available.length && !stock[available[cursor[depth]]]) cursor[depth]++;
      if (cursor[depth] < available.length) {
        const piece = available[cursor[depth]++];
        board[free[depth]] = piece;
        stock[piece]--;
        depth++;
        continue;
      }
      cursor[depth] = 0;
    }
    depth--;
    if (depth >= 0) stock[board[free[depth]]]++;
  }
  return { all, destinations, prefixes, histogram };
}

export function build(pieces, cells) {
  if (!Array.isArray(cells) || cells.length > 9) return null;
  const board = Array(9).fill(null);
  for (const [i, cell] of cells.entries()) {
    if (!Number.isInteger(cell) || board[cell] !== null) return null;
    board[cell] = pieces[i];
  }
  return board;
}

export function studyOf(game, seat) {
  if (game.table.phase !== 'done' || !Number.isInteger(seat) || !game.table.boards[seat]) return null;
  const { exhibit, boards } = game.table;
  const pieces = [], cells = [], tickets = [], turns = [];
  for (let i = 1; i <= game.size; i++) {
    const frame = game.frame(i);
    if (frame.actor !== seat || frame.move.type !== 'place') continue;
    pieces.push(frame.piece);
    cells.push(frame.move.cell);
    tickets.push(game.frame(i - 1).table.bids[seat]);
    turns.push(i);
  }
  const totals = boards.map(board => points(board, exhibit).total);
  const rivals = totals.filter((_, i) => i !== seat);
  const rank = score => 1 + rivals.filter(value => value > score).length;
  return { seat, pieces, cells, exhibit, tickets, turns, totals, rank, leader: Math.max(...rivals) };
}

// Return one concrete plan in draft order, preferring the original
// position when identical pieces can be exchanged.
export function planFor(study, prefix, target) {
  if (!Array.isArray(target) || target.length !== 9 || !build(study.pieces, prefix)) return null;
  const cells = prefix.slice();
  const remaining = target.slice();
  for (const [i, cell] of cells.entries()) {
    if (remaining[cell] !== study.pieces[i]) return null;
    remaining[cell] = null;
  }
  for (let i = cells.length; i < 9; i++) {
    const piece = study.pieces[i];
    const cell = remaining[study.cells[i]] === piece ? study.cells[i] : remaining.indexOf(piece);
    if (cell < 0) return null;
    cells.push(cell);
    remaining[cell] = null;
  }
  return cells;
}

export function losses(study, result) {
  return result.prefixes.map((locked, i) => {
    const limit = i ? result.prefixes[i - 1].total : result.all.total;
    return { round: i, before: limit, after: locked.total, cost: limit - locked.total };
  });
}
