import { manifest } from './catalogue.js';
import { command, initial } from './engine.js';
import { solve } from './solver.js';

function counter(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 999000;
}

// Save only the journal. Never trust a stored score, placed item, or phase.
// One box can enter the truck, be staged once and be delivered once.
export function replay(move, data) {
  if (data?.v !== 1 || data.level !== move.level || !Array.isArray(data.log)
    || (data.backhaul !== undefined && typeof data.backhaul !== 'boolean')
    || (data.backhaul ?? false) !== move.backhaul
    || data.log.length > move.pieces.length * 3 + (move.backhaul ? 3 : 1)
    || !counter(data.hints) || !counter(data.undos)) return null;
  const states = [initial(move)];
  for (const key of data.log) {
    const { state } = command(states.at(-1), key);
    if (!state) return null;
    states.push(state);
  }
  return states;
}

export function session(level, data, save) {
  let move = manifest(level, data?.v === 1 && data.backhaul === true);
  const history = replay(move, data);
  const protectedSave = data != null && !history;
  if (protectedSave) move = manifest(level);
  const states = history || [initial(move)];
  const log = history ? [...data.log] : [];
  let hints = history ? data.hints : 0;
  let undos = history ? data.undos : 0;
  let route = null;
  let revealed = false;

  function persist() {
    if (!protectedSave) save({ v: 1, level, backhaul: move.backhaul, log: [...log], hints, undos });
  }

  function chooseRun(backhaul) {
    if (log.length || protectedSave || typeof backhaul !== 'boolean') return false;
    if (backhaul === move.backhaul) return true;
    move = manifest(level, backhaul);
    states[0] = initial(move);
    route = null;
    revealed = false;
    persist();
    return true;
  }

  function play(key) {
    const result = command(states.at(-1), key);
    if (result.state) {
      log.push(key);
      states.push(result.state);
      route = route?.[0] === key ? route.slice(1) : null;
      revealed = false;
      persist();
    }
    return result;
  }

  function undo(count = 1) {
    if (!Number.isInteger(count) || count <= 0 || count > log.length) return false;
    log.splice(-count);
    states.splice(-count);
    undos = Math.min(999000, undos + count);
    route = null;
    revealed = false;
    persist();
    return true;
  }

  function hint() {
    if (states.at(-1).phase === 'done') return null;
    if (!revealed) {
      route ??= solve(states.at(-1));
      hints = Math.min(999000, hints + 1);
      revealed = true;
      persist();
    }
    // Search is bounded. A miss does not prove the deck impossible.
    return route?.[0] || 'undo';
  }

  return {
    get state() { return states.at(-1); },
    get depth() { return log.length; },
    get hints() { return hints; },
    get undos() { return undos; },
    get result() {
      const state = states.at(-1);
      if (state.phase !== 'done') return null;
      const score = Math.max(10, 100 - hints * 2 - undos - state.transfers * 3);
      return { score, moves: log.length + undos };
    },
    play, undo, hint, chooseRun, protectedSave
  };
}
