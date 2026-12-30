// Only loaded for an explicitly paired server. No connection, timer or citizen records here.
// One read/write transaction per change serializes two tabs of the same browser profile.
const WORLD = 'seoulworld-rpg';
const DB = WORLD + '.community';
const STORE = 'branches';
const LIMIT = 128;
const areas = new Set('서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주'.split(' '));
const kinds = ['meal', 'meet', 'walk'];
const nonce = s => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s);
const validRev = n => Number.isSafeInteger(n) && n >= 0;
const event = e => nonce(e?.id) && validRev(e.base) && kinds.includes(e.kind) && areas.has(e.area);
const copyEvent = ({ id, base, kind, area }) => ({ id, base, kind, area });

function cleanSnapshot(s, instance) {
  if (s?.v !== 1 || s.world !== WORLD || s.instance !== instance || !validRev(s.rev)
      || !Number.isFinite(s.gameS) || s.gameS < 0 || !s.areas || typeof s.areas !== 'object') return null;
  const scores = {};
  for (const region of areas) for (const k of kinds) {
    const n = s.areas[region]?.[k];
    if (Number.isInteger(n) && n > 0 && n <= 100) (scores[region] ??= {})[k] = n;
  }
  return { v: 1, world: WORLD, instance, rev: s.rev, gameS: s.gameS, areas: scores };
}

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = request.onblocked = () => reject(new Error('storage unavailable'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

const keyFor = ({ server, instance, grant }) => server + ' ' + instance + ' ' + grant;

// The feed may have changed or disconnected. Erase only the revoked grant,
// even if another tab has already paired this profile again.
export async function forget(cfg) {
  const db = await open();
  try {
    return await new Promise(resolve => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.onabort = () => resolve(false);
      tx.oncomplete = () => resolve(true);
      tx.objectStore(STORE).delete(keyFor(cfg));
    });
  } finally { db.close(); }
}

export function outbox({ server, instance, grant, allowed, send, create = false }) {
  const key = keyFor({ server, instance, grant });
  let dbP, attached = false, foreign = false, closed = false, inflight = false, epoch = 0, next = 0, full = -1;
  let status = { snapshot: null, pending: 0, privateCount: 0, problem: '' };
  const usable = () => !closed && allowed();
  const edit = async (fn, write = true, valid = usable, init = false) => {
    if (!valid()) return false;
    try {
      const db = await (dbP ??= open());
      if (!valid()) return false;
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, write ? 'readwrite' : 'readonly');
        const store = tx.objectStore(STORE);
        const get = store.get(key);
        let value, record;
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => {
          status = { snapshot: record.snapshot, pending: record.queue.length, privateCount: record.privateCount, problem: '' };
          resolve(value);
        };
        get.onsuccess = () => {
          // A tab still holding a revoked grant must never recreate its queue.
          // Only the explicit opt-in transaction can initialize a record.
          if (!get.result && !init) return tx.abort();
          record = get.result ?? { v: 1, snapshot: null, queue: [], privateCount: 0 };
          if (!valid() || record.v !== 1 || !Array.isArray(record.queue) || record.queue.length > LIMIT
              || !record.queue.every(event) || !validRev(record.privateCount)) return tx.abort();
          if (record.snapshot) {
            record.snapshot = cleanSnapshot(record.snapshot, instance);
            if (!record.snapshot) return tx.abort();
          }
          value = fn(record);
          if (write && value !== false) store.put(record, key);
        };
      });
    } catch {
      dbP?.then(db => db.close(), () => {});
      dbP = null;
      attached = false;
      status.problem = 'storage';
      return false;
    }
  };
  const ready = edit(() => true, create, usable, create);
  function detach(untrusted = false) {
    attached = false;
    if (untrusted) foreign = true;
    epoch++;
  }
  async function sync(state) {
    const turn = epoch, s = cleanSnapshot(state, instance);
    if (!s) {
      detach(true);
      return false;
    }
    const committed = await edit(r => {
      if (turn !== epoch || s.rev < (r.snapshot?.rev ?? 0)) return false;
      r.snapshot = s;
      return true;
    });
    if (turn !== epoch) return false;
    if (!committed) { attached = false; foreign = true; return false; }
    foreign = false;
    if (!attached) next = 0;
    attached = true;
    return true;
  }
  async function observe(kind, area) {
    if (foreign || !usable() || !kinds.includes(kind) || !areas.has(area) || !globalThis.crypto?.randomUUID) return false;
    const id = crypto.randomUUID().replaceAll('-', '');
    return edit(r => {
      // An observation made before a server switch may finish writing to
      // the original grant. Withdrawal still invalidates the transaction.
      if (!r.snapshot) return false;
      if (r.queue.length === LIMIT) { r.privateCount++; return 'local'; }
      r.queue.push({ id, base: r.snapshot.rev, kind, area });
      return true;
    }, true, allowed);
  }
  async function flush(now) {
    if (!attached || inflight || !status.pending || now < next || status.snapshot?.rev === full || !usable()) return;
    const turn = epoch;
    inflight = true;
    next = now + 10000;
    try {
      const batch = await edit(r => r.queue.slice(0, 8).map(copyEvent), false);
      if (!batch?.length || turn !== epoch || !usable()) return;
      const reply = await send({ v: 1, instance, events: batch });
      if (turn !== epoch || !usable() || reply?.ok !== true || reply.instance !== instance
          || !validRev(reply.rev) || !Array.isArray(reply.ack) || reply.ack.length > batch.length) return;
      // An omitted ID in a committed response means this slot is full.
      // A lost reply has no revision and still uses the ordinary retry.
      if (reply.rev === status.snapshot?.rev && reply.refused &&
          batch.some(e => !reply.ack.includes(e.id) && !Object.hasOwn(reply.refused, e.id))) full = reply.rev;
      await edit(r => {
        if (turn !== epoch) return false;
        const before = r.queue.length;
        r.queue = r.queue.filter(e => {
          if (!batch.some(b => b.id === e.id && b.base === e.base && b.kind === e.kind && b.area === e.area)) return true;
          if (reply.ack.includes(e.id)) return false;
          if (!['conflict', 'expired'].includes(reply.refused?.[e.id])) return true;
          r.privateCount++;
          return false;
        });
        return r.queue.length !== before;
      });
    } catch { /* A lost acknowledgement retries the original IDs. */ }
    finally { inflight = false; }
  }
  return {
    ready, observe, sync, flush, detach,
    status: () => ({ ...status, attached: attached && usable(), foreign }),
    close() {
      closed = true;
      detach();
      dbP?.then(db => db.close(), () => {});
    },
  };
}
