// Numbers that the graphics card already has leave the page's memory.
// Shapes: every still BufferAttribute rests by itself a few seconds after its upload (three calls up() and wake(), see
// scripts/vite-three-lean.mjs). Code that reads `attribute.array` later simply gets it: the same array while anyone still holds it,
// else the bytes come back from the card. If the browser took the graphics context away, or the buffer was disposed, they come from
// the copy on disk (Cache Storage, a Blob where there is none). After a lost context that takes a moment: see whole().
// Models that wait behind the camera have never been sent to the card at all. lay(group) puts their numbers on disk as well.
// Vehicle shapes are left alone: they keep small whole numbers instead (src/fleet/packed-shape.js).
// WebGPU can only read the card back later. There the copy on disk answers at once (now()), and memory.js calls up().
// Pictures given as bytes (DataTexture) rest only when asked: restPixels(texture).
const WAIT = 4000, LEAST = 4096, BATCH = 1 << 20, HOLD = 10000, STATIC = 35044, COPY = 36662;
const queue = new Set(), sleepers = new Set(), pictures = new Set(), groups = new Map(), stats = { resting: 0, bytes: 0, stored: 0, wakes: 0, blind: 0, loads: 0, kept: 0, emptied: 0 };
let timer = 0, writing = 0, surface = null, life = 0, disk, seq = 0;

const KINDS = new Map(); // one empty array of each type
const empty = T => KINDS.get(T) || KINDS.set(T, new T(0)).get(T);
const later = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; };
const wide = b => ArrayBuffer.isView(b) && b.byteLength;
const main = () => globalThis.__game?.renderer;
const awake = r => { if (r.asleep) { r.asleep = false; if (!r.ref) return; stats.resting--; stats.bytes -= r.bytes; sleepers.delete(r.ref); } };
// The shape itself is gone. Numbers read back from disk for it (a disposed shape may be drawn again, remove()) were never asked for:
// the record still holds them here, so they are emptied now instead of waiting for one more clean up (0.6 MB in a 20 s flight over
// Pyongyang). Nobody else can have them: wake() takes them out of the record before it hands them to a reader.
const gone = globalThis.FinalizationRegistry && new FinalizationRegistry(({ r, file }) => {
  const x = r.mine; r.mine = null;
  if (x?.buffer instanceof ArrayBuffer && x.byteLength && x.byteLength === x.buffer.byteLength) x.buffer.transfer?.(0);
  awake(r); if (!--file.users) file.remove?.();
});

function listen() {
  const canvas = main()?.domElement;
  if (!canvas?.addEventListener || canvas === surface) return;
  surface = canvas;
  canvas.addEventListener('webglcontextlost', () => { life++; });
  canvas.addEventListener('webglcontextrestored', () => { restorePixels(); restoreShapes(); });
}

// Every page load has a cache of its own. The one before in this tab goes at once, leftovers of closed tabs after half a day.
async function open() {
  const now = Date.now(), name = 'koop-rest-' + now, prefix = /^koop-rest-(\d+)$/;
  let before = '';
  try { before = sessionStorage.getItem('koop.rest'); sessionStorage.setItem('koop.rest', name); } catch { /* private mode */ }
  for (const k of await caches.keys()) { const m = prefix.exec(k); if (m && (k === before || now - m[1] > 432e5)) caches.delete(k); }
  return caches.open(name);
}

// The bytes of a Blob, without waiting. A page may do this only as text, in which every character carries one byte.
function now(blob, Type) {
  const url = URL.createObjectURL(blob);
  try {
    const x = new XMLHttpRequest(); x.open('GET', url, false); x.overrideMimeType('text/plain; charset=x-user-defined'); x.send();
    const s = x.responseText, out = new Uint8Array(blob.size);
    if (s.length !== out.length) throw new Error('koop-rest: ' + s.length + ' of ' + out.length + ' bytes');
    for (let i = 0; i < out.length; i++) out[i] = s.charCodeAt(i);
    return new Type(out.buffer);
  } finally { URL.revokeObjectURL(url); }
}

