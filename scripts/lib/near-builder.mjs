// One in-process Near worker per offline baker or audit thread.
// A station canopy can finish after the next ordinary street. Match replies
// by request id, including repeated builds of the same chunk.
import { ROOF_PALETTE } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

export async function nearBuilder(grid, overview, options = {}) {
  const url = new URL('../../src/chunk-worker.js', import.meta.url);
  const replies = new Map();
  let ready = false, next = 0;
  const worker = globalThis.self = {
    location: { href: url.href },
    postMessage(message) {
      if (message.type === 'ready') ready = true;
      else replies.set(message.id, message);
    },
  };
  await import(url.href);
  await worker.onmessage({ data: { type: 'init', grid, overview, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, ...options } });
  if (!ready) throw Error('Near worker did not initialise');
  return async (key, buffer, demBuf, { lod = 'near', extraDemBufs, nbBufs, low } = {}) => {
    const id = ++next;
    await worker.onmessage({ data: { type: 'build', id, key, lod, buffer, demBuf, extraDemBufs, nbBufs, low } });
    const result = replies.get(id);
    replies.delete(id);
    if (result?.type !== 'built' || result.key !== key)
      throw Error('Near worker ' + key + ' ' + (result?.message ?? 'missing or mismatched reply'));
    return result;
  };
}
