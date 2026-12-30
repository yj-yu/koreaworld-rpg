// Shared with the offline compiler. Keep digits, discard spaces and
// punctuation so a name can be entered with or without separators.
export const compact = name => name.normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
export const MAX_ROWS = 640;
export const PAGE_BYTES = 32768;
export const MAX_PAGES = 3;

export function boxDistance(box, position) {
  return boundedDistance(box, position, Infinity);
}

// Both the itinerary radius and the last retained page give an upper
// bound. Reject distant tiles on one axis, keeping boundary hits exact.
export function boundedDistance(box, { x, z }, bound) {
  const dx = Math.max(box[0] - x, 0, x - box[2]);
  if (dx > bound) return Infinity;
  const dz = Math.max(box[1] - z, 0, z - box[3]);
  if (dz > bound) return Infinity;
  if (dx === 0) return dz;
  if (dz === 0) return dx;
  return Math.hypot(dx, dz);
}

// Keep one extra bound for the partial-results notice. Walking a large
// national stop table now retains only four candidates during a lookup.
export function spatialPlan(boxes, position, keep = boxes.length) {
  if (keep >= boxes.length) return boxes.map((box, page) => ({ page, distance: boxDistance(box, position) }))
    .sort((a, b) => a.distance - b.distance);
  if (keep < 1) return [];
  const best = [];
  for (let page = 0; page < boxes.length; page++) {
    const full = best.length === keep;
    const bound = full ? best[keep - 1].distance : Infinity;
    const distance = boundedDistance(boxes[page], position, bound);
    if (full && distance >= bound) continue;
    let i = Math.min(best.length, keep - 1);
    const item = best.length === keep ? best[i] : {};
    while (i > 0 && distance < best[i - 1].distance) {
      best[i] = best[i - 1];
      i--;
    }
    item.page = page;
    item.distance = distance;
    best[i] = item;
  }
  return best;
}

// A nearby town can make its shared leaf look close even when all points
// belonging to the selected district are far away. Tighten only this lookup;
// the same catalog still serves adjacent towns and nationwide searches.
export function districtLeaves(table, pages, bounds) {
  if (bounds === undefined) return pages.map(page => table[page]);
  if (!Array.isArray(bounds) || bounds.length !== pages.length) throw Error('Invalid district bounds');
  return pages.map((page, i) => {
    const leaf = table[page], box = bounds[i];
    if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite) ||
        box[0] > box[2] || box[1] > box[3] ||
        box[0] < leaf[0] || box[1] < leaf[1] || box[2] > leaf[2] || box[3] > leaf[3]) {
      throw Error('Invalid district bounds');
    }
    return [...box, leaf[leaf.length - 1]];
  });
}

// Repeated names can straddle a leaf boundary. Seek by the last key
// instead of the first one, so both copies remain reachable.
export function namePlan(ranges, prefix, limit = prefix + '\uffff') {
  if (!prefix) return [];
  const pages = [];
  let low = 0, high = ranges.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (ranges[mid][1] < prefix) low = mid + 1;
    else high = mid;
  }
  for (let page = low; page < ranges.length && ranges[page][0] <= limit; page++) {
    pages.push({ page });
  }
  return pages;
}

// Modern leading jamo and compatibility consonants share 19 positions.
const order = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const code = i => String.fromCharCode(97 + i);

export function initialKey(name) {
  let key = '';
  for (let i = 0; i < name.length; i++) {
    const n = name.charCodeAt(i) - 0xac00;
    if (n >= 0 && n < 11172) key += code(Math.floor(n / 588));
  }
  return key;
}

// A final group of consonants after a locality has the same meaning as
// "county / initials". Leave spaced initials and explicit slashes alone.
// Resolve the locality through areaPrefix, including its unknown-area guard.
export function initialQuery(text) {
  if (!text || text.length > 100 || text.includes('/') || !/[ㄱ-ㅎᄀ-ᄒ]/.test(text)) return text;
  const normalized = text.normalize('NFC');
  const suffix = /\s[ㄱ-ㅎᄀ-ᄒ][ㄱ-ㅎᄀ-ᄒ\s]*$/.exec(normalized);
  if (!suffix) return text;
  const area = normalized.slice(0, suffix.index);
  if (!/[가-힣a-z]/i.test(area)) return text;
  return area + '/' + normalized.slice(suffix.index + 1);
}

// Reserve pure consonant prefixes, optionally after a district.
export function initialPrefix(text) {
  if (!text || text.length > 100 || !/[ㄱ-ㅎᄀ-ᄒ]/.test(text)) return '';
  const slash = text.indexOf('/');
  if (slash >= 0 && !text.slice(0, slash).trim()) return '';
  let key = '';
  for (const c of text.slice(slash + 1)) {
    if (/\s/.test(c)) continue;
    const i = c >= 'ᄀ' && c <= 'ᄒ' ? c.charCodeAt(0) - 0x1100 : order.indexOf(c);
    if (i < 0) return '';
    key += code(i);
  }
  return key;
}

// In 봉평ㅊㄷ the first consonant selects a contiguous run of syllables.
// Later consonants are not contiguous in name order, so check those in
// the selected leaves only. A spaced suffix belongs to initialQuery.
// Undefined selects ordinary search. Null rejects malformed mixtures
// before compact() can turn them into an unrelated, much broader name.
const jamo = /[ㄱ-ㅣ\u1100-\u11ff]/;
export function mixedRange(text, prefix) {
  if (!text || !jamo.test(text)) return;
  const normalized = text.normalize('NFC').trimEnd();
  if (!jamo.test(normalized)) return;
  const match = /[가-힣0-9]([ㄱ-ㅎᄀ-ᄒ]+)$/.exec(normalized);
  if (!match || normalized.length > 100 || jamo.test(normalized.slice(0, match.index))) return null;
  const suffix = initialPrefix(match[1]);
  if (!suffix) return null;
  const start = 0xac00 + (suffix.charCodeAt(0) - 97) * 588;
  return {
    low: prefix + String.fromCharCode(start),
    high: prefix + String.fromCharCode(start + 587) + '\uffff',
    suffix
  };
}

export function matchesSuffix(key, offset, suffix) {
  if (key.length < offset + suffix.length) return false;
  for (let i = 1; i < suffix.length; i++) {
    const n = key.charCodeAt(offset + i) - 0xac00;
    if (Math.floor(n / 588) !== suffix.charCodeAt(i) - 97) return false;
  }
  return true;
}
