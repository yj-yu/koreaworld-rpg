// node tests/phone-memory.mjs
// 1. Instanced buffers of the production build hold only what is drawn, and always the right matrices.
// 2. The texture packer writes blocks that decode to the picture, leaves poor fits alone and follows canvases that are drawn again.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';
import { tables } from '../public/lib/tex-pack.js';

const lean = f => { const id = `node_modules/three/src/renderers/${f}`; return threeLeanPlugin().transform(readFileSync(id, 'utf8'), id).code; };
const load = code => import('data:text/javascript,' + encodeURIComponent(code));
{
  const { WebGLAttributes } = await load(lean('webgl/WebGLAttributes.js')), { WebGLObjects } = await load(lean('webgl/WebGLObjects.js'));
  let bound, sent = 0;
  const gl = {
    ARRAY_BUFFER: 1, FLOAT: 5126, createBuffer: () => ({ data: new Float32Array(0) }), bindBuffer: (t, b) => { bound = b; }, deleteBuffer() {},
    bufferData: (t, a) => { bound.data = Float32Array.from(a); sent += a.length; },
    bufferSubData: (t, at, a, from = 0, n = a.length) => { assert.ok(at / 4 + n <= bound.data.length, 'write past the end'); bound.data.set(a.subarray(from, from + n), at / 4); sent += n; },
  };
  const info = { render: { frame: 0 } }, attributes = WebGLAttributes(gl), objects = WebGLObjects(gl, { get: (o, g) => g, update() {} }, attributes, {}, info);
  const attr = (n, size) => ({ array: new Float32Array(n * size), itemSize: size, version: 0, updateRanges: [], clearUpdateRanges() { this.updateRanges.length = 0; }, __proto__: { onUploadCallback() {} } });
  const mesh = { isInstancedMesh: true, count: 0, geometry: {}, instanceMatrix: attr(1000, 16), instanceColor: attr(1000, 3), hasEventListener: () => true };
  objects.update(mesh); objects.instances(mesh, true);
  assert.equal(attributes.get(mesh.instanceMatrix), undefined, 'a mesh that draws nothing takes no graphics memory');
  let seed = 7; const rnd = n => (seed = Math.imul(seed, 48271) >>> 0) % n;
  const first = {};
  for (let i = 0; i < 4000; i++) {
    info.render.frame++;
    for (const a of [mesh.instanceMatrix, mesh.instanceColor]) if (rnd(3) === 0) {
      const from = rnd(900), n = 1 + rnd(100);
      if (rnd(2)) { for (let k = 0; k < n * a.itemSize; k++) a.array[from * a.itemSize + k] = rnd(1e6); a.updateRanges.push({ start: from * a.itemSize, count: n * a.itemSize }); }
      else for (let k = 0; k < a.array.length; k += 7) a.array[k] = rnd(1e6);
      a.version++;
    }
    mesh.count = i < 100 ? rnd(40) : rnd(i < 3000 ? 300 : 1001);
    objects.update(mesh);
    if (rnd(4) === 0) mesh.count = rnd(1001); // a level of detail step just before the draw
    objects.instances(mesh, true);
    if (mesh.count) for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
      const d = attributes.get(a), n = mesh.count * a.itemSize;
      first[a.itemSize] ??= d.buffer; assert.equal(d.buffer, first[a.itemSize], 'growing keeps the buffer object, or vertex array objects would point at the old one');
      assert.ok(d.buffer.data.length >= n);
      for (let k = 0; k < n; k += 5) assert.equal(d.buffer.data[k], a.array[k], `step ${i}`);
    }
  }
  const quiet = { ...mesh, count: 40, geometry: {}, instanceMatrix: attr(32000, 16), instanceColor: null };
  sent = 0; objects.update(quiet); assert.ok(attributes.get(quiet.instanceMatrix).buffer.data.length < 70 * 16 && sent < 70 * 16);
  const dropped = attr(50, 16); dropped.onUploadCallback = function () { this.array = new Float32Array(0); };
  const once = { ...mesh, count: 10, geometry: {}, instanceMatrix: dropped, instanceColor: null };
  objects.update(once); once.count = 50; objects.instances(once, true);
  assert.equal(attributes.get(dropped).buffer.data.length, 800, 'a mesh that drops its own copy is uploaded whole');
  const full = attr(5000, 16), matrices = full.array;
  let reads = 0, uploads = 0;
  full.onUploadCallback = () => { uploads++; };
  Object.defineProperty(full, 'array', { get() { reads++; return matrices; } });
  attributes.instances(full, gl.ARRAY_BUFFER, 10, false);
  assert.equal(attributes.get(full).buffer.data.at(-1), 1);
  reads = 0;
  attributes.instances(full, gl.ARRAY_BUFFER, 5000, true);
  attributes.instances(full, gl.ARRAY_BUFFER, 5000, false);
  assert.equal(reads, 0, 'a new pass or count does not scan an unchanged full buffer');
  matrices.fill(0, 0, 16); matrices[28] = 7; full.version++;
  attributes.instances(full, gl.ARRAY_BUFFER, 5000, false);
  assert.equal(uploads, 2);
  assert.equal(attributes.get(full).buffer.data[15], 1, 'empty matrices are still filled on a later upload');
  assert.equal(attributes.get(full).buffer.data[28], 7);
}
{ // A large room is not filled at the start. Slots nobody set still read, and arrive, as identity matrices.
  const id = 'node_modules/three/src/objects/InstancedMesh.js', url = f => new URL('../node_modules/three/src/' + f, import.meta.url).href;
  const code = threeLeanPlugin().transform(readFileSync(id, 'utf8'), id).code.replace(/from '\.\.\/([^']+)'/g, (_, f) => `from '${url(f)}'`).replace(/from '\.\/([^']+)'/g, (_, f) => `from '${url('objects/' + f)}'`);
  const [{ InstancedMesh }, { Matrix4, BoxGeometry }] = await Promise.all([load(code), import(url('Three.Core.js'))]);
  const big = new InstancedMesh(new BoxGeometry(), null, 5000), few = new InstancedMesh(new BoxGeometry(), null, 10), m = new Matrix4();
  assert.ok(big.instanceMatrix.array.every(v => v === 0)); assert.equal(few.instanceMatrix.array[9 * 16 + 15], 1);
  assert.ok(big.getMatrixAt(4000, m).equals(new Matrix4()));
  big.setMatrixAt(3, m.makeTranslation(5, 6, 7)); big.setMatrixAt(4, m.makeScale(0, 0, 0)); big.count = 6; big.computeBoundingSphere();
  assert.ok(Number.isFinite(big.boundingSphere.radius));
  const { WebGLAttributes } = await load(lean('webgl/WebGLAttributes.js')); let sent;
  const at = WebGLAttributes({ FLOAT: 5126, createBuffer: () => ({}), bindBuffer() {}, bufferData(t, a) { sent = a.slice(); }, bufferSubData(t, o, a, from, n) { sent.set(a.subarray(from, from + n), o / 4); } });
  at.instances(big.instanceMatrix, 1, 6, false);
  const slot = i => new Matrix4().fromArray(sent, i * 16);
  assert.ok(slot(0).equals(new Matrix4()) && slot(5).equals(new Matrix4()) && slot(3).equals(new Matrix4().makeTranslation(5, 6, 7)) && slot(4).equals(new Matrix4().makeScale(0, 0, 0)));
  assert.equal(big.instanceMatrix.array[4999 * 16], 0, 'the rest of the room stays untouched');
}
assert.match(lean('webgl/WebGLTextures.js'), /__koopTexUp\.push/);
assert.match(lean('webgl/WebGLShadowMap.js'), /new WebGLRenderTarget\( _shadowMapSize\.x, _shadowMapSize\.y, \{ format: 1028 \} \);/);
{ // still shapes: unit normals and colours from 0 to 1 travel in tighter numbers, anything else and anything rewritten stays plain
  const { WebGLAttributes } = await load(lean('webgl/WebGLAttributes.js'));
  let last; const gl = { ARRAY_BUFFER: 1, FLOAT: 5126, SHORT: 5122, UNSIGNED_SHORT: 5123, INT_2_10_10_10_REV: 36255, STATIC_DRAW: 35044, createBuffer: () => ({}), bindBuffer(t, b) { last = b; }, bufferData(t, a) { last.data = a.slice(); }, bufferSubData(t, o, a) { last.data.set(a); } };
  const at = WebGLAttributes(gl), n = 300, unit = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = i * 2.4, y = 1 - 2 * i / (n - 1), r = Math.sqrt(1 - y * y); unit.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3); col.set([i / (n - 1), .02, 1], i * 3); }
  const { BufferAttribute } = await import('three'), send = (array, name) => { const b = new BufferAttribute(array, 3); at.update(b, 1, name); return [b, at.get(b)]; };
  const [normal, N] = send(unit, 'normal'), [, C] = send(col, 'color');
  assert.ok(N.tight && N.type === gl.INT_2_10_10_10_REV && N.buffer.data.byteLength === n * 4 && N.bytesPerElement * 4 === 4);
  const axis = (v, s) => Math.max(-1, (v << (22 - s) >> 22) / 511);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(axis(N.buffer.data[i], k * 10) - unit[i * 3 + k]) < .00099, 'normal ' + i);
  assert.ok(C.tight && C.type === gl.UNSIGNED_SHORT && C.buffer.data.length === n * 4 && C.bytesPerElement * 4 === 8);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(C.buffer.data[i * 4 + k] / 65535 - col[i * 3 + k]) < 8e-6);
  const coded = col.slice(); coded[500] = 1.07; const long = unit.slice(); long[4] += .2;
  for (const [a, name] of [[coded, 'color'], [long, 'normal'], [unit, 'position'], [new Float32Array(30), 'color']]) { const d = send(a, name)[1]; assert.ok(!d.tight && d.type === gl.FLOAT && d.buffer.data.length === a.length, name); }
  const { epoch } = at.forms; unit[0] = 5; normal.needsUpdate = true; at.update(normal, 1, 'normal');
  assert.ok(!N.tight && N.type === gl.FLOAT && N.bytesPerElement === 4 && N.buffer.data[0] === 5 && at.forms.epoch === epoch + 1, 'a rewritten shape goes back to plain numbers and old drawing setups end');
  assert.match(lean('webgl/WebGLGeometries.js'), /attributes\.update\( geometryAttributes\[ name \], gl\.ARRAY_BUFFER, name \)/);
  assert.match(lean('webgl/WebGLBindingStates.js'), /attribute\.tight \? 4 : geometryAttribute\.itemSize/);
}
{ // a built program lets go of the text of its shaders: after the error check has read it, before the shaders are marked for deletion
  const c = lean('webgl/WebGLProgram.js'), at = t => { const i = c.indexOf(t); assert.ok(i > 0 && c.indexOf(t, i + 1) < 0, t); return i; };
  const checked = at('programLog: programLog');
  for (const s of ['glVertexShader', 'glFragmentShader']) { const cut = at(`gl.shaderSource( ${s}, '' );`); assert.ok(checked < cut && cut < at(`gl.deleteShader( ${s} );`)); }
}
{
  const t = tables(); // every endpoint level is within one step of what was asked
  for (let v = 0; v < 256; v++) { assert.ok(Math.abs(t[v * 4 + 2] - v) <= 1); assert.ok(Math.abs(t[(512 + v) * 4 + 2] - v) <= 1); }
}
{ // A city builder keeps no index of the whole city. One of 13,000 road pieces took 16 MB in every builder.
  const { setFlagsFromString } = await import('node:v8'), { runInNewContext } = await import('node:vm');
  setFlagsFromString('--expose_gc'); const gc = runInNewContext('gc');
  const { roadWorker, manifest } = await import('../scripts/lib/seoul-road-worker.mjs'), { haloRoadSegs } = await import('../src/streamer.js');
  const haloRoads = haloRoadSegs(manifest.mapRoads); assert.ok(haloRoads.length > 5e4, 'no road pieces to test with');
  // The usual survey skips tiles without a major bridge. Ask
  // for all pavement so the same four street meshes still reach the builder.
  const build = await roadWorker({ haloRoads, observePavement() {} }), held = () => { gc(); gc(); return process.memoryUsage().heapUsed / 2 ** 20; };
  const before = held();
  for (const [x, z] of [[2, 1], [2, -1], [4, -3], [8, 5]]) assert.ok((await build(x, z))?.road?.idx?.length, `a street tile at ${x},${z}`);
  const more = held() - before;
  assert.ok(more < 9, `a builder holds ${more.toFixed(1)} MB more after four tiles`);
  console.log(`city builder ok, ${more.toFixed(1)} MB after four tiles`);
}
{ // Phones: two builders make the first tiles, one leaves, the other is swapped for a fresh one. No tile is ever dropped or left waiting.
  const { restBuilders, USED, PILE } = await import('../src/builder-rest.js'), gone = [], made = [];
  const one = n => { const b = { n, done: 0, busy: 0 }; b.ready = new Promise(r => { b.start = r; }); b.w = { terminate: () => { assert.equal(b.busy, 0, 'a tile was in hand'); gone.push(n); } }; return b; };
  const workers = [one('a'), one('b')], names = () => workers.map(b => b.n).join(); let quiet = false, step;
  const real = globalThis.setInterval; globalThis.setInterval = f => { step = f; };
  try { restBuilders(workers, () => { made.push(one('new' + made.length)); return made.at(-1); }, () => quiet); } finally { globalThis.setInterval = real; }
  const run = async n => { while (n--) { step(); await null; } };
  workers[0].busy = workers[1].busy = 2; workers[0].done = 5; await run(9); assert.equal(names(), 'a,b', 'both stay while tiles are made');
  workers[0].busy = 0; workers[1].busy = 1; await run(3); assert.deepEqual([names(), gone], ['b', ['a']], 'the free one leaves');
  await run(2); assert.deepEqual([made.length, names()], [1, 'b'], 'the old one works until the new one is ready');
  made[0].start(); await null; await run(3); assert.equal(names(), 'b', 'nor does it go with a tile in hand');
  workers[0].busy = 0; await run(1); assert.deepEqual([names(), gone], ['new0', ['a', 'b']]);
  workers[0].busy = PILE; await run(1); assert.equal(made.length, 1, 'a short pile calls nobody');
  await run(1); made[1].start(); await null; await run(1); assert.equal(names(), 'new0,new1', 'a lasting pile brings the second one');
  workers[0].busy = 0; workers[0].done = USED; await run(3); assert.equal(names(), 'new1', 'and it leaves again');
  workers[0].done = USED; await run(20); assert.equal(made.length, 2, 'no swap while tiles wait');
  quiet = true; await run(10); assert.equal(made.length, 3); made[2].start(); await null; await run(30);
  assert.deepEqual([names(), made.length], ['new2', 3], 'a fresh one stays');
  // A fast flight: the second one goes as soon as its hands are empty, and does not come back before the flight slows down.
  workers.push(one('second')); quiet = false; workers[0].busy = workers[1].busy = 2; globalThis.__koopRush = true;
  try {
    await run(3); assert.equal(workers.length, 2, 'never with a tile in hand');
    workers[1].busy = 0; await run(1); assert.equal(names(), 'new2');
    workers[0].busy = PILE; workers[0].done = 0; await run(9); assert.deepEqual([names(), made.length], ['new2', 3], 'a pile calls nobody');
  } finally { delete globalThis.__koopRush; }
  await run(2); made[3].start(); await null; await run(1); assert.equal(names(), 'new2,new3', 'and then it does');
}
{ // The tree worker leaves when idle, never with a job open, and reads the trees again when it comes back.
  const realT = globalThis.setTimeout, realC = globalThis.clearTimeout, W0 = globalThis.Worker, O0 = globalThis.OffscreenCanvas; let due = [];
  const later = () => { const d = due; due = []; for (const x of d) if (x.f) x.f(); }, all = [], settle = () => new Promise(ok => setImmediate(ok));
  class Fake { constructor() { this.got = []; this.gone = false; all.push(this); } postMessage(m) { assert(!this.gone, 'asked after it left'); this.got.push(m); } terminate() { this.gone = true; } }
  globalThis.setTimeout = f => { const t = { f }; due.push(t); return t; }; globalThis.clearTimeout = t => { if (t) t.f = null; };
  const oldPage = globalThis.document;
  const page = globalThis.document = Object.assign(new EventTarget(), { hidden: false });
  globalThis.Worker = Fake; globalThis.OffscreenCanvas ||= class {};
  try {
    const { treeWork } = await import('../public/props-ext/street-tree-work.js'), work = treeWork(), reply = (w, k, v) => w.onmessage({ data: [w.got[k][0], v] });
    const heads = work.run('open', 'trees.bin'); await settle(); reply(all[0], 0, ['h']); assert.deepEqual(await heads, ['h']);
    const g = work.run('grow', 'plan', 'close'); await settle(); later(); assert(!all[0].gone, 'a tree is growing'); reply(all[0], 1, 'tree'); assert.equal(await g, 'tree');
    later(); assert(!all[0].gone, 'no teardown while playing');
    page.hidden = true; page.dispatchEvent(new Event('visibilitychange'));
    assert(all[0].gone, 'the idle tree worker leaves in the background');
    page.hidden = false;
    const two = [work.run('grow', 'gink', 'close'), work.run('grow', 'zelk', 'close')]; await settle();
    assert.equal(all.length, 2, 'one comes back for both'); assert.deepEqual(all[1].got.map(m => m[1]), ['open'], 'and reads the trees first');
    page.hidden = true; page.dispatchEvent(new Event('visibilitychange'));
    assert(!all[1].gone, 'never terminate while reading the tree book');
    reply(all[1], 0, ['h']); await settle(); assert.deepEqual(all[1].got.map(m => m[2]), ['trees.bin', 'gink', 'zelk']); reply(all[1], 1, 'a'); reply(all[1], 2, 'b'); assert.deepEqual(await Promise.all(two), ['a', 'b']);
    later(); assert(all[1].gone);
    const bark = work.run('picture', 'bark.webp'); await settle();
    assert.deepEqual(all[2].got.map(m => m[1]), ['picture'], 'a refill needs no tree book');
    const stopped = assert.rejects(bark, /street tree worker/);
    work.close(); await stopped;
    assert(all[2].gone);
    reply(all[2], 0, null); // already queued when the scene left
    await assert.rejects(work.run('picture', 'late.webp'), /closed/);

  } finally { if (oldPage) globalThis.document = oldPage; else delete globalThis.document; Object.assign(globalThis, { setTimeout: realT, clearTimeout: realC }); W0 ? globalThis.Worker = W0 : delete globalThis.Worker; O0 ? globalThis.OffscreenCanvas = O0 : delete globalThis.OffscreenCanvas; }
  console.log('resting tree worker ok');
}
console.log('instanced buffers ok');

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] texture packer: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  r.setHeader('content-type', 'text/javascript'); r.end(readFileSync('public/lib/tex-pack.js'));
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const bc7 of [false, true]) {
  const out = await page.evaluate(async bc7 => {
    const M = await import('/tex-pack.js'), cv = document.createElement('canvas'), gl = cv.getContext('webgl2'), T = gl.TEXTURE_2D;
    if (!gl.getExtension(bc7 ? 'EXT_texture_compression_bptc' : 'WEBGL_compressed_texture_astc')) return null;
    const props = new Map(), up = [], unpack = new Map();
    let polls = 0, reads = 0;
    const readBuffer = gl.getBufferSubData.bind(gl);
    gl.getBufferSubData = (...args) => { reads++; return readBuffer(...args); };
    const get = gl.getProgramParameter.bind(gl);
    gl.getProgramParameter = (p, k) => { if (k === 0x91b1) polls++; return get(p, k); };
    const original = {};
    let target = original, face = 4, mip = 2;
    const renderer = {
      getContext: () => gl, properties: { has: t => props.has(t), get: t => props.get(t) },
      initTexture(t) { if (!props.has(t)) throw Error('missing sheet'); },
      resetState() { unpack.clear(); target = null; face = mip = 0; },
      state: { pixelStorei(k, v) { unpack.set(k, v); gl.pixelStorei(k, v); } },
      setRenderTarget(t, f, l) { target = t; face = f; mip = l; },
      getRenderTarget: () => target, getActiveCubeFace: () => face, getActiveMipmapLevel: () => mip
    };
    const upload = (t, w, h, paint) => {
      const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set(paint(i % w, i / w | 0), i * 4);
      if (!props.has(t)) props.set(t, { __webglTexture: gl.createTexture() });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, props.get(t).__webglTexture);
      gl.texImage2D(T, 0, t.colorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(T);
      up.push([t, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1]); t.size = [w, h]; t.source = { version: ++version };
    };
    const read = t => { // what a shader sees, including the sRGB conversion
      const [w, h] = t.size, r = gl.createTexture(), f = gl.createFramebuffer(), p = gl.createProgram();
      const array = t.layer != null, fragment = array
        ? 'uniform highp sampler2DArray s;uniform ivec2 at;out vec4 o;void main(){o=texelFetch(s,ivec3(ivec2(gl_FragCoord),at.x),at.y);}'
        : 'uniform sampler2D s;out vec4 o;void main(){o=texelFetch(s,ivec2(gl_FragCoord),0);}';
      for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;' + fragment]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); gl.deleteShader(x); }
      gl.linkProgram(p); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, r); gl.texStorage2D(T, 1, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, r, 0); gl.viewport(0, 0, w, h);
      if (array) gl.uniform2i(gl.getUniformLocation(p, 'at'), t.layer, t.lod);
      gl.bindTexture(array ? gl.TEXTURE_2D_ARRAY : T, props.get(t).__webglTexture); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteTexture(r); gl.deleteFramebuffer(f); gl.deleteProgram(p); return d;
    };
    const off = (a, b) => { let e = 0; for (let i = 0; i < a.length; i++) e += (a[i] - b[i]) ** 2; return Math.sqrt(e / a.length); };
    let version = 0; const smooth = { name: 'smooth', colorSpace: 'srgb' }, holes = { name: 'holes', colorSpace: '' }, packed = { name: 'packed', colorSpace: '' }, noise = { name: 'noise', colorSpace: '' };
    let s = 1; const rnd = () => (s = Math.imul(s, 48271) >>> 0) >>> 24;
    const [sw, sh] = bc7 ? [204, 132] : [202, 130], wide = { name: 'wide', colorSpace: 'srgb' }; // BC7 takes whole blocks only
    upload(smooth, sw, sh, (x, y) => [x, y, 128 + 60 * Math.sin(x / 9), 255]);
    upload(holes, 128, 128, (x, y) => [200, x, 40, Math.hypot(x - 64, y - 64) < 40 ? 255 : 0]);
    upload(packed, 128, 128, (x, y) => [128 + 90 * Math.sin(x / 5), 128 + 90 * Math.cos(y / 6), (x * y >> 5) & 127, 255]); // three unrelated channels
    upload(noise, 128, 128, () => [rnd(), rnd(), rnd(), 255]);
    upload(wide, 1152, 1024, (x, y) => [x >> 3, y >> 3, 60 + 60 * Math.sin((x + y) / 40), 255]); // more blocks than one turn takes
    const all = [smooth, holes, packed, noise, wide], before = all.map(read), stats = M.start(renderer, globalThis.__koopTexUp = up, { rest: 0, bc7 });
    const rest = async () => { const t0 = performance.now(); while (stats.waiting() && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 20)); };
    await rest();
    for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_IMAGES])
      if (unpack.get(k) !== 0) throw Error('missing unpack default ' + k);
    if (reads !== 2) throw Error('expected only initial quality and decode checks, got ' + reads);
    const history = stats.list;
    if (reads !== 3 || !history.every(row => Number.isFinite(row[3]) && (row[3] >= 30) === row[4])) throw Error('unexpected quality log ' + JSON.stringify(history));
    if (target !== original || face !== 4 || mip !== 2) throw Error('encoder lost the active render target');
    const initial = polls;
    stats.step(); stats.step();
    if (polls !== initial) throw Error('idle encoder polled GL');
    const after = all.map((t, i) => off(before[i], read(t))), list = stats.list.map(l => [l[0], l[4]]);
    up.push([holes, 128, 128, 8]); await rest(); // the same picture uploaded by a second renderer
    upload(smooth, sw, sh, () => [250, 0, 0, 255]); const again = read(smooth)[0]; await rest(); const red = read(smooth);
    // Without its first two levels: the texture is a quarter as wide and holds the same small levels.
    const large = { name: 'large', colorSpace: 'srgb' }; upload(large, 256, 192, (x, y) => [x, y, 128 + 60 * Math.sin(x / 19), 255]);
    const level = (t, l, w, h) => { // as a shader sees it when the texture starts at that level
      const base = v => { gl.bindTexture(T, props.get(t).__webglTexture); gl.texParameteri(T, gl.TEXTURE_BASE_LEVEL, v); }, view = { size: [w, h] };
      props.set(view, props.get(t)); base(l); const d = read(view); base(0); return d;
    };
    const third = level(large, 2, 64, 48), skipped = [await stats.now(large, 2), off(third, level(large, 0, 64, 48)), await stats.now(large, 2)];
    // A sheet of fixed storage with cells that are drawn again: every level must equal the one of a whole sheet drawn anew.
    const cell = (hue, word) => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = `hsl(${hue} 60% 35%)`; g.fillRect(0, 0, 128, 32); g.fillStyle = '#fff'; g.font = '20px Arial, sans-serif'; g.fillText(word, 6, 23); return c; };
    const sheet = (t, cells) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); cells.forEach((k, i) => g.drawImage(k, (i & 1) * 128, (i >> 1) * 32));
      props.set(t, { __webglTexture: gl.createTexture() }); gl.bindTexture(T, props.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); t === names ? (gl.texStorage2D(T, 9, gl.SRGB8_ALPHA8, 256, 256), gl.texSubImage2D(T, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c)) : gl.texImage2D(T, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(T); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    };
    const words = Array.from({ length: 16 }, (_, i) => cell(i * 20, 'Road ' + i)), names = Object.assign(new EventTarget(), { name: 'names', colorSpace: 'srgb', image: { width: 256, height: 256 } }), want = { name: 'want', colorSpace: 'srgb', image: names.image };
    // Count even objects abandoned before their first bind. Failed packing must keep the original alone.
    const live = new Set(), fixed = [], storage = gl.texStorage2D.bind(gl);
    for (const kind of ['Texture', 'Framebuffer']) {
      const make = gl['create' + kind].bind(gl), drop = gl['delete' + kind].bind(gl);
      gl['create' + kind] = () => { const h = make(); live.add(h); return h; };
      gl['delete' + kind] = h => { live.delete(h); drop(h); };
    }
    const only = (...kept) => { if (live.size !== kept.length || kept.some(t => !live.has(t))) throw Error('unexpected live textures or framebuffers: ' + live.size); };
    gl.copyTexImage2D = () => { throw Error('reallocated storage while copying a texture'); };
    gl.texStorage2D = (t, n, fmt, w, h) => { if (fmt === gl.SRGB8_ALPHA8) fixed.push([n, w, h].join('x')); storage(t, n, fmt, w, h); };
    const prior = reads;
    sheet(names, words); const old = props.get(names).__webglTexture, write = await stats.cells(names, 128, 32);
    noise.image = { width: 128, height: 128 };
    const originalNoise = props.get(noise).__webglTexture;
    if (await stats.sheet(noise) || props.get(noise).__webglTexture !== originalNoise) throw Error('replaced a noisy sheet');
    if (reads !== prior) throw Error('sheet read its score before inspection');
    const records = stats.list.slice(-2);
    for (const [i, name] of [names.name, noise.name].entries()) {
      const row = records[i];
      if (row[0] !== name || !Number.isFinite(row[3]) || (row[3] >= 30) !== row[4] || row[4] !== (i === 0)) throw Error('wrong sheet score ' + row);
    }
    if (reads !== prior + 1) throw Error('expected one page of quality scores');
    const next = [...words]; next[5] = cell(200, 'New name'); next[14] = cell(90, 'Other'); sheet(want, next);
    for (const i of [5, 14]) if (!write(next[i], (i & 1) * 128, 224 - (i >> 1) * 32)) throw Error('lost a live road sign');
    const cells = Array.from({ length: 9 }, (_, l) => off(level(names, l, 256 >> l, 256 >> l), level(want, l, 256 >> l, 256 >> l)));
    gl.bindTexture(T, props.get(names).__webglTexture); cells.push(gl.isTexture(old), gl.getTexParameter(T, gl.TEXTURE_WRAP_S) === gl.MIRRORED_REPEAT);
    if (fixed.splice(0).sort().join() !== '6x32x32,8x128x32,9x256x256') throw Error('road sign storage was not allocated once per mip chain');
    names.dispatchEvent(new Event('dispose'));
    if (write(words[0], 0, 0)) throw Error('wrote to a retired sheet');
    const reference = props.get(want).__webglTexture;
    gl.deleteTexture(props.get(names).__webglTexture); only(reference);
    // The layers of an array.
    const A = gl.TEXTURE_2D_ARRAY, walls = { name: 'walls', colorSpace: '', image: { width: 128, height: 128, depth: 2 } }, pix = new Uint8Array(128 * 128 * 8).map((_, i) => 128 + 90 * Math.sin((i >> 2) / (i < 65536 ? 7 : 1000)) * (i % 4 === 3 ? 0 : 1));
    for (let i = 3; i < pix.length; i += 4) pix[i] = 255;
    props.set(walls, { __webglTexture: gl.createTexture() }); gl.bindTexture(A, props.get(walls).__webglTexture); gl.texStorage3D(A, 8, gl.RGBA8, 128, 128, 2); gl.texSubImage3D(A, 0, 0, 0, 0, 128, 128, 2, gl.RGBA, gl.UNSIGNED_BYTE, pix); gl.generateMipmap(A);
    const stacked = await stats.stack(walls); gl.bindTexture(A, props.get(walls).__webglTexture); const format = gl.getTexParameter(A, gl.TEXTURE_IMMUTABLE_LEVELS);
    gl.deleteTexture(props.get(walls).__webglTexture); only(reference);
    const repacked = stats.list.length;
    if (await stats.cells(noise, 64, 32) || props.get(noise).__webglTexture !== originalNoise) throw Error('lost the uncompressed sign fallback');
    const check = gl.checkFramebufferStatus.bind(gl);
    gl.checkFramebufferStatus = () => gl.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
    try {
      if (await stats.cells(want, 128, 32) || props.get(want).__webglTexture !== reference || !gl.isTexture(reference)) throw Error('adopted a sheet after setup failed');
      if (fixed.splice(0).length !== 2) throw Error('expected a failure after allocating both temporary textures');
    } finally { gl.checkFramebufferStatus = check; }
    gl.deleteTexture(reference); only();
    // Each facade has its own colour and gradient. Compare every mip as sampled, including the final 1x1.
    const colour = { name: 'facades', colorSpace: 'srgb', image: walls.image };
    for (let i = 0; i < pix.length; i += 4) pix.set([i < 65536 ? 210 : 32, 64 + ((i >> 3) & 63), i < 65536 ? 24 : 220, 255], i);
    const facades = () => {
      const tex = gl.createTexture(); props.set(colour, { __webglTexture: tex }); gl.bindTexture(A, tex);
      gl.texStorage3D(A, 8, gl.SRGB8_ALPHA8, 128, 128, 2); gl.texSubImage3D(A, 0, 0, 0, 0, 128, 128, 2, gl.RGBA, gl.UNSIGNED_BYTE, pix); gl.generateMipmap(A);
      return tex;
    };
    const sample = (layer, lod) => read(Object.assign(colour, { layer, lod, size: [128 >> lod, 128 >> lod] }));
    const source = facades(), originals = [0, 1].map(layer => Array.from({ length: 8 }, (_, lod) => sample(layer, lod)));
    if (off(originals[0][7], originals[1][7]) < 60 || !await stats.stack(colour) || gl.isTexture(source)) throw Error('sRGB layers missing');
    if (fixed.splice(0).join() !== '8x128x128') throw Error('expected one sRGB staging texture for both layers');
    for (const [layer, levels] of originals.entries()) for (const [lod, pixels] of levels.entries()) {
      const rms = off(pixels, sample(layer, lod));
      if (!(rms < 2)) throw Error('sRGB layer ' + layer + ', mip ' + lod + ', RMS ' + rms);
    }
    gl.deleteTexture(props.get(colour).__webglTexture); only();
    const superseded = facades(), compiling = stats.stack(colour);
    await Promise.resolve(); // first layer submitted, before the asynchronous quality check
    const replacement = facades(); gl.deleteTexture(superseded);
    if (await compiling || props.get(colour).__webglTexture !== replacement) throw Error('replaced a newer array');
    gl.deleteTexture(replacement); only();
    // Restoring a context creates a new upload queue, even if the renderer has not retired the old handles yet.
    const retiring = facades(), pendingStack = stats.stack(colour);
    await Promise.resolve();
    globalThis.__koopTexUp = [];
    if (await pendingStack || props.get(colour).__webglTexture !== retiring || !gl.isTexture(retiring)) throw Error('adopted a stack from a retired upload queue');
    globalThis.__koopTexUp = up;
    gl.deleteTexture(retiring); only();
    // If even the last layer fails the quality check, keep the original array intact.
    for (let i = pix.length / 2; i < pix.length; i += 4) pix.set([rnd(), rnd(), rnd(), 255], i);
    const rough = facades();
    if (await stats.stack(colour) || props.get(colour).__webglTexture !== rough || !gl.isTexture(rough)) throw Error('replaced a partly rejected stack');
    gl.deleteTexture(rough); only();
    // The blocks as bytes: sent level by level they must give the same texture as the packed one.
    const encoder = M.createEncoder(gl, { bc7 }), plain = { name: 'plain', colorSpace: 'srgb' }, twin = { size: [128, 128] };
    while (!encoder.ready()) await new Promise(r => setTimeout(r, 20));
    const complete = polls;
    encoder.ready(); encoder.ready();
    if (polls !== complete) throw Error('ready shader polled again');
    upload(plain, 128, 128, (x, y) => [x, y, 90, 255]); up.length = 0;
    const room = stats.array(128, 2, true), firstRead = reads;
    for (const [image, layer, accept] of [[plain, 0, true], [noise, 1, false]]) {
      const task = room.put(image, layer);
      while (!task.done()) await new Promise(r => setTimeout(r, 5));
      if (task.finish() !== accept) throw Error('wrong quality decision for ' + image.name);
    }
    if (reads !== firstRead) throw Error('array layers read back their scores');
    // The block can leave between two encoding turns. The second turn must
    // not bind a released source or leave a rejected layer in the atlas.
    const moved = { name: 'moved', colorSpace: 'srgb' };
    const big = stats.array(1024, 1, true);
    upload(moved, 1024, 1024, () => [128, 80, 50, 255]); up.length = 0;
    const pending = big.put(moved, 0);
    gl.deleteTexture(props.get(moved).__webglTexture); props.delete(moved);
    if (!pending.done() || pending.finish() || !pending.stale || gl.getError()) throw Error('encoding continued after removal');
    gl.deleteTexture(big.tex);
    upload(moved, 128, 128, () => [128, 80, 50, 255]); up.length = 0;
    const retired = room.put(moved, 1);
    while (!retired.done()) await new Promise(r => setTimeout(r, 5));
    const obsolete = props.get(moved).__webglTexture;
    props.delete(moved); upload(moved, 128, 128, () => [60, 140, 80, 255]); up.length = 0;
    gl.deleteTexture(obsolete);
    if (retired.finish() || !retired.stale) throw Error('committed a replaced source');
    const retry = room.put(moved, 1);
    while (!retry.done()) await new Promise(r => setTimeout(r, 5));
    if (!retry.finish() || retry.stale || reads !== firstRead || gl.getError()) throw Error('layer not reusable');
    gl.deleteTexture(props.get(moved).__webglTexture);
    const changed = room.put(plain, 1);
    while (!changed.done()) await new Promise(r => setTimeout(r, 5));
    const limit = stats.limit; stats.limit = 0;
    if (changed.finish() || reads !== firstRead + 1) throw Error('ignored a new quality limit');
    stats.limit = limit;
    gl.deleteTexture(room.tex);
    const e = encoder.encode(props.get(plain).__webglTexture, 128, 128, 8, true, 'bytes'); while (!e.done()) await new Promise(r => setTimeout(r, 5));
    e.finish(); props.set(twin, { __webglTexture: gl.createTexture() }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, props.get(twin).__webglTexture);
    e.levels.forEach((l, i) => gl.compressedTexImage2D(T, i, encoder.format(true), l.width, l.height, 0, l.data));
    // A context can report no samples even when the measured error passes the limit.
    // Require numeric decisions for both this texture and the next one in that context.
    const getQuery = gl.getQueryParameter.bind(gl);
    let decisions = 0;
    gl.getQueryParameter = (q, k) => {
      if (k === gl.QUERY_RESULT) { decisions++; return 0; }
      return getQuery(q, k);
    };
    const fallback = M.createEncoder(gl, { bc7, scores() { throw Error('unverified score'); } });
    while (!fallback.ready()) await new Promise(r => setTimeout(r, 20));
    for (let i = 0; i < 2; i++) {
      const task = fallback.encode(props.get(plain).__webglTexture, 128, 128, 8, true, 'new', 0, M.LIMIT);
      while (!task.done()) await new Promise(r => setTimeout(r, 5));
      if (!task.finish() || task.error > M.LIMIT) throw Error('numeric fallback lost a good texture');
      gl.deleteTexture(task.tex);
    }
    if (decisions !== 1) throw Error('unexpected fallback query count ' + decisions);
    gl.getQueryParameter = getQuery;
    const bytes = [encoder.name, e.levels.length, ...[0, 2, 4].map(l => off(level(plain, l, 128 >> l, 128 >> l), level(twin, l, 128 >> l, 128 >> l)))];
    const existing = [...live];
    sheet(names, words);
    const retiredWriter = await stats.cells(names, 128, 32);
    if (!retiredWriter || stats.list.length !== repacked + 5) throw Error('unexpected packing history');
    // A departed texture need not wait for another turn of the encoder. One more
    // upload can arrive just before context loss, before the timer can drain it.
    stats.paused = true;
    const queuedPicture = new EventTarget();
    props.set(queuedPicture, props.get(names));
    up.push([queuedPicture, 128, 128, 8]);
    stats.step();
    if (stats.waiting() !== 1) throw Error('missing queued picture');
    props.delete(queuedPicture); queuedPicture.dispatchEvent(new Event('dispose'));
    if (stats.waiting()) throw Error('kept a disposed picture');
    up.push([names, 128, 128, 8]);
    stats.stop();
    if (stats.waiting() || up.length) throw Error('stopped packer kept an upload');
    only(...existing, props.get(names).__webglTexture);
    if (retiredWriter(words[0], 0, 0)) throw Error('wrote a cell after stopping the packer');
    return { bytes, cells, stacked, format, skipped, list, after, saved: stats.saved, again, red: [...red.subarray(0, 4)], repacked, gl: gl.getError() };
  }, bc7);
  if (!out) console.log(`[SKIP] texture packer: no ${bc7 ? 'BC7' : 'ASTC'} here`);
  else {
    assert.deepEqual(out.list, [['smooth', true], ['holes', true], ['packed', true], ['noise', false], ['wide', true]]);
    assert.ok(out.after[0] < 1.5 && out.after[1] < 1.5 && out.after[2] < 6, 'packed pictures look the same: ' + out.after);
    assert.equal(out.after[3], 0, 'a picture that would suffer stays whole');
    assert.ok(out.saved > 100000);
    assert.ok(out.cells.slice(0, 9).every((e, l) => e < (l < 5 ? 5 : 14)), 'cells drawn into a packed sheet: ' + out.cells); assert.deepEqual(out.cells.slice(9), [false, true]);
    assert.deepEqual(out.bytes.slice(0, 2), [bc7 ? 'bc7-rgba' : 'astc-4x4', 8]); assert.ok(out.bytes.slice(2).every(x => x < 2), 'blocks as bytes: ' + out.bytes);
    assert.equal(out.stacked, true); assert.equal(out.format, 8);
    assert.equal(out.skipped[0], true); assert.ok(out.skipped[1] < 2, 'the small levels stay the same: ' + out.skipped[1]); assert.equal(out.skipped[2], false, 'nothing to pack without an upload');
    assert.ok(out.after[4] < 1.5, 'encoded in turns: ' + out.after[4]);
    assert.equal(out.repacked, 9); assert.ok(out.red[0] > 235 && out.red[1] < 4, 'a canvas drawn again shows its new picture');
    assert.equal(out.gl, 0);
    console.log(`texture packer ok, ${bc7 ? 'BC7' : 'ASTC'}, rms error ` + out.after.map(x => x.toFixed(2)));
  }
  }
} finally { await browser.close(); server.close(); }
