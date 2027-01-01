import { commissions, location } from './commissions.js';
import { change, empty, validPage } from './pottery.js';

// Separate workshop records avoid writing a whole museum catalogue on each
// turn. In-memory pages survive a change of venue while this panel is open.
export function guild(rows, storage) {
  const cache = new Map();
  function visit(index, cacheBook = true) {
    if (!Number.isInteger(index) || index < 0 || index >= rows.length) return null;
    if (cache.has(index)) return cache.get(index);
    const row = rows[index];
    const orders = commissions(row);
    const key = 'seoulworld-rpg.kiln.v1.' + location(row);
    const stamp = orders.map(order => order.key).join('/');
    const initial = { v: 1, stamp, selected: 0, pages: orders.map(empty) };
    let state = initial, mode = 'saved', old;
    const slot = id => Number.isInteger(id) && id >= 0 && id < orders.length;
    function check(value) {
      return value?.v === 1 && value.stamp === stamp && slot(value.selected) &&
        Array.isArray(value.pages) && value.pages.length === orders.length &&
        value.pages.every((page, i) => validPage(orders[i], page));
    }
    try {
      old = storage.getItem(key);
      if (old !== null) {
        const data = JSON.parse(old);
        if (check(data)) state = data;
        else mode = 'protected';
      }
    } catch {
      mode = old == null ? 'temporary' : 'protected';
    }
    function play(action) {
      if (mode === 'stale') return false;
      const i = state.selected;
      if (action.order !== orders[i].key) return false;
      let next;
      if (action.type === 'select') {
        if (!slot(action.id) || i === action.id) return false;
        next = { ...state, selected: action.id };
      } else {
        const page = change(orders[i], state.pages[i], action);
        if (!page) return false;
        const pages = state.pages.slice();
        pages[i] = page;
        next = { ...state, pages };
      }
      if (mode === 'saved') {
        try {
          if (storage.getItem(key) !== old) {
            mode = 'stale';
            return false;
          }
          const text = JSON.stringify(next);
          storage.setItem(key, text);
          old = text;
        } catch {
          mode = 'temporary';
        }
      }
      state = next;
      return true;
    }
    const book = {
      row, orders, play,
      get state() { return state; },
      get mode() { return mode; },
      get page() { return state.pages[state.selected]; },
      get order() { return orders[state.selected]; },
    };
    if (cacheBook) cache.set(index, book);
    return book;
  }
  // Browsing a province must not leave a stale session open at every venue.
  function collection() {
    return rows.map((row, i) => visit(i, false).state.pages.map(page => !!page.best));
  }
  return { visit, collection };
}
