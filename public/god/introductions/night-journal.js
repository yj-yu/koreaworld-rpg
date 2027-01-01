import { fingerprint } from './city-chain.js';
import { nightTrip } from './night-network.js';
import { replayNight,nightDispatch,rankNight } from './night-plan.js';

const storageKey = 'koreaworld.night-shifts.tab.v1';
const maxLength = 262144;
const exact = (o,names) => o && typeof o === 'object' && !Array.isArray(o) &&
  Object.keys(o).length === names.length && names.every(n => Object.hasOwn(o,n));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const validOrders = rows => Array.isArray(rows) && rows.length <= 3 &&
  rows.every(t => typeof t === 'string' && t.length <= 5);

export const nightKey = (route,variant) => route.stamp+'/'+variant;

function validDraft(trip,draft) {
  if (!exact(draft,['orders','cursor','hints','advice','text']) || !validOrders(draft.orders) ||
      !Number.isInteger(draft.cursor) || draft.cursor < 0 || draft.cursor > draft.orders.length ||
      !Number.isSafeInteger(draft.hints) || draft.hints < 0 || typeof draft.advice !== 'boolean' ||
      (draft.advice && !draft.hints) || !replayNight(trip,draft.orders)) return false;
  const here = replayNight(trip,draft.orders.slice(0,draft.cursor));
  if (here.done) return draft.text === null && !draft.advice;
  const row = nightDispatch(trip.boards[draft.cursor],here.delay,draft.text);
  return !!row && (!row.help || here.available);
}

// Validate the envelope now. The exact adversarial policy is checked
// lazily by resumeWatch, only if the player opens that particular duel.
function validDuel(state) {
  if (state === null) return true;
  if (!exact(state,['paired','phase','moves','advised','text']) ||
      typeof state.paired !== 'boolean' || !['plan','pass','receipt','end'].includes(state.phase) ||
      !Number.isInteger(state.advised) || state.advised < 0 || state.advised > 7 ||
      (state.paired && state.advised) || !Array.isArray(state.moves) || state.moves.length > 3) return false;
  if (state.phase === 'pass' && !state.paired) return false;
  const planning = state.phase === 'plan' || state.phase === 'pass';
  if (planning ? state.moves.length === 3 || !validOrders([state.text]) : state.text !== null) return false;
  if (state.phase === 'end' && state.moves.length !== 3 || state.phase === 'receipt' && !state.moves.length) return false;
  return state.moves.every(m => Array.isArray(m) && m.length === 2 && validOrders([m[0]]) &&
    Number.isInteger(m[1]) && m[1] >= 0 && m[1] < 3);
}

export function unpackNight(raw,graph,routes) {
  if (typeof raw !== 'string' || raw.length > maxLength) return null;
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!exact(data,['version','current','entries','sum']) || data.version !== 1 ||
      typeof data.current !== 'string' || !Array.isArray(data.entries) ||
      data.entries.length > routes.length*3 || data.entries.length > 600) return null;
  // Bound malformed input before computing checksums over it. In
  // particular, never recursively stringify an unknown nested payload.
  const catalog = new Map(routes.map(r => [r.stamp,r]));
  if (catalog.size !== routes.length) return null;
  const pages = new Map(),bests = new Map();
  for (const entry of data.entries) {
    if (!exact(entry,['route','variant','stamp','draft','watching','duel','best']) ||
        !catalog.has(entry.route) || ![0,1,2].includes(entry.variant) ||
        !Number.isInteger(entry.stamp) || typeof entry.watching !== 'boolean' ||
        !validDuel(entry.duel) || (entry.best !== null && !validOrders(entry.best))) return null;
    const route = catalog.get(entry.route);
    const id = nightKey(route,entry.variant);
    if (pages.has(id)) return null;
    const trip = nightTrip(graph,route,entry.variant);
    if (!trip || trip.stamp !== entry.stamp || !validDraft(trip,entry.draft)) return null;
    const best = entry.best && replayNight(trip,entry.best);
    if (entry.best && !best?.done) return null;
    if (entry.draft.orders.length === 3) {
      const previous = replayNight(trip,entry.draft.orders);
      if (!best || rankNight(previous,best) < 0) return null;
    }
    if (best) bests.set(id,{ hold:best.hold,late:best.late,carry:best.carry,help:best.help,orders:entry.best.slice() });
    pages.set(id,entry);
  }
  if (!pages.has(data.current) || fingerprint([data.current,data.entries]) !== data.sum) return null;
  return { current:data.current,pages,bests };
}

function page(file,best) {
  const { trip,book,watch,watching } = file;
  const duel = watch ? watch.book?.snapshot() ?? null : file.pendingDuel ?? null;
  return { route:trip.route.stamp,variant:trip.variant,stamp:trip.stamp,
    draft:book.snapshot(),watching:!!watching,duel,best:best?.orders.slice() ?? null };
}

// A single atomic session entry avoids mismatched indexes and pages.
// Capture changes in memory even with saving disabled, but never touch
// storage until the player opts in. Refuse to replace an unfamiliar
// version, a corrupt entry or a newer external write.
export function nightJournal(access = () => globalThis.sessionStorage) {
  let enabled = false, loaded = false, previous = null, current = null, error = '';
  let pages = new Map();
  const restored = new Set();
  function open(graph,routes) {
    if (loaded) return null;
    loaded = true;
    try {
      previous = access().getItem(storageKey);
      if (previous == null) return null;
      const result = unpackNight(previous,graph,routes);
      if (!result) {
        error = 'invalid';
        return null;
      }
      enabled = true;
      current = result.current;
      pages = result.pages;
      for (const id of pages.keys()) restored.add(id);
      return result;
    } catch {
      error = 'access';
      return null;
    }
  }
  function fail(reason) {
    enabled = false;
    error = reason;
    return false;
  }
  function write() {
    if (!enabled || !current) return false;
    const entries = [...pages.values()];
    const raw = JSON.stringify({ version:1,current,entries,sum:fingerprint([current,entries]) });
    if (raw.length > maxLength) return fail('full');
    try {
      const store = access();
      if (store.getItem(storageKey) !== previous) return fail('changed');
      if (raw !== previous) store.setItem(storageKey,raw);
      previous = raw;
      error = '';
      return true;
    } catch {
      return fail('access');
    }
  }
  function capture(file,best) {
    const id = nightKey(file.trip.route,file.trip.variant);
    const item = page(file,best);
    if (id === current && same(pages.get(id),item)) return true;
    pages.set(id,item);
    current = id;
    return !enabled || write();
  }
  function enable() {
    if (!loaded || !current || ['changed','invalid','duel'].includes(error)) return false;
    enabled = true;
    return write();
  }
  function remove() {
    if (!loaded) return false;
    try {
      const store = access();
      if (store.getItem(storageKey) !== previous) return fail('changed');
      store.removeItem(storageKey);
      previous = null;
      enabled = false;
      error = '';
      return true;
    } catch {
      return fail('access');
    }
  }
  return {
    open,capture,enable,remove,
    rejectDuel:() => fail('duel'),
    get:id => pages.get(id),
    list:() => [...pages.entries()],
    status:() => ({ enabled,error,stored:previous !== null,restored:restored.size }),
  };
}