let sure = 0; // whether this browser lets a page read a file without waiting: 1 yes, -1 no
function trust(blob, proof) {
  if (!sure) try { sure = sum(now(blob.slice(0, proof.bytes), proof.Type)) === proof.sum ? 1 : -1; } catch { sure = -1; }
  if (sure < 0) throw new Error('no direct reading here');
}

// Several arrays become one file. Resolves with one reader per array, once the file is safe.
async function store(arrays, picture = false) {
  const direct = !main()?.isWebGLRenderer, a = arrays[0];
  const proof = direct && !sure && { Type: a.constructor, bytes: a.byteLength, sum: sum(a) };
  const layout = arrays.map(x => ({ Type: x.constructor, bytes: x.byteLength }));
  return writeFile(new Blob(arrays), layout, direct, proof, picture);
}

// Only pass the file and its layout. WebKit kept every original array alive through the readers
// when the function that made them also held the arrays across the asynchronous write.
async function writeFile(blob, layout, direct, proof, picture) {
  const url = '/koop-rest/' + ++seq, file = { users: 0, remove: null };
  let from = () => blob.arrayBuffer(), last = null;
  try {
    const box = await (disk ||= open());
    await box.put(url, new Response(blob));
    from = async () => { const r = await box.match(url); if (!r) throw new Error('koop-rest file is gone'); return r.arrayBuffer(); };
    blob = direct ? await (await box.match(url)).blob() : null; // only direct reads need the handle after the write
    file.remove = () => box.delete(url).catch(() => {});
  } catch { /* no Cache Storage or no room there: the Blob stays */ }
  if (direct) try { trust(blob, proof); } catch (e) { file.remove?.(); throw e; }
  // Each picture is one immutable file and gets a fresh buffer. No second copy waiting for the other readers.
  if (picture) {
    const { Type, bytes } = layout[0];
    return { file, read: async () => {
      const buffer = await from();
      if (buffer.byteLength !== bytes) throw new Error('Incomplete picture');
      return new Type(buffer);
    } };
  }
  // The whole file is read once for the arrays asked within 2 s. Each reader copies its part at once, so after that nobody holds the
  // file's buffer: it is emptied here, or it waits for the browser's next big clean up (27 MB of them behind a 40 s flight on a phone).
  const read = () => last ||= from().finally(() => later(() => { const was = last; last = null; was?.then(b => { if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); }, () => {}); }, 2000));
  let at = 0;
  return { file, reads: layout.map(({ Type, bytes }) => {
    const start = at, end = at += bytes;
    const get = () => read().then(b => new Type(b.slice(start, end)));
    if (direct) get.now = () => now(blob.slice(start, end), Type);
    return get;
  }) };
}

function sum(a) {
  const n = a.byteLength >> 2, b = a.byteOffset % 4 ? new Uint8Array(a.buffer, a.byteOffset, a.byteLength) : new Uint32Array(a.buffer, a.byteOffset, n);
  let h = 7;
  for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) ^ h >>> 13;
  // Three Uint16 indices per triangle can leave two bytes outside b.
  // Include the end of the view without reading the next packed attribute.
  if (b.byteLength < a.byteLength) {
    const tail = new Uint8Array(a.buffer, a.byteOffset + b.byteLength, a.byteLength - b.byteLength);
    for (let i = 0; i < tail.length; i++) h = Math.imul(h ^ tail[i], 16777619) ^ h >>> 13;
  }
  return h;
}

