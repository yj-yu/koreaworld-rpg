// Shaders of the last visit are built on the start screen (public/lib/shader-shelf.js). No browser. node tests/shader-shelf.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNotes, hash, openShelf, storeFor, unpack } from '../public/lib/shader-shelf.js';
import { askShelf } from '../scripts/vite-three-lean.mjs';

const text = (name, n = 400) => Array.from({ length: n }, (_, i) => i === 200 ? `void ${name}() {}` : `float line${i % 90};`).join('\n');
function card() {
  const log = [], alive = new Set(), hear = {};
  return { log, alive, VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, canvas: { addEventListener: (k, f) => { hear[k] = f; }, removeEventListener() {} }, lose: () => hear.webglcontextlost(),
    getExtension: k => (log.push(k), { COMPLETION_STATUS_KHR: 9 }), createProgram() { const p = {}; alive.add(p); return p; }, createShader: type => ({ type }), shaderSource(s, t) { s.text = t; }, compileShader() {},
    attachShader(p, s) { (p.shaders ||= []).push(s.text); }, bindAttribLocation(p, i, n) { p.first = n; }, linkProgram(p) { p.linked = true; log.push('link'); }, flush() {}, getProgramParameter: () => true, deleteShader() {}, deleteProgram(p) { alive.delete(p); } };
}
const shelfOf = saved => ({ saved, async read() { return this.saved && JSON.parse(JSON.stringify(this.saved)); }, async write(d) { this.saved = d; }, async forget() { this.saved = null; } });
const soon = () => new Promise(ok => setTimeout(ok, 5)), never = new Promise(() => {});

{ const n = createNotes(); n.add(text('a'), text('b'), 'position'); const d = JSON.parse(JSON.stringify(n.data())); assert.deepEqual(unpack(d, d.rows[0]), [text('a'), text('b'), 'position']); assert.ok(d.lines.length < 100, 'equal lines are kept once'); }
assert.notEqual(hash(text('a')), hash(text('b')));

const keep = shelfOf(null);
{ // First visit: nothing known, everything is written down once.
  const gl = card(); let end; const s = await openShelf({ gl, hurry: never, done: new Promise(ok => { end = ok; }), keep, pause: async () => {} });
  assert.equal(s.take(gl, text('a'), text('b'), 'position'), undefined);
  s.take(gl, text('a'), text('b'), 'position'); s.take(gl, text('c'), text('d'), ''); s.take(gl, text('old'), text('x'), '');
  assert.equal(s.take({}, text('q'), text('q'), ''), undefined, 'another graphics context');
  end(); await soon(); assert.equal(keep.saved.rows.length, 3);
}
{ // Next visit: built before anybody asks, handed over once, and what nobody asked for is thrown away.
  const gl = card(); let end; const s = await openShelf({ gl, hurry: never, done: new Promise(ok => { end = ok; }), keep, pause: async () => {} });
  await soon(); assert.equal(s.stats.built, 3); assert.ok(gl.log.indexOf('WEBGL_multi_draw') < gl.log.indexOf('link') && gl.log.includes('WEBGL_multi_draw'), 'extensions first');
  const x = s.take(gl, text('a'), text('b'), 'position');
  assert.ok(x.program.linked && x.program.first === 'position'); assert.deepEqual(x.program.shaders, [text('a'), text('b')]);
  assert.equal(s.take(gl, text('a'), text('b'), 'position'), undefined, 'one program for one owner');
  assert.equal(s.take(gl, text('c'), text('d2'), ''), undefined, 'a changed text is built as always');
  end(); await soon(); assert.equal(gl.alive.size, 1, 'unused programs stay on the card'); assert.equal(keep.saved.rows.length, 2);
  assert.equal(s.take(gl, text('c'), text('d'), ''), undefined);
}
{ // A lost context and a text that does not link: never hand over a dead program, never keep the list.
  const gl = card(), s = await openShelf({ gl, hurry: never, done: never, keep, pause: async () => {} });
  await soon(); gl.lose(); assert.equal(s.take(gl, text('a'), text('b'), 'position'), undefined);
  await s.forget(); assert.equal(keep.saved, null);
}
{ // Without storage the game goes on.
  const gl = card(), s = await openShelf({ gl, hurry: never, done: never, keep: { read() { throw Error('private'); } }, pause: async () => {} }).catch(() => 'broken');
  assert.notEqual(s, 'broken');
}
{ // Two renderers share the cache and not the list.
  const kept = new Map(), cache = { match: async k => kept.get(k), put: async (k, r) => { kept.set(k, r); }, delete: async k => kept.delete(k) };
  globalThis.caches = { open: async () => cache };
  const a = storeFor('last'), b = storeFor('other');
  await a.write({ n: 1 }); await b.write({ n: 2 }); await b.forget();
  assert.deepEqual(await a.read(), { n: 1 }); assert.equal(await b.read(), null);
}
const three = askShelf(readFileSync('node_modules/three/src/renderers/webgl/WebGLProgram.js', 'utf8'));
assert.ok(three.indexOf('__koopShelf?.take(') < three.indexOf('gl.linkProgram( program )') && three.split('gl.createProgram()').length === 2);
assert.match(readFileSync('src/zero-hitch.js', 'utf8'), /__koopShelf\?\.forget\(\)/);
console.log('[PASS] shaders of the last visit wait on the shelf');
