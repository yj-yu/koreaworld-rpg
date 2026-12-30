// One population reader per worker or main-thread fallback. A 28 x 28
// chunk window intersects at most four indexed 32 x 32 capacity tiles.
import { buildKR, packedKCap, tilesFor } from './region-pop.js';

const RETRY = 20000;
async function json(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw Error('Missing regional population input');
  return response.json();
}

export function capacityWindow(limit) {
  const cache = new Map(), pending = new Map(), failed = new Map();
  let active = null, metadata = null, inputs = null, KR = null, retryAt = 0;

  // A failed optional index still permits the existing kernel estimate.
  // Keep the three successful national inputs until the index recovers.
  async function load() {
    try {
      const index = json('../data/npc/korea-capacity.json').catch(() => null);
      inputs ||= Promise.all([json('../data/gov/korea-gov.json'),
        json('../data/economy/national.json'), json('../data/korea-demography.json')]);
      const [[g, n, d], data] = await Promise.all([inputs, index]);
      const valid = Array.isArray(data?.tiles) && data.tiles.length && data.tiles.length % 2 === 0 &&
        data.tiles.every(Number.isSafeInteger);
      KR = buildKR(g, n, d, valid ? data : null);
      if (valid) inputs = null;
      retryAt = valid ? 0 : performance.now() + RETRY;
    } catch {
      inputs = null;
      retryAt = performance.now() + RETRY;
    } finally {
      metadata = null;
    }
  }

  function trim(map) {
    if (map.size > limit) map.delete(map.keys().next().value);
  }

  async function download(key, controller) {
    const { signal } = controller;
    try {
      const response = await fetch(new URL(`../korea/cp_${key}.bin`, import.meta.url), { signal });
      if (!response.ok || signal.aborted) throw Error('Capacity tile unavailable');
      const stream = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
      const buffer = await new Response(stream).arrayBuffer();
      if (signal.aborted) return;
      const tile = packedKCap(buffer);
      // Published files have a header and one 16-byte record per occupied slot.
      if (!tile.size || tile.size > 1024 || buffer.byteLength !== 8 + 16 * tile.size) {
        throw Error('Invalid capacity tile');
      }
      cache.set(key, tile);
      trim(cache);
    } catch {
      if (!signal.aborted) {
        failed.set(key, performance.now() + RETRY);
        trim(failed);
      }
    } finally {
      if (pending.get(key) === controller) pending.delete(key);
    }
  }

  function ensure(key) {
    if (cache.has(key)) {
      const tile = cache.get(key);
      cache.delete(key);
      cache.set(key, tile);
      return;
    }
    if (pending.has(key)) return pending.get(key).promise;
    if (failed.has(key)) {
      if (performance.now() < failed.get(key)) return;
      failed.delete(key);
    }
    const controller = new AbortController();
    pending.set(key, controller);
    controller.promise = download(key, controller);
    return controller.promise;
  }

  function retire(keys) {
    for (const [key, controller] of pending) if (!keys.includes(key)) {
      pending.delete(key);
      controller.abort();
    }
  }

  return {
    cancel() { active = null; retire([]); },
    async prepare(request) {
      active = request;
      if (!KR?.tiles && performance.now() >= retryAt) await (metadata ||= load());
      if (active !== request) return null;
      if (!KR) throw Error('Missing population data');
      const keys = tilesFor(KR, request.cx, request.cz, request.RW);
      retire(keys);
      await Promise.all(keys.map(ensure));
      if (active !== request) return null;
      // The per-cell loop is a pure lookup. A missing index key is water
      // or unoccupied ground and must never trigger another download.
      return { KR, tile: key => cache.get(key), retry: !KR.tiles || keys.some(key => !cache.has(key)) };
    },
  };
}
