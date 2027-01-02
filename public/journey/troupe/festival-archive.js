import { festivalTicket, openFestival, stronger, critique, rushes } from './festival-cut.js';
import { festivals } from './festival-stories.js';

const key = 'koop.shadow.festival-cuts.v1';

// Every ticket carries its own tour. A broken ticket need not prevent
// playback of unrelated films. With duplicate invitations there is no
// reliable way to tell which recording the player intended to keep.
function recoverVolume(raw, entries) {
  if (typeof raw !== 'string' || raw.length > 390000) return false;
  const codes = JSON.parse(raw);
  if (!Array.isArray(codes) || codes.length > festivals.length) return false;
  const seen = new Set();
  for (const code of codes) {
    const work = openFestival(code);
    if (!work) continue;
    const id = work.call.id;
    if (seen.has(id)) {
      entries.delete(id);
      continue;
    }
    seen.add(id);
    entries.set(id, code);
  }
  return entries.size === codes.length;
}

// A stored show must replay without the author’s other collections.
// Never replace a damaged volume, or a newer revision from another tab.
export function festivalArchive(storage) {
  let prior = null, locked = !storage, conflict = false;
  const entries = new Map();
  if (storage) {
    try {
      prior = storage.getItem(key);
      if (prior !== null && !recoverVolume(prior, entries)) conflict = locked = true;
    } catch {
      entries.clear();
      conflict = locked = true;
    }
  }
  function save() {
    if (locked) return;
    try {
      if (storage.getItem(key) !== prior) {
        conflict = locked = true;
        return;
      }
      const data = JSON.stringify([...entries.values()]);
      storage.setItem(key, data);
      prior = data;
    } catch { locked = true; }
  }
  return {
    get locked() { return locked; },
    get conflict() { return conflict; },
    get count() { return entries.size; },
    read: id => entries.get(id),
    collect(state, id, chosen) {
      const next = festivalTicket(state, id, chosen);
      if (!next) return false;
      const old = openFestival(entries.get(id));
      if (old && !stronger(openFestival(next).review, old.review)) return false;
      entries.set(id, next);
      save();
      return true;
    },
  };
}

export function editFestival(state, call) {
  const clips = rushes(state);
  let chosen = [];
  const past = [], future = [];
  function set(next) {
    const report = critique(call, clips, next);
    if (report.error || next.join() === chosen.join()) return false;
    past.push(chosen);
    if (past.length > 72) past.shift();
    future.length = 0;
    chosen = next.slice();
    return true;
  }
  function move(from, to) {
    if (!from.length) return false;
    to.push(chosen);
    chosen = from.pop();
    return true;
  }
  return {
    clips, call, set,
    get chosen() { return chosen.slice(); },
    get report() { return critique(call, clips, chosen); },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    insert(i) { return set(chosen.concat(i)); },
    trim(n) { return Number.isInteger(n) && n >= 0 && n < chosen.length && set(chosen.slice(0, n)); },
    replace(slot, index) {
      if (!Number.isInteger(slot) || slot < 0 || slot >= chosen.length) return false;
      const next = chosen.slice();
      next[slot] = index;
      return set(next);
    },
    undo: () => move(past, future),
    redo: () => move(future, past),
  };
}

// When the player extends a tour, previous selections remain attached
// to their actual actions. A ticket from another starting city or a
// changed earlier action cannot silently change the meaning of an edit.
export function carryCut(oldState, nextState, oldSelection) {
  if (!oldState || oldState.origin !== nextState.origin || oldState.month !== nextState.month) return [];
  const common = Math.min(oldState.log.length, nextState.log.length);
  let stop = 0;
  while (stop < common && oldState.log[stop].action === nextState.log[stop].action) stop++;
  return oldSelection.filter(i => i < stop);
}
