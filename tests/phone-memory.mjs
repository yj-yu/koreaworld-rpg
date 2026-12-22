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
assert.match(lean('webgl/WebGLTextures.js'), /__koopTexUp\.push/);
{
  const t = tables(); // every endpoint level is within one step of what was asked
  for (let v = 0; v < 256; v++) { assert.ok(Math.abs(t[v * 4 + 2] - v) <= 1); assert.ok(Math.abs(t[(512 + v) * 4 + 2] - v) <= 1); }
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
    const all = [smooth, holes, packed, noise], before = all.map(read), stats = M.start(renderer, up, { rest: 0 });
    const rest = async () => { const t0 = performance.now(); while (stats.waiting() && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 20)); };
    await rest();
    const after = all.map((t, i) => off(before[i], read(t))), list = stats.list.map(l => [l[0], l[4]]);
    up.push([holes, 128, 128, 8]); await rest(); // the same picture uploaded by a second renderer
    upload(smooth, 202, 130, () => [250, 0, 0, 255]); const again = read(smooth)[0]; await rest(); const red = read(smooth);
    stats.stop();
    return { list, after, saved: stats.saved, again, red: [...red.subarray(0, 4)], repacked: stats.list.length, gl: gl.getError() };
  });
  if (!out) console.log('[SKIP] texture packer: no ASTC here');
  else {
    assert.deepEqual(out.list, [['smooth', true], ['holes', true], ['packed', true], ['noise', false]]);
    assert.ok(out.after[0] < 1.5 && out.after[1] < 1.5 && out.after[2] < 6, 'packed pictures look the same: ' + out.after);
    assert.equal(out.after[3], 0, 'a picture that would suffer stays whole');
    assert.ok(out.saved > 100000);
    assert.equal(out.repacked, 5); assert.ok(out.red[0] > 235 && out.red[1] < 4, 'a canvas drawn again shows its new picture');
    assert.equal(out.gl, 0);
    console.log('texture packer ok, rms error ' + out.after.map(x => x.toFixed(2)));
  }
} finally { await browser.close(); server.close(); }
