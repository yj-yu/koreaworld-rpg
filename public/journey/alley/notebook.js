import { deliveries } from './post-streets.js';
import { searches } from './search-streets.js';
import { floods } from './flood-streets.js';
import { readCircuits, mergeCircuits } from './circuits.js';
import { blocks } from './blocks.js';
import { choice, morning, replay } from './day.js';

const streets = [...blocks, ...floods, ...searches, ...deliveries];

function plain(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function readNotebook(value) {
  if (!plain(value) || Object.keys(value).length > streets.length + 1) return null;
  const out = {};
  for (const [name, row] of Object.entries(value)) {
    if (name === 'circuits') {
      const records = readCircuits(row);
      if (!records) return null;
      out.circuits = records;
      continue;
    }
    const block = streets.find(b => b.id === name);
    if (!block || !plain(row) || Object.keys(row).length !== 2 ||
        !Object.hasOwn(row, 'trail') || !Object.hasOwn(row, 'best')) return null;
    const current = replay(block, row.trail);
    if (!current) return null;
    if (row.best !== null) {
      const best = replay(block, row.best);
      if (best?.state.result !== 'home') return null;
    }
    if (current.state.result === 'home' && (!row.best || row.best.length > row.trail.length)) return null;
    out[name] = { trail: row.trail.slice(), best: row.best?.slice() ?? null };
  }
  return out;
}

function shorter(a, b) {
  return !a || (b && b.length < a.length) ? b : a;
}

// An active local outing is never replaced by somebody else's half route.
// Whole paths are portable. Counters or inventory are not independent data.
export function combineBooks(local, incoming) {
  const a = readNotebook(local), b = readNotebook(incoming);
  if (!a || !b) return null;
  const book = {};
  if (a.circuits || b.circuits) book.circuits = mergeCircuits(a.circuits ?? {}, b.circuits ?? {});
  for (const block of streets) {
    const x = a[block.id], y = b[block.id];
    if (!x && !y) continue;
    if (!x || !y) {
      book[block.id] = x ?? y;
      continue;
    }
    const best = shorter(x.best, y.best);
    const live = entry => entry.trail.length && !replay(block, entry.trail).state.result;
    const trail = live(x) ? x.trail : live(y) ? y.trail : best?.slice() ?? x.trail;
    book[block.id] = { trail, best };
  }
  return book;
}

export function outing(block, saved, write = () => true) {
  const empty = { trail: [], best: null };
  // User layouts are short-lived. Their actions are never imported into
  // a city book, even if a future authored outing reuses a cell name.
  if (block.leg) {
    const current = replay(block, saved?.trail ?? []);
    if (!current) throw Error('Invalid circuit history');
    return session(block, { trail: saved?.trail.slice() ?? [],
      best: current.state.result === 'home' ? saved.trail.slice() : null }, write);
  }
  const data = block.custom ? { [block.id]: empty } : readNotebook({ [block.id]: saved ?? empty });
  if (!data) throw Error('Invalid alley history');
  return session(block, data[block.id], write);
}

function session(block, row, write) {
  let { trail, best } = row;
  let { state, events } = replay(block, trail);
  let redo = [], stored = true;
  function publish() {
    try {
      stored = write(block.id, { trail: trail.slice(), best: best?.slice() ?? null }) !== false;
    } catch {
      stored = false;
    }
  }
  function play(action, forward = false) {
    const update = choice(block, state, action);
    if (update.error) return update;
    if (!forward) redo = [];
    events.push({ key: action, ...update });
    trail.push(action);
    state = update.next;
    if (state.result === 'home') best = shorter(best, trail.slice());
    publish();
    return update;
  }
  function back() {
    if (!trail.length) return false;
    redo.push(trail.pop());
    events.pop();
    state = events.at(-1)?.next ?? morning(block);
    publish();
    return true;
  }
  // Commit a reviewed prefix once. Never persist intermediate boards
  // during scrubbing or discard a shorter record on a new attempt.
  function resume(keys) {
    const result = replay(block, keys);
    if (!result) return false;
    const continuation = keys.every((key, i) => key === trail[i]);
    redo = continuation ? [...redo, ...trail.slice(keys.length).reverse()] : [];
    trail = keys.slice();
    events = result.events;
    state = result.state;
    if (state.result === 'home') best = shorter(best, trail.slice());
    publish();
    return true;
  }
  function restart() {
    resume([]);
    redo = [];
  }
  return {
    block, play, back, restart, resume,
    get history() { return trail.slice(); },
    forward: () => redo.length ? play(redo.pop(), true) : null,
    get canForward() { return !!redo.length; },
    get state() { return state; },
    get last() { return events.at(-1); },
    get record() { return best?.slice() ?? null; },
    get stored() { return stored; },
    get visited() { return [block.start, ...events.map(e => e.next.at)]; },
  };
}
