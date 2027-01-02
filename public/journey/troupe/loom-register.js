import { weaveOrders } from './weave-orders.js';
import { reweave, shuttleStart } from './loom.js';

const key = 'koop.shadow.looms.v1';

export function sampler(index, code) {
  if (!Number.isInteger(index) || !weaveOrders[index]) return null;
  const { spec } = weaveOrders[index];
  return reweave(spec, code) ? 'STW1.' + index.toString(16) + '.' + code : null;
}

export function readSampler(value) {
  if (typeof value !== 'string' || value.length > 31 || !/^STW1\.[a-f0-9]\.[a-z0-9]*$/.test(value)) return null;
  const index = parseInt(value[5], 16);
  const order = weaveOrders[index];
  const state = reweave(order.spec, value.slice(7));
  if (!state || sampler(index, state.code) !== value) return null;
  return { index, order, state };
}

export function loomRegister(storage) {
  const current = new Map(), completed = new Map();
  let prior = null, locked = !storage;
  function load(target, rows, final) {
    if (!Array.isArray(rows) || rows.length > weaveOrders.length) throw Error();
    for (const text of rows) {
      const entry = readSampler(text);
      if (!entry || target.has(entry.index) || (final && !entry.state.complete)) throw Error();
      target.set(entry.index, text);
    }
  }
  if (storage) {
    try {
      prior = storage.getItem(key);
      if (prior !== null) {
        if (typeof prior !== 'string' || prior.length > 1800) throw Error();
        const data = JSON.parse(prior);
        load(current, data.current, false);
        load(completed, data.completed, true);
      }
    } catch {
      current.clear();
      completed.clear();
      locked = true;
    }
  }
  function persist() {
    if (locked) return;
    try {
      if (storage.getItem(key) !== prior) {
        locked = true;
        return;
      }
      const next = JSON.stringify({ current: [...current.values()], completed: [...completed.values()] });
      storage.setItem(key, next);
      prior = next;
    } catch { locked = true; }
  }
  return {
    get locked() { return locked; },
    get total() { return completed.size; },
    current(index) {
      return readSampler(current.get(index))?.state || shuttleStart(weaveOrders[index].spec);
    },
    finished(index) { return completed.get(index); },
    remember(value) {
      const entry = readSampler(value);
      if (!entry) return false;
      current.set(entry.index, value);
      if (entry.state.complete) completed.set(entry.index, value);
      persist();
      return true;
    },
  };
}

export function loomSession(book, index) {
  const spec = weaveOrders[index].spec;
  const past = [], future = [];
  let state = book.current(index);
  function replace(code, source, target) {
    const result = reweave(spec, code);
    if (!result || state.code === code) return false;
    if (source) source.pop();
    target.push(state.code);
    if (target.length > 48) target.shift();
    state = result;
    book.remember(sampler(index, code));
    return true;
  }
  return {
    get state() { return state; },
    get code() { return sampler(index, state.code); },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    undo: () => replace(past.at(-1), past, future),
    redo: () => replace(future.at(-1), future, past),
    weave(code) {
      if (!replace(code, null, past)) return false;
      future.length = 0;
      return true;
    },
  };
}
