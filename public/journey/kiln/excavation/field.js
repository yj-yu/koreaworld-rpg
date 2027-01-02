import { site, count, mask, footprint } from './sites.js';

function track() {
  return { exposed: 0, recovered: 0, yes: 0, no: 0, scans: [], spent: 0, hints: 0 };
}

export function opening(place) {
  return { place, depth: 0, layers: place.layers.map(track), finished: false };
}

export function summary(state) {
  const { place, layers, finished } = state;
  const sum = f => layers.reduce((total, row) => total + f(row), 0);
  const found = sum(row => count(row.recovered));
  const empty = sum(row => count(row.exposed & ~row.recovered));
  const scans = sum(row => row.scans.length);
  const hints = sum(row => row.hints);
  const spent = sum(row => row.spent);
  const left = place.limit - spent;
  const pieces = place.layers.reduce((total, layer) => total + layer.pieces, 0);
  const stars = finished ? 1 + Number(left >= 0) + Number(left >= 0 && !hints && !empty) : 0;
  return { found, pieces, empty, scans, hints, spent, left, stars };
}

export function complete(state) {
  return count(state.layers[state.depth].recovered) === state.place.layers[state.depth].pieces;
}

export function available(state, action) {
  if (!action || state.finished) return false;
  const { place, depth, layers } = state;
  const { tool, cell } = action;
  const current = layers[depth];
  if (tool === 'next') return complete(state) && cell === 0;
  if (complete(state)) return false;
  if (tool === 'hint') return cell === 0 && current.hints === 0;
  const { size, tools } = place.ground;
  if (!Number.isInteger(cell) || cell < 0 || cell >= size ** 2) return false;
  if (tool === 'brush' || tool === 'mark') return !(current.exposed & (1 << cell));
  if (!tools.includes(tool)) return false;
  const area = mask(footprint(size, tool, cell));
  return !!(area & ~current.exposed) && !current.scans.some(scan => scan.area === area);
}

export function step(state, action) {
  if (!available(state, action)) return null;
  const { tool, cell } = action;
  const { depth, place } = state;
  if (tool === 'next') {
    return depth + 1 < place.layers.length ? { ...state, depth: depth + 1 } : { ...state, finished: true };
  }
  const { size, buried } = place.layers[depth];
  const layers = state.layers.slice();
  const row = { ...layers[depth] };
  layers[depth] = row;
  const bit = 1 << cell;
  if (tool === 'mark') {
    if (row.no & bit) row.no &= ~bit;
    else if (row.yes & bit) {
      row.yes &= ~bit;
      row.no |= bit;
    } else row.yes |= bit;
  } else if (tool === 'brush') {
    row.spent += 2;
    row.exposed |= bit;
    row.recovered |= bit & buried;
    if (row.recovered === buried) row.yes = row.no = 0;
    row.no &= ~bit;
    row.yes &= ~bit;
  } else if (tool === 'hint') {
    row.hints++;
  } else {
    const area = mask(footprint(size, tool, cell));
    const scan = { tool, cell, area, total: count(buried & area) };
    row.scans = row.scans.concat(scan);
    row.spent++;
  }
  return { ...state, layers };
}

const keys = ['brush', 'mark', 'cross', 'diagonal', 'square', 'next', 'hint'];
const alphabet = '0123456789abcdefghijklmnopqrstuvwxy';
const limit = 600;

export function encode(place, actions) {
  const body = actions.map(({ tool, cell }) => alphabet[keys.indexOf(tool)] + alphabet[cell]).join('');
  return ['KEX1', place.index, place.variant, body].join('/');
}

export function decode(text) {
  if (typeof text !== 'string' || text.length > 2 * limit + 13) return null;
  const parts = text.split('/');
  if (parts.length !== 4 || parts[0] !== 'KEX1' || parts[3].length % 2 || parts[3].length > limit * 2) return null;
  const place = site(Number(parts[1]), Number(parts[2]));
  if (!place) return null;
  const actions = [];
  const states = [opening(place)];
  for (let i = 0; i < parts[3].length; i += 2) {
    const action = { tool: keys[alphabet.indexOf(parts[3][i])], cell: alphabet.indexOf(parts[3][i + 1]) };
    const next = step(states.at(-1), action);
    if (!next) return null;
    states.push(next);
    actions.push(action);
  }
  if (encode(place, actions) !== text) return null;
  return { place, actions, states };
}

// Compress erasable notes before export. An unlimited number of pencil
// changes never prevents finishing the excavation or sharing its log.
function compact(actions, closed) {
  const kept = [];
  const notes = new Map();
  function flush() {
    for (const [cell, n] of notes) {
      for (let i = 0; i < n; i++) kept.push({ tool: 'mark', cell });
    }
    notes.clear();
  }
  for (const action of actions) {
    if (action.tool === 'mark') {
      notes.set(action.cell, ((notes.get(action.cell) ?? 0) + 1) % 3);
      continue;
    }
    if (action.tool === 'brush') notes.delete(action.cell);
    if (action.tool === 'next') notes.clear();
    kept.push(action);
  }
  if (!closed) flush();
  return kept;
}

export function expedition(place, previous = null) {
  const actions = previous?.actions.slice() ?? [];
  const states = previous?.states.slice() ?? [opening(place)];
  let cursor = actions.length;
  function act(tool, cell = 0) {
    const next = step(states[cursor], { tool, cell });
    if (!next) return false;
    actions.splice(cursor, Infinity, { tool, cell });
    states.splice(cursor + 1, Infinity, next);
    cursor++;
    if (cursor > limit) {
      const short = decode(encode(place, compact(actions, complete(next))));
      actions.splice(0, Infinity, ...short.actions);
      states.splice(0, Infinity, ...short.states);
      cursor = actions.length;
    }
    return true;
  }
  return {
    get state() { return states[cursor]; },
    get log() { return actions.slice(0, cursor); },
    get cursor() { return cursor; },
    get code() { return encode(place, compact(actions.slice(0, cursor), complete(states[cursor]))); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < states.length; },
    act,
    seek(index) {
      if (!Number.isInteger(index) || index < 0 || index >= states.length) return false;
      cursor = index;
      return true;
    },
    undo() { return this.seek(cursor - 1); },
    redo() { return this.seek(cursor + 1); },
  };
}

export function restore(text) {
  const saved = decode(text);
  return saved && expedition(saved.place, saved);
}
