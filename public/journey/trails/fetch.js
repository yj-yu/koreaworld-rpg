import { decode } from './line.js';

// Older WebViews can cancel fetch but lack throwIfAborted and reason.
export function checkAbort(signal) {
  if (!signal?.aborted) return;
  if ('reason' in signal) throw signal.reason;
  throw new DOMException('Aborted', 'AbortError');
}

async function read(file, signal) {
  const response = await fetch(new URL('../../data/trails/' + file + '.json', import.meta.url), { signal });
  checkAbort(signal);
  if (!response.ok) throw new Error('Missing survey');
  const data = await response.json();
  checkAbort(signal);
  if (data.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Incompatible survey');
  }
  return data;
}

// Keep a single deadline through body delivery. A stalled pack must not
// consume the whole approach to a stage boundary. Some WebViews ignore
// abort during a read, so also release the caller and check late answers
// inside read() before parsing or reporting a mismatched version.
async function load(file, owner) {
  checkAbort(owner);
  const request = new AbortController();
  let cancel, timer;
  const interrupted = new Promise((_, reject) => {
    function stop(reason) {
      reject(reason);
      request.abort();
    }
    cancel = () => stop(owner.reason ?? new DOMException('Aborted', 'AbortError'));
    owner?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => stop(new DOMException('Trail survey timed out', 'TimeoutError')), 5000);
  });
  try {
    return await Promise.race([read(file, request.signal), interrupted]);
  } finally {
    clearTimeout(timer);
    owner?.removeEventListener('abort', cancel);
  }
}
export async function catalog(signal) {
  const { rows } = await load('catalog', signal);
  if (!Array.isArray(rows) || rows.length > 1000) throw new Error('Invalid catalog');
  const keys = new Set();
  for (const r of rows) {
    if (!/^\d{1,12}-\d{1,4}-\d{1,4}$/.test(r.key) || keys.has(r.key) ||
        !r.key.endsWith('-' + r.run + '-' + r.part) || !/^[a-f0-9]{12}$/.test(r.revision) ||
        ![r.part, r.parts, r.run, r.gain, r.views, r.high].every(Number.isSafeInteger) ||
        r.part < 1 || r.parts < r.part || r.run < 1 || r.views < 0 || r.high < 0 || r.gain < 0 ||
        !Number.isSafeInteger(r.pack) || r.pack < 0 || typeof r.name !== 'string' ||
        !Number.isFinite(r.lat + r.lon + r.length) || r.length < 400 || r.length > 14000) {
      throw new Error('Invalid stage');
    }
    keys.add(r.key);
  }
  return rows;
}
export async function survey(row, signal) {
  return surveyReader(signal)(row);
}

// A planning visit can inspect adjacent stages in the same pack. Keep only
// one response for the duration of that visit, never a global route cache.
export function surveyReader(signal) {
  let pack, id;
  return async row => {
    checkAbort(signal);
    if (!pack || id !== row.pack) {
      pack = await load('pack-' + row.pack, signal);
      id = row.pack;
    }
    checkAbort(signal);
    const raw = pack.paths?.[row.key];
    if (row.revision !== raw?.revision) {
      globalThis.dispatchEvent?.(new Event('koop:skew'));
      throw new Error('Stale stage');
    }
    return decode(row, raw);
  };
}
