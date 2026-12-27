import { compact, MAX_PAGES, MAX_ROWS, PAGE_BYTES, namePlan, spatialPlan } from './indexing.js';

const catalogUrl = new URL('../regional-index.json', import.meta.url);
// Split deployments serve korea/ from the configured asset host.
function pageUrl(hash, assetUrl) {
  const file = 'korea/regional-pages/' + hash + '.json';
  return assetUrl ? assetUrl(file) : new URL('../../' + file, import.meta.url);
}

async function read(url, signal, limit) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Regional data HTTP ' + response.status);
  if (+response.headers.get('Content-Length') > limit) throw Error('Oversize regional file');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > limit) throw Error('Oversize regional payload');
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function loadIndex(signal) {
  const index = await read(catalogUrl, signal, 65536);
  if (index.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Regional data version changed');
  }
  return index;
}

export async function loadPage(hash, signal, assetUrl) {
  if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid regional page key');
  const rows = await read(pageUrl(hash, assetUrl), signal, PAGE_BYTES);
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) throw Error('Invalid regional page');
  return rows;
}

const distance = (row, pos) => Math.hypot(row[1] - pos.x, row[2] - pos.z);
const limit = 14;
function accept(best, row, score) {
  // Most candidates on a second page lose to the existing shortlist.
  // Skip allocating them, and keep original order for equal distances.
  if (best.length === limit && score >= best[limit - 1].score) return;
  let lo = 0, hi = best.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (score < best[mid].score) hi = mid;
    else lo = mid + 1;
  }
  best.splice(lo, 0, { row, score });
  if (best.length > limit) best.pop();
}

// Search is explicit. No work while walking, no retained decoded leaves,
// and no fallback to a third party if this optional catalog is offline.
export async function lookup(index, { kind, query, pos, romanize, signal, area, areas, assetUrl }, get = loadPage) {
  const prefix = compact(query);
  const latin = !/[가-힣]/.test(prefix);
  const table = kind ? index.nearby[kind] : latin ? index.en : index.ko;
  if (!Array.isArray(table)) throw Error('Unknown regional category');
  const plan = kind ? spatialPlan(table, pos) : namePlan(table, prefix);
  const best = [];
  let count = 0, partial = false;
  for (const { page, distance: lower } of plan) {
    if (kind && best.length === limit && lower >= best.at(-1).score) break;
    if (count === MAX_PAGES) {
      partial = true;
      break;
    }
    signal.throwIfAborted();
    const rows = await get(table[page].at(-1), signal, assetUrl);
    signal.throwIfAborted();
    count++;
    for (const row of rows) {
      const [name, x, z, type] = row;
      if (typeof name !== 'string' || !name || name.length > 100 || /[<>\p{Cc}]/u.test(name) ||
          !Number.isFinite(x) || !Number.isFinite(z) || !Object.hasOwn(index.sources, type) ||
          (kind && type !== kind)) throw Error('Invalid regional destination');
      if (area && row[4] !== area) continue;
      if (areas && !areas.has(row[4])) continue;
      let score = distance(row, pos);
      if (!kind) {
        const key = compact(latin ? romanize(name) : name);
        if (!key.startsWith(prefix)) continue;
        if (key !== prefix) score += 1e6;
      }
      accept(best, row, score);
    }
  }
  return { rows: best.map(r => r.row), partial, count };
}
