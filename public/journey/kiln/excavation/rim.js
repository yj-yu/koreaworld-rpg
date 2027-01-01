import { site } from './sites.js';
import { fragments, blank, diagnose, inspect, propose } from './joins.js';

function result(puzzle, layout, moves, assists) {
  const status = inspect(puzzle, layout);
  const target = puzzle.size - 1;
  const stars = !status.complete ? 0 : assists ? 1 : moves > target ? 2 : 3;
  return { ...status, target, moves, assists, stars };
}

export function session(puzzle) {
  const initial = blank(puzzle);
  const states = [initial];
  const history = [];
  let cursor = 0;
  const current = () => states[cursor];
  const info = () => result(puzzle, current(), cursor, history.slice(0, cursor).filter(move => move.assist).length);
  function act(socket, value, assist = false) {
    const layout = current();
    if (cursor >= 100 || inspect(puzzle, layout).complete) return false;
    if (assist) {
      const recommendation = diagnose(puzzle, layout);
      if (recommendation?.socket !== socket || recommendation.value !== value) return false;
    }
    const next = propose(puzzle, layout, socket, value);
    if (!next || layout.every((n, i) => next[i] === n)) return false;
    states.splice(cursor + 1, Infinity, next);
    history.splice(cursor, Infinity, { socket, value, assist });
    cursor++;
    return true;
  }
  function hint() {
    const plan = diagnose(puzzle, current());
    if (!plan || plan.socket === null) return false;
    return act(plan.socket, plan.value, true);
  }
  function seek(index) {
    if (!Number.isInteger(index) || index < 0 || index >= states.length) return false;
    cursor = index;
    return true;
  }
  return {
    puzzle,
    get layout() { return current().slice(); },
    get status() { return info(); },
    get log() { return history.slice(0, cursor).map(item => ({ ...item })); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < states.length; },
    get code() { return encode(puzzle, history.slice(0, cursor)); },
    get fullCode() { return encode(puzzle, history); },
    act, hint, seek,
    undo: () => seek(cursor - 1),
    redo: () => seek(cursor + 1),
  };
}

function encode(puzzle, log) {
  const steps = log.map(({ socket, value, assist }) => {
    const tag = assist ? value < 0 ? 'b' : 'a' : value < 0 ? 'r' : 'f';
    return String(socket) + tag + Math.abs(value);
  });
  return ['KER1', puzzle.index, puzzle.variant, puzzle.depth, steps.join('')].join('/');
}

export function resume(code) {
  if (typeof code !== 'string' || code.length > 316) return null;
  const parts = code.split('/');
  if (parts.length !== 5 || parts[0] !== 'KER1' || parts[4].length % 3) return null;
  const place = site(Number(parts[1]), Number(parts[2]));
  if (!place) return null;
  const puzzle = fragments(place, Number(parts[3]));
  if (!puzzle) return null;
  const game = session(puzzle);
  const body = parts[4];
  for (let i = 0; i < body.length; i += 3) {
    const socket = Number(body[i]);
    const tag = body[i + 1];
    const value = Number(body[i + 2]) * (tag === 'r' || tag === 'b' ? -1 : 1);
    if (!game.act(socket, value, tag === 'a' || tag === 'b')) return null;
  }
  return game.code === code ? game : null;
}

export function match(a, b) {
  return a.index === b.index && a.variant === b.variant && a.depth === b.depth;
}

export function better(a, b) {
  if (!a?.complete) return false;
  if (!b?.complete || a.stars > b.stars) return true;
  return a.stars === b.stars && (a.assists < b.assists || (a.assists === b.assists && a.moves < b.moves));
}

const store = 'moonware.rim.v1';
const id = puzzle => [puzzle.index, puzzle.variant, puzzle.depth].join('/');

export function collection(storage) {
  const records = new Map(), working = new Map();
  let saved = true;
  try {
    const text = storage?.getItem(store);
    if (text && text.length < 24000) {
      const rows = JSON.parse(text);
      if (Array.isArray(rows)) for (const row of rows.slice(-26)) {
        if (!Array.isArray(row) || row.length !== 2) continue;
        for (const [i, code] of row.entries()) {
          const replay = resume(code);
          if (!replay) continue;
          const key = id(replay.puzzle);
          if (i === 0 && !replay.puzzle.variant && replay.status.complete) records.set(key, code);
          if (i === 1) working.set(key, code);
        }
      }
    }
  } catch { /* Local play is usable without storage. */ }
  function recall(puzzle) { return resume(records.get(id(puzzle))); }
  function save(game) {
    const { puzzle } = game;
    const key = id(puzzle);
    const prior = recall(puzzle);
    if (!puzzle.variant && better(game.status, prior?.status)) records.set(key, game.code);
    working.delete(key);
    working.set(key, game.code);
    while (working.size > 13) working.delete(working.keys().next().value);
    const keys = [...new Set([...records.keys(), ...working.keys()])];
    saved = false;
    if (!storage) return;
    try {
      storage.setItem(store, JSON.stringify(keys.map(k => [records.get(k) ?? null, working.get(k) ?? null])));
      saved = true;
    } catch { /* Keep the code visible for manual export. */ }
  }
  return {
    get saved() { return saved; },
    get best() { return [...records.values()].map(resume); },
    get size() { return records.size; },
    current(puzzle) { return resume(working.get(id(puzzle))) ?? session(puzzle); },
    recall, save,
  };
}