const plan = ms => { timer ||= later(tick, ms); };
const onCard = r => r.buffer !== null && r.life === life;
const record = (a, buffer, gl) => ({ buffer, gl, life, version: a.version, at: 0, wakes: 0, ups: 0, keep: false, asleep: false, laid: false, writing: false, loading: null, hole: null, read: null, sum: 0, mine: null, weak: null, ref: null, form: null, Type: null, kind: null, length: 0, bytes: 0 });
// A new shape that its maker gave up (src/spent.js giveUp): its array is kept here, out of sight. If nobody asks for it until it is on
// disk, it is emptied on the spot instead of waiting for the browser's clean up.
const take = (a, r) => { if (a._own && a._own === a._a && a._a.buffer instanceof ArrayBuffer) { r.mine = a._a; r.kind = empty(a._a.constructor); a._a = null; } a._own = null; };
// A transferred array is no longer usable even if the object is still reachable.
const numbers = (a, r) => { const x = r.mine || a._a; return wide(x) ? x : null; };
const still = a => a.usage === STATIC && !a.isInstancedBufferAttribute && !Object.hasOwn(a, 'onUploadCallback');

// three calls this right after a buffer went to the card. `form` reads it back when the card holds tighter numbers than the page
// (normals and colours, scripts/vite-three-lean.mjs): they come back rounded, the copy on disk stays exact.
function up(a, buffer, gl, form = null) {
  let r = a._r;
  if (!r) {
    if (!a._a || !still(a) || a.array.byteLength < LEAST) return;
    r = a._r = record(a, buffer, gl);
  } else if (r.version !== a.version) {
    r.version = a.version; r.read = null;
    if (++r.ups > 2) hold(r); // someone keeps changing it
  }
  if (r.buffer !== buffer) r.wakes = 0; // read only to make the lost buffer again
  r.buffer = buffer; r.gl = gl; r.form = form; r.life = life; r.laid = false; r.at = performance.now();
  if (a._own) take(a, r);
  if (!r.keep) { queue.add(a); plan(1000); }
}
const hold = r => { if (!r.keep) { r.keep = true; r.read = null; stats.kept++; } };

function sleep(a) {
  const r = a._r, x = numbers(a, r);
  r.kind = empty(r.Type = x.constructor); r.length = x.length; r.bytes = x.byteLength;
  if (r.mine) { x.buffer.transfer?.(0); r.mine = null; stats.emptied += r.bytes; } else r.weak = new WeakRef(x);
  r.asleep = true; stats.resting++; stats.bytes += r.bytes; sleepers.add(r.ref ||= new WeakRef(a));
  a._a = null; queue.delete(a);
}

async function tick() {
  timer = 0;
  if (writing > 2) return; // the end of a file calls again
  listen();
  const now = performance.now(), gl = main()?.getContext?.(), list = [];
  let bytes = 0;
  if (gl && !gl.isContextLost()) for (const a of queue) {
    const r = a._r;
    const x = r && numbers(a, r);
    if (!r || r.keep || r.dead || !x) { queue.delete(a); continue; }
    if (now - r.at < WAIT || r.loading || r.writing) continue;
    // Another renderer (portraits) made this buffer, it is gone, or a newer version waits for its upload: up() puts it back in the queue.
    if (r.gl !== gl || !onCard(r) && !r.laid || r.version !== a.version) { queue.delete(a); continue; }
    if (r.read) { if (sum(x) === r.sum) sleep(a); else { queue.delete(a); hold(r); } if ((bytes += r.bytes || x.byteLength) > BATCH) break; continue; }
    list.push([a, r, x, a.version]);
    if ((bytes += x.byteLength) >= BATCH || list.length >= 256) break;
  }
  if (list.length) {
    writing++;
    if (queue.size > list.length) plan(100);
    try {
      for (const [, r, array] of list) { r.writing = true; r.sum = sum(array); }
      const { file, reads } = await store(list.map(e => e[2]));
      list.forEach(([a, r, array, version], i) => {
        if (a._r !== r || r.dead || numbers(a, r) !== array || a.version !== version || r.version !== version || r.keep || !onCard(r) && !r.laid) return;
        r.read = reads[i]; stats.stored += array.byteLength; file.users++; gone?.register(a, { r, file }); sleep(a);
      });
      if (!file.users) file.remove?.();
    } catch (e) { for (const [a, r] of list) { hold(r); queue.delete(a); } console.warn('Shapes stay in memory', e); }
    for (const [, r] of list) r.writing = false;
    writing--;
  }
  if (queue.size) plan(list.length || bytes ? 60 : 1000);
}

