import { location } from '../commissions.js';
import { check } from '../journal/archive.js';
import { expedition, near } from './survey.js';

function initial(route) {
  return { stamp: route.stamp, seals: 0, logs: route.legs.map(() => []) };
}

function verified(route, entry) {
  check(route && entry?.stamp === route.stamp);
  const { seals, logs } = entry;
  check(Number.isInteger(seals) && seals >= 0 && seals <= route.legs.length);
  check(Array.isArray(logs) && logs.length === route.legs.length);
  route.legs.forEach((leg, i) => {
    const reading = leg.read(logs[i]);
    check(reading && (i >= seals || reading.solved) && (i <= seals || !logs[i].length));
  });
  return { stamp: route.stamp, seals, logs };
}

export function step(route, page, action, player) {
  const i = page.seals;
  const leg = route.legs[i];
  if (!leg) return null;
  const notes = page.logs[i];
  if (action === 'stamp') {
    if (!leg.read(notes).solved || !near(leg.pins[leg.target], player)) return null;
    return { ...page, seals: i + 1 };
  }
  if (action === 'undo' && !notes.length) return null;
  const next = action === 'undo' ? notes.slice(0, -1) : [...notes, action];
  if (!leg.read(next)) return null;
  const logs = page.logs.slice();
  logs[i] = next;
  return { ...page, logs };
}

// The directory is resorted on every return from the world. Index by map
// coordinates instead of the display order. Keep a provincial bookmark and
// all visited routes in a single write, even if the active home changes.
export function passport(rows, province, storage) {
  const key = 'seoulworld-rpg.kiln.v1.survey.' + province;
  const places = new Map(rows.map(row => [location(row), row]));
  const charts = new Map();
  const pages = new Map();
  let active = null, old, mode = 'saved';
  function chart(id) {
    if (!charts.has(id)) charts.set(id, expedition(rows, places.get(id)));
    return charts.get(id);
  }
  function encode() {
    return JSON.stringify({ v: 1, active, entries: [...pages] });
  }
  try {
    old = storage.getItem(key);
    if (old !== null) {
      check(typeof old === 'string' && old.length <= 400000);
      const saved = JSON.parse(old);
      check(saved?.v === 1 && places.has(saved.active));
      check(Array.isArray(saved.entries) && saved.entries.length <= rows.length);
      for (const [id, page] of saved.entries) {
        check(places.has(id) && !pages.has(id));
        pages.set(id, verified(chart(id), page));
      }
      active = saved.active;
      check(pages.has(active) && encode() === old);
    }
  } catch {
    pages.clear();
    active = null;
    mode = old == null ? 'temporary' : 'protected';
  }
  function commit() {
    if (mode !== 'saved') return;
    try {
      if (storage.getItem(key) !== old) {
        mode = 'stale';
        return;
      }
      const text = encode();
      if (text.length > 400000) throw Error('Full passport');
      storage.setItem(key, text);
      old = text;
    } catch { mode = 'temporary'; }
  }
  function open(row) {
    const id = location(row);
    if (places.get(id) !== row || !chart(id)) return false;
    if (active === id) return true;
    active = id;
    if (!pages.has(id)) pages.set(id, initial(chart(id)));
    commit();
    return true;
  }
  function play(action, player) {
    if (!active || mode === 'stale') return false;
    const page = step(chart(active), pages.get(active), action, player);
    if (!page) return false;
    pages.set(active, page);
    commit();
    return true;
  }
  return {
    open, play,
    get mode() { return mode; },
    get route() { return active ? chart(active) : null; },
    get page() { return pages.get(active); },
    get visits() { return Array.from(pages, ([id, page]) => ({ row: places.get(id), seals: page.seals })); },
  };
}
