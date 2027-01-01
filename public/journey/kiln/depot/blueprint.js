import { floor, replay, delivered } from './floor.js';
import { navigator } from './routes.js';

// Workshop codes contain only the board. A solution is deliberately
// separate so it is possible to pass a challenge to another player.
const tools = '.#@AaBbCc';
export const brushes = [...tools];

export function diagram(rows) {
  if (!Array.isArray(rows) || rows.length < 4 || rows.length > 9) return null;
  const width = rows[0]?.length;
  if (width < 4 || width > 9 || !rows.every(row => typeof row === 'string' && row.length === width &&
    [...row].every(c => tools.includes(c)))) return null;
  return {
    map: rows.join(''), rows, width,
    start: {
      porter: rows.join('').indexOf('@'),
      boxes: [...'ABC'].map(letter => rows.join('').indexOf(letter)),
    },
    docks: [...'abc'].map(letter => rows.join('').indexOf(letter)),
  };
}

export function issue(rows) {
  const layout = diagram(rows);
  if (!layout) return 'size';
  if (!layout.map.includes('@')) return 'porter';
  for (const symbol of '@AaBbCc') {
    if (layout.map.indexOf(symbol) !== layout.map.lastIndexOf(symbol)) return 'duplicate';
  }
  if (!layout.map.includes('A') || !layout.map.includes('a')) return 'A';
  if (layout.map.includes('B') !== layout.map.includes('b')) return 'B';
  if (layout.map.includes('C') !== layout.map.includes('c')) return 'C';
  if (layout.map.includes('C') && !layout.map.includes('B')) return 'B';
  return null;
}

export function pack(rows) {
  if (issue(rows)) return null;
  return 'KDP1/' + rows.join('/');
}

export function parse(code) {
  if (typeof code !== 'string' || code.length > 94 || !code.startsWith('KDP1/')) return null;
  const rows = code.slice(5).split('/');
  return pack(rows) === code ? rows : null;
}

export function* certify(rows, budget = 9000) {
  const problem = issue(rows);
  if (problem) return { problem };
  const board = floor(rows);
  const solution = yield* navigator(board).plan(board.start, budget);
  if (solution.exhausted) return { problem: 'limit' };
  if (solution.blocked) return { problem: 'blocked' };
  const state = replay(board, solution.path);
  if (!state || !delivered(board, state)) return { problem: 'length' };
  return { board, path: solution.path, par: solution.pushes, code: pack(rows) };
}

export function designer(initial) {
  if (!diagram(initial)) return null;
  const history = [initial.slice()];
  let cursor = 0;
  function change(rows) {
    if (!diagram(rows) || rows.join('/') === history[cursor].join('/')) return false;
    history.splice(cursor + 1);
    history.push(rows.slice());
    if (history.length > 100) history.shift();
    cursor = history.length - 1;
    return true;
  }
  function mark(index, tile) {
    const { width, map } = diagram(history[cursor]);
    if (!Number.isInteger(index) || index < 0 || index >= map.length || !brushes.includes(tile)) return false;
    const cells = [...map];
    if (tile !== '.' && tile !== '#') {
      const previous = cells.indexOf(tile);
      if (previous >= 0) cells[previous] = '.';
    }
    cells[index] = tile;
    return change(history[cursor].map((_, i) => cells.slice(i * width, (i + 1) * width).join('')));
  }
  function rotate() {
    const rows = history[cursor];
    return change([...rows[0]].map((_, x) => rows.map(row => row[x]).reverse().join('')));
  }
  function resize(width, height) {
    if (![width, height].every(n => Number.isInteger(n) && n >= 4 && n <= 9)) return false;
    const rows = history[cursor];
    return change(Array.from({ length: height }, (_, i) => (rows[i] ?? '').slice(0, width).padEnd(width, '.')));
  }
  return {
    get rows() { return history[cursor].slice(); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor < history.length - 1; },
    undo() { if (!cursor) return false; cursor--; return true; },
    redo() { if (cursor + 1 === history.length) return false; cursor++; return true; },
    flip() { return change(history[cursor].map(row => [...row].reverse().join(''))); },
    resize, mark, rotate, change,
  };
}
