import { fingerprint } from './city-chain.js';
import { tracedBook } from './type-trace.js';
import { mistakes, trails } from './hangul.js';

export function typeTray(graph, start, length) {
  if (!Number.isInteger(start) || !graph.people[start] || ![3, 4, 5, 6].includes(length)) return null;
  const rows = trails(graph, start, length);
  if (rows.length < 2) return null;
  const columns = [];
  for (let step = 0; step < length; step++) {
    for (let field = 0; field < 5; field++) {
      const values = [...new Set(rows.map(row => row.marks[step][field]))].sort();
      if (values.length > 1) columns.push({ step, field, values });
    }
  }
  // Words never leave the game. Bind the printed column numbers to
  // the exact local spellings, connections and path order instead.
  const stamp = fingerprint([graph.rosterKey, rows]);
  return { start, length, rows, columns, stamp };
}

export function inspectType(tray, entries, damaged) {
  const { rows, columns } = tray;
  if (!Array.isArray(entries) || entries.length > columns.length || typeof damaged !== 'boolean') return null;
  const clues = [];
  let previous = -1;
  for (const entry of entries) {
    if (!Array.isArray(entry) || entry.length !== 2 || !entry.every(Number.isSafeInteger)) return null;
    const [column, option] = entry;
    const cell = columns[column];
    if (!cell || column <= previous || option < 0 || option >= cell.values.length) return null;
    previous = column;
    clues.push({ step: cell.step, field: cell.field, value: cell.values[option] });
  }
  const viable = [], perfect = [];
  for (const [i, row] of rows.entries()) {
    const errors = mistakes(row, clues);
    if (!errors.length) perfect.push(i);
    if (errors.length === Number(damaged)) viable.push(i);
  }
  const valid = viable.length === 1 && (!damaged || perfect.length === 0) &&
    clues.some(c => c.field < 3 && rows[viable[0]].marks[c.step][c.field] === c.value);
  return { viable, perfect, valid, clues };
}

export function printType(tray, entries, damaged) {
  if (!inspectType(tray, entries, damaged)?.valid) return null;
  const { start, length, stamp } = tray;
  const body = [start, length, stamp, Number(damaged), ...entries.flat()].map(n => n.toString(36)).join('.');
  return 'TYPE1-' + body + '-' + fingerprint(body).toString(36);
}

export function readType(graph, text) {
  if (typeof text !== 'string' || text.length > 360 || !/^TYPE1-[0-9a-z.]+-[0-9a-z]+$/.test(text)) return null;
  const [, body, check] = text.split('-');
  if (fingerprint(body).toString(36) !== check) return null;
  const [start, length, stamp, flag, ...data] = body.split('.').map(n => parseInt(n, 36));
  if (data.length % 2 || data.length > 60 || ![0, 1].includes(flag)) return null;
  const tray = typeTray(graph, start, length);
  if (!tray || tray.stamp !== stamp) return null;
  const entries = [];
  for (let i = 0; i < data.length; i += 2) entries.push(data.slice(i, i + 2));
  const damaged = !!flag;
  if (printType(tray, entries, damaged) !== text) return null;
  const { clues } = inspectType(tray, entries, damaged);
  return { start, length, rows: tray.rows, clues, damaged };
}

const ordered = selections => [...selections].sort(([a], [b]) => a - b);

export function typesetter(tray, initial = 0) {
  const { rows, columns } = tray;
  if (!rows[initial]) return null;
  let target = initial, selections = new Map();
  const undo = [], redo = [];
  const snapshot = () => [target, new Map(selections)];
  function save() {
    undo.push(snapshot());
    if (undo.length > 64) undo.shift();
    redo.length = 0;
  }
  function restore(from, to) {
    if (!from.length) return false;
    to.push(snapshot());
    [target, selections] = from.pop();
    return true;
  }
  function choose(i) {
    if (!Number.isInteger(i) || !rows[i] || i === target) return false;
    save();
    target = i;
    selections.clear();
    return true;
  }
  function truth(i) {
    const { step, field, values } = columns[i];
    return values.indexOf(rows[target].marks[step][field]);
  }
  function forged() {
    for (const [i, value] of selections) if (value !== truth(i)) return i;
    return -1;
  }
  function set(i, value) {
    if (!Number.isInteger(i) || !columns[i] || !Number.isInteger(value) ||
        value < -1 || value >= columns[i].values.length || value === (selections.get(i) ?? -1)) return false;
    save();
    if (value < 0) selections.delete(i);
    else {
      const old = forged();
      if (value !== truth(i) && old >= 0 && old !== i) selections.set(old, truth(old));
      selections.set(i, value);
    }
    return true;
  }
  function complete() {
    const damaged = forged() >= 0;
    const next = new Map(selections);
    const free = [];
    for (const [i] of columns.entries()) {
      if (next.has(i)) continue;
      next.set(i, truth(i));
      free.push(i);
    }
    // Every rival must contradict at least two plates in forged mode.
    // This condition is monotone, so a failed full proof cannot be fixed
    // by dropping true statements. Never erase an author's own plates.
    const valid = () => inspectType(tray, ordered(next), damaged).valid;
    if (!valid()) return false;
    for (const i of free.reverse()) {
      next.delete(i);
      if (!valid()) next.set(i, truth(i));
    }
    if (next.size !== selections.size) {
      save();
      selections = next;
    }
    return true;
  }
  function view() {
    const entries = ordered(selections);
    const fault = forged();
    return { target, entries, fault, ...inspectType(tray, entries, fault >= 0),
      canUndo: !!undo.length, canRedo: !!redo.length };
  }
  return { view, truth, choose, set, complete, undo: () => restore(undo, redo), redo: () => restore(redo, undo) };
}

export function guestPress(limit = 12) {
  const shelf = new Map();
  function open(graph, code) {
    if (shelf.has(code)) return shelf.get(code);
    if (shelf.size >= limit) return null;
    const puzzle = readType(graph, code);
    if (!puzzle) return null;
    const file = { puzzle, book: tracedBook(puzzle), code, source: code };
    shelf.set(code, file);
    return file;
  }
  return { open, list: () => [...shelf.values()], full: () => shelf.size >= limit,
    remove: code => shelf.delete(code) };
}
