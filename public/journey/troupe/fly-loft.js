import { installations } from './installations.js';
import { balanceBoard, rigging, restoreRig } from './counterweight.js';

const stock = new Map();
export function boardAt(index) {
  if (!Number.isInteger(index) || !installations[index]) return null;
  if (!stock.has(index)) stock.set(index, balanceBoard(installations[index].rows));
  return stock.get(index);
}

export function knot(index, run) {
  return 'STB1.' + index.toString(36) + '.' + run.moves;
}

export function untie(text) {
  if (typeof text !== 'string' || text.length > 201) return null;
  const [version, id, moves, tail] = text.split('.');
  if (version !== 'STB1' || !/^[0-9a-z]$/.test(id) || tail !== undefined) return null;
  const index = parseInt(id, 36);
  const board = boardAt(index);
  if (!board) return null;
  const run = restoreRig(board, moves);
  if (!run || knot(index, run) !== text) return null;
  return { index, run };
}

export function ornamentOf(text) {
  const entry = untie(text);
  if (!entry?.run.report.complete) return null;
  return { index: entry.index, rig: entry.run.rig, state: entry.run.state };
}

const rackKey = 'koop.shadow.rigging.v1';
export function loft(storage) {
  const pending = new Map();
  const completed = new Map();
  let previous, locked = false;

  function restore(text) {
    if (typeof text !== 'string' || text.length > 5000) return false;
    for (const record of text.split('|')) {
      const prefix = record[0];
      if (prefix !== 'A' && prefix !== 'P') return false;
      const entry = untie(record.slice(1));
      if (!entry) return false;
      const { index, run } = entry;
      if (prefix === 'P') {
        if (pending.has(index)) return false;
        pending.set(index, run);
      } else {
        if (completed.has(index) || !run.report.complete) return false;
        completed.set(index, record.slice(1));
      }
    }
    return true;
  }
  try {
    previous = storage.getItem(rackKey);
    if (previous !== null && !restore(previous)) locked = true;
  } catch {
    locked = true;
  }
  if (locked) {
    completed.clear();
    pending.clear();
  }
  function save() {
    if (locked) return;
    try {
      if (storage.getItem(rackKey) !== previous) {
        locked = true;
        return;
      }
      const text = [
        ...Array.from(pending, ([index, run]) => 'P' + knot(index, run)),
        ...Array.from(completed.values(), code => 'A' + code),
      ].join('|');
      if (text !== previous) storage.setItem(rackKey, text);
      previous = text;
    } catch {
      locked = true;
    }
  }
  function open(index) {
    if (!boardAt(index)) return null;
    if (!pending.has(index)) pending.set(index, rigging(boardAt(index)));
    return pending.get(index);
  }
  function store(index) {
    const run = pending.get(index);
    if (!run) return;
    const prior = completed.get(index);
    if (run.report.complete && (!prior || knot(index, run).length < prior.length)) {
      completed.set(index, knot(index, run));
    }
    save();
  }
  function load(code) {
    const entry = untie(code);
    if (!entry) return null;
    pending.set(entry.index, entry.run);
    store(entry.index);
    return entry;
  }
  return {
    open, store, load,
    best: index => completed.get(index),
    get collection() { return Array.from(completed, ([index, code]) => ({ index, code })); },
    get locked() { return locked; },
  };
}