// Someone reads `attribute.array` of a resting shape.
function wake(a) {
  const r = a._r;
  if (r?.mine) { a._a = r.mine; r.mine = null; return a._a; } // read before it rested: a normal array from now on
  if (!r?.asleep) return null;
  let x = r.weak?.deref();
  awake(r); r.weak = null;
  if (!wide(x)) {
    x = null; // a transferred array can still be reachable
    try { x = r.read?.now?.(); } catch (e) { console.warn('Shape read later', e); }
    if (x) stats.wakes++; else if (x = new r.Type(r.length), r.gl.getBufferSubData && onCard(r) && !r.gl.isContextLost()) {
      const gl = r.gl;
      gl.bindBuffer(COPY, r.buffer);
      if (r.form) { r.form(gl, COPY, x); r.sum = sum(x); } else gl.getBufferSubData(COPY, 0, x);
      gl.bindBuffer(COPY, null);
      stats.wakes++;
    } else {
      // Stand-in numbers go out first, the real ones follow in the same array. All points in one place draw nothing, and a direction
      // must not be zero: its unit vector is no number, and the glow spreads one such pixel into a black picture.
      stats.blind++; r.hole = x.fill(x instanceof Float32Array ? Math.sqrt(1 / 3) : 1); load(a);
    }
    globalThis.__koopRestLog?.(a, r);
  }
  a._a = x; r.at = performance.now();
  if (++r.wakes > 2 && !r.loading) hold(r); // read again and again: leave it
  else { queue.add(a); plan(1000); }
  return x;
}

// Bring the numbers back from disk.
function load(a) {
  const r = a._r;
  r.laid = false;
  // A caller may still be editing the original view when a GL buffer
  // goes away. A disk copy predates those edits. Detached views are empty.
  if (r.asleep && wide(r.weak?.deref())) { wake(a); return; }
  return r.loading ||= r.read().then(data => {
    stats.loads++;
    // Only attributes registered by sleep() own a separate slice from store().
    // Other readers expect the restored data in _a and can share its buffer.
    const owned = !!r.ref;
    if (r.dead || a._r !== r) { if (owned) data.buffer.transfer?.(0); return; }
    if (r.form) r.sum = sum(data);
    if (a._a === null) {
      // Only the renderer owns this copy until a caller reads .array.
      // wake() then gives that caller the original, as with take().
      awake(r); r.weak = null;
      if (owned) { r.mine = data; r.at = performance.now(); queue.add(a); plan(1000); }
      else a._a = data;
      return;
    }
    if (r.hole === a._a) {
      r.hole.set(data); a.version++; r.version = a.version;
      r.life = -1; // the card has the stand-in until the next draw: no rest before that, or the stand-in would be read back as the real one
    }
    if (owned) data.buffer.transfer?.(0);
  }).catch(e => console.warn('Shape not restored', e)).finally(() => { r.loading = r.hole = null; r.wakes = 0; });
}

// The buffer of a resting shape is about to be deleted. It may still be read or drawn again, so the card's copy stays until the numbers
// are back from disk. Returns true when the deletion is ours.
function remove(a, buffer) {
  const r = a._r;
  if (!r || r.buffer !== buffer) return false;
  // A discarded shape is gone. An evicted model can stay on disk for
  // late readers. Neither needs a copy just to delete the GPU buffer.
  if (r.dead || r.laid || !r.asleep) { r.buffer = null; return false; }
  const { gl, ref } = r;
  later(async () => {
    const live = ref.deref();
    if (live?._r === r && r.asleep && r.buffer === buffer) await load(live);
    if (r.buffer === buffer) r.buffer = null;
    if (!gl.isContextLost()) gl.deleteBuffer(buffer);
  }, 2000);
  return true;
}

