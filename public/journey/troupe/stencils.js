import { orders } from './paper-orders.js';
import { paperAction, startPaper } from './paper.js';

function command(action) {
  switch (action.kind) {
    case 'open': return 'U';
    case 'fold': return action.edge + action.size;
    case 'cut': return action.die + action.depth + String(action.cell).padStart(2, '0');
    default: return null;
  }
}
function parse(token) {
  if (token === 'U') return { kind: 'open' };
  if (/^[LRTB][1-4]$/.test(token)) return { kind: 'fold', edge: token[0], size: Number(token[1]) };
  if (/^[odabcehv][0-3][0-9]{2}$/.test(token)) {
    return { kind: 'cut', die: token[0], depth: Number(token[1]), cell: Number(token.slice(2)) };
  }
  return null;
}
export function stencilCode(index, state) {
  return ['STF1', index.toString(36), ...state.log.map(command)].join('.');
}
export function readStencil(text) {
  if (typeof text !== 'string' || text.length > 95) return null;
  const [version, id, ...moves] = text.split('.');
  if (version !== 'STF1' || !/^[0-9a-z]$/.test(id)) return null;
  const index = parseInt(id, 36);
  const plan = orders[index]?.plan;
  if (!plan || moves.length > plan.folds * 2 + plan.punches) return null;
  const frames = [startPaper(plan)];
  for (const move of moves) {
    const next = paperAction(plan, frames.at(-1), parse(move));
    if (!next) return null;
    frames.push(next);
  }
  if (stencilCode(index, frames.at(-1)) !== text) return null;
  return { index, frames };
}
export function stencilOf(text) {
  const run = readStencil(text);
  if (!run?.frames.at(-1).report.complete) return null;
  return { index: run.index, ...orders[run.index] };
}

export function paperDesk(index, frames = [startPaper(orders[index].plan)]) {
  const { plan } = orders[index];
  let cursor = frames.length - 1;
  function seek(step) {
    if (!Number.isInteger(step) || step < 0 || step >= frames.length) return false;
    cursor = step;
    return true;
  }
  function play(action) {
    const next = paperAction(plan, frames[cursor], action);
    if (!next) return false;
    frames.splice(cursor + 1, frames.length, next);
    cursor++;
    return true;
  }
  return {
    index, plan, seek, play,
    get state() { return frames[cursor]; },
    get cursor() { return cursor; },
    get length() { return frames.length; },
    get code() { return stencilCode(index, frames[cursor]); },
  };
}

const key = 'koop.shadow.stencils.v1';
export function printShop(storage) {
  const active = new Map(), archive = new Map();
  let last, locked = false;
  function read(text) {
    if (typeof text !== 'string' || text.length > 3000) return false;
    const records = text.split('|');
    if (records.length > orders.length * 2) return false;
    for (const row of records) {
      const text = row.slice(1);
      const parsed = readStencil(text);
      if (!parsed) return false;
      const { index, frames } = parsed;
      if (row[0] === 'A' && !archive.has(index) && frames.at(-1).report.complete) {
        archive.set(index, text);
      } else if (row[0] === 'W' && !active.has(index)) {
        active.set(index, paperDesk(index, frames));
      } else return false;
    }
    return true;
  }
  try {
    last = storage.getItem(key);
    locked = last !== null && !read(last);
  } catch {
    locked = true;
  }
  if (locked) {
    active.clear();
    archive.clear();
  }
  function open(index) {
    if (!Number.isInteger(index) || !orders[index]) return null;
    if (!active.has(index)) active.set(index, paperDesk(index));
    return active.get(index);
  }
  function save(index) {
    const desk = active.get(index);
    if (!desk) return;
    if (desk.state.report.complete) {
      const previous = readStencil(archive.get(index));
      if (!previous || previous.frames.length > desk.cursor + 1) archive.set(index, desk.code);
    }
    if (locked) return;
    try {
      if (storage.getItem(key) !== last) {
        locked = true;
        return;
      }
      const text = [
        ...Array.from(active.values(), desk => 'W' + desk.code),
        ...Array.from(archive.values(), code => 'A' + code),
      ].join('|');
      if (last !== text) storage.setItem(key, text);
      last = text;
    } catch {
      locked = true;
    }
  }
  function load(code) {
    const parsed = readStencil(code);
    if (!parsed) return null;
    const { index, frames } = parsed;
    const desk = paperDesk(index, frames);
    active.set(index, desk);
    save(index);
    return desk;
  }
  return {
    open, save, load,
    best: index => archive.get(index),
    get locked() { return locked; },
    get count() { return archive.size; },
  };
}
