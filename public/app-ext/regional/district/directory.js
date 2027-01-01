import { checkAbort } from '../abort.js';
import { inArea, loadIndex, loadPage, lookup } from '../lookup.js';
import { districtLeaves, MAX_PAGES, spatialPlan } from '../indexing.js';

// Freeze the ranking origin until a new category is opened. A bookmark
// stores only numbers, never a reference to a result, page or earlier view.
export function turn(action, previous, pos) {
  const pager = previous?.pager;
  if (action === 'district:next' || action === 'district:prev') {
    const forward = action === 'district:next';
    const current = forward ? pager?.next : pager?.history[pager.history.length - 1];
    if (!current) throw Error('Bad district page');
    const history = forward ? [...pager.history, pager.current] : pager.history.slice(0, -1);
    return { action: pager.action, pos: pager.pos, current, history };
  }
  return { action, pos: { ...pos }, current: { start: 0, leaf: 0 }, history: [] };
}

// Keep the usual nearest-14 ranking and three-leaf read limit. When the
// entire scanned group is exhausted, continue with untouched leaves. Within
// a group, ties are in stable leaf and source order, even for identical pins.
export async function batch(index, table, total, pager, options, io) {
  const { current, pos } = pager;
  const { area, kind } = options;
  const remaining = current.leaf
    ? spatialPlan(table, pos).slice(current.leaf).map(({ page }) => table[page])
    : table;
  const selected = { ...index, nearby: { [kind]: remaining } };
  const distance = row => Math.hypot(row[1] - pos.x, row[2] - pos.z);
  // Keep exhausted leaves in lookup's three-leaf window so that skipping
  // their reads cannot change page boundaries or mix in a fourth leaf.
  const farthest = [];
  let ties = current.ties, available = 0, slot = 0, skipped = 0;
  async function read(hash, signal, assetUrl) {
    const i = slot++;
    if (current.exhausted & (1 << i)) {
      skipped++;
      return [];
    }
    const rows = await io.loadPage(hash, signal, assetUrl);
    checkAbort(signal);
    if (current.distance === undefined) {
      for (const row of rows) if (inArea(area, row[4])) available++;
      return rows;
    }
    let max = -1, count = 0, tail;
    const remainingRows = rows.filter(row => {
      if (!inArea(area, row[4])) return false;
      const score = distance(row);
      // Include earlier ties in the count. A bookmark is relative to
      // the original leaf, not just the rows left on this turn.
      if (score >= max) {
        count = score === max ? count + 1 : 1;
        max = score;
        tail = row;
      }
      if (score < current.distance) return false;
      if (score === current.distance && ties > 0) {
        ties--;
        return false;
      }
      available++;
      return true;
    });
    farthest[i] = { max, count, tail: remainingRows.length ? tail : null };
    return remainingRows;
  }
  // Most categories fit the read budget. Their directory count gives the
  // full size, so the first search needs no extra scan or filtered copy.
  const direct = remaining.length <= MAX_PAGES && current.distance === undefined;
  const result = await io.lookup(selected, { ...options, pos }, direct ? io.loadPage : read);
  if (direct) available = total - current.start;
  const start = current.start + result.rows.length;
  if (available > result.rows.length) {
    const score = distance(result.rows[result.rows.length - 1]);
    let n = score === current.distance ? current.ties : 0;
    for (const row of result.rows) if (distance(row) === score) n++;
    // Each leaf keeps source order for equal distances. If the last
    // farthest row was shown, we can drop the entire leaf, including
    // its share of the tie offset. Keep only numbers in the bookmark.
    let exhausted = current.exhausted || 0;
    for (let i = 0; i < farthest.length; i++) {
      const edge = farthest[i];
      if (!edge || edge.max > score) continue;
      if (edge.max === score) {
        if (edge.tail && !result.rows.includes(edge.tail)) continue;
        n -= edge.count;
      }
      exhausted |= 1 << i;
    }
    pager.next = { start, leaf: current.leaf, distance: score, ties: n, exhausted };
  } else if (result.count < remaining.length) {
    pager.next = { start, leaf: current.leaf + result.count };
  }
  result.count -= skipped;
  return result;
}

// The picker follows spatial pages only. A full catalog also holds two
// nationwide name tables, literal matches and landing aliases. Let them
// go before loading the first province, without pruning the shared input.
function pickerIndex({ version, areas, districts, nearby, sources }) {
  return { version, areas, districts, nearby, sources };
}

// A result page can point back to the district through the action itself.
// Retain the index and at most one province only while browsing this mode.
export async function openDirectory(action, options, io = { loadIndex, loadPage, lookup }) {
  const { signal, labels, pos, previous, assetUrl } = options;
  checkAbort(signal);
  const pager = turn(action, previous, pos);
  action = pager.action;
  if (!/^district:(open|\d+(?::\d+(?::[a-z]+)?)?)$/.test(action)) throw Error('Bad district action');
  const [, target, area, kind] = action.split(':');
  const cached = previous?.district;
  const index = cached?.index ?? pickerIndex(await io.loadIndex(signal));
  checkAbort(signal);
  const provinces = index.districts;
  if (!Array.isArray(provinces) || !Array.isArray(index.areas)) throw Error('Missing district index');
  if (target === 'open') return { index };
  const province = Number(target);
  const entry = provinces[province];
  if (!entry) throw Error('Unknown province');
  const [name, total, hash] = entry;
  const rows = cached?.province === province ? cached.rows : await io.loadPage(hash, signal, assetUrl);
  checkAbort(signal);
  const ids = new Set();
  let count = 0;
  for (const [id, size] of rows) {
    if (!Number.isInteger(id) || !id || ids.has(id) || index.areas[id]?.split(' ')[0] !== name ||
        !Number.isSafeInteger(size) || size < 0) throw Error('Invalid district listing');
    count += size;
    ids.add(id);
  }
  if (count !== total) throw Error('District count mismatch');
  const state = { index, province, rows };
  if (!area) return state;
  const district = rows.find(([id]) => id === +area);
  if (!district) throw Error('Unknown district in province');
  const [id, , categories] = checkedDistrict(index, labels, district);
  if (!kind) return { ...state, district };
  const category = categories.find(([key]) => key === kind);
  if (!category) throw Error('Unknown category for district');
  const table = districtLeaves(index.nearby[kind], category[2], category[3]);
  const result = await batch(index, table, category[1], pager, { kind, area: id, signal, assetUrl, query: '' }, io);
  checkAbort(signal);
  if (result.rows.some(row => row[4] !== id)) throw Error('Mixed district rows');
  return { ...state, district, category, result, pager };
}

export function checkedDistrict(index, labels, district) {
  const [id, size, categories] = district;
  const kinds = new Set();
  let sum = 0;
  for (const [key, n, pages] of categories) {
    if (!/^[a-z]+$/.test(key) || !Object.prototype.hasOwnProperty.call(labels, key) || kinds.has(key) ||
        !Number.isSafeInteger(n) || n < 1 || !Array.isArray(pages) || !pages.length ||
        pages.some((p, i) => !Number.isInteger(p) || !index.nearby[key]?.[p] || (i && p <= pages[i - 1]))) {
      throw Error('Invalid district category');
    }
    kinds.add(key);
    sum += n;
  }
  if (size !== sum) throw Error('Category count mismatch');
  return district;
}
