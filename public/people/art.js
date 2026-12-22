// Pictures for the shared batches. Clothes live in two stacks: a small one for everybody in the street and a sharp one for
// the few who are close. Layers are reused, the one unused for longest first.
import { createPictures } from './pictures.js';
import { FORMAT } from './squeeze.js';
import { trouble } from './switch.js';

const LINEAR = 1006, LINEAR_MIPMAP = 1008;

export function createArt({ THREE, renderer, base, sizes, pictures }) {
  const own = pictures ? null : (pictures = createPictures({ THREE, renderer, base })), gl = renderer.getContext(), kind = pictures.kind, jobs = [], all = [], names = [], waiting = [];
  // one picture on its own, shared with the single bodies
  const plain = (name, o) => { const e = pictures.get(name, o); names.push(name); e.ready.catch(() => {}); waiting.push(e.ready); /* `ready` reports it */ return e.t; };
  // A stack of equally large pictures, packed for the chip. Every smaller step comes with a layer, so adding one never rebuilds the others.
  const stack = (name, slot, w, h, depth, { use = 'colour', repeat = false, small = false } = {}) => {
    const t = new THREE.Texture({ data: null, width: w, height: h, depth }), levels = Math.floor(Math.log2(Math.max(w, h))) + 1, colour = use === 'colour', packed = use !== 'mask' && !!kind;
    Object.assign(t, { isDataArrayTexture: true, isCompressedTexture: packed, isCompressedArrayTexture: packed, flipY: false, generateMipmaps: false, magFilter: LINEAR, minFilter: LINEAR_MIPMAP, anisotropy: 4, unpackAlignment: 1, wrapR: 1001, layerUpdates: new Set(), clearLayerUpdates() {} }); t.source.dataReady = false; if (packed) t.format = FORMAT[kind][use]; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.mipmaps = Array.from({ length: levels }, (_, k) => ({ data: null, width: Math.max(1, w >> k), height: Math.max(1, h >> k) })); t.needsUpdate = true; all.push(t); return { name, at: slot, texture: { value: t }, w, h, levels, depth, packed, small, gl: packed ? FORMAT[kind].gl[colour ? 0 : 1] : 0, size: packed ? 1 : 4, filled: new Map() };
  };
  const steps = (file, s) => pictures.levels(file, { w: s.w, h: s.h, small: s.small });
  function upload(s, layer, list, name) {
    const t = s.texture.value; if (name) s.filled.set(layer, name); if (renderer.writeLayer) { renderer.writeLayer(t, layer, list); return; } // the WebGPU renderer, src/webgpu/people
    const target = gl.TEXTURE_2D_ARRAY, { state } = renderer; renderer.initTexture(t);
    state.activeTexture(gl.TEXTURE0); state.bindTexture(target, renderer.properties.get(t).__webglTexture); state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    list.forEach((l, k) => { if (s.packed) gl.compressedTexSubImage3D(target, k, 0, 0, layer, l.width, l.height, 1, s.gl, l.data); else gl.texSubImage3D(target, k, 0, 0, layer, l.width, l.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, l.data); }); state.unbindTexture();
  }
  // a lost graphics context comes back empty: fill every layer again
  const again = () => { for (const s of stacks) for (const [layer, name] of s.filled) steps(name, s).then(l => jobs.push(() => { if (s.filled.get(layer) === name) upload(s, layer, l); }), () => {}); }; renderer.domElement?.addEventListener?.('webglcontextrestored', again);

  const skin = stack('uSkins', 'at_skin', sizes.skin, sizes.skin, 2), old = stack('uOlds', 'at_old', 736, 760, 2), weave = stack('uWeaves', 'at_weave', 256, 256, 12, { use: 'mask', repeat: true });
  const pair = (n, s, depth, small) => ({ c: stack(n + 'C', 'at_' + n, s, s, depth, { small }), n: stack(n + 'N', 'at_' + n, s, s, depth, { small, use: 'slope' }) }), big = pair('big', sizes.big, sizes.bigLayers), small = pair('small', sizes.small, sizes.smallLayers, true), stacks = [skin, old, weave, big.c, big.n, small.c, small.n];

  // fixed layers: skins and weaves, loaded when somebody needs them
  const fixed = new Map(); let nextWeave = 0;
  const once = (s, name, layer) => { if (!fixed.has(name)) { const e = { layer, ready: false }; fixed.set(name, e); e.wait = steps(name, s).then(l => new Promise(ok => jobs.push(() => { upload(s, layer, l, name); e.ready = true; ok(); }))); e.wait.catch(x => { fixed.delete(name); trouble(name, x); }); } return fixed.get(name); };
  const skinLayer = name => once(skin, name, name === 'skin-m' ? 1 : 0), oldLayer = name => once(old, name, name === 'skin-m-old' ? 1 : 0), weaveLayer = name => (fixed.get(name) || (nextWeave < weave.depth ? once(weave, name, nextWeave++) : fixed.get('weave-pores')));

  // changing layers: clothes
  let turn = 0;
  const shelf = p => {
    const kept = new Map(), free = Array.from({ length: p.c.depth }, (_, i) => p.c.depth - 1 - i);
    return {
      kept,
      // returns { layer, ready } or null when every layer is worn by somebody; `changed` is called once it can be seen
      take(piece, changed) {
        let e = kept.get(piece);
        if (!e) {
          if (!free.length) { let old = null; for (const [k, x] of kept) if (!x.users && x.ready && (!old || x.last < kept.get(old).last)) old = k; if (!old) return null; free.push(kept.get(old).layer); kept.delete(old); }
          e = { layer: free.pop(), ready: false, users: 0, last: 0, told: new Set() }; kept.set(piece, e); const mine = e;
          Promise.all([steps(piece + '-c', p.c), steps(piece + '-n', p.n)]).then(([c, n]) => { jobs.push(() => upload(p.c, mine.layer, c, piece + '-c')); jobs.push(() => { upload(p.n, mine.layer, n, piece + '-n'); mine.ready = true; for (const f of mine.told) f(); mine.told.clear(); }); }, e => trouble(piece, e)); // never ready: whoever wears it stays in the plain shape until switch.js has decided
        }
        e.users++; e.last = ++turn; if (!e.ready && changed) e.told.add(changed); return e;
      },
      give(piece) { const e = kept.get(piece); if (e && e.users) e.users--; },
    };
  };
  const bigShelf = shelf(big), smallShelf = shelf(small);
  return { plain, skin, old, weave, big, small, skinLayer, oldLayer, weaveLayer, bigShelf, smallShelf, get ready() { return Promise.all(waiting); }, get waiting() { return jobs.length; },
    // uploads wait for their turn: `ms` a frame at most, but always one
    work(ms = 1.5) { const t = performance.now(); while (jobs.length) { jobs.shift()(); if (performance.now() - t > ms) break; } },
    bytes: () => stacks.reduce((a, s) => a + s.w * s.h * s.depth * s.size * 4 / 3, 0) + pictures.bytes(), dispose() { renderer.domElement?.removeEventListener?.('webglcontextrestored', again); all.forEach(t => t.dispose()); names.forEach(n => pictures.drop(n)); own?.dispose(); } };
}
