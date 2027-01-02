import { cell, fixture, location, plot, shine, size, symbols, bearings } from './optics.js';
import { boardFor } from './lighting.js';

const tools = {
  lamp: 'L', mirror: 'M', prism: 'B', splitter: 'P', shutter: 'S',
  gel: 'F', safety: 'D', wall: 'X', window: 'T',
};
export function stamp(at, { type, angle, mask, locked }) {
  const name = location(at);
  if (!name || !Object.hasOwn(tools, type)) return null;
  const tag = tools[type];
  let token = name;
  switch (type) {
    case 'lamp':
      if (!Number.isInteger(angle) || !bearings[angle]) return null;
      token += tag + angle + symbols[mask];
      break;
    case 'gel':
      token += (locked ? 'f' : 'F') + symbols[mask];
      break;
    case 'window':
      token += tag + symbols[mask];
      break;
    case 'wall': case 'safety':
      token += tag;
      break;
    default:
      token += (locked ? tag.toLowerCase() : tag) + angle;
  }
  return fixture(token) ? token : null;
}

function unpack(text) {
  if (typeof text !== 'string' || text.length > 300) return null;
  const cells = Array(size).fill('');
  if (text) {
    for (const item of text.split(' ')) {
      const part = fixture(item);
      if (!part || cells[part.at]) return null;
      cells[part.at] = item;
    }
  }
  return cells;
}

export function blueprint(source = '') {
  let cells = unpack(source);
  if (!cells) return null;
  let selection = null;
  const histories = [cells];
  let index = 0;
  const text = () => cells.filter(Boolean).join(' ');
  function change(next) {
    if (!next || next.every((token, i) => token === cells[i])) return false;
    histories.splice(index + 1, Infinity, next);
    if (histories.length > 100) histories.shift();
    index = histories.length - 1;
    cells = histories[index];
    return true;
  }
  function jump(where) {
    if (!histories[where]) return false;
    index = where;
    cells = histories[index];
    selection = null;
    return true;
  }
  function place(at, spec) {
    if (location(at) === null) return false;
    selection = at;
    const token = spec.type === 'empty' ? '' : stamp(at, spec);
    if (token === null) return false;
    const next = cells.slice();
    next[at] = token;
    return change(next);
  }
  function swap(a, b) {
    if (!location(a) || !location(b) || a === b) return false;
    const next = cells.slice();
    next[a] = cells[b] ? location(a) + cells[b].slice(2) : '';
    next[b] = cells[a] ? location(b) + cells[a].slice(2) : '';
    selection = b;
    return change(next);
  }
  function evaluate() {
    const tokens = cells.filter(Boolean).map(fixture);
    const lamps = tokens.filter(item => item.type === 'lamp').length;
    const windows = tokens.filter(item => item.type === 'window').length;
    const combinations = tokens.reduce((n, item) => n * item.count, 1);
    if (!lamps || lamps > 6) return { problem: 'lamps' };
    if (!windows || windows > 8) return { problem: 'windows' };
    if (combinations < 2 || combinations > 4096) return { problem: 'knobs' };
    const plan = plot(text());
    if (shine(plan, plan.start, false).complete) return { problem: 'solved' };
    const board = boardFor(text());
    if (!board) return { problem: 'impossible' };
    return { board, code: 'STL1/' + text() + '/' };
  }
  return {
    place, swap, evaluate,
    undo: () => jump(index - 1), redo: () => jump(index + 1),
    replace(value) {
      selection = null;
      return change(unpack(value));
    },
    get canUndo() { return index > 0; },
    get canRedo() { return index + 1 < histories.length; },
    get selected() { return selection; },
    get tokens() { return cells.slice(); },
    get text() { return text(); },
    at(name) { return fixture(cells[cell(name)]); },
  };
}
