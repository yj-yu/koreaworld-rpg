import { BONGYANG_LATE_NIGHT_VERSION, start, step, outcome } from './engine.js';

const KEY = 'koreaworld:bongyang-late-night:v1';
const MAX_RECORD = 16_384;
const clone = value => structuredClone(value);
const storageOf = store => store || (globalThis.localStorage || { getItem: () => null, setItem() {} });

export function encode(id, moves, best = null) {
  if (id !== 'bongyang' || !Array.isArray(moves) || moves.length > 80) throw new RangeError('저널 입력');
  return JSON.stringify({ v: BONGYANG_LATE_NIGHT_VERSION, id, moves, best });
}
export function decode(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_RECORD) throw new RangeError('저널 크기');
  const data = JSON.parse(raw);
  if (!data || data.v !== BONGYANG_LATE_NIGHT_VERSION || data.id !== 'bongyang' ||
      !Array.isArray(data.moves) || data.moves.length > 80 || data.moves.some(x => typeof x !== 'string')) throw new RangeError('저널 형식');
  return data;
}
function replay(day, minute, destination, moves) {
  let state = start(day, minute, destination);
  for (const key of moves) state = step(state, key);
  return state;
}
export function journal({ store, day = 5, minute = 23 * 60 + 55, destination = 'home' } = {}) {
  const storage = storageOf(store);
  let warning = null;
  let moves = [];
  let best = null;
  try {
    const raw = storage.getItem(KEY);
    if (raw) ({ moves, best } = decode(raw));
  } catch { warning = 'unreadable'; }
  let state;
  try { state = replay(day, minute, destination, moves); } catch { moves = []; best = null; state = start(day, minute, destination); warning ||= 'reset'; }
  const save = () => {
    try { storage.setItem(KEY, encode('bongyang', moves, best)); }
    catch { warning ||= 'temporary'; }
  };
  return {
    get state() { return clone(state); },
    get moves() { return [...moves]; },
    get best() { return best && clone(best); },
    get warning() { return warning; },
    act(key) {
      const next = step(state, key);
      state = next;
      moves = [...next.moves];
      if (outcome(next) === 'arrived') best = clone(next);
      save();
      return clone(next);
    },
    reset() { moves = []; best = null; state = start(day, minute, destination); save(); return clone(state); },
    rewind(count = 1) {
      if (!Number.isInteger(count) || count < 0 || count > moves.length) return false;
      moves = moves.slice(0, -count);
      try { state = replay(day, minute, destination, moves); save(); return true; }
      catch { return false; }
    }
  };
}
export function memory() {
  const map = new Map();
  return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
}