// A shape that its only owner throws away for good, called just before `geometry.dispose()`. Its numbers leave memory now. Without
// this a disposed shape keeps them until the browser's next big clean up, and one that rests is even read back from disk first, in
// case it is drawn again: over Pyongyang, where models change their level of detail all through a flight, that was 210 MB waiting
// (2026-12-26, phone settings). Only for shapes whose attributes no other shape uses.
function discard(g) {
  for (let a of [...Object.values(g?.attributes || {}), g?.index]) {
    if (a?.isInterleavedBufferAttribute) a = a.data;
    if (!a || !('_a' in a)) continue;
    const r = a._r, x = r?.mine || a._a || r?.weak?.deref();
    if (r) { r.dead = true; awake(r); r.mine = null; r.weak = null; queue.delete(a); }
    a._own = null;
    if (x?.buffer instanceof ArrayBuffer && x.byteLength && x.byteLength === x.buffer.byteLength) x.buffer.transfer?.(0);
  }
}

// After a lost context the drawn shapes come back on demand. The rest follow file by file, because code may read them at any time.
async function restoreShapes() {
  const now = life;
  for (const ref of [...sleepers]) {
    const a = ref.deref();
    if (now !== life) return;
    if (a?._r?.asleep && !a._r.laid && !onCard(a._r)) await load(a);
  }
}

// For code that copies numbers right after a lost context: true when all of them can be read now, else they are on their way.
// A caller about to copy on the CPU can collect the reads and wait for them. Even a live GPU buffer would stall that copy.
function whole(g, pending) {
  let all = true;
  const look = a => {
    if (a?.isInterleavedBufferAttribute) a = a.data;
    const r = a?._r;
    if (!r || !pending && onCard(r) && !r.hole) return;
    r.at = performance.now(); r.laid = false;
    if (r.hole || r.asleep) {
      const ready = load(a);
      if (ready) { pending?.push(ready); all = false; }
    }
  };
  for (const k in g.attributes) look(g.attributes[k]);
  look(g.index);
  return all;
}

// Parts that another module draws from a copy of its own (app-ext/block-draw.js) sit on a layer three does not draw.
const drawn = o => (o.layers.mask & 1) !== 0;

// A visit is over, but another builder may still be copying the model.
// Leave the disk reader and all borrowed arrays intact. Only the private
// copy restored from the same file can be emptied immediately.
function putBack(a) {
  if (a?.isInterleavedBufferAttribute) a = a.data;
  const r = a?._r;
  if (!r?.ref || !r.read || r.dead || r.hole || r.version !== a.version) return;
  if (wide(r.mine) && !r.loading && !r.writing) sleep(a);
  if (r.asleep) r.laid = true;
}

// For a model that is loaded ahead or stands out of view. Returns a check to call on every frame that is about to show it: true once
// it can be drawn, else its numbers are on their way. When nobody has asked for a while, what the card does not hold goes to disk.
function lay(group) {
  const entry = { asked: performance.now() }, ask = o => { if (o.geometry && drawn(o) && !whole(o.geometry)) entry.all = false; };
  groups.set(group, entry);
  tidy ||= later(layDown, HOLD);
  const ready = () => { entry.asked = performance.now(); entry.all = true; group.traverse(ask); return entry.all; };
  ready.release = () => {
    if (groups.get(group) !== entry) return;
    groups.delete(group);
    group.traverse(o => {
      const g = o.geometry;
      if (!g || o.userData?.sharedGeo) return;
      for (const k in g.attributes) putBack(g.attributes[k]);
      putBack(g.index);
    });
  };
  return ready;
}

