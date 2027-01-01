import { manifests } from './dispatch-manifests.js';
import { complete, perform, replay } from './dispatch-batch.js';
import { compare } from './dispatch-search.js';

export const categories = ['time', 'fare', 'rides'];
export function newShelf() {
  return { index: 0, slots: new Map() };
}

export function courier(db, memory, jobs = manifests) {
  const entry = () => memory.slots.get(memory.index);
  const job = () => jobs[memory.index];
  let states;
  function open(index) {
    if (!Number.isInteger(index) || !jobs[index]) return false;
    const slot = memory.slots.get(index) || { ids: [], cursor: 0, best: new Map() };
    const next = replay(db, jobs[index], slot.ids);
    if (!next || !Number.isInteger(slot.cursor) || !next[slot.cursor]) return false;
    memory.slots.set(index, slot);
    memory.index = index;
    states = next;
    return true;
  }
  if (!open(memory.index)) throw Error('Route unavailable');
  const current = () => states[entry().cursor];
  const prove = mode => {
    const code = entry().best.get(mode);
    if (!code) return null;
    const s = replay(db, job(), code)?.at(-1);
    return s && complete(job(), s) ? s : null;
  };
  function planned() {
    const { pinned, cursor, ids } = entry();
    if (!pinned || pinned.length <= cursor || ids.slice(0, cursor).some((id, i) => pinned[i] !== id)) return null;
    const s = replay(db, job(), pinned)?.at(-1);
    return s && complete(job(), s) ? s : null;
  }
  function pin(ids, index) {
    if (!Number.isInteger(index) || index < 0 || index > entry().cursor || !Array.isArray(ids)) return false;
    if (entry().ids.slice(0, index).some((id, i) => id !== ids[i])) return false;
    const end = replay(db, job(), ids)?.at(-1);
    if (!end || !complete(job(), end) || index >= ids.length) return false;
    entry().pinned = ids.slice();
    entry().cursor = index;
    return true;
  }
  function take(id) {
    const next = perform(db, job(), current(), id);
    if (typeof next === 'string') return false;
    const slot = entry();
    if (slot.pinned && slot.pinned[slot.cursor] !== id) slot.pinned = null;
    slot.ids.splice(slot.cursor, Infinity, id);
    states.splice(++slot.cursor, Infinity, next);
    if (complete(job(), next)) {
      for (const mode of categories) {
        const best = prove(mode);
        if (!best || compare(next, best, mode) < 0) slot.best.set(mode, slot.ids.slice());
      }
    }
    return true;
  }
  function seek(index) {
    if (!Number.isInteger(index) || !states[index]) return false;
    entry().cursor = index;
    return true;
  }
  function snapshot() {
    const s = current();
    return {
      job: job(), index: memory.index, state: s, plan: planned(), complete: complete(job(), s),
      cursor: entry().cursor, canRedo: entry().cursor < entry().ids.length,
      best: categories.map(mode => ({ mode, state: prove(mode) })).filter(e => e.state),
    };
  }
  function winners() {
    const wins = new Set();
    for (const [i, slot] of memory.slots) {
      const ids = slot.best.get('time');
      if (!ids) continue;
      const finish = replay(db, jobs[i], ids)?.at(-1);
      if (finish && complete(jobs[i], finish)) wins.add(i);
    }
    return wins;
  }
  return { open, snapshot, take, seek, winners, pin, unpin() { entry().pinned = null; } };
}
