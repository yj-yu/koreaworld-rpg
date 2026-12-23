// Shapes that never change leave the page's memory once the graphics card has them. If the browser takes the graphics context away,
// the card's copy is gone too, and river, far ground and piers stayed missing. So the numbers wait in a Blob, which the browser keeps
// outside the page's heap, and come back from there when the context does.
// Pictures given as bytes (DataTexture) work the same way.
const files = new WeakMap(), shapes = new Set(), pictures = new Set(), queue = [];
let timer = 0, surface = null;

const later = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; };
const parts = g => [...Object.values(g.attributes), g.index].filter(a => a && files.has(a));

const wide = b => ArrayBuffer.isView(b) && b.byteLength;

// Only once three has sent the latest bytes. Asks again every second until then.
function putPixels(t) {
  const r = globalThis.__game?.renderer, image = t.image;
  if (!wide(image?.data)) return;
  if (!r?.isWebGLRenderer || r.properties.get(t).__version !== t.version) return void later(() => putPixels(t), 1000);
  files.set(t, [new Blob([image.data]), image.data.constructor]);
  image.data = null; t.source.dataReady = false;
  if (t.isDataArrayTexture) r.texPack?.stack?.(t).catch(e => console.warn('Stack not packed', e)); // smaller on phones (tex-pack.js)
  pictures.add(new WeakRef(t));
  timer ||= later(put, 30);
}

// For bytes that nobody writes or reads again.
export function restPixels(t) { if (t?.isTexture) later(() => putPixels(t), 1000); return t; }

// One array per turn, between frames.
function put() {
  timer = 0;
  const canvas = globalThis.__game?.renderer?.domElement;
  if (canvas && canvas !== surface) (surface = canvas).addEventListener?.('webglcontextrestored', restoreGeometry);
  const a = queue.shift();
  if (a?.array.length) {
    if (!files.get(a)) files.set(a, new Blob([a.array]));
    a.array = new a.array.constructor(0);
  }
  if (queue.length || !surface) timer = later(put, queue.length ? 30 : 1000);
}

export function restGeometry(g, index = true) {
  if (!g?.attributes) return g;
  for (const a of [...Object.values(g.attributes), index && g.index]) if (a?.onUpload) {
    files.set(a, null);
    a.onUpload(() => { if (a.array.length) queue.push(a); timer ||= later(put, 30); }); // an empty upload, just after a lost context, must not throw away the numbers that come back next
  }
  shapes.add(new WeakRef(g));
  return g;
}

export async function restoreGeometry() {
  queue.length = 0; // sent to a card that has forgotten them: they are sent again first
  for (const ref of pictures) {
    pictures.delete(ref);
    const t = ref.deref(), [file, Type] = files.get(t) || [];
    if (!file || t.image.data) continue;
    file.arrayBuffer().then(b => {
      t.image.data = new Type(b); t.source.dataReady = true;
      t.dispose(); t.needsUpdate = true; // forget the empty picture made in between
      putPixels(t);
    }).catch(e => console.warn('Picture not restored', e));
  }
  for (const ref of shapes) {
    const g = ref.deref();
    if (!g) { shapes.delete(ref); continue; }
    const empty = parts(g).filter(a => files.get(a) && !a.array.length);
    if (!empty.length) continue;
    try {
      const data = await Promise.all(empty.map(a => files.get(a).arrayBuffer()));
      empty.forEach((a, i) => { a.array = new a.array.constructor(data[i]); });
      g.dispose(); // forget the empty buffers, the next draw makes full ones
    } catch (e) { console.warn('Shape not restored', e); }
  }
}
