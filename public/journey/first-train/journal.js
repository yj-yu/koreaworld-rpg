import { start, step, outcome } from './engine.js';
import { nights } from './nights.js';

// Only stable commands cross the storage boundary. A new simulation may
// change prices or timetables, so leave unknown versions untouched.
const version = 1;
const prefix = 'koop.firstTrain.v1.';
const limit = 8192;

export function replay(id, moves) {
  if (!Array.isArray(moves) || moves.length > 205) throw new RangeError('Invalid trip');
  const states = [start(id)];
  for (const key of moves) {
    if (typeof key !== 'string' || key.length > 48) throw new RangeError('Invalid action');
    states.push(step(states.at(-1), key));
  }
  return states;
}

export function decode(id, raw) {
  if (typeof raw !== 'string' || raw.length > limit) throw new RangeError('Invalid save');
  const data = JSON.parse(raw);
  if (data?.v !== version || data.id !== id) throw new RangeError('Unsupported save');
  const states = replay(id, data.moves);
  let best = null;
  if (data.best != null) {
    const last = replay(id, data.best).at(-1);
    if (outcome(last) !== 'won') throw new RangeError('Invalid finish');
    best = { moves: data.best, state: last };
  }
  return { moves: data.moves, states, best };
}

export function journal(id, storage) {
  if (!Object.hasOwn(nights, id)) throw new RangeError('Unknown night');
  const key = prefix + id;
  let raw = null, warning = null;
  let game = { moves: [], states: [start(id)], best: null };
  try {
    raw = storage.getItem(key);
    if (raw !== null) game = decode(id, raw);
  } catch {
    warning = raw === null ? 'temporary' : 'unreadable';
  }

  function write() {
    if (warning === 'unreadable' || warning === 'changed') return;
    try {
      if (storage.getItem(key) !== raw) {
        warning = 'changed';
        return;
      }
      const next = JSON.stringify({
        v: version, id, moves: game.moves, best: game.best?.moves
      });
      if (next.length > limit) throw new RangeError('Trip too long');
      storage.setItem(key, next);
      raw = next;
      warning = null;
    } catch {
      warning = 'temporary';
    }
  }

  // Validate the whole wait before writing once. It still replays and
  // rewinds in the same five-minute intervals as pressing Wait by hand.
  function wait(count) {
    if (!Number.isInteger(count) || count < 1 || count > 81) return false;
    const pending = [];
    let state = game.states.at(-1);
    for (let i = 0; i < count; i++) {
      try {
        state = step(state, 'wait');
      } catch {
        return false;
      }
      if (state.missed.length > game.states.at(-1).missed.length) return false;
      pending.push(state);
    }
    game.moves.push(...pending.map(() => 'wait'));
    game.states.push(...pending);
    write();
    return true;
  }

  function act(key) {
    const next = step(game.states.at(-1), key);
    game.moves.push(key);
    game.states.push(next);
    const record = game.best?.state;
    if (outcome(next) === 'won' && (!record || next.minute < record.minute ||
      (next.minute === record.minute && next.cash > record.cash))) {
      game.best = { moves: [...game.moves], state: next };
    }
    write();
  }

  function rewind(index) {
    if (!Number.isInteger(index) || index < 0 || index >= game.moves.length) return false;
    game.moves.length = index;
    game.states.length = index + 1;
    write();
    return true;
  }

  return {
    act, rewind, wait,
    get warning() { return warning; },
    get state() { return game.states.at(-1); },
    get states() { return game.states.slice(); },
    get moves() { return game.moves.slice(); },
    get best() { return game.best?.state; }
  };
}
