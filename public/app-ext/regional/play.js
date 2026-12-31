import { checkAbort } from './abort.js';
import { read, loadPage } from './lookup.js';
import { toRow } from './place.js';

const profiles = new WeakMap();
const url = new URL('./play-index.json', import.meta.url);

function leaf(tree, x, z) {
  for (let depth = 0; depth <= 20; depth++) {
    if (typeof tree === 'string' && /^[a-f0-9]{20}$/.test(tree)) return tree;
    if (!Array.isArray(tree) || tree.length !== 4 ||
        (tree[0] !== 1 && tree[0] !== 2) || !Number.isSafeInteger(tree[1])) break;
    tree = tree[(tree[0] === 1 ? x : z) <= tree[1] ? 2 : 3];
  }
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Invalid park equipment directory');
}

export async function playSearch(type, label, x, z, seoul, manifest, signal, assetUrl) {
  const index = profiles.get(manifest) ?? await read(url, signal, 4096);
  checkAbort(signal);
  if (index.version !== 1) throw Error('Unexpected park equipment version');
  const hash = leaf(index.tree, x, z);
  if (manifest && typeof manifest === 'object') profiles.set(manifest, index);
  const rows = await loadPage(hash, signal, assetUrl, null, null, { remaining: 12288 });
  checkAbort(signal);
  // Rank original references first. Allocate formatted game destinations
  // only for the nearest fourteen, even in a dense residential district.
  const result = [];
  for (const record of rows) {
    const [name, a, b, mask, date] = record;
    if (typeof name !== 'string' || !name || name.length > 120 || /[<>\p{Cc}\p{Cf}]/u.test(name) ||
        !Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(mask) || mask < 1 || mask > 63) {
      throw Error('Invalid park equipment row');
    }
    const d = (a - x) ** 2 + (b - z) ** 2;
    if (!(mask & (1 << type)) || d > 1000000 || seoul(a, b)) continue;
    if (typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date) || date < '2025-01-01' ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      throw Error('Invalid park equipment date');
    }
    let at = 0;
    while (at < result.length) {
      const other = result[at];
      if ((d - other.d || a - other.record[1] || b - other.record[2]) < 0) break;
      at++;
    }
    if (at >= 14) continue;
    if (result.length === 14) result.pop();
    result.splice(at, 0, { record, d });
  }
  return result.map(({ record: [name, a, b, , date, ...access] }) => {
    const row = toRow([name, a, b, 'park', ...access], { park: 'dataPortal' });
    row[1] = [row[1], label, '자료 기준일', date].join(', ');
    return row;
  });
}
