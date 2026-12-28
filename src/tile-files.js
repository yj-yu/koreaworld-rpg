// Cancelling one view releases its caller, not a shared download
// or a chunk that may also be loading signs for the next view.
export async function waitForMap(sig, read) {
  if (!sig) return read();
  sig.throwIfAborted();
  let abort;
  const cancelled = new Promise((_, reject) => {
    abort = () => reject(sig.reason);
    sig.addEventListener('abort', abort, { once: true });
  });
  try { return await Promise.race([read(), cancelled]); }
  finally { sig.removeEventListener('abort', abort); }
}

// Empty tiles are conclusive. A failed file returns null so a near
// chunk can keep its current roads and check back while still in view.
export function tileFiles(limit, read) {
  const cache = new Map(), pending = new Map();
  function get(key) {
    const active = pending.get(key);
    if (active) return active;
    const entry = cache.get(key);
    if (entry) {
      cache.delete(key);
      if (entry.rows || performance.now() < entry.next) {
        cache.set(key, entry);
        return Promise.resolve(entry.rows);
      }
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const request = Promise.resolve().then(() => read(key, controller.signal)).then(
      rows => ({ rows }),
      () => {
        const delay = Math.min(60000, (entry?.delay || 1500) * 2);
        return { rows: null, next: performance.now() + delay, delay };
      }
    ).then(result => {
      clearTimeout(timer);
      pending.delete(key);
      cache.set(key, result);
      if (cache.size > limit) cache.delete(cache.keys().next().value);
      return result.rows;
    });
    pending.set(key, request);
    return request;
  }
  get.peek = key => cache.get(key)?.rows;
  get.waiting = key => pending.has(key) || performance.now() < cache.get(key)?.next;
  // Forget decoded source data only. Do not cancel shared requests or
  // reset a missing tile's retry clock when a view leaves the area.
  get.prune = outside => {
    for (const [key, entry] of cache) if (entry.rows && outside(key, entry.rows)) cache.delete(key);
  };
  return get;
}

// Recheck only the sources that failed. Do not rebuild for another
// outage or an empty crossing cell. A restored map pack (true) can
// also replace coarse fallback roads or buildings.
export async function retrySources(chunk, loaded, now) {
  const task = chunk.waitSources;
  if (!task || now < task.next) return;
  task.next = Infinity;
  const rows = await Promise.all(task.readers.map(async read => {
    try { return await read(chunk.tx, chunk.tz); } catch { return null; }
  }));
  if (loaded.get(chunk.key) !== chunk || chunk.waitSources !== task) return;
  if (rows.some(r => r === true || r?.length)) {
    chunk.waitSources = null;
    chunk.staleT = true;
  } else {
    task.readers = task.readers.filter((_, i) => !rows[i]);
    if (task.readers.length) task.next = now + 3000;
    else chunk.waitSources = null;
  }
}
