import { checkAbort } from './abort.js';
import { initialKey, compact, mixedRange, matchesSuffix, MAX_PAGES, MAX_ROWS, PAGE_BYTES, namePlan, spatialPlan } from './indexing.js';

export { read, readBytes };

const catalogUrl = new URL('../regional-index.json', import.meta.url);
const initialUrl = new URL('../regional-initials.json', import.meta.url);
// Split deployments serve korea/ from the configured asset host.
function pageUrl(hash, assetUrl) {
  const file = 'korea/regional-pages/' + hash + '.json';
  return assetUrl ? assetUrl(file) : new URL('../../' + file, import.meta.url);
}

async function readBytes(url, signal, limit) {
  checkAbort(signal);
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
      checkAbort(signal);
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
  return bytes.byteLength === used ? bytes : bytes.subarray(0, used);
}

const decode = bytes => JSON.parse(new TextDecoder().decode(bytes));

async function read(url, signal, limit) {
  return decode(await readBytes(url, signal, limit));
}

export function loadNearbyIndex(signal) {
  return read(new URL('./nearby-index.json', import.meta.url), signal, 1536);
}

export async function loadIndex(signal, initials = false) {
  const index = initials ? await read(initialUrl, signal, PAGE_BYTES) : await read(catalogUrl, signal, 65536);
  if (index.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Regional data version changed');
  }
  return index;
}

export async function loadPage(hash, signal, assetUrl, previous, current, budget) {
  checkAbort(signal);
  if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid regional page key');
  const url = pageUrl(hash, assetUrl);
  const key = current && hash + ':' + String(url);
  const saved = previous?.get(key);
  const limit = budget ? Math.min(PAGE_BYTES, budget.remaining) : PAGE_BYTES;
  const bytes = saved ?? await readBytes(url, signal, limit);
  checkAbort(signal);
  if (budget) {
    if (bytes.byteLength > limit) throw Error('Regional byte budget exceeded');
    budget.remaining -= bytes.byteLength;
  }
  const rows = decode(bytes);
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) throw Error('Invalid regional page');
  // A single response chunk may be a view into a much larger buffer.
  // Keep only owned bytes. Never share decoded rows with another screen.
  if (current && current.size < MAX_PAGES) current.set(key, saved ?? new Uint8Array(bytes));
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
      !Number.isFinite(x) || !Number.isFinite(z) || !Object.prototype.hasOwnProperty.call(sources, type) ||
      (kind && type !== kind)) throw Error('Invalid regional destination');
}

// The compiler sorts each name page by this same compact key. Seek the
// first possible match, including earlier copies of a repeated name.
function lowerBound(rows, prefix, key, sources, lo = 0, hi = rows.length) {
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    validate(rows[mid], sources);
    if (key(rows[mid][0]) < prefix) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function accept(best, row, score, size) {
  // Most candidates on a second page lose to the existing shortlist.
  // Skip allocating them, and keep original order for equal distances.
  if (best.length === size && score >= best[size - 1].score) return;
  let lo = 0, hi = best.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (score < best[mid].score) hi = mid;
    else lo = mid + 1;
  }
  // Dense stops can replace the tail hundreds of times. Reuse that
  // slot and shift references without creating a splice result array.
  const item = best.length === size ? best[size - 1] : {};
  for (let i = Math.min(size - 1, best.length); i > lo; i--) best[i] = best[i - 1];
  item.row = row;
  item.score = score;
  best[lo] = item;
}

// Search is explicit. No work while walking, no retained decoded leaves,
// and no fallback to a third party if this optional catalog is offline.
// Service searches can cover several wards or an entire province.
export const inArea = (area, id) => area instanceof Set ? area.has(id) : id === area;

