import { unpack, recipe, commission } from './blueprint.js';
import { change, empty, validPage } from './pottery.js';

const key = 'seoulworld-rpg.kiln.v1.album';
export const limit = 12;

function checkEntry(value) {
  const model = unpack(value?.code);
  if (!model || recipe(model) !== value.code) return false;
  const order = commission(model);
  return order ? validPage(order, value.page) : value.page === null;
}

function load(raw) {
  if (raw === null) return [];
  if (raw.length > 100000) throw Error('Album too large');
  const data = JSON.parse(raw);
  const list = data?.items;
  if (data?.v !== 1 || !Array.isArray(list) || list.length > limit ||
      !list.every(checkEntry) || new Set(list.map(row => row.code)).size !== list.length) {
    throw Error('Unrecognized album');
  }
  return list;
}

export function album(storage) {
  let raw, list = [], mode = 'saved';
  try {
    raw = storage.getItem(key);
    list = load(raw);
  } catch {
    mode = raw == null ? 'temporary' : 'protected';
  }
  function commit(items) {
    if (mode === 'stale') return false;
    if (mode === 'saved') {
      try {
        if (storage.getItem(key) !== raw) {
          mode = 'stale';
          return false;
        }
        const text = JSON.stringify({ v: 1, items });
        storage.setItem(key, text);
        raw = text;
      } catch {
        mode = 'temporary';
      }
    }
    list = items;
    return true;
  }
  const find = code => list.find(entry => entry.code === code);
  function add(model) {
    const code = recipe(model);
    if (!code || find(code) || list.length >= limit) return false;
    return commit([...list, { code, page: commission(model) ? empty() : null }]);
  }
  function remove(code) {
    return !!find(code) && commit(list.filter(item => item.code !== code));
  }
  function session(code) {
    const item = find(code);
    if (!item?.page) return null;
    const order = commission(unpack(code));
    let active = item;
    function play(action) {
      if (action.order !== code || active !== find(code)) return false;
      const page = change(order, active.page, action);
      if (!page) return false;
      const replacement = { code, page };
      if (!commit(list.map(row => row === active ? replacement : row))) return false;
      active = replacement;
      return true;
    }
    return {
      order, orders: [order], play,
      get mode() { return mode; },
      get page() { return active.page; },
      get state() { return { selected: 0, pages: [active.page] }; },
    };
  }
  return { get items() { return list; }, get mode() { return mode; }, add, remove, session, find };
}
