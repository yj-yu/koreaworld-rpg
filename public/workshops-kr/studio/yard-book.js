import { books } from './yard-boards.js';
import { yards, canStep } from './paths.js';

const cells = code => Array.from(code, c => parseInt(c, 36));
export const pages = 4;
export const perPage = 9;
export const count = pages * perPage;

export function bends(path) {
  let n = 0;
  for (let i = 2; i < path.length; i++) {
    if (path[i] - path[i-1] !== path[i-1] - path[i-2]) n++;
  }
  return n;
}

export function puzzle(yard, number) {
  const hall = yards.indexOf(yard);
  if (hall < 0 || !Number.isInteger(number) || number < 0 || number >= count) return null;
  const chapter = Math.floor(number / perPage);
  const position = number % perPage;
  const [path, clues = ''] = books[hall][chapter][position].split('/');
  const route = cells(path);
  const gates = cells(clues);
  const size = position < 6 ? 5 : 6;
  const limit = chapter === 3 ? bends(route) : null;
  return { number, chapter, size, route, gates, limit };
}

export function marker(board, cell) {
  const i = board.gates.indexOf(cell);
  if (i < 0) return '';
  return board.chapter === 1 ? 'ABC'[i] : String(board.route.indexOf(cell) + 1);
}

export function legal(board, path, cell) {
  if (!canStep(board, path, cell)) return false;
  if (board.chapter === 1) {
    const index = board.gates.indexOf(cell);
    return index <= 0 || path.includes(board.gates[index - 1]);
  }
  if (board.chapter === 2) {
    for (const gate of board.gates) {
      if ((cell === gate) !== (board.route[path.length] === gate)) return false;
    }
  }
  if (board.chapter === 3) {
    const turns = bends([...path, cell]);
    const remaining = board.route.length - path.length - 1;
    return turns <= board.limit && turns + remaining >= board.limit;
  }
  return true;
}

// A hint on a wrong branch returns to the last common cell, never to a
// disconnected square. Keep the player's path intact until they choose undo.
export function rewindTo(board, path) {
  const i = path.findIndex((cell, n) => board.route[n] !== cell);
  return i < 0 ? path.length : i;
}

export function journal(kept, yard) {
  const record = kept[yard.name]?.jarPaths;
  const known = record?.version === 1;
  const solved = typeof record?.solved === 'string' && /^[01]{36}$/.test(record.solved);
  const bits = known && solved ? record.solved : '0'.repeat(count);
  const pending = known && record.pending;
  const board = pending && puzzle(yard, pending.number);
  let resume = null;
  if (board && Array.isArray(pending.path) && pending.path.length < board.route.length &&
      pending.path[0] === board.route[0] &&
      pending.path.slice(1).every((cell, i) => legal(board, pending.path.slice(0, i + 1), cell))) {
    resume = { number: board.number, path: pending.path.slice() };
  }
  return {
    bits, resume, total: bits.split('1').length - 1,
    writable: !record || known
  };
}

export function recordWalk(kept, yard, number, path) {
  const board = puzzle(yard, number);
  if (!board || !Array.isArray(path) || path[0] !== board.route[0] ||
      path.length > board.route.length) return false;
  const { writable, bits, resume } = journal(kept, yard);
  if (!writable) return false;
  const done = path.length === board.route.length;
  if (done && rewindTo(board, path) !== path.length) return false;
  if (!done && !path.slice(1).every((cell, i) => legal(board, path.slice(0, i + 1), cell))) return false;
  const slot = kept[yard.name] ||= {};
  const next = { ...slot.jarPaths, version: 1, solved: bits };
  if (done) {
    if (bits[number] === '1' && resume?.number !== number) return false;
    next.solved = bits.slice(0, number) + '1' + bits.slice(number + 1);
    if (resume?.number === number) delete next.pending;
  } else {
    next.pending = { number, path: path.slice() };
  }
  slot.jarPaths = next;
  return true;
}
