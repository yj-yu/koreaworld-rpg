import { loadIndex, loadPage, lookup } from '../lookup.js';
import { districtLeaves } from '../indexing.js';

// A result page can point back to the district through the action itself.
// Retain the index and at most one province only while browsing this mode.
export async function openDirectory(action, options, io = { loadIndex, loadPage, lookup }) {
  const { signal, labels, pos, previous, assetUrl } = options;
  signal.throwIfAborted();
  if (!/^district:(open|\d+(?::\d+(?::[a-z]+)?)?)$/.test(action)) throw Error('Bad district action');
  const [, target, area, kind] = action.split(':');
  const cached = previous?.district;
  const index = cached?.index ?? await io.loadIndex(signal);
  signal.throwIfAborted();
  const provinces = index.districts;
  if (!Array.isArray(provinces) || !Array.isArray(index.areas)) throw Error('Missing district index');
  if (target === 'open') return { index };
  const province = Number(target);
  const entry = provinces[province];
  if (!entry) throw Error('Unknown province');
  const [name, total, hash] = entry;
  const rows = cached?.province === province ? cached.rows : await io.loadPage(hash, signal, assetUrl);
  signal.throwIfAborted();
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
  const category = checkedCategories(index, labels, district).find(([key]) => key === kind);
  if (!kind) return { ...state, district };
  if (!category) throw Error('Unknown category for district');
  const table = districtLeaves(index.nearby[kind], category[2], category[3]);
  const selected = { ...index, nearby: { [kind]: table } };
  const result = await io.lookup(selected, { kind, area: district[0], pos, signal, assetUrl, query: '' }, io.loadPage);
  signal.throwIfAborted();
  if (result.rows.some(row => row[4] !== district[0])) throw Error('Mixed district rows');
  return { ...state, district, category, result };
}

export function checkedCategories(index, labels, district) {
  const [, size, categories] = district;
  const kinds = new Set();
  let sum = 0;
  for (const [key, n, pages] of categories) {
    if (!/^[a-z]+$/.test(key) || !Object.hasOwn(labels, key) || kinds.has(key) ||
        !Number.isSafeInteger(n) || n < 1 || !Array.isArray(pages) || !pages.length ||
        pages.some((p, i) => !Number.isInteger(p) || !index.nearby[key]?.[p] || (i && p <= pages[i - 1]))) {
      throw Error('Invalid district category');
    }
    kinds.add(key);
    sum += n;
  }
  if (size !== sum) throw Error('Category count mismatch');
  return categories;
}
