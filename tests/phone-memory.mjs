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
  const build = await roadWorker({ haloRoads }), held = () => { gc(); gc(); return process.memoryUsage().heapUsed / 2 ** 20; };
  const before = held();
  for (const [x, z] of [[2, 1], [2, -1], [4, -3], [8, 5]]) assert.ok(build(x, z)?.road, 'a street tile');
  const more = held() - before;
  assert.ok(more < 9, `a builder holds ${more.toFixed(1)} MB more after four tiles`);
  console.log(`city builder ok, ${more.toFixed(1)} MB after four tiles`);
}
{ // A used builder is replaced by a fresh one when the city is idle, never before the new one is ready.
  const { restBuilders, USED } = await import('../src/builder-rest.js'), gone = [], made = [];
  const one = n => { const b = { n, done: 0 }; b.ready = new Promise(r => { b.start = r; }); b.w = { terminate: () => gone.push(n) }; return b; };
  const workers = [one('a'), one('b')], names = () => workers.map(b => b.n).join(); let quiet = false, step;
  const real = globalThis.setInterval; globalThis.setInterval = f => { step = f; };
  try { restBuilders(workers, () => { made.push(one('new' + made.length)); return made.at(-1); }, () => quiet); } finally { globalThis.setInterval = real; }
  const run = async n => { while (n--) { step(); await null; } };
  workers[0].done = workers[1].done = USED; await run(5); assert.equal(made.length, 0, 'not while tiles wait');
  quiet = true; await run(9); assert.deepEqual([made.length, names(), gone.length], [1, 'a,b', 0], 'the old one works until the new one is ready');
  quiet = false; made[0].start(); await run(3); assert.equal(names(), 'a,b', 'nor with a tile in hand');
  quiet = true; await run(1); assert.deepEqual([names(), gone], ['new0,b', ['a']]);
  await run(3); made[1].start(); await run(20); assert.deepEqual([names(), gone, made.length], ['new0,new1', ['a', 'b'], 2], 'fresh ones stay');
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
  const out = await page.evaluate(async () => {
    const M = await import('/tex-pack.js'), cv = document.createElement('canvas'), gl = cv.getContext('webgl2'), T = gl.TEXTURE_2D;
    if (!gl.getExtension('WEBGL_compressed_texture_astc')) return null;
    const props = new Map(), up = [];
    const renderer = { getContext: () => gl, properties: { has: t => props.has(t), get: t => props.get(t) }, resetState() {}, setRenderTarget() {}, getRenderTarget: () => null };
    const upload = (t, w, h, paint) => {
      const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set(paint(i % w, i / w | 0), i * 4);
      if (!props.has(t)) props.set(t, { __webglTexture: gl.createTexture() });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, props.get(t).__webglTexture);
      gl.texImage2D(T, 0, t.colorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(T);
      up.push([t, w, h, Math.floor(Math.log2(Math.max(w, h))) + 1]); t.size = [w, h]; t.source = { version: ++version };
    };
    const read = t => { // what a shader sees of level 0
      const [w, h] = t.size, r = gl.createTexture(), f = gl.createFramebuffer(), p = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D s;out vec4 o;void main(){o=texelFetch(s,ivec2(gl_FragCoord),0);}']]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
      gl.linkProgram(p); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, r); gl.texStorage2D(T, 1, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, r, 0); gl.viewport(0, 0, w, h);
      gl.bindTexture(T, props.get(t).__webglTexture); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return d;
    };
    const off = (a, b) => { let e = 0; for (let i = 0; i < a.length; i++) e += (a[i] - b[i]) ** 2; return Math.sqrt(e / a.length); };
    let version = 0; const smooth = { name: 'smooth', colorSpace: 'srgb' }, holes = { name: 'holes', colorSpace: '' }, packed = { name: 'packed', colorSpace: '' }, noise = { name: 'noise', colorSpace: '' };
    let s = 1; const rnd = () => (s = Math.imul(s, 48271) >>> 0) >>> 24;
    upload(smooth, 202, 130, (x, y) => [x, y, 128 + 60 * Math.sin(x / 9), 255]);
    upload(holes, 128, 128, (x, y) => [200, x, 40, Math.hypot(x - 64, y - 64) < 40 ? 255 : 0]);
    upload(packed, 128, 128, (x, y) => [128 + 90 * Math.sin(x / 5), 128 + 90 * Math.cos(y / 6), (x * y >> 5) & 127, 255]); // three unrelated channels
    upload(noise, 128, 128, () => [rnd(), rnd(), rnd(), 255]);
    const all = [smooth, holes, packed, noise], before = all.map(read), stats = M.start(renderer, globalThis.__koopTexUp = up, { rest: 0 });
    const rest = async () => { const t0 = performance.now(); while (stats.waiting() && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 20)); };
    await rest();
    const after = all.map((t, i) => off(before[i], read(t))), list = stats.list.map(l => [l[0], l[4]]);
    up.push([holes, 128, 128, 8]); await rest(); // the same picture uploaded by a second renderer
    upload(smooth, 202, 130, () => [250, 0, 0, 255]); const again = read(smooth)[0]; await rest(); const red = read(smooth);
    // Without its first two levels: the texture is a quarter as wide and holds the same small levels.
    const large = { name: 'large', colorSpace: 'srgb' }; upload(large, 256, 192, (x, y) => [x, y, 128 + 60 * Math.sin(x / 19), 255]);
    const level = (t, l, w, h) => { // as a shader sees it when the texture starts at that level
      const base = v => { gl.bindTexture(T, props.get(t).__webglTexture); gl.texParameteri(T, gl.TEXTURE_BASE_LEVEL, v); }, view = { size: [w, h] };
      props.set(view, props.get(t)); base(l); const d = read(view); base(0); return d;
    };
    const third = level(large, 2, 64, 48), skipped = [await stats.now(large, 2), off(third, level(large, 0, 64, 48)), await stats.now(large, 2)];
    // A sheet of fixed storage with cells that are drawn again: every level must equal the one of a whole sheet drawn anew.
    const cell = (hue, word) => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = `hsl(${hue} 60% 35%)`; g.fillRect(0, 0, 128, 32); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText(word, 6, 23); return c; };
    const sheet = (t, cells) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); cells.forEach((k, i) => g.drawImage(k, (i & 1) * 128, (i >> 1) * 32));
      props.set(t, { __webglTexture: gl.createTexture() }); gl.bindTexture(T, props.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); t === names ? (gl.texStorage2D(T, 9, gl.SRGB8_ALPHA8, 256, 256), gl.texSubImage2D(T, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c)) : gl.texImage2D(T, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(T); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    };
    const words = Array.from({ length: 16 }, (_, i) => cell(i * 20, 'Road ' + i)), names = { name: 'names', colorSpace: 'srgb', image: { width: 256, height: 256 } }, want = { name: 'want', colorSpace: 'srgb' };
    sheet(names, words); const old = props.get(names).__webglTexture, write = await stats.cells(names, 128, 32);
    const next = [...words]; next[5] = cell(200, 'New name'); next[14] = cell(90, 'Other'); sheet(want, next);
    for (const i of [5, 14]) write(next[i], (i & 1) * 128, 224 - (i >> 1) * 32);
    const cells = Array.from({ length: 9 }, (_, l) => off(level(names, l, 256 >> l, 256 >> l), level(want, l, 256 >> l, 256 >> l)));
    gl.bindTexture(T, props.get(names).__webglTexture); cells.push(gl.isTexture(old), gl.getTexParameter(T, gl.TEXTURE_WRAP_S) === gl.MIRRORED_REPEAT);
    // The layers of an array.
    const A = gl.TEXTURE_2D_ARRAY, walls = { name: 'walls', colorSpace: '', image: { width: 128, height: 128, depth: 2 } }, pix = new Uint8Array(128 * 128 * 8).map((_, i) => 128 + 90 * Math.sin((i >> 2) / (i < 65536 ? 7 : 1000)) * (i % 4 === 3 ? 0 : 1));
    for (let i = 3; i < pix.length; i += 4) pix[i] = 255;
    props.set(walls, { __webglTexture: gl.createTexture() }); gl.bindTexture(A, props.get(walls).__webglTexture); gl.texStorage3D(A, 8, gl.RGBA8, 128, 128, 2); gl.texSubImage3D(A, 0, 0, 0, 0, 128, 128, 2, gl.RGBA, gl.UNSIGNED_BYTE, pix); gl.generateMipmap(A);
    const stacked = await stats.stack(walls); gl.bindTexture(A, props.get(walls).__webglTexture); const format = gl.getTexParameter(A, gl.TEXTURE_IMMUTABLE_LEVELS);
    stats.stop();
    return { cells, stacked, format, skipped, list, after, saved: stats.saved, again, red: [...red.subarray(0, 4)], repacked: stats.list.length, gl: gl.getError() };
  });
  if (!out) console.log('[SKIP] texture packer: no ASTC here');
  else {
    assert.deepEqual(out.list, [['smooth', true], ['holes', true], ['packed', true], ['noise', false]]);
    assert.ok(out.after[0] < 1.5 && out.after[1] < 1.5 && out.after[2] < 6, 'packed pictures look the same: ' + out.after);
    assert.equal(out.after[3], 0, 'a picture that would suffer stays whole');
    assert.ok(out.saved > 100000);
    assert.ok(out.cells.slice(0, 9).every((e, l) => e < (l < 5 ? 5 : 14)), 'cells drawn into a packed sheet: ' + out.cells); assert.deepEqual(out.cells.slice(9), [false, true]);
    assert.equal(out.stacked, true); assert.equal(out.format, 8);
    assert.equal(out.skipped[0], true); assert.ok(out.skipped[1] < 2, 'the small levels stay the same: ' + out.skipped[1]); assert.equal(out.skipped[2], false, 'nothing to pack without an upload');
    assert.equal(out.repacked, 7); assert.ok(out.red[0] > 235 && out.red[1] < 4, 'a canvas drawn again shows its new picture');
    assert.equal(out.gl, 0);
    console.log('texture packer ok, rms error ' + out.after.map(x => x.toFixed(2)));
  }
} finally { await browser.close(); server.close(); }
