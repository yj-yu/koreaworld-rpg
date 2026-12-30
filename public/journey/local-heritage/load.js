import { districtRows } from './catalog.js';

async function get(file, signal) {
  const index = new URL('../../data/local-heritage/index.json', import.meta.url);
  const response = await fetch(file === 'index' ? index : new URL(file + '.json', index), { signal });
  if (!response.ok) throw new Error('Local heritage unavailable');
  return response.json();
}

export async function loadIndex(signal) {
  const data = await get('index', signal);
  if (data?.v !== 1 || !Array.isArray(data.index) || !data.index.length ||
    !data.index.every(entry => Array.isArray(entry) && entry.length === 3 &&
      typeof entry[0] === 'string' && /^[a-f0-9]{16}$/.test(entry[1]) &&
      Number.isInteger(entry[2]))) throw new Error('Invalid district index');
  return data.index;
}

export function districtLoader(signal, read = get) {
  let request;
  signal.addEventListener('abort', () => request?.abort(), { once: true });
  return async (entry, show, fail) => {
    if (signal.aborted) return;
    request?.abort();
    const current = request = new AbortController();
    let rows;
    try {
      rows = districtRows(await read(entry[1], current.signal), entry);
    } catch (error) {
      if (!current.signal.aborted) fail(error);
      return;
    }
    if (!current.signal.aborted) show(rows);
  };
}
