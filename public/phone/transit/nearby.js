// The phone opens up to eight nearby signs. A sorted list of five-byte
// records lets it find their service areas without loading route packs.
// The compiler rejects colliding keys. Recheck the exact platform after
// opening the selected area, since tiles and packs can update separately.
export const FORMAT = 0x3442534b; // KSB4, 32 pages
export const HEADER = 12, STRIDE = 5;

export function lookupKey(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function signIdentity({ x, z, name }) {
  if (!Number.isSafeInteger(x * 10) || !Number.isSafeInteger(z * 10) || typeof name !== 'string') return '';
  const value = name.normalize('NFC').replace(/\s+/gu, '');
  return value && [x * 10, z * 10, value].join(',');
}

export function boardingIndex(pack, sign, planner, minute) {
  const identity = signIdentity(sign);
  if (!identity || sign.boardArea !== pack.id) return -1;
  let found = -1;
  // Confirm uniqueness across the entire service area without allocating
  // a pair for every platform while the phone opens a departure board.
  for (let index = 0; index < pack.stops.length; index++) {
    const s = pack.stops[index];
    if (!s.shelter || s.shelter[0] !== sign.x || s.shelter[1] !== sign.z) continue;
    // Prepared packs fall back to the surveyed position for stale shelters.
    // Raw packs used by the compiler have no projected coordinates.
    if ((s.x ?? sign.x) !== sign.x || (s.z ?? sign.z) !== sign.z) return -1;
    if (found !== -1 || signIdentity({ x: sign.x, z: sign.z, name: s.name }) !== identity) return -1;
    found = index;
  }
  if (found < 0) return -1;
  // Calendar expansion may have no origins today but an overnight trip
  // still visits this platform. Consult only this platform's indexed calls.
  // Keep an ended daytime line accessible for last-bus alternatives.
  if (planner) {
    const calls = planner.board(found, minute);
    return calls.some(e => !e.ended || pack.routes[e.route].departures?.length !== 0) ? found : -1;
  }
  // Build-time checks use raw packs without a service day.
  return pack.routes.some(r => r.departures?.length !== 0 && r.stops.some((i, j) =>
    i === found && j + 1 < r.stops.length)) ? found : -1;
}

function findArea(view, key, count, areas) {
  let lo = 0, hi = count;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const start = HEADER + mid * STRIDE;
    const value = view.getUint32(start, true);
    if (key === value) return areas[view.getUint8(start + 4)];
    if (value < key) lo = mid + 1;
    else hi = mid;
  }
}

export function attachBoards(local, regions, bytes) {
  const view = new DataView(bytes);
  const areas = regions.map(r => r.id).sort();
  if (bytes.byteLength < HEADER || view.getUint32(0, true) !== FORMAT) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    return local;
  }
  const count = view.getUint32(4, true);
  if (bytes.byteLength !== HEADER + count * STRIDE ||
      view.getUint32(8, true) !== lookupKey(areas.join(','))) return local;
  return local.map(row => {
    const [stop, distance] = row;
    const identity = signIdentity(stop);
    const boardArea = identity && findArea(view, lookupKey(identity), count, areas);
    return boardArea ? [{ ...stop, boardArea }, distance] : row;
  });
}

// One page covers the nearest sign and others in walking range.
// Adjacent cells share their boundary signs.
export const LOCAL_RADIUS = 1000;
export const PAGE_COUNT = 32;
// Spread the busiest rows over 32 pages. Consecutive shifts differ by
// at least two, including 13 to 9 across bands. Four adjacent cells
// always use distinct pages, even for negative coordinates.
const rowShift = [0, 2, 4, 13];
export function pageFor({ x, z }) {
  const column = Math.floor(x / 32000), row = Math.floor(z / 32000);
  return (column + 9 * Math.floor(row / 4) + rowShift[row & 3]) & (PAGE_COUNT - 1);
}

export function pagePath(page) {
  return './boards/' + page.toString(16) + '.bin';
}

// Optional index. Offline, cancelled and old clients keep sign navigation.
// Drop the buffer before returning and rely on the browser's versioned cache.
export async function nearbyDepartures(local, regions, signal) {
  if (!local.length || !regions.length || signal?.aborted) return local;
  try {
    const response = await fetch(new URL(pagePath(pageFor(local[0][0])), import.meta.url), { signal });
    if (!response.ok || signal?.aborted) return local;
    const bytes = await response.arrayBuffer();
    return signal?.aborted ? local : attachBoards(local, regions, bytes);
  } catch {
    return local;
  }
}
