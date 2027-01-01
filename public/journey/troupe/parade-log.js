import { parades } from './parade-calls.js';
import { replayParade, assemble, signal } from './procession.js';

const key = 'koop.shadow.parades.v1';

export function marchSlip(index, code) {
  if (!Number.isInteger(index) || !parades[index]) return null;
  const { map, limit } = parades[index];
  return replayParade(map, code, limit) ? 'STM1.' + index.toString(16) + '.' + code : null;
}

export function checkMarch(text) {
  if (typeof text !== 'string' || text.length > 55 || !/^STM1\.[0-9a-f]\.[0-9a-f]*$/.test(text)) return null;
  const index = parseInt(text[5], 16);
  const scene = parades[index];
  const state = replayParade(scene.map, text.slice(7), scene.limit);
  if (!state || marchSlip(index, state.code) !== text) return null;
  const stars = state.complete ? Math.max(1, 3 - (state.beat - scene.par)) : 0;
  return { scene, index, state, stars };
}

export function paradeLog(storage) {
  const best = new Map();
  let raw = null, local = !storage;
  if (storage) {
    try {
      raw = storage.getItem(key);
      if (raw !== null) {
        if (typeof raw !== 'string' || raw.length > 1100) throw Error();
        const list = JSON.parse(raw);
        if (!Array.isArray(list) || list.length > parades.length) throw Error();
        for (const slip of list) {
          const entry = checkMarch(slip);
          if (!entry?.stars || best.has(entry.index)) throw Error();
          best.set(entry.index, slip);
        }
      }
    } catch {
      local = true;
      best.clear();
    }
  }
  return {
    get count() { return best.size; },
    get local() { return local; },
    best: index => best.get(index),
    accept(text) {
      const record = checkMarch(text);
      if (!record?.stars) return false;
      const old = checkMarch(best.get(record.index));
      if (old && old.state.beat <= record.state.beat) return false;
      best.set(record.index, text);
      if (!local) {
        try {
          if (storage.getItem(key) !== raw) local = true;
          else {
            const data = JSON.stringify([...best.values()]);
            storage.setItem(key, data);
            raw = data;
          }
        } catch { local = true; }
      }
      return true;
    },
  };
}

// Retiming edits are transactional. Removing a beat can put a puppet
// into a gate on a closed beat, or force a collision several beats later.
export function retime(scene, original, at, erase, insert) {
  if (!replayParade(scene.map, original, scene.limit)) return { error: 'unknown' };
  if (!Number.isInteger(at) || at < 0 || at > original.length || !Number.isInteger(erase) ||
      erase < 0 || erase + at > original.length || typeof insert !== 'string' ||
      /[^0-9a-f]/.test(insert) || insert.length > scene.limit) return { error: 'unknown' };
  const code = original.slice(0, at) + insert + original.slice(at + erase);
  if (code.length > scene.limit) return { error: 'late' };
  let state = assemble(scene.map);
  for (let i = 0; i < code.length; i++) {
    const next = signal(scene.map, state, parseInt(code[i], 16));
    if (next.error) return { ...next, failedAt: i + 1 };
    state = next;
  }
  return { state };
}

export function paradeDesk(index, log) {
  const scene = parades[index];
  let full = assemble(scene.map), cursor = 0;
  const undo = [], redo = [];
  function snapshot() { return { full, cursor }; }
  function rewind(from, to) {
    if (from.length) {
      to.push(snapshot());
      ({ full, cursor } = from.pop());
    }
  }
  function apply(at, erase, code) {
    const change = retime(scene, full.code, at, erase, code);
    if (change.error) return change;
    if (change.state.code === full.code) {
      cursor = at + code.length;
      return change;
    }
    undo.push(snapshot());
    if (undo.length > 80) undo.shift();
    redo.length = 0;
    full = change.state;
    cursor = at + code.length;
    if (full.complete) log.accept(marchSlip(index, full.code));
    return change;
  }
  return {
    get cursor() { return cursor; },
    get full() { return full; },
    get current() { return replayParade(scene.map, full.code.slice(0, cursor)); },
    get canUndo() { return undo.length > 0; },
    get canRedo() { return redo.length > 0; },
    get slip() { return marchSlip(index, full.code); },
    undo: () => rewind(undo, redo),
    redo: () => rewind(redo, undo),
    seek(i) {
      if (Number.isInteger(i) && i >= 0 && i <= full.beat) cursor = i;
    },
    set(mask, mode = 'branch') {
      if (!Number.isInteger(mask) || mask < 0 || mask >= 1 << scene.map.count) return { error: 'unknown' };
      const erase = mode === 'insert' ? 0 : mode === 'replace' ? Math.min(1, full.beat - cursor) : full.beat - cursor;
      return apply(cursor, erase, mask.toString(16));
    },
    remove: () => apply(cursor, 1, ''),
    load: code => apply(0, full.beat, code),
  };
}
