import { compact, MAX_PAGES, MAX_ROWS, PAGE_BYTES, namePlan, spatialPlan } from './indexing.js';

export { read };

const catalogUrl = new URL('../regional-index.json', import.meta.url);
// Split deployments serve korea/ from the configured asset host.
function pageUrl(hash, assetUrl) {
  const file = 'korea/regional-pages/' + hash + '.json';
  return assetUrl ? assetUrl(file) : new URL('../../' + file, import.meta.url);
}

async function read(url, signal, limit) {
  const response = await fetch(url, { signal });
  // Content-Length can be absent or describe the compressed transfer.
  // Enforce the ceiling on decoded bytes before appending each chunk.
  if (!response.ok || +response.headers.get('Content-Length') > limit) {
    response.body?.cancel().catch(() => {});
    throw Error(response.ok ? 'Oversize regional file' : 'Regional data HTTP ' + response.status);
  }
  if (!response.body) throw Error('Empty regional response');
  const reader = response.body.getReader();
  let bytes, used = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      if (value.byteLength > limit - used) throw Error('Oversize regional payload');
      if (!value.byteLength) continue;
      // One chunk needs no copy. For split responses use one bounded buffer
      // instead of retaining every slice or allocating a larger buffer per read.
      if (!bytes) bytes = value;
      else {
        if (bytes.byteLength < used + value.byteLength) {
          const joined = new Uint8Array(limit);
          joined.set(bytes);
          bytes = joined;
        }
        bytes.set(value, used);
      }
      used += value.byteLength;
    }
  } catch (error) {
    reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  if (!used) throw Error('Empty regional response');
  return JSON.parse(new TextDecoder().decode(bytes.byteLength === used ? bytes : bytes.subarray(0, used)));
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

// Most labels contain only syllables and simple ASCII punctuation. Keep
// the full Unicode control and format checks for every other spelling.
const ordinary = /^[가-힣A-Za-z0-9 ().,_-]+$/;
const unsafe = /[<>\p{Cc}\p{Cf}]/u;
const limit = 14;

function validate(row, sources, kind) {
  if (!Array.isArray(row)) throw Error('Invalid regional destination');
  const name = row[0], x = row[1], z = row[2], type = row[3];
  if (typeof name !== 'string' || !name || name.length > 100 || (!ordinary.test(name) && unsafe.test(name)) ||
      !Number.isFinite(x) || !Number.isFinite(z) || !Object.hasOwn(sources, type) ||
      (kind && type !== kind)) throw Error('Invalid regional destination');
}

// The compiler sorts each name page by this same compact key. Seek the
// first possible match, including earlier copies of a repeated name.
function lowerBound(rows, prefix, key, sources) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    validate(rows[mid], sources);
    if (key(rows[mid][0]) < prefix) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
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
export async function lookup(index, { kind, query, pos, romanize, signal, area, assetUrl }, get = loadPage) {
  const prefix = compact(query);
  const latin = !/[가-힣]/.test(prefix);
  const table = kind ? index.nearby[kind] : latin ? index.en : index.ko;
  if (!Array.isArray(table)) throw Error('Unknown regional category');
  const plan = kind ? spatialPlan(table, pos, MAX_PAGES + 1) : namePlan(table, prefix);
  const key = latin && !kind ? name => compact(romanize(name)) : compact;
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
    const start = kind ? 0 : lowerBound(rows, prefix, key, index.sources);
    for (let i = start; i < rows.length; i++) {
      const row = rows[i];
      validate(row, index.sources, kind);
      if (area && row[4] !== area) continue;
      let penalty = 0;
      if (!kind) {
        const nameKey = key(row[0]);
        if (!nameKey.startsWith(prefix)) break;
        if (nameKey !== prefix) penalty = 1e6;
      }
      // Either axis alone can rule a point out. Keep hypot for contenders:
      // bookmarks and stable tie order use the original unrounded score.
      const dx = row[1] - pos.x, dz = row[2] - pos.z;
      if (best.length === limit) {
        const worst = best[limit - 1].score;
        if (Math.abs(dx) >= worst || Math.abs(dz) >= worst) continue;
      }
      accept(best, row, Math.hypot(dx, dz) + penalty);
    }
  }
  return { rows: best.map(r => r.row), partial, count };
}
