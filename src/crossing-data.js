// Empty tiles are conclusive. A failed file returns null so a near
// chunk can keep its current roads and check back while still in view.
export function crossingFiles(limit, read) {
  const cache = new Map(), pending = new Map();
  return key => {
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
  };
}

// Recheck only the sources that failed. Do not rebuild for another
// outage or for a successful file with no crossings in this chunk.
export async function retryCrossings(chunk, loaded, now) {
  const task = chunk.waitXw;
  if (!task || now < task.next) return;
  task.next = Infinity;
  const rows = await Promise.all(task.readers.map(async read => {
    try { return await read(chunk.tx, chunk.tz); } catch { return null; }
  }));
  if (loaded.get(chunk.key) !== chunk || chunk.waitXw !== task) return;
  if (rows.some(r => r?.length)) {
    chunk.waitXw = null;
    chunk.staleT = true;
  } else {
    task.readers = task.readers.filter((_, i) => !rows[i]);
    if (task.readers.length) task.next = now + 3000;
    else chunk.waitXw = null;
  }
}

export function decodeSeoulCrossings(buffer) {
  const d = new DataView(buffer);
  if (d.byteLength < 10 || d.getUint32(0, false) !== 0x5358574b || d.getUint16(4, true) !== 1 ||
      d.byteLength !== 10 + d.getUint32(6, true) * 14) throw Error('Invalid SXWK crossings');
  const tiles = new Map();
  for (let q = 10; q < d.byteLength; q += 14) {
    const x = d.getInt32(q, true) / 10, z = d.getInt32(q + 4, true) / 10;
    const key = Math.floor(x / 500) + ',' + Math.floor(z / 500);
    const ux = d.getInt16(q + 8, true) / 1e4, uz = d.getInt16(q + 10, true) / 1e4;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(x - ux * 1.8, z - uz * 1.8, ux, uz, d.getUint8(q + 12) / 10, d.getUint8(q + 13));
  }
  return tiles;
}

// XWRK reserves 4096 slots. A 16 km tile uses the first 32 by 32.
// Check offsets and counts together before any slot enters the cache.
export const XW_MAGIC = 0x4b525758;
export const XW_TABLE_BYTES = 4 + 4097 * 4;

export function crossingIndex(buffer) {
  const d = ArrayBuffer.isView(buffer) ? new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength) : new DataView(buffer);
  if (d.byteLength < XW_TABLE_BYTES || d.getUint32(0, true) !== XW_MAGIC ||
      d.getUint32(4, true) !== XW_TABLE_BYTES || d.getUint32(XW_TABLE_BYTES - 4, true) !== d.byteLength)
    throw Error('Invalid XWRK macro');
  let start = XW_TABLE_BYTES;
  for (let i = 8; i < XW_TABLE_BYTES; i += 4) {
    const end = d.getUint32(i, true);
    if (end === start) continue;
    if (end > d.byteLength || end < start + 2) throw Error('Invalid XWRK slot offsets');
    if (start + 2 + d.getUint16(start, true) * 10 !== end) throw Error('Invalid XWRK record count');
    start = end;
  }
  return d;
}

export function crossingSlot(d, tx, tz) {
  const slot = ((tz & 31) << 5) | (tx & 31);
  const start = d.getUint32(4 + slot * 4, true), end = d.getUint32(8 + slot * 4, true);
  const out = [];
  for (let p = start + 2; p < end; p += 10) {
    const x = tx * 500 + 250 + d.getInt16(p, true) / 10, z = tz * 500 + 250 + d.getInt16(p + 2, true) / 10;
    const ux = d.getInt16(p + 4, true) / 1e4, uz = d.getInt16(p + 6, true) / 1e4;
    out.push(x - ux * 1.8, z - uz * 1.8, ux, uz, d.getUint8(p + 8) / 10, d.getUint8(p + 9));
  }
  return out;
}
