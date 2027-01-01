// Pending requests, failed attempts and decoded tiles share the same nine slots.
const SIZE = 16000;
async function read(url, signal) {
  const response = await fetch(url, {signal});
  if (!response.ok) throw Error('farm tile unavailable');
  return new DataView(await response.arrayBuffer());
}

export function farmStream(assetUrl, decode, api) {
  const slots = new Map();
  let index, loading, retryAt = 0, closed = false;

  async function loadIndex() {
    loading = new AbortController();
    try {
      const v = await read(assetUrl('data/farm/index.bin'), loading.signal);
      if (closed) return;
      const keys = new Set();
      for (let i = 0, n = v.getUint16(0, true); i < n; i++)
        keys.add(v.getInt16(2 + i * 4, true) + ',' + v.getInt16(4 + i * 4, true));
      index = keys;
    } catch {
      retryAt = performance.now() + 5000;
    } finally {
      loading = null;
    }
  }

  async function load(slot, key) {
    const {a, b} = slot;
    slot.pending = new AbortController();
    try {
      const v = await read(assetUrl(`data/farm/f_${a}_${b}.bin`), slot.pending.signal);
      if (slots.get(key) !== slot) return;
      if (v.getUint32(0, true) !== 0x544d5246) throw Error('invalid farm tile');
      slot.data = decode(v, a, b);
      api.tiles++;
    } catch {
      slot.retryAt = performance.now() + 5000;
    } finally {
      slot.pending = null;
    }
  }

  function select(x, z) {
    const left = Math.floor((x - 1000) / SIZE), right = Math.floor((x + 1000) / SIZE);
    const top = Math.floor((z - 1000) / SIZE), bottom = Math.floor((z + 1000) / SIZE);
    for (let a = left; a <= right; a++) for (let b = top; b <= bottom; b++) {
      const key = a + ',' + b;
      if (!index.has(key)) continue;
      let slot = slots.get(key);
      if (!slot) {
        slot = {a, b, retryAt: 0};
        slots.set(key, slot);
      }
      if (!slot.data && !slot.pending && performance.now() >= slot.retryAt) load(slot, key);
    }
    // Retain nearby tiles for short returns. Never evict an active tile.
    while (slots.size > 9) {
      let far = -1, drop;
      for (const [key, slot] of slots) {
        const {a, b} = slot;
        if (a >= left && a <= right && b >= top && b <= bottom) continue;
        const d = ((a + .5) * SIZE - x) ** 2 + ((b + .5) * SIZE - z) ** 2;
        if (d > far) { far = d; drop = key; }
      }
      const old = slots.get(drop);
      slots.delete(drop);
      old.pending?.abort();
      if (old.data) api.tiles--;
    }
    return slots.values();
  }

  loadIndex();
  return {
    select,
    ready() {
      if (index) return true;
      if (!closed && !loading && performance.now() >= retryAt) loadIndex();
      return false;
    },
    dispose() {
      closed = true;
      loading?.abort();
      for (const slot of slots.values()) slot.pending?.abort();
      slots.clear();
      index = null;
      api.tiles = 0;
    },
  };
}
