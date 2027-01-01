import { layout } from './patchwork.js';
import { clothOrders } from './cloth-orders.js';

const key = 'koop.shadow.textiles.v1';
const digit = n => n.toString(36);

export function stitchCode(index, placements) {
  const order = clothOrders[index];
  if (!Number.isInteger(index) || !order || !layout(order.pattern, placements)) return null;
  const rows = placements.map(p => digit(p.i) + digit(p.angle) + digit(p.at).padStart(2, '0'));
  return 'STQ1.' + digit(index) + '.' + rows.join('');
}

export function unfold(code) {
  if (typeof code !== 'string' || code.length > 64 || !/^STQ1\.[0-9a-f]\.(?:[0-9a-d][0-7][01][a-z0-9])*$/.test(code)) return null;
  const index = parseInt(code[5], 36);
  const order = clothOrders[index];
  if (!order) return null;
  const rows = [];
  for (let i = 7; i < code.length; i += 4) {
    rows.push({ i: parseInt(code[i], 36), angle: Number(code[i + 1]), at: parseInt(code.slice(i + 2, i + 4), 36) });
  }
  const state = layout(order.pattern, rows);
  if (!state || stitchCode(index, rows) !== code) return null;
  return { index, order, state };
}

export function curtainOf(code) {
  const result = unfold(code);
  return result?.state.complete ? result : null;
}

export function textileBook(storage) {
  const drafts = new Map(), finished = new Map();
  let raw, locked = !storage, conflict = false;
  function restore(map, list, complete) {
    if (!Array.isArray(list) || list.length > clothOrders.length) return false;
    for (const code of list) {
      const parsed = unfold(code);
      if (!parsed || (complete && !parsed.state.complete) || map.has(parsed.index)) return false;
      map.set(parsed.index, code);
    }
    return true;
  }
  if (storage) {
    try {
      raw = storage.getItem(key);
      if (raw !== null) {
        if (typeof raw !== 'string' || raw.length > 3200) throw Error();
        const data = JSON.parse(raw);
        if (!restore(drafts, data.drafts, false) || !restore(finished, data.finished, true)) throw Error();
      }
    } catch {
      drafts.clear();
      finished.clear();
      conflict = locked = true;
    }
  }
  function flush() {
    if (locked) return;
    try {
      if (storage.getItem(key) !== raw) {
        conflict = locked = true;
        return;
      }
      const value = JSON.stringify({ drafts: [...drafts.values()], finished: [...finished.values()] });
      storage.setItem(key, value);
      raw = value;
    } catch { locked = true; }
  }
  return {
    get locked() { return locked; },
    get conflict() { return conflict; },
    get count() { return finished.size; },
    draft(index) { return unfold(drafts.get(index))?.state.rows || []; },
    completed(index) { return finished.get(index); },
    save(code) {
      const result = unfold(code);
      if (!result) return false;
      if (drafts.get(result.index) === code) return true;
      drafts.set(result.index, code);
      if (result.state.complete) finished.set(result.index, code);
      flush();
      return true;
    },
  };
}
