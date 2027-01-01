import { checkAbort } from '../fetch.js';
import { pages } from './pages.js';
import { readAreas, readSites } from './catalog.js';

export async function readBounded(url, signal) {
  const limit = 30000;
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw Error('Storage page unavailable');
  }
  const reader = response.body.getReader();
  const bytes = new Uint8Array(limit);
  let length = 0;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    if (part.value.length > limit - length) {
      await reader.cancel();
      throw Error('Storage page too large');
    }
    bytes.set(part.value, length);
    length += part.value.length;
  }
  checkAbort(signal);
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
  if (data?.v !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw Error('Unknown bicycle inventory');
  }
  return data;
}

export async function districts(signal) {
  const url = new URL('../../../data/cycle-storage/index.json', import.meta.url);
  return readAreas(await readBounded(url, signal), pages.length);
}

export async function sites(area, signal) {
  return readSites(await readBounded(pages[area.page], signal), area);
}
