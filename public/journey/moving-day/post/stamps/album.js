import { board } from './boards.js';
import { capacity, start, complete, preview, replay } from './game.js';
import { shortest } from './solver.js';

const emptyPage = () => ({ path: '', cursor: 0, best: null });

export function album(level, mode = 0) {
  return { v: 1, level, mode, books: Array.from({ length: 3 }, emptyPage) };
}

function validPage(sheet, page) {
  if (!page || !Number.isInteger(page.cursor) || page.cursor < 0 ||
      typeof page.path !== 'string' || page.cursor > page.path.length) return false;
  const end = replay(sheet, page.path);
  if (!end) return false;
  // Verify the best route independently, including when the player has
  // since restarted or undone the last move. Never deserialize scores.
  if (page.best !== null) {
    const best = replay(sheet, page.best);
    if (!best || !complete(sheet, best)) return false;
  }
  return !complete(sheet, end) || Boolean(page.best && page.best.length <= page.path.length);
}

export function restore(level, data) {
  if (data == null) return album(level);
  if (data.v !== 1 || data.level !== level || !Number.isInteger(data.mode) ||
      data.mode < 0 || data.mode > 2 || !Array.isArray(data.books) || data.books.length !== 3) return null;
  const safe = album(level, data.mode);
  for (let mode = 0; mode < 3; mode++) {
    const page = data.books[mode];
    if (!validPage(board(level, mode), page)) return null;
    const { path, cursor, best } = page;
    safe.books[mode] = { path, cursor, best };
  }
  return safe;
}

export function current(sheet, book) {
  const page = book.books[sheet.mode];
  return replay(sheet, page.path.slice(0, page.cursor));
}

export function update(sheet, book, command) {
  const page = book.books[sheet.mode];
  let { path, cursor, best } = page;
  if (command === 'restart') {
    path = '';
    cursor = 0;
  } else if (command === 'undo') {
    cursor = Math.max(0, cursor - 1);
  } else if (command === 'redo') {
    cursor = Math.min(path.length, cursor + 1);
  } else {
    if (cursor >= capacity) return book;
    const { next } = preview(sheet, current(sheet, book), command);
    if (!next) return book;
    path = path.slice(0, cursor) + command;
    cursor++;
    if (complete(sheet, next) && (!best || cursor < best.length)) best = path;
  }
  const books = book.books.slice();
  books[sheet.mode] = { path, cursor, best };
  return { ...book, books };
}

export function score(par, moves) {
  return { score: Math.max(40, 100 - Math.max(0, moves - par)), moves };
}

export function parFor(sheet) {
  return shortest(sheet, start(sheet)).length;
}

export function bestResult(book) {
  let winner = null;
  for (const [mode, page] of book.books.entries()) {
    if (!page.best) continue;
    const result = score(parFor(board(book.level, mode)), page.best.length);
    if (!winner || result.score > winner.score ||
        (result.score === winner.score && result.moves < winner.moves)) winner = result;
  }
  return winner;
}