export async function lookup(index, { kind, query, pos, romanize, signal, area, assetUrl, initials, nameWindow, spatialWindow, facility }, get = loadPage) {
  const prefix = initials || compact(query);
  const latin = !/[가-힣]/.test(prefix);
  const table = kind ? index.nearby[kind] : initials ? index.initials : latin ? index.en : index.ko;
  if (!Array.isArray(table)) throw Error('Unknown regional category');
  // Nearby itinerary pages use the same score/tie bookmark as a name
  // search, but their leaf order is by distance from the last stop.
  const cursor = kind ? spatialWindow : nameWindow;
  // A leaf intersecting the itinerary circle can stretch far beyond it.
  // Use the widest selectable radius, so widening the view still works
  // without a second read. Ordinary and name searches have no such bound.
  const outer = kind && spatialWindow ? index.outer : undefined;
  const startPage = cursor?.page || 0;
  const mixed = !kind && !initials && !latin && mixedRange(query, prefix);
  if (mixed === null) return { rows: [], count: 0, partial: false };
  const plan = kind ? spatialPlan(table, pos, startPage + MAX_PAGES + 1) :
    mixed ? namePlan(table, mixed.low, mixed.high) : namePlan(table, prefix);
  const key = initials ? initialKey : latin && !kind ? name => compact(romanize(name)) : compact;
  // Remember the first hidden distance so widening a radius can reveal
  // another page without fetching anything or retaining a fifteenth row.
  const size = spatialWindow ? limit + 1 : limit;
  const best = [];
  let count = 0, partial = false;
  const budget = cursor?.budget ?? MAX_PAGES;
  let ties = cursor?.ties || 0, available = 0;
  for (let n = startPage; n < plan.length; n++) {
    const { page, distance: lower } = plan[n];
    if (kind && best.length >= limit && lower >= best[limit - 1].score) break;
    if (count === budget) {
      partial = true;
      break;
    }
    checkAbort(signal);
    const leaf = table[page];
    const rows = await get(leaf[leaf.length - 1], signal, assetUrl);
    checkAbort(signal);
    count++;
    let start = 0, end = rows.length, exactEnd = -1;
    // Broad prefixes often cover entire rural stop pages. The directory
    // bounds can be abbreviated, so confirm the actual endpoints before
    // skipping the seeks. Only the exact/longer split may remain inside.
    if (!kind && !mixed && end > 16 && leaf[0].startsWith(prefix) && leaf[1].startsWith(prefix)) {
      validate(rows[0], index.sources);
      validate(rows[end - 1], index.sources);
      const first = key(rows[0][0]), last = key(rows[end - 1][0]);
      if (first.startsWith(prefix) && last.startsWith(prefix)) {
        exactEnd = first !== prefix ? 0 : last === prefix ? end :
          lowerBound(rows, prefix + '\0', key, index.sources, 1, end - 1);
      }
    }
    if (!kind && exactEnd < 0) start = lowerBound(rows, mixed ? mixed.low : prefix, key, index.sources);
    for (let i = start; i < end; i++) {
      const row = rows[i];
      validate(row, index.sources, kind);
      let penalty = 0;
      if (mixed) {
        const nameKey = key(row[0]);
        if (nameKey > mixed.high) break;
        if (!matchesSuffix(nameKey, prefix.length, mixed.suffix)) continue;
        if (nameKey.length !== prefix.length + mixed.suffix.length) penalty = 1e6;
      } else if (exactEnd >= 0) penalty = i < exactEnd ? 0 : 1e6;
      else if (!kind) {
        const nameKey = key(row[0]);
        if (!nameKey.startsWith(prefix)) break;
        if (nameKey !== prefix) penalty = 1e6;
        // Short results need no extra searches. After eight matches, seek
        // both ends of the sorted runs instead of romanizing every row.
        // Compact keys contain neither sentinel. Exact keys come first.
        if (i === start + 7 && end - i > 16) {
          end = lowerBound(rows, prefix + '\uffff', key, index.sources, i + 1);
          exactEnd = penalty ? i : lowerBound(rows, prefix + '\0', key, index.sources, i + 1, end);
        }
      }
      // Name pages remain sorted nationwide. End the prefix run before
      // applying the district filter, even if the next district is far away.
      if (facility && penalty) break;
      if (area && !inArea(area, row[4])) continue;
      if (facility && (row[3] !== facility.kind || !compact(row[0]).endsWith(facility.suffix))) continue;
      // Either axis alone can rule a point out. Keep hypot for contenders:
      // bookmarks and stable tie order use the original unrounded score.
      // A shared destination has two category listings but just one name result.
      if (!kind && !facility && row[3] === 'attraction' && row[5]?.alsoMuseum === true) continue;
      const dx = row[1] - pos.x, dz = row[2] - pos.z;
      if (outer !== undefined && (Math.abs(dx) > outer || Math.abs(dz) > outer)) continue;
      // Once full, even a discarded candidate can prove another page
      // exists. Consume all ties at the bookmark before taking this shortcut.
      if (best.length === size && !ties) {
        const worst = best[size - 1].score;
        if (Math.abs(dx) + penalty >= worst || Math.abs(dz) + penalty >= worst) {
          if (cursor) available++;
          continue;
        }
      }
      const score = Math.hypot(dx, dz) + penalty;
      if (outer !== undefined && score > outer) continue;
      if (cursor) {
        if (score < cursor.score) continue;
        if (score === cursor.score && ties > 0) { ties--; continue; }
        available++;
      }
      accept(best, row, score, size);
    }
  }
  const hidden = best.length > limit ? best.pop().score : undefined;
  const result = { rows: best.map(r => r.row), partial, count };
  if (spatialWindow) result.hidden = hidden;
  // The normal early distance cut is valid for this screen, not a reason
  // to lose all the remaining leaves on the next screen.
  if (spatialWindow && startPage + count < plan.length) {
    result.unread = { page: startPage + count, lower: plan[startPage + count].distance };
  }
  if (cursor && available > limit) {
    const score = best[best.length - 1].score;
    let ties = cursor.score === score ? cursor.ties : 0;
    for (const item of best) if (item.score === score) ties++;
    result.next = { page: startPage, budget, score, ties };
  } else if (cursor && partial) {
    result.next = { page: startPage + count };
  }
  return result;
}
