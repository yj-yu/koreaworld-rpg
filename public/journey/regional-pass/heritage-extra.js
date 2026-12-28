import { matchesRoute, readPack } from './heritage-pack.js';

function locationFor(category) {
  // Keep both URLs literal so the public module build can add the file keys.
  return category === 'trails'
    ? new URL('../../data/regional-pass/heritage-trails.json', import.meta.url)
    : new URL('../../data/regional-pass/heritage-tourism.json', import.meta.url);
}

function aborted(signal) {
  if (signal?.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
}

// A failed download is distinct from a retired trip ID. Callers should keep
// the saved journey on an error so that a later visit can restore it.
export async function extraRoutes(category, { id, signal } = {}) {
  if (!matchesRoute(category, id)) return [];
  aborted(signal);
  const response = await fetch(locationFor(category), { signal });
  if (!response.ok) throw new Error('Regional heritage HTTP ' + response.status);
  aborted(signal);
  const pack = await response.json();
  aborted(signal);
  return readPack(pack, category, id);
}