let tidy = 0;
function layDown() {
  tidy = 0;
  const now = performance.now(), gl = main()?.getContext?.();
  if (gl && !gl.isContextLost()) for (const [group, { asked }] of groups) {
    if (!group.children.length) { groups.delete(group); continue; } // the model has left
    group.traverse(o => {
      const g = o.geometry;
      if (!g || now - asked < HOLD && drawn(o)) return;
      if (!g.boundingSphere || !g.boundingBox) { if (!whole(g)) return; g.computeBoundingSphere(); g.computeBoundingBox(); } // nobody should measure it from empty numbers
      for (let a of [...Object.values(g.attributes), g.index]) {
        if (a?.isInterleavedBufferAttribute) a = a.data;
        if (!a || !a._a || !still(a) || a._a.buffer.byteLength < LEAST || !a._a.byteLength) continue;
        const r = a._r ||= record(a, null, gl);
        if (r.keep || r.loading || r.hole || onCard(r) || now - r.at < HOLD) continue;
        if (a._own) take(a, r);
        r.buffer = null; r.gl = gl; r.laid = true; r.at = 0; r.version = a.version;
        queue.add(a);
      }
    });
  }
  if (queue.size) plan(100);
  if (groups.size) tidy = later(layDown, 3000);
}

// The kind of numbers, without waking them.
const type = a => (a._r?.asleep ? a._r.Type : (a._r?.mine || a.array).constructor);

// Inspecting a candidate for copying must not bring it back from the card.
function hasData(a) {
  if (a.isInterleavedBufferAttribute) a = a.data;
  const r = a._r;
  return (r?.asleep ? r.length : (r?.mine || a.array).length) > 0;
}

globalThis.__koopRest = { up, wake, remove, discard, whole, lay, type, hasData, stats, queue };

// One file per finished picture, including across repeated context losses.
const resting = new WeakSet();
function forgetPicture(p) {
  if (pictures.delete(p)) p.file.remove?.();
}
const gonePicture = globalThis.FinalizationRegistry && new FinalizationRegistry(forgetPicture);
const retry = p => later(() => putPixels(p), 1000);
function putPixels(p) {
  const t = p.ref.deref(), r = main(), image = t?.image;
  if (!wide(image?.data)) return;
  if ((r?.isWebGLRenderer ? r.properties.get(t).__version : r?._textures?.has(t) ? r._textures.get(t).version : NaN) !== t.version) return void retry(p);
  if (!p.read) {
    const data = image.data, version = t.version;
    listen();
    store([data], true).then(({ read, file }) => {
      if (image.data !== data || t.image !== image || t.version !== version) { file.remove?.(); return putPixels(p); }
      p.read = read; p.file = file;
      pictures.add(p); gonePicture?.register(t, p);
      putPixels(p); // the card may have lost its copy during the write
    }).catch(e => console.warn('Picture stays in memory', e));
    return;
  }
  image.data = null; t.source.dataReady = false;
  if (t.isDataArrayTexture) r.texPack?.stack?.(t).catch(e => console.warn('Stack not packed', e)); // smaller on phones (tex-pack.js)
}

// For bytes that nobody writes or reads again. An unseen picture can leave while waiting for its first upload.
export function restPixels(t) {
  if (t?.isTexture && !resting.has(t)) { resting.add(t); retry({ ref: new WeakRef(t) }); }
  return t;
}

function restorePixels() {
  for (const p of pictures) {
    const t = p.ref.deref();
    if (!t) { forgetPicture(p); continue; }
    if (t.image.data || p.loading) continue;
    p.loading = true;
    p.read().then(data => {
      t.image.data = data; t.source.dataReady = true;
      t.dispose(); t.needsUpdate = true; // forget the empty picture made in between
      putPixels(p);
    }).catch(e => console.warn('Picture not restored', e)).finally(() => { p.loading = false; });
  }
}
