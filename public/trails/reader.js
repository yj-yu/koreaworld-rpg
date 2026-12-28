import { readIndex, readSection } from './data.js';

// One visible catalog and at most one detail page per panel. Never hold
// network data after close, even if a previous request resolves late.
export function createReader(fetcher = fetch) {
  let controller, latestKey, latest;
  function cancel() {
    controller?.abort();
    controller = null;
  }
  async function load(url, cap) {
    cancel();
    const job = controller = new AbortController();
    const timer = setTimeout(() => job.abort(), 10000);
    try {
      const response = await fetcher(url, { signal: job.signal, priority: 'low' });
      if (!response.ok || +response.headers?.get('content-length') > cap) throw Error('Invalid trail page');
      const raw = await response.text();
      if (job.signal.aborted || job !== controller) throw Error('Cancelled');
      if (raw.length > cap) throw Error('Trail page too large');
      return JSON.parse(raw);
    } finally {
      if (controller === job) controller = null;
      clearTimeout(timer);
    }
  }
  return {
    async catalog() {
      const url = new URL('../data/trails/index.json', import.meta.url);
      return readIndex(await load(url, 320000));
    },
    async section(route, index) {
      const key = route.pages[route.legs[index][5]];
      cancel();
      if (latestKey !== key) {
        latest = latestKey = undefined;
        const url = new URL('../data/trails/' + key + '.json', import.meta.url);
        // The service worker and both downloadable apps validate this
        // hexadecimal form against the same SHA-256 used for the filename.
        url.search = '?v=' + key.slice(0, 10);
        const page = await load(url, 48000);
        const result = readSection(route, index, page);
        latest = page;
        latestKey = key;
        return result;
      }
      return readSection(route, index, latest);
    },
    cancel,
    dispose() { cancel(); latest = latestKey = undefined; },
  };
}
