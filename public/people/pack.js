// Reads the packs written by scripts/people/pack.py and ship.mjs: a JSON header, then byte planes, deflated.
import { get } from './fetch.js';

const KIND = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array }, WHOLE = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };

// Empties a buffer nobody needs any more. Otherwise megabytes of finished steps wait in a worker until its next big clean up.
export const free = b => { if (b.byteLength) b.transfer?.(0); };

export async function openPack(buf) {
  const u = new Uint8Array(buf);
  if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'KPL1') throw new Error('not a people pack');
  const n = new DataView(buf).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n)));
  const raw = new Uint8Array(await new Response(new Blob([u.subarray(8 + n)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let at = 0;
  const arrays = {};
  for (const { name, type, shape, step, delta, fold } of head.arrays) {
    const T = KIND[type], size = T.BYTES_PER_ELEMENT, rows = shape[0], cols = shape.slice(1).reduce((a, b) => a * b, 1), len = rows * cols;
    const out = new T(len), bytes = new Uint8Array(out.buffer);
    // stored column by column, low bytes first
    for (let b = 0; b < size; b++) { let k = at + b * len; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) bytes[(r * cols + c) * size + b] = raw[k++]; }
    at += len * size;
    if (fold) { const w = new WHOLE[size](out.buffer); for (let i = 0; i < len; i++) w[i] = (w[i] >>> 1) ^ -(w[i] & 1); }          // small steps up and down lie next to each other
    if (delta) for (let d = cols * delta, i = d; i < len; i++) out[i] += out[i - d];
    if (step) { const f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = out[i] * step; arrays[name] = f; free(out.buffer); } else arrays[name] = out;
  }
  free(raw.buffer);
  delete head.arrays;
  return { ...head, a: arrays };
}

// What the published set holds (list.json of ship.mjs). A folder straight from library.py has no list: then only full files are used.
export function createShelf(base, fetcher = get) {
  const shelf = {
    small: () => false, path: (name, type) => `${name}.${type}`,
    ready: fetcher(`${base}list.json`, 'json').catch(() => null).then(l => {
      if (l?.small) { const has = { kpl: new Set(l.small.kpl), webp: new Set(l.small.webp) }; shelf.small = (name, type = 'webp') => has[type].has(name); shelf.path = (name, type, small = false) => { const file = `${small && has[type].has(name) ? 'small/' : ''}${name}.${type}`; return `${file}?${l.k?.[file] || 'v=' + l.v}`; }; } // k: a key for each file, from the build
      return shelf;
    }),
  };
  return shelf;
}

// Loads packs once, whoever asks, and forgets the ones unused for longest. room: bytes that may stay unpacked.
// idle: ms after which a pack nobody asked for is forgotten, bodies too; the browser still has the file.
// open: where unpacking happens, for example a worker. store(name) is the full pack, store.small(name) the light one where there is one.
export function createStore(base, fetcher = get, { shelf = null, room = 64e6, idle = 0, open = openPack } = {}) {
  const kept = new Map(), sizeOf = p => Object.values(p.a).reduce((s, x) => s + x.byteLength, 0); let held = 0, timer = 0;
  const sweep = () => { timer = 0; const t = Date.now(); for (const [k, x] of kept) if (x.size && t - x.last >= idle) { held -= x.size; kept.delete(k); } if (kept.size) later(); }, later = () => { if (idle && !timer) timer = setTimeout(sweep, idle / 2); };
  const load = (name, small) => {
    const key = (small ? 'small/' : '') + name; let e = kept.get(key); if (e) { e.last = Date.now(); kept.delete(key); kept.set(key, e); return e.pack; } // now the latest
    e = { size: 0, last: Date.now() }; kept.set(key, e); const mine = e; later();
    e.pack = (async () => {
      const list = await shelf?.ready, file = await fetcher(base + (list?.path(name, 'kpl', small) ?? `${name}.kpl`)), p = await open(file); free(file); if (p.with) p.a = { ...(await load(p.with)).a, ...p.a };
      if (kept.get(key) === mine) { held += mine.size = sizeOf(p); for (const [k, x] of kept) { if (held <= room) break; if (x === mine || !x.size || /^(body|faces|swap)/.test(k)) continue; held -= x.size; kept.delete(k); } } return p;
    })().catch(x => { if (kept.get(key) === mine) kept.delete(key); throw x; });
    return e.pack;
  };
  const store = name => load(name, false); store.small = name => load(name, true); store.held = () => held; return store;
}
