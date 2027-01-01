// Pictures for the shared batches. Clothes live in two stacks: a small one for everybody in the street and a sharp one for
// the few who are close. Layers are reused, the one unused for longest first. The two stacks start with a quarter of their
// layers and get more when the clothes in the street need them.
import { createPictures } from './pictures.js';
import { FORMAT } from './squeeze.js';
import { trouble } from './switch.js';

export const WEAVES = 6; // kinds of cloth seen close up, as many as scripts/people/weave.py makes
const AGAIN = 1e4; // ms until a picture that could not be loaded is asked for again, twice as long each time
const STEP = 1 / 4, LONG = 2e4; // of all layers: the start and every growth; ms a picture nobody wears stays before the stack would grow for another
const LINEAR = 1006, LINEAR_MIPMAP = 1008;

export function createArt({ THREE, renderer, base, sizes, pictures }) {
  const own = pictures ? null : (pictures = createPictures({ THREE, renderer, base })), gl = renderer.getContext(), kind = pictures.kind, jobs = [], all = new Set(), names = [], waiting = [];
  // one picture on its own, shared with the single bodies
  const plain = (name, o) => { const e = pictures.get(name, o); names.push(name); e.ready.catch(() => {}); waiting.push(e.ready); /* `ready` reports it */ return e.t; };
  // A stack of equally large pictures, packed for the chip. Every smaller step comes with a layer, so adding one never rebuilds the others.
  const picture = (w, h, depth, use, repeat) => {
    const t = new THREE.Texture({ data: null, width: w, height: h, depth }), levels = Math.floor(Math.log2(Math.max(w, h))) + 1, packed = use !== 'mask' && !!kind;
    Object.assign(t, { isDataArrayTexture: true, isCompressedTexture: packed, isCompressedArrayTexture: packed, flipY: false, generateMipmaps: false, magFilter: LINEAR, minFilter: LINEAR_MIPMAP, anisotropy: 4, unpackAlignment: 1, wrapR: 1001, layerUpdates: new Set(), clearLayerUpdates() {} }); t.source.dataReady = false; if (packed) t.format = FORMAT[kind][use]; if (use === 'colour') t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.mipmaps = Array.from({ length: levels }, (_, k) => ({ data: null, width: Math.max(1, w >> k), height: Math.max(1, h >> k) })); t.needsUpdate = true; all.add(t); return t;
  };
  const stack = (name, slot, w, h, depth, { use = 'colour', repeat = false, small = false } = {}) => {
    const packed = use !== 'mask' && !!kind; return { name, at: slot, texture: { value: picture(w, h, depth, use, repeat) }, next: null, w, h, depth, use, packed, small, gl: packed ? FORMAT[kind].gl[use === 'colour' ? 0 : 1] : 0, size: packed ? 1 : 4, filled: new Map() };
  };
  let coming = 0; const steps = (file, s) => { coming++; return pictures.levels(file, { w: s.w, h: s.h, small: s.small }).finally(() => { coming--; }); };
  // while a stack grows, what changes goes into both
  function upload(s, layer, list, name) {
    if (name) s.filled.set(layer, name);
    write(s, s.texture.value, layer, list);
    if (s.next) write(s, s.next, layer, list);
    // During growth both stacks must see the same bytes before release.
    pictures.releaseLevels?.(list);
  }
  function write(s, t, layer, list) {
    if (renderer.writeLayer) { renderer.writeLayer(t, layer, list); return; } // the WebGPU renderer, src/webgpu/people
    const target = gl.TEXTURE_2D_ARRAY, { state } = renderer; renderer.initTexture(t);
    state.activeTexture(gl.TEXTURE0); state.bindTexture(target, renderer.properties.get(t).__webglTexture); state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    list.forEach((l, k) => { if (s.packed) gl.compressedTexSubImage3D(target, k, 0, 0, layer, l.width, l.height, 1, s.gl, l.data); else gl.texSubImage3D(target, k, 0, 0, layer, l.width, l.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, l.data); }); state.unbindTexture();
  }
  // a lost graphics context comes back empty: fill every layer again
  const again = () => { for (const s of stacks) for (const [layer, name] of s.filled) steps(name, s).then(l => jobs.push(() => { if (s.filled.get(layer) === name) upload(s, layer, l); else pictures.releaseLevels?.(l); }), () => {}); }; renderer.domElement?.addEventListener?.('webglcontextrestored', again);

  const GROWS = !renderer.writeLayer; // the WebGPU renderer keeps the first texture it was given
  const skin = stack('uSkins', 'at_skin', sizes.skin, sizes.skin, 2), old = stack('uOlds', 'at_old', 736, 760, 2), weave = stack('uWeaves', 'at_weave', 256, 256, WEAVES, { use: 'mask', repeat: true });
  const pair = (n, s, most, small) => { const step = Math.ceil(most * STEP), depth = GROWS ? step : most; return { most, step, room: depth, growing: null, c: stack(n + 'C', 'at_' + n, s, s, depth, { small }), n: stack(n + 'N', 'at_' + n, s, s, depth, { small, use: 'slope' }) }; }, big = pair('big', sizes.big, sizes.bigLayers), small = pair('small', sizes.small, sizes.smallLayers, true), stacks = [skin, old, weave, big.c, big.n, small.c, small.n];

  // More layers: a larger stack is filled beside the one in use, from the files, because packed pictures cannot be copied on every
  // chip. Then the two change places, so nobody is ever seen without their clothes. p.room is what was promised, c.depth what is there.
  async function larger(p) {
    while (p.room > p.c.depth) {
      const depth = p.room, both = [p.c, p.n]; for (const s of both) s.next = picture(s.w, s.h, depth, s.use, false);
      try { await Promise.all(both.flatMap(s => [...s.filled].map(([layer, name]) => steps(name, s).then(l => new Promise(ok => jobs.push(() => { if (s.next && s.filled.get(layer) === name) write(s, s.next, layer, l); pictures.releaseLevels?.(l); ok(); })))))); }
      catch (e) { for (const s of both) { all.delete(s.next); s.next.dispose(); s.next = null; } throw e; }
      for (const s of both) { const old = s.texture.value; s.texture.value = s.next; s.next = null; s.depth = depth; all.delete(old); old.dispose(); }
    }
  }
  const grow = p => { p.growing ||= larger(p).catch(e => { p.failed = e; }).finally(() => { p.growing = null; }); };

  // fixed layers: skins and weaves, loaded when somebody needs them
  const fixed = new Map(), later = n => new Promise(ok => setTimeout(ok, AGAIN * 2 ** Math.min(n, 5))); let nextWeave = 0, closed = false;
  const once = (s, name, layer) => { if (!fixed.has(name)) { const e = { layer, ready: false }; fixed.set(name, e); const load = n => steps(name, s).then(l => new Promise(ok => jobs.push(() => { upload(s, layer, l, name); e.ready = true; ok(); }))).catch(x => { trouble(name, x); return later(n).then(() => closed || load(n + 1)); }); e.wait = load(0); } return fixed.get(name); };
  const skinLayer = name => once(skin, name, name === 'skin-m' ? 1 : 0), oldLayer = name => once(old, name, name === 'skin-m-old' ? 1 : 0), weaveLayer = name => (fixed.get(name) || (nextWeave < weave.depth ? once(weave, name, nextWeave++) : fixed.get('weave-pores')));

  // changing layers: clothes
  let turn = 0;
  const shelf = p => {
    const kept = new Map(), free = Array.from({ length: p.room }, (_, i) => p.room - 1 - i);
    const leave = idle => { const now = performance.now(); let old = null; for (const [k, x] of kept) if (!x.users && x.ready && now - x.since >= idle && (!old || x.last < kept.get(old).last)) old = k; if (!old) return false; free.push(kept.get(old).layer); kept.delete(old); return true; };
    const more = () => { if (p.room >= p.most) return false; const had = p.room; p.room = Math.min(p.most, had + p.step); for (let i = p.room; i-- > had;) free.push(i); grow(p); return true; };
    return {
      kept,
      // returns { layer, ready } or null when every layer is worn by somebody; `changed` is called once it can be seen
      take(piece, changed) {
        let e = kept.get(piece);
        if (!e) {
          if (!free.length && !leave(LONG) && !more() && !leave(0)) return null;
          e = { layer: free.pop(), ready: false, users: 0, last: 0, since: 0, told: new Set() }; kept.set(piece, e); const mine = e;
          const load = n => Promise.all([steps(piece + '-c', p.c), steps(piece + '-n', p.n)]).then(async ([c, n]) => { for (let n = 0; mine.layer >= p.c.depth; n++) { if (n > 8) throw p.failed; grow(p); await p.growing; } jobs.push(() => upload(p.c, mine.layer, c, piece + '-c')); jobs.push(() => { upload(p.n, mine.layer, n, piece + '-n'); mine.ready = true; for (const f of mine.told) f(); mine.told.clear(); }); }).catch(e => { trouble(piece, e); void later(n).then(() => { if (!closed && kept.get(piece) === mine) load(n + 1); }); }); load(0); // whoever wears it stays in the plain shape until then
        }
        e.users++; e.last = ++turn; if (!e.ready && changed) e.told.add(changed); return e;
      },
      give(piece) { const e = kept.get(piece); if (e && e.users && !--e.users) e.since = performance.now(); },
    };
  };
  const bigShelf = shelf(big), smallShelf = shelf(small);
  return { plain, skin, old, weave, big, small, skinLayer, oldLayer, weaveLayer, bigShelf, smallShelf, get ready() { return Promise.all(waiting); }, get waiting() { return jobs.length + coming; },
    // uploads wait for their turn: `ms` a frame at most, but always one
    work(ms = 1.5) { const t = performance.now(); while (jobs.length) { jobs.shift()(); if (performance.now() - t > ms) break; } },
    bytes: () => stacks.reduce((a, s) => a + s.w * s.h * (s.depth + (s.next ? s.next.image.depth : 0)) * s.size * 4 / 3, 0) + pictures.bytes(), dispose() { closed = true; renderer.domElement?.removeEventListener?.('webglcontextrestored', again); all.forEach(t => t.dispose()); names.forEach(n => pictures.drop(n)); own?.dispose(); } };
}
