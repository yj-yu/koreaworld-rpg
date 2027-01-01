// Every picture of the realistic people, for single bodies (people.js) and for the shared stacks of the crowd (art.js).
// Cloth and skin are kept packed on the graphics chip. The weaves stay plain: their channels have
// nothing to do with each other and packing would mix them. Hair and brows say only two things, and two channels pack without mixing.
import { kindOf, FORMAT } from './squeeze.js';

const LARGE = /^(close|marks|skin-[fm]|.+-[cn])$/; // on a phone these come at half their width, as sharp as the closest people of its street
const PAIR = /^(strand|hairline)$/, PLAIN = /^(weave-.+)$/, SPARE = 16, HANDS = 2; // cloth pictures kept after nobody wears them, workers
export const useOf = name => (PAIR.test(name) ? 'pair' : PLAIN.test(name) ? 'mask' : /-n$/.test(name) ? 'slope' : 'colour');

// later: resolves when the first rush of loading is over. Until then single bodies wear the small pictures.
export function createPictures({ THREE, renderer, base, shelf, later = Promise.resolve(), phone = false, worker = () => new Worker(new URL('./pictures-worker.js', import.meta.url), { type: 'module' }) }) {
  const kind = renderer.writeLayer ? renderer.packing : kindOf(renderer.getContext()), asked = new Map(), kept = new Map(), root = new URL(base, globalThis.document?.baseURI).href;
  const helpers = [], page = globalThis.document;
  let count = 0, turn = 0, bytes = 0, closed = false;
  // Terminating an idle pair on a timer can block the main thread in
  // Chrome as new people arrive. Keep at most two while playing, then
  // give them back when the page is hidden and their last reply is in.
  function release() {
    for (const w of helpers) { w.onmessage = w.onerror = null; w.terminate(); }
    helpers.length = 0;
  }
  function rest() {
    if (page?.hidden && !asked.size) release();
  }
  page?.addEventListener?.('visibilitychange', rest);
  function receive({ data }) {
    const a = asked.get(data.id);
    asked.delete(data.id);
    rest();
    if (data.error) a?.no(new Error(data.error)); else a?.ok(data.out);
  }
  function failPending(error) {
    for (const a of asked.values()) a.no(error);
    asked.clear();
    release();
  }
  const failed = e => failPending(new Error('PackError worker ' + (e.message || '')));
  const ask = m => new Promise((ok, no) => {
    if (closed) return no(new Error('people: pictures closed'));
    if (helpers.length < HANDS && helpers.length <= asked.size) {
      const w = worker();
      w.onmessage = receive;
      w.onerror = failed;
      helpers.push(w);
    }
    const id = ++count;
    asked.set(id, { ok, no });
    try { helpers[id % helpers.length].postMessage({ ...m, id }, m.pack ? [m.pack] : []); }
    catch (e) { asked.delete(id); rest(); no(e); }
  });
  // all steps of one picture, ready for the chip. small: the version for people further away, where there is one
  async function levels(name, { w, h, half = false, small = false } = {}) { name = name.replace(/--\w+(-[fm]-n)$/, '$1'); /* a printed garment has the folds of the plain one (campus.js) */ const use = useOf(name), list = await shelf?.ready; return ask({ url: root + (list?.path(name, 'webp', small) ?? `${name}.webp`), w, h, half, use, kind: use === 'mask' ? null : kind }); }

  const sized = name => levels(name, { half: phone && LARGE.test(name) });

  const open = pack => ask({ pack }); // unpacks a file of pack.js there too

  // Each picture worker reply transfers its own mip levels. WebGL
  // consumes them synchronously. A WebGPU layer may still need them.
  function releaseLevels(list) {
    if (renderer.writeLayer) return;
    for (const { data } of list) {
      const b = data?.buffer;
      if (b instanceof ArrayBuffer && b.byteLength && data.byteLength === b.byteLength) b.transfer?.(0);
    }
  }

  function fill(e, list) {
    const { t, use } = e, packed = use !== 'mask' && kind; if (e.size) t.dispose(); bytes -= e.size; e.size = list.reduce((a, l) => a + l.data.byteLength, 0); bytes += e.size;
    Object.assign(t, { mipmaps: list, image: { data: list[0].data, width: list[0].width, height: list[0].height }, isCompressedTexture: !!packed, isDataTexture: !packed, format: packed ? FORMAT[kind][use] : THREE.RGBAFormat });
    t.source.dataReady = true;
    // the chip has its own copy now
    t.onUpdate = () => { releaseLevels(list); for (const l of list) l.data = null; t.image.data = null; }; t.needsUpdate = true;
  }
  // One picture as a texture. It may start small and turn sharp by itself. Give it back with drop().
  function get(name, { colour = false, repeat = false } = {}) {
    let e = kept.get(name);
    if (!e) {
      const t = new THREE.Texture(), use = useOf(name); Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, unpackAlignment: 1 }); t.name = name; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      e = { t, use, users: 0, last: 0, size: 0, gone: false }; kept.set(name, e); const mine = e, sharp = () => sized(name).then(l => { if (!mine.gone) fill(mine, l); });
      e.ready = (async () => {
        const list = await shelf?.ready, first = list?.small(name) && await Promise.race([later.then(() => false), Promise.resolve(true)]);
        if (first) {
          const small = await levels(name, { small: true });
          if (!mine.gone) {
            fill(mine, small);
            void later.then(() => (mine.gone ? 0 : sharp())).catch(x => console.warn('people picture', name, x));
          }
        } else await sharp();
        return t;
      })().catch(x => { mine.gone = true; if (kept.get(name) === mine) kept.delete(name); throw x; });
    }
    e.users++; e.last = ++turn; return e;
  }
  function drop(name) {
    const e = kept.get(name); if (!e || !e.users) return; e.users--; let idle = [...kept].filter(([, x]) => !x.users && !/^(mask|pair)$/.test(x.use)); if (idle.length <= SPARE) return;
    idle.sort((a, b) => a[1].last - b[1].last).slice(0, idle.length - SPARE).forEach(([n, x]) => { x.gone = true; x.t.dispose(); bytes -= x.size; kept.delete(n); });
  }
  // a lost graphics context comes back empty. Until a picture is here again three makes room for it but has nothing to send.
  const again = () => { for (const [n, e] of kept) { e.t.source.dataReady = false; sized(n).then(l => { if (!e.gone) fill(e, l); }, () => {}); } }; renderer.domElement?.addEventListener?.('webglcontextrestored', again);
  return { kind, format: kind && FORMAT[kind].colour, levels, releaseLevels, open, get, drop, bytes: () => bytes, get waiting() { return asked.size; }, dispose() {
    closed = true;
    renderer.domElement?.removeEventListener?.('webglcontextrestored', again);
    page?.removeEventListener?.('visibilitychange', rest);
    failPending(new Error('people: pictures closed'));
    for (const e of kept.values()) { e.gone = true; e.t.dispose(); }
    kept.clear(); bytes = 0;
  } };
}
