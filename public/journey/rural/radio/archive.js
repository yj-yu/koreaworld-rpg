import { empty, valid, report } from './desk.js';

export const prefix = 'koop.radio.v1/';
const key = actor => {
  if (typeof actor !== 'string' || !actor || actor.length > 256) throw Error('actor');
  return prefix + encodeURIComponent(actor);
};
export function read(actor, catalogue, db) {
  try {
    const raw = (db ?? globalThis.localStorage).getItem(key(actor));
    if (raw !== null && raw.length > 16384) return null;
    const state = raw === null ? empty() : JSON.parse(raw);
    return valid(state, catalogue) ? { state, raw } : null;
  } catch { return null; }
}

// Compare the exact rendered snapshot as well as its revision. A restored
// character can have another programme with the very same revision.
export async function send(snapshot, cmd, sample, catalogue, db, locks) {
  try {
    const id = key(cmd.actor);
    const store = db ?? globalThis.localStorage;
    const mutex = locks ?? globalThis.navigator?.locks;
    const write = () => {
      const env = sample();
      if (!env || env.actor !== cmd.actor) return { error: 'stale' };
      const current = read(env.actor, catalogue, store);
      if (!current) return { error: 'storage' };
      if (current.raw !== snapshot.raw) return { error: 'stale' };
      const result = report(current.state, cmd, env, catalogue);
      if (result.error) return result;
      if (!valid(result.state, catalogue)) return { error: 'storage' };
      const data = JSON.stringify(result.state);
      if (data.length > 16384) return { error: 'storage' };
      if (store.getItem(id) !== current.raw) return { error: 'stale' };
      store.setItem(id, data);
      return result;
    };
    return mutex?.request ? await mutex.request(id, write) : write();
  } catch { return { error: 'storage' }; }
}
