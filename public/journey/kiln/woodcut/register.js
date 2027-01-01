import { location } from '../commissions.js';
import { check } from '../journal/archive.js';
import { circuit, empty, apply, valid } from './itinerary.js';

// Each province keeps one bookmark and the proof of each print. The
// player may go back to an unfinished edition without erasing a best run.
export function register(rows, province, storage) {
  const key = 'seoulworld-rpg.kiln.v1.prints.' + province;
  const venues = new Map(rows.map(row => [location(row), row]));
  const pages = new Map();
  let old, active = null, planned = null, mode = 'saved';
  const idFor = (row, index) => location(row) + ':' + index;
  function available(move) {
    return pages.has(active) && Number.isInteger(move) && move >= 0 && move < 16 &&
      !pages.get(active).entry.moves.some(id => (id >> 2) === (move >> 2));
  }
  function text() {
    return JSON.stringify({ v: 1, active, planned, pages: [...pages].map(([id, { entry }]) => [id, entry]) });
  }
  try {
    old = storage.getItem(key);
    if (old !== null) {
      check(typeof old === 'string' && old.length <= 400000);
      const data = JSON.parse(old);
      check(data?.v === 1 && Array.isArray(data.pages) && data.pages.length <= rows.length * 3);
      for (const [id, entry] of data.pages) {
        const [site, index] = id.split(':');
        const row = venues.get(site);
        check(row && idFor(row, Number(index)) === id && !pages.has(id));
        const trip = circuit(rows, row, Number(index));
        check(valid(trip, entry));
        const { stamp, moves, sealed, best } = entry;
        pages.set(id, { trip, entry: { stamp, moves, sealed, best } });
      }
      active = data.active;
      planned = data.planned;
      check(planned === null || available(planned));
      check(pages.has(active) && text() === old);
    }
  } catch {
    mode = old == null ? 'temporary' : 'protected';
    planned = null;
    pages.clear();
    active = null;
  }

  function commit() {
    if (mode !== 'saved') return;
    try {
      if (storage.getItem(key) !== old) {
        mode = 'stale';
        return;
      }
      const value = text();
      if (value.length > 400000) throw Error('Print register full');
      storage.setItem(key, value);
      old = value;
    } catch { mode = 'temporary'; }
  }
  function start(row, index) {
    if (mode === 'stale' || !row || venues.get(location(row)) !== row) return false;
    const id = idFor(row, index);
    if (!pages.has(id)) {
      const trip = circuit(rows, row, index);
      if (!trip) return false;
      pages.set(id, { trip, entry: empty(trip) });
    }
    if (active !== id) planned = null;
    active = id;
    commit();
    return true;
  }
  function play(action, position) {
    if (!active || mode === 'stale') return false;
    const page = pages.get(active);
    const next = apply(page.trip, page.entry, action, position);
    if (!next) return false;
    planned = null;
    page.entry = next;
    commit();
    return true;
  }
  return {
    start, play,
    plan(move) {
      if (mode !== 'saved' || !available(move)) return false;
      planned = move;
      commit();
      return mode === 'saved';
    },
    get planned() { return planned; },
    get mode() { return mode; },
    get current() { return pages.get(active); },
    get works() { return Array.from(pages.values()); },
  };
}
