// Only the public district name is part of the request. No route progress or location.
export function siteFile(host) {
  if (!/^[가-힣]+ [가-힣]+$/.test(host)) throw Error('Invalid district');
  return host.split(' ').map(s => Array.from(s, c => c.charCodeAt(0).toString(16)).join('')).join('-') + '.json';
}

const validHit = ([kind, name, distance, direction]) =>
  Number.isInteger(kind) && kind >= 0 && kind < 4 &&
  typeof name === 'string' && name.length > 0 && name.length <= 72 &&
  Number.isInteger(distance) && distance >= 0 && distance <= 2000 &&
  Number.isInteger(direction) && direction >= -1 && direction < 8;

export async function readSites(route, toXZ, signal, read = fetch) {
  const match = /^district:(walk:)?([가-힣]+ [가-힣]+)$/.exec(route.id);
  if (!match || signal.aborted) throw Error('Invalid tour');
  const host = match[2];
  const url = new URL('./district-sites/' + siteFile(host), import.meta.url);
  const response = await read(url, { signal, cache: 'no-cache' });
  if (!response.ok || response.status === 206 || signal.aborted) throw Error('Failed tour request');
  const data = await response.json();
  const list = match[1] ? data.walks : data.circuits;
  if (signal.aborted || data.v !== 1 || data.host !== host || !Array.isArray(list) ||
      list.length !== route.stops.length || list.length < 2 || list.length > 5) throw Error('Stale tour');
  for (const [i, row] of list.entries()) {
    if (!Array.isArray(row) || row.length !== 4) throw Error('Invalid stop');
    const [name, lat, lon, hits] = row;
    const p = route.stops[i];
    if (name !== p.name || !(lat > 33 && lat < 39 && lon > 124 && lon < 132) || !Number.isFinite(lat) || !Number.isFinite(lon)) throw Error('Changed stop');
    const [x,z] = toXZ(lat, lon);
    if (!(Math.hypot(p.x-x,p.z-z) < 1)) throw Error('Moved stop');
    if (hits === null) continue;
    if (!Array.isArray(hits) || hits.length > 12 || !hits.every(h => Array.isArray(h) && h.length === 4 && validHit(h))) {
      throw Error('Invalid facilities');
    }
  }
  return list;
}

// Keep the dialog alive for Retry. Limit both headers and body parsing,
// including readers that ignore abort, to the same budget as district walks.
export async function requestSites(route, toXZ, signal, read = fetch) {
  const closed = () => signal.reason ?? new DOMException('Closed', 'AbortError');
  if (signal.aborted) throw closed();
  const request = new AbortController();
  let timer, cancel;
  const deadline = new Promise((_, reject) => {
    cancel = () => {
      reject(closed());
      request.abort();
    };
    signal.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => {
      reject(Error('District facilities timeout'));
      request.abort();
    }, 15000);
  });
  try {
    return await Promise.race([deadline, readSites(route, toXZ, request.signal, read)]);
  } finally {
    clearTimeout(timer);
    request.abort();
    signal.removeEventListener('abort', cancel);
  }
}
