// The stacks of clothes start small and grow: nobody loses a picture on the way, and unused ones make room first.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createArt } from '../public/people/art.js';

const src = createArt.toString(); assert(src.length);
let clock = 0; performance.now = () => clock;
const writing = new Set(), released = new Set();
const put = new Map(), gone = new Set(); let bound = null, fail = 0;                 // texture -> layer -> what was written last
const gl = { TEXTURE_2D_ARRAY: 1, TEXTURE0: 2, texSubImage3D: (_, step, x, y, layer, w, h, d, f, t, data) => { assert(layer < bound.image.depth, 'written past the end of the stack'); assert(!released.has(data), 'a growing stack still needed this layer');
  writing.add(data);
  if (!step) put.get(bound).set(layer, data.name); } };
const state = { activeTexture() {}, bindTexture(_, t) { bound = t; }, unbindTexture() {}, pixelStorei() {} };
const renderer = { getContext: () => gl, state, initTexture(t) { if (!put.has(t)) { put.set(t, new Map()); t.addEventListener('dispose', () => gone.add(t)); } }, properties: { get: t => ({ __webglTexture: t }) }, extensions: { has: () => false, get: () => null }, capabilities: { getMaxAnisotropy: () => 1 } };
const pictures = { get: () => ({ t: new THREE.Texture(), ready: Promise.resolve() }), drop() {}, bytes: () => 0, kind: null, levels: async (name, { w, h }) => { if (fail && fail--) throw new Error('offline'); return [{ data: { name }, width: w, height: h }]; },
  releaseLevels(list) {
    for (const { data } of list) {
      assert(!released.has(data), 'released twice');
      released.add(data);
    }
  }
};
const art = createArt({ THREE, renderer, pictures, sizes: { skin: 8, big: 8, bigLayers: 8, small: 8, smallLayers: 16 } }), { small, smallShelf: shelf } = art;
const settle = async () => { for (let i = 0; i < 60; i++) { await new Promise(r => setImmediate(r)); art.work(1e9); } };
const seen = (piece, e) => { assert.equal(put.get(small.c.texture.value).get(e.layer), piece + '-c'); assert.equal(put.get(small.n.texture.value).get(e.layer), piece + '-n'); };

assert.equal(small.c.depth, 4);
const worn = new Map(), wear = n => { const e = shelf.take('p' + n); if (e) worn.set('p' + n, e); return e; };
for (let i = 0; i < 4; i++) wear(i); await settle(); const first = small.c.texture.value;
assert([...worn.values()].every(e => e.ready)); assert.equal(small.c.depth, 4);
wear(4); assert(!worn.get('p4').ready, 'not to be seen before it is there'); assert.equal(small.c.texture.value, first);
await settle(); assert.equal(small.c.depth, 8); assert(gone.has(first), 'the old stack is let go'); for (const [n, e] of worn) { assert(e.ready); seen(n, e); }
// several growths at once, with a file that does not come the first time
fail = 1; for (let i = 5; i < 16; i++) wear(i); await settle();
const missing = [...worn].filter(([, e]) => !e.ready).length; assert(missing <= 1, `${missing} pieces never came`); assert.equal(small.c.depth, 16);
for (const [n, e] of worn) if (e.ready) seen(n, e);
assert.equal(new Set([...worn.values()].map(e => e.layer)).size, 16); assert.equal(shelf.take('p99'), null, 'full');
shelf.give('p1'); const last = shelf.take('p99'); assert(last, 'a full stack gives away what nobody wears'); await settle(); seen('p99', last);

// long unused pictures go before the stack grows
const art2 = createArt({ THREE, renderer, pictures, sizes: { skin: 8, big: 8, bigLayers: 8, small: 8, smallLayers: 16 } }), s2 = art2.smallShelf, settle2 = async () => { for (let i = 0; i < 60; i++) { await new Promise(r => setImmediate(r)); art2.work(1e9); } };
for (let i = 0; i < 4; i++) s2.take('q' + i); await settle2(); s2.give('q0'); clock += 6e4; s2.take('q4'); await settle2(); assert.equal(art2.small.c.depth, 4);
s2.give('q1'); s2.take('q5'); await settle2(); assert.equal(art2.small.c.depth, 8, 'just taken off: kept, and the stack grows');
assert.ok(writing.size > 32);
for (const data of writing) assert.ok(released.has(data), 'missing release for ' + data.name);
console.log('people-pictures-grow: ok');
