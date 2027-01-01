import { blank, execute, valid } from './ledger.js';

export const KEY = 'seoulworld-rpg.rural.v1';

// Like the library loans, one local record keyed by active body. Keep
// unknown data in place. A newer version or a damaged record stays read-only.
function read(storage, actor) {
  if (typeof actor !== 'string' || !actor || actor.length > 256) throw Error('actor');
  const raw = storage.getItem(KEY);
  const file = raw === null ? { version: 1, players: {} } : JSON.parse(raw);
  if (file?.version !== 1 || !file.players || typeof file.players !== 'object' ||
      Array.isArray(file.players)) throw Error('version');
  const key = 'id/' + actor;
  const state = Object.prototype.hasOwnProperty.call(file.players, key) ? file.players[key] : blank();
  return { file, state, key, raw };
}

export function load(actor, storage) {
  try {
    const { state } = read(storage || globalThis.localStorage, actor);
    return valid(state) ? state : null;
  } catch { return null; }
}

// Use an origin lock where available so competing tabs cannot double-settle.
// The fallback still rechecks the raw snapshot before a synchronous write.
export async function transact(cmd, sample, storage, locks = globalThis.navigator?.locks) {
  const run = () => {
    const env = sample();
    if (!env || env.actor !== cmd.actor) return { error: 'stale' };
    const db = storage || globalThis.localStorage;
    const { file, state, key, raw } = read(db, env.actor);
    const result = execute(state, cmd, env);
    // execute validates the saved state first. Only distinguish a damaged
    // record from a bad command on failure, not on every successful trip.
    if (result.error === 'invalid' && !valid(state)) return { error: 'storage' };
    if (result.error) return result;
    if (raw !== db.getItem(KEY)) return { error: 'stale' };
    file.players[key] = result.state;
    db.setItem(KEY, JSON.stringify(file));
    return result;
  };
  try { return locks?.request ? await locks.request(KEY, run) : run(); }
  catch { return { error: 'storage' }; }
}
