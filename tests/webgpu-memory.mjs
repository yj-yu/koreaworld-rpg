// node tests/webgpu-memory.mjs
// 1. Buffers of instanced meshes hold what is drawn (src/webgpu/memory.js), and the picture is the same as with whole ones.
// 2. Pictures are packed into blocks on the graphics card (src/webgpu/pack.js): they look the same, poor fits stay whole, and
//    a canvas that is drawn again shows its new picture at once. ASTC on phones, BC7 on computers, whose blocks of the ground
//    pictures are also decoded here and compared with the files and with the blocks of lib/tex-pack.js.
// 3. Pictures of the palace halls have only the levels the screen can show on the card, packed (now() in src/webgpu/pack.js).
// 4. Still shapes leave the page's memory once the card has them (public/lib/geometry-rest.js) and come back exactly, at once.
// 5. Shapes in floats and shapes in whole numbers are both drawn when they share a material, whichever comes first.
// 6. Objects that were taken out of the scene leave Three's list, also when their material stays in use, and may come back.
// 7. The page holds a shader's module only while pipelines are made from it, and asks again with the same text (lendModules).
// 8. Small blocks of values are places in shared buffers, and the picture is the same as with a buffer each (shareBlocks).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { plainCore } from '../scripts/three-plain-rows.mjs';
import { restingCore } from '../scripts/vite-three-lean.mjs';
import { askKinds } from '../scripts/vite-webgpu.mjs';
import { launch } from './helpers/webgpu-browser.mjs';
import { forgetStrays, lendModules, shareBlocks } from '../src/webgpu/memory.js';
import { keepPipelines, HOLD } from '../src/webgpu/keep-pipelines.js';

// A shader without a user rests, comes back without being built, and goes after a while.
{
  let t = 0; const gone = [], own = { _releasePipeline: p => gone.push(p), _releaseProgram: p => gone.push(p) }, keep = keepPipelines(own, HOLD, () => t);
  const back = { cacheKey: 'a', usedTimes: 0 }, idle = { cacheKey: 'b', usedTimes: 0 }, program = { usedTimes: 0 };
  own._releasePipeline(back); own._releasePipeline(idle); own._releaseProgram(program);
  t = 2000; keep.sweep(); assert.deepEqual([gone.length, keep.resting], [0, 3]);
  back.usedTimes = 1; t = 4000; keep.sweep(); assert.deepEqual([keep.stats.saved, keep.resting], [1, 2]);
  t = HOLD + 1500; keep.sweep(); assert.deepEqual([gone.includes(idle), gone.includes(program), gone.includes(back), keep.resting], [true, true, false, 0]);
  console.log('webgpu resting shaders: ok');
}

// What hangs in no scene and is not drawn is forgotten. What is drawn without a scene, or waits hidden in one, stays.
{
  let t = 0; const scene = { isScene: true }, list = new Set(), gone = [], backend = { drawn: 0, draw() { this.drawn++; } }, objects = { _renderObjects: list };
  const add = (name, parent) => { const o = { name, attributes: [], object: { parent }, dispose() { gone.push(name); list.delete(o); } }; list.add(o); return o; };
  const { sweep, stats } = forgetStrays(objects, backend, () => t, 1000);
  const hidden = add('hidden', { visible: false, parent: scene }), quad = add('quad', null), away = add('away', null); add('old', { parent: null });
  const run = ms => { for (const end = t + ms; t < end;) { t += 100; sweep(); backend.draw(quad); } };
  run(500); assert.deepEqual(gone, []);
  away.object.parent = scene; run(200); away.object.parent = null; run(900); assert.deepEqual(gone, ['old'], 'a short way out of the scene starts anew');
  run(400); assert.deepEqual([gone, [...list], stats.forgotten], [['old', 'away'], [hidden, quad], 2]); assert.ok(backend.drawn > 10);
  for (let i = 0; i < 500; i++) add('many', null);
  run(15000); assert.equal(list.size, 2);
  for (let i = 0; i < 50; i++) { t += 100; sweep(); }
  assert.ok(list.has(quad), 'a shadow batch that rests is kept'); quad.attributes = null;
  for (let i = 0; i < 30; i++) { t += 100; sweep(); }
  assert.deepEqual([...list], [hidden], 'and goes with its shape');
  console.log('webgpu strays: ok');
}

// A module is let go a little after its last use and asked for again with the text that was sent, under the same name.
{
  let t = 0, n = 0; const notes = new Map(), made = [];
  const backend = { device: { createShaderModule: d => { made.push({ ...d }); return { label: d.label, n: ++n }; } }, get(k) { let v = notes.get(k); if (!v) notes.set(k, v = {}); return v; },
    createProgram(p) { this.get(p).module = { module: this.device.createShaderModule({ label: p.stage + '_' + p.name, code: p.code }), entryPoint: 'main' }; }, destroyProgram(p) { notes.delete(p); } };
  const lent = lendModules(backend, 5000, () => t), wall = { stage: 'fragment', name: 'wall', code: 'lean text' }, sky = { stage: 'vertex', name: 'sky', code: 'sky text' };
  backend.createProgram(wall); wall.code = 'the text Three wrote'; backend.createProgram(sky);
  const asked = Object.assign({}, backend.get(wall).module, { targets: [] });
  assert.deepEqual([asked.module.n, asked.entryPoint, Object.keys(asked), lent.stats.held], [1, 'main', ['entryPoint', 'module', 'targets'], 2], 'Three copies the module into what it asks a pipeline with');
  t = 4000; lent.sweep(); assert.equal(backend.get(sky).module.module.n, 2); assert.equal(lent.stats.held, 2, 'in use until a while after the last pipeline');
  t = 6000; lent.sweep(); assert.equal(lent.stats.held, 1, 'the wall was last used at 0, the sky at 4000');
  assert.deepEqual([backend.get(wall).module.module.n, made[2], lent.stats.again, lent.stats.held], [3, { label: 'fragment_wall', code: 'lean text' }, 1, 2], 'asked again with the text that was sent');
  assert.equal(backend.get(wall).module.module.n, 3, 'and held again');
  t = 20000; lent.sweep(); assert.equal(lent.stats.held, 0); backend.destroyProgram(wall); backend.destroyProgram(sky); lent.sweep();
  assert.deepEqual([lent.stats.held, made.length, notes.size], [0, 3, 0]);
  console.log('webgpu lent modules: ok');
}

// Small blocks share buffers: each has its own place, is written and bound there, and a place that was given back is used again.
{
  globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8 };
  const notes = new Map(), buffers = [], writes = [], groups = [], own = [];
  const device = { limits: { minUniformBufferOffsetAlignment: 256 }, createBuffer: d => { const b = { ...d, n: buffers.length }; buffers.push(b); return b; }, queue: { writeBuffer: (...a) => writes.push(a) }, createBindGroup: d => { groups.push(d.entries.map(e => e.resource)); return {}; } };
  const utils = { updateBinding(b) { own.push(['write', b.name]); }, createBindGroup(g) { return device.createBindGroup({ entries: g.bindings.map((b, binding) => ({ binding, resource: b.isUniformBuffer ? { buffer: backend.get(b).buffer } : 'view' })) }); } };
  const backend = { device, bindingUtils: utils, get(k) { let v = notes.get(k); if (!v) notes.set(k, v = {}); return v; }, delete(k) { notes.delete(k); },
    createUniformBuffer(b) { this.get(b).buffer = { whole: b.name }; own.push(['make', b.name]); }, destroyUniformBuffer(b) { own.push(['drop', b.name]); this.delete(b); } };
  const stats = shareBlocks(backend, 2048, 1024), block = (name, bytes) => ({ name, isUniformBuffer: true, byteLength: bytes, buffer: new Float32Array(bytes / 4), updateRanges: [] });
  const a = block('a', 48), b = block('b', 400), c = block('c', 1024), big = block('big', 1040), d = block('d', 512), picture = { name: 'picture' };
  for (const x of [a, b, c, big, d]) backend.createUniformBuffer(x);
  const place = x => { const p = backend.get(x).koopPlace; return p && [p.buffer.n, p.at, p.size]; };
  assert.deepEqual([place(a), place(b), place(c), place(big), place(d)], [[0, 0, 256], [0, 256, 512], [0, 768, 1024], undefined, [1, 0, 512]], 'a block that does not fit the buffer starts the next one');
  assert.deepEqual([buffers.map(x => [x.size, x.usage]), own, stats], [[[2048, 72], [2048, 72]], [['make', 'big']], { slabs: 2, places: 4, bytes: 2304 }]);
  backend.createUniformBuffer(a); assert.equal(stats.places, 4, 'asked twice, made once');
  utils.updateBinding(b); b.updateRanges = [{ start: 2, count: 3 }, { start: 5, count: 1 }, { start: 40, count: 4 }]; utils.updateBinding(b); utils.updateBinding(big);
  assert.deepEqual(writes.map(([buffer, at, array, from, count]) => [buffer.n, at, array === b.buffer, from, count]), [[0, 256, true, 0, 100], [0, 264, true, 2, 4], [0, 416, true, 40, 4]], 'ranges that touch go as one, at the place of the block');
  writes.length = 0; b.buffer = new Float32Array(200); b.updateRanges = []; utils.updateBinding(b); b.updateRanges = [{ start: 120, count: 30 }]; utils.updateBinding(b);
  assert.deepEqual(writes.map(w => [w[1], w[3], w[4]]), [[256, 0, 128], [736, 120, 8]], 'a block that grew is not written past its place');
  utils.createBindGroup({ bindings: [a, picture, big, d] }); device.createBindGroup({ entries: [{ binding: 0, resource: 'other' }] });
  assert.deepEqual(groups, [[{ buffer: buffers[0], offset: 0, size: 256 }, 'view', { buffer: { whole: 'big' } }, { buffer: buffers[1], offset: 0, size: 512 }], ['other']]);
  backend.destroyUniformBuffer(b); backend.destroyUniformBuffer(big); assert.deepEqual([notes.has(b), own.at(-1), stats.places], [false, ['drop', 'big'], 3]);
  const e = block('e', 300), f = block('f', 500); writes.length = 0; backend.createUniformBuffer(e); backend.createUniformBuffer(f);
  assert.deepEqual([place(e), place(f), buffers.length], [[0, 256, 512], [1, 512, 512], 2], 'a place that was given back goes to a block of its size');
  assert.deepEqual(writes.map(w => [w[0].n, w[1], w[2].some(Boolean), w[3], w[4]]), [[0, 256, false, 0, 512]], 'and is emptied first: Three does not send the values that are nothing');
  console.log('webgpu shared blocks: ok');
}

const root = process.cwd();
const server = http.createServer((q, r) => {
  const rel = q.url.split('?')[0].replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (rel === '/') { r.setHeader('content-type', 'text/html'); return void r.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/three.webgpu.js","three/webgpu":"/three/three.webgpu.js","three/tsl":"/three/three.tsl.js"}}</script>'); }
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void r.writeHead(404).end();
  if (rel.endsWith('.webp')) { r.setHeader('content-type', 'image/webp'); return void fs.createReadStream(file).pipe(r); }
  r.setHeader('content-type', 'text/javascript');
  // As the build ships them.
  const change = rel.endsWith('/three.core.js') ? code => plainCore(restingCore(code)) : rel.endsWith('/three.webgpu.js') ? askKinds : null;
  if (change) return void r.end(change(fs.readFileSync(file, 'utf8')));
  fs.createReadStream(file).pipe(r);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await launch('--js-flags=--expose-gc');
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PE', e.message));
  page.on('console', m => ['error', 'warning'].includes(m.type()) && console.log('  ', m.text().slice(0, 600)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const rooms = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { snugInstances } = await import('/src/webgpu/memory.js'), W = 128, errors = [];
    const make = async snug => {
      const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
      r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
      const stats = snug && snugInstances(r), g = new T.PlaneGeometry(.06, .06), far = new T.Vector3(), scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 5), target = new T.RenderTarget(W, W); camera.position.z = 2;
      const mark = new Uint8Array(4000 * 4).fill(3); g.setAttribute('mark', new T.InstancedBufferAttribute(mark, 4));
      const material = new T.MeshBasicNodeMaterial(), { attribute, vec4 } = await import('three/tsl'); material.colorNode = vec4(attribute('mark', 'uvec4')).div(9);
      const mesh = new T.InstancedMesh(g, material, 4000), twin = new T.InstancedMesh(g, material, 4000), m = new T.Matrix4(); mesh.frustumCulled = twin.frustumCulled = false; scene.add(mesh, twin);
      const unset = n => { if (snug) mesh.instanceMatrix.array.fill(0, 0, n * 16); else for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.identity()); }; unset(1); // a slot nobody has set stands for the identity
      for (let i = 1; i < 4000; i++) mesh.setMatrixAt(i, m.makeTranslation(i % 32 / 16 - 1, (i >> 5) % 32 / 16 - 1, 0));
      for (let i = 0; i < 4000; i++) twin.setMatrixAt(i, m.makeTranslation(i % 7 / 9, .9, .1));
      mesh.count = 5; twin.count = 2;
      const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return [...await r.readRenderTargetPixelsAsync(target, 0, 0, W, W)]; };
      const put = (i, x, y) => { mesh.setMatrixAt(i, m.makeTranslation(x, y, 0)); mesh.instanceMatrix.addUpdateRange(i * 16, 16); mesh.instanceMatrix.needsUpdate = true; };
      // The first allocation already sends the visible matrices.
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      const steps = [() => {}, () => {
        if (snug && mesh.instanceMatrix.updateRanges.length) throw Error('Initial matrix range still pending');
        mesh.count = 700;
      }, () => { put(3, .5, .55); put(3000, .7, .7); }, () => { mesh.count = 3500; twin.count = 900; }, () => { mark.fill(8); g.attributes.mark.array.fill(8); g.attributes.mark.needsUpdate = true; mesh.count = 90; },
        () => { unset(2); mesh.instanceMatrix.needsUpdate = true; }, () => { twin.count = 4000; }];
      const shots = []; for (const f of steps) { f(); shots.push(await shot()); }
      return { shots, stats, room: snug && mesh.instanceMatrix.koopRoom };
    };
    const a = await make(false), b = await make(true); if (!a || !b) return null;
    await new Promise(ok => setTimeout(ok, 1200)); // the replaced buffers are gone
    return { same: a.shots.map((s, i) => s.filter((v, k) => v !== b.shots[i][k]).length), lit: a.shots.map(s => s.filter((v, k) => k % 4 < 3 && v).length), stats: b.stats, room: b.room, errors };
  });
  if (!rooms) console.log('[SKIP] no WebGPU');
  else {
    console.log(JSON.stringify(rooms));
    assert.deepEqual(rooms.errors, []);
    assert.ok(rooms.same.every(n => n === 0), 'a snug buffer changes the picture: ' + rooms.same);
    assert.ok(new Set(rooms.lit).size > 3 && rooms.stats.grown >= 3 && rooms.room === 4000);
    console.log('webgpu instance rooms: ok');
  }
  const strays = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { forgetStrays } = await import('/src/webgpu/memory.js'), errors = [];
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
    r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    let t = 0; const { sweep } = forgetStrays(r._objects, r.backend, () => t, 1000), list = r._objects._renderObjects;
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 5), target = new T.RenderTarget(32, 32), material = new T.MeshBasicNodeMaterial({ color: 'red' }); camera.position.z = 2;
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return [...await r.readRenderTargetPixelsAsync(target, 0, 0, 32, 32)].filter((v, i) => i % 4 === 0 && v).length; };
    const later = () => { for (let i = 0; i < 40; i++) { t += 100; sweep(); } };
    const make = () => new T.Mesh(new T.PlaneGeometry(1, 1), material), first = make(); let mesh = first; scene.add(mesh); const before = await shot();
    // The street is laid out again: the shape is thrown away, the material stays.
    for (let i = 0; i < 6; i++) { scene.remove(mesh); mesh.geometry.dispose(); mesh = make(); scene.add(mesh); await shot(); }
    const kept = list.size; later(); const left = list.size, after = await shot();
    scene.remove(mesh); const empty = await shot(); later(); const none = list.size; scene.add(first, mesh);
    return { before, kept, left, after, empty, none, back: await shot(), errors };
  });
  if (strays) {
    console.log(JSON.stringify(strays));
    assert.deepEqual(strays, { before: 256, kept: 7, left: 1, after: 256, empty: 0, none: 0, back: 256, errors: [] });
    console.log('webgpu strays on a card: ok');
  }
  for (const [handheld, need, name] of [[true, 'astc', 'astc-4x4-unorm'], [false, 'bc', 'bc7-rgba-unorm']]) {
  const out = await page.evaluate(async ([handheld, need]) => {
    const T = await import('three/webgpu'), { sharePictures } = await import('/src/webgpu/pictures.js'), { packPictures } = await import('/src/webgpu/pack.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init();
    if (!r.backend.isWebGPUBackend || !r.hasFeature('texture-compression-' + need)) return null;
    const errors = []; r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const S = 256, shares = sharePictures(r.backend), scene = new T.Scene(), camera = new T.OrthographicCamera(-2.5, 2.5, .5, -.5, 0, 2), target = new T.RenderTarget(S * 5, S); camera.position.z = 1;
    const cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), pen = cv.getContext('2d', { willReadFrequently: true });
    const canvas = f => { const d = pen.createImageData(S, S); for (let i = 0; i < S * S; i++) d.data.set(f(i % S, i / S | 0), i * 4); pen.putImageData(d, 0, 0); };
    const data = (f, srgb) => { const a = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) a.set(f(i % S, i / S | 0), i * 4); return Object.assign(new T.DataTexture(a, S, S), { magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, colorSpace: srgb ? T.SRGBColorSpace : '', needsUpdate: true }); };
    let seed = 1; const rnd = () => (seed = Math.imul(seed, 48271) >>> 0) >>> 24;
    canvas((x, y) => [x, y, 128 + 60 * Math.sin(x / 9), 255]);
    const list = { drawn: new T.CanvasTexture(cv), holes: data((x, y) => [200, x, 40, Math.hypot(x - 128, y - 128) < 80 ? 255 : 0]), three: data((x, y) => [128 + 90 * Math.sin(x / 5), 128 + 90 * Math.cos(y / 6), (x * y >> 5) & 127, 255]), noise: data(() => [rnd(), rnd(), rnd(), 255]) };
    list.drawn.colorSpace = T.SRGBColorSpace; list.clone = list.drawn.clone(); for (const k in list) list[k].name = k;
    Object.values(list).forEach((map, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); m.position.x = i - 2; scene.add(m); });
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(target, 0, 0, S * 5, S); };
    const off = (a, b, i) => { let e = 0, n = 0; for (let y = 0; y < S; y++) for (let x = i * S; x < (i + 1) * S; x++) for (let c = 0; c < 3; c++) { e += (a[(y * S * 5 + x) * 4 + c] - b[(y * S * 5 + x) * 4 + c]) ** 2; n++; } return Math.sqrt(e / n); };
    const pack = packPictures(r, shares, { handheld, limit: handheld ? undefined : 2e-4, rest: 0, tick: 5 }), idle = async () => { const t = performance.now(); do await new Promise(ok => setTimeout(ok, 30)); while (pack.waiting() && performance.now() - t < 60000); };
    const formats = () => Object.fromEntries(Object.entries(list).map(([k, t]) => [k, r.backend.get(t).texture.format]));
    const before = await shot(); await idle();
    const packed = formats(), after = await shot(), misses = Object.keys(list).map((k, i) => +off(before, after, i).toFixed(2));
    canvas(() => [250, 0, 0, 255]); list.drawn.needsUpdate = true;
    // shot() renders synchronously, then waits for the pixel copy. With
    // rest: 0 the packer can finish during that wait. Snapshot the formats
    // of the redrawn textures before yielding to its next tick.
    const reading = shot(), whole = formats();
    const again = await reading; await idle();
    const last = await shot(), end = formats();
    // Given back while others are still in use, then all of it.
    list.clone.dispose(); scene.remove(scene.children[4]); await shot();
    canvas(() => [0, 0, 250, 255]); list.drawn.needsUpdate = true; await shot(); const mid = [S >> 1, S >> 1];
    for (const k in list) list[k].dispose(); await idle(); await shot(); await r.backend.device.queue.onSubmittedWorkDone(); await new Promise(ok => setTimeout(ok, 1200)); await shot(); pack.stop();
    const px = (a, i) => [...a.slice((mid[1] * S * 5 + i * S + mid[0]) * 4).slice(0, 3)];
    return { packed, misses, again: [px(again, 0), px(again, 4)], whole, last: px(last, 4), end, list: pack.list, errors };
  }, [handheld, need]);
  if (!out) console.log('[SKIP] no ' + need + ' on this adapter');
  else {
    console.log(JSON.stringify(out));
    assert.deepEqual(out.errors, []);
    const s = name + '-srgb', l = name;
    assert.deepEqual(out.packed, { drawn: s, holes: l, three: l, noise: 'rgba8unorm', clone: s });
    assert.ok(out.misses.every(m => m < 4) && out.misses[3] === 0, 'packed pictures differ by ' + out.misses);
    for (const p of [...out.again, out.last]) assert.ok(p[0] > 235 && p[1] < 5 && p[2] < 5, 'a canvas drawn again shows ' + p);
    assert.equal(out.whole.drawn, 'rgba8unorm-srgb'); assert.equal(out.whole.clone, 'rgba8unorm-srgb');
    assert.equal(out.end.drawn, s); assert.equal(out.end.clone, s);
    console.log(`webgpu picture packing, ${need}: ok`);
  }
  const streamed = out && await page.evaluate(async handheld => {
    const T = await import('three/webgpu'), { sharePictures } = await import('/src/webgpu/pictures.js'), { packPictures } = await import('/src/webgpu/pack.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); const errors = []; r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const S = 64, pack = packPictures(r, sharePictures(r.backend), { handheld, rest: 1e6 }), camera = new T.OrthographicCamera(-1, 1, .5, -.5, 0, 2), target = new T.RenderTarget(S * 2, S); camera.position.z = 1;
    const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), pen = cv.getContext('2d'), d = pen.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) d.data.set([i % 256, i >> 8, 128 + 90 * Math.sin(i % 256 / 11), 255], i * 4); pen.putImageData(d, 0, 0);
    const make = () => Object.assign(new T.CanvasTexture(cv), { colorSpace: T.SRGBColorSpace }), map = make(), twin = make(), scene = new T.Scene();
    [map, twin].forEach((map, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, toneMapped: false })); m.position.x = i - .5; scene.add(m); });
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(target, 0, 0, S * 2, S); };
    const off = a => { let e = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 3; c++) e += (a[(y * S * 2 + x) * 4 + c] - a[(y * S * 2 + x + S) * 4 + c]) ** 2; return +Math.sqrt(e / S / S / 3).toFixed(2); };
    await shot(); const runs = [];
    for (const skip of [2, 0, 1]) {
      map.dispose(); map.needsUpdate = true; r.initTexture(map);
      const ok = await pack.now(map, skip), card = r.backend.get(map).texture; runs.push({ skip, ok, size: card.width, levels: card.mipLevelCount, format: card.format, off: off(await shot()) });
    }
    // Two pictures of one material: one is thrown away while the other is packed. The packer goes on, and both are right after it.
    const both = [make(), make()], pair = new T.Mesh(new T.PlaneGeometry(2, 1), new T.MeshBasicMaterial({ map: both[0], alphaMap: both[1], toneMapped: false })), pairs = new T.Scene().add(pair), paired = async () => { r.setRenderTarget(target); r.render(pairs, camera); r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(target, 0, 0, S * 2, S); };
    const whole = await paired(), half = pack.now(both[0], 0); both[1].dispose(); const swapped = await half; both[1].needsUpdate = true; r.initTexture(both[1]);
    const then = await paired(), pairOff = +Math.sqrt(whole.reduce((e, v, i) => e + (v - then[i]) ** 2, 0) / whole.length).toFixed(2), going = !!pack.now;
    map.dispose(); map.needsUpdate = true; r.initTexture(map); const late = pack.now(map, 1); map.dispose(); const gone = await late, none = await pack.now(map, 1);
    await shot(); await new Promise(ok => setTimeout(ok, 1200)); await shot(); pack.stop();
    return { runs, gone, none, swapped, going, pairOff, errors };
  }, handheld);
  if (streamed) {
    console.log(JSON.stringify(streamed));
    assert.deepEqual(streamed.errors, []); assert.deepEqual([streamed.gone, streamed.none], [false, false]);
    assert.ok(streamed.swapped && streamed.going && streamed.pairOff < 4, 'a picture thrown away beside a packed one stops the packer');
    for (const q of streamed.runs) { assert.deepEqual([q.ok, q.size, q.levels, q.format], [true, 256 >> q.skip, 9 - q.skip, name + '-srgb']); assert.ok(q.off < 4, 'a streamed picture differs: ' + q.off); }
    console.log(`webgpu streamed pictures, ${need}: ok`);
  }
  }
  const ground = await page.evaluate(async limit => {
    const T = await import('three/webgpu'), { sharePictures } = await import('/src/webgpu/pictures.js'), { packPictures } = await import('/src/webgpu/pack.js'), { createEncoder } = await import('/public/lib/tex-pack.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); const { device } = r.backend; if (!device?.features.has('texture-compression-bc')) return null;
    const make = device.createTexture.bind(device), errors = []; device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    device.createTexture = d => make(d.format.startsWith('bc7') ? { ...d, usage: d.usage | GPUTextureUsage.COPY_SRC } : d); // to read the blocks back
    // BC7 modes 5 and 6 by the specification, on their own: nothing here comes from the encoder.
    const W2 = [0, 21, 43, 64], W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64], modes = {};
    const decode = (block, out) => {
      let at = 0; const bits = n => { let v = 0; for (let i = 0; i < n; i++, at++) v |= (block[at >> 3] >> (at & 7) & 1) << i; return v; }, mix = (a, b, w) => a * (64 - w) + b * w + 32 >> 6;
      let mode = 0; while (!bits(1)) mode++; modes[mode] = (modes[mode] || 0) + 1;
      const e = [], ix = (n, i) => bits(n - (i === 0)), pair = n => [bits(n), bits(n)];
      if (mode === 6) {
        for (let c = 0; c < 4; c++) e.push(pair(7)); const p = pair(1);
        for (let i = 0; i < 16; i++) { const w = W4[ix(4, i)]; for (let c = 0; c < 4; c++) out[i * 4 + c] = mix(e[c][0] << 1 | p[0], e[c][1] << 1 | p[1], w); }
      } else if (mode === 5) {
        const turn = bits(2); for (let c = 0; c < 3; c++) e.push(pair(7).map(v => v << 1 | v >> 6)); e.push(pair(8));
        const u = [], v = []; for (let i = 0; i < 16; i++) u.push(W2[ix(2, i)]); for (let i = 0; i < 16; i++) v.push(W2[ix(2, i)]);
        for (let i = 0; i < 16; i++) { for (let c = 0; c < 4; c++) out[i * 4 + c] = mix(e[c][0], e[c][1], c < 3 ? u[i] : v[i]); if (turn) { const k = i * 4 + turn - 1, t = out[k]; out[k] = out[i * 4 + 3]; out[i * 4 + 3] = t; } }
      } else throw new Error('mode ' + mode);
    };
    const pack = packPictures(r, sharePictures(r.backend), { handheld: false, limit, rest: 0, tick: 5 }), list = [], gl = document.createElement('canvas').getContext('webgl2'), today = gl && createEncoder(gl, { bc7: true, d3d: /Direct3D/.test(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)) }); // as lib/tex-pack.js start() asks
    for (const name of ['street_grain', 'street_wear', 'turf', 'road_age', 'scan_tint', 'scan_relief', 'seoul-night']) {
      const image = new Image(); image.src = `/public/textures/${name}.webp`; await image.decode(); const { width: w, height: h } = image;
      const pen = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); pen.setTransform(1, 0, 0, -1, 0, h); pen.drawImage(image, 0, 0); const px = pen.getImageData(0, 0, w, h).data;
      const map = Object.assign(new T.Texture(image), { name, needsUpdate: true }); r.initTexture(map); // as loadPbr in src/streamer.js: none of these is a colour picture for three
      const whole = r.backend.get(map).texture, count = whole.mipLevelCount;
      do await new Promise(ok => setTimeout(ok, 30)); while (pack.waiting());
      const card = r.backend.get(map).texture, row = { name, size: w, levels: count, db: pack.list.at(-1)?.[3], packed: card.format === 'bc7-rgba-unorm', before: 0, after: 0 };
      for (let l = 0; l < count; l++) { const a = Math.max(1, w >> l), b = Math.max(1, h >> l); row.before += a * b * 4; row.after += row.packed ? (a + 3 >> 2) * (b + 3 >> 2) * 16 : a * b * 4; }
      if (row.packed) {
        const wide = w >> 2, high = h >> 2, to = device.createBuffer({ size: wide * high * 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), e = device.createCommandEncoder();
        e.copyTextureToBuffer({ texture: card }, { buffer: to, bytesPerRow: wide * 16 }, [w, h]); device.queue.submit([e.finish()]); await to.mapAsync(GPUMapMode.READ);
        const blocks = new Uint8Array(to.getMappedRange()), t = new Uint8Array(64), miss = data => {
          let sum = 0;
          for (let n = 0; n < wide * high; n++) { decode(data.subarray(n * 16, n * 16 + 16), t); for (let i = 0; i < 64; i++) { const x = n % wide * 4 + (i >> 2 & 3), y = (n / wide | 0) * 4 + (i >> 4); sum += (t[i] - px[(y * w + x) * 4 + (i & 3)]) ** 2; } }
          return sum / (w * h * 4 * 65025);
        };
        row.miss = miss(blocks);
        row.blocks = blocks.slice(); row.of = miss;
        to.destroy();
      }
      const { blocks, of } = row; delete row.blocks; delete row.of;
      if (today) { // the same picture through today's encoder, which must decide the same
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        while (!today.ready()) await new Promise(ok => setTimeout(ok, 20)); // on Direct3D also: until the chip's blocks are right
        const job = today.encode(tex, w, h, 1, false, 'bytes'); while (!job.done()) await new Promise(ok => setTimeout(ok, 10));
        const packed = job.finish(limit); row.today = { packed, db: +(-10 * Math.log10(job.error + 1e-9)).toFixed(1) }; gl.deleteTexture(tex);
        if (packed && blocks) { const { data } = job.levels[0]; let n = 0; for (let k = 0; k < data.length; k += 16) { let same = true; for (let i = 0; i < 16; i++) same &&= data[k + i] === blocks[k + i]; n += same; } row.today.miss = of(data); row.today.equal = +(n * 16 / data.length).toFixed(4); }
      }
      list.push(row); map.dispose();
    }
    pack.stop(); return { list, modes, errors };
  }, 2e-4);
  if (ground) {
    for (const q of ground.list) console.log(JSON.stringify(q)); console.log(JSON.stringify(ground.modes));
    assert.deepEqual(ground.errors, []);
    for (const q of ground.list) {
      assert.equal(q.packed, -10 * Math.log10(2e-4) <= q.db, q.name); // what the shader measured decides
      if (q.today) { assert.equal(q.today.packed, q.packed, q.name); assert.ok(Math.abs(q.today.db - q.db) < .15, `${q.name}: today's encoder measures ${q.today.db} dB, not ${q.db}`); }
      if (!q.packed) continue;
      assert.ok(q.miss <= 2.1e-4 && Math.abs(-10 * Math.log10(q.miss) - q.db) < .3, `${q.name} decodes to ${q.miss}, measured ${q.db} dB`);
      if (q.today) assert.ok(Math.abs(q.miss / q.today.miss - 1) < .01, `${q.name}: today's encoder loses ${q.today.miss}`);
    }
    assert.ok(ground.list.filter(q => q.packed).length >= 1 && ground.modes[5] && ground.modes[6]);
    console.log('webgpu ground pictures in BC7: ok');
  }
  const rest = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { releaseUploads } = await import('/src/webgpu/memory.js'); await import('/public/lib/geometry-rest.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
    const errors = []; r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const idle = { isContextLost: () => false }; r.getContext = () => idle; globalThis.__game = { renderer: r }; releaseUploads(r._attributes, r);
    const camera = new T.PerspectiveCamera(50, 1, .1, 10), scene = new T.Scene(), target = new T.RenderTarget(64, 64); camera.position.set(1, 1, 3); camera.lookAt(0, 0, 0);
    const g = new T.TorusKnotGeometry(.6, .2, 90, 12), packed = new T.BufferGeometry(), ib = new T.InterleavedBuffer(new Float32Array(1200).map((_, i) => Math.sin(i * 7) * .4), 3), lit = new T.BoxGeometry(.4, .4, .4);
    g.deleteAttribute('uv'); packed.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0)); lit.setAttribute('color', new T.BufferAttribute(new Float32Array(96).fill(.7), 4, true)); // floats that call themselves normalized
    const box = new T.Mesh(lit, new T.MeshBasicMaterial({ vertexColors: true })), knot = new T.Mesh(g, new T.MeshNormalMaterial()), cloud = new T.Mesh(packed, new T.MeshBasicMaterial({ side: T.DoubleSide })); box.position.set(-.9, .9, 0); cloud.position.set(.8, -.8, 0); scene.add(knot, box, cloud);
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return (await r.readRenderTargetPixelsAsync(target, 0, 0, 64, 64)).join(); };
    const parts = [...Object.values(g.attributes), g.index, ib], copy = parts.map(a => a.array.slice()), until = async f => { const t = performance.now(); while (!f()) { if (performance.now() - t > 20000) return false; await new Promise(ok => setTimeout(ok, 15)); } return true; };
    const equal = () => parts.every((a, i) => { const x = a.array; return x.constructor === copy[i].constructor && x.length === copy[i].length && x.every((v, k) => v === copy[i][k]); }), rests = () => until(() => parts.every(a => a._a === null)), stats = globalThis.__koopRest.stats;
    const want = await shot(), out = { rests: await rests(), same: await shot() === want, calm: stats.wakes === 0 };
    out.kind = parts.every((a, i) => a.kind.constructor === copy[i].constructor) && packed.attributes.position.kind instanceof Float32Array && stats.wakes === 0;
    // A new material needs the types again, but not the numbers.
    knot.material = new T.MeshNormalMaterial({ flatShading: true }); await shot(); knot.material = new T.MeshNormalMaterial(); out.shader = await shot() === want && stats.wakes === 0;
    await new Promise(ok => setTimeout(ok, 50)); gc(); const t = performance.now(); out.read = equal(); out.ms = Math.round(performance.now() - t); out.woke = stats.wakes; await rests();
    gc(); g.dispose(); out.disposed = await shot() === want && equal(); // drawn again after dispose()
    const p = g.attributes.position; p.array.forEach((v, i, a) => { a[i] = v * 1.4; }); p.needsUpdate = true; out.written = await shot() !== want;
    box.visible = false; out.box = await shot() !== want;
    return { ...out, blind: stats.blind, errors };
  });
  if (rest) {
    console.log(JSON.stringify(rest)); const { ms, woke, ...is } = rest; assert.ok(woke > 0);
    assert.deepEqual(is, { rests: true, same: true, calm: true, kind: true, shader: true, read: true, disposed: true, written: true, box: true, blind: 0, errors: [] });
    console.log('webgpu resting shapes: ok');
  }
  const mixed = await page.evaluate(async () => {
    const T = await import('three/webgpu'), r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
    const errors = [], lit = []; r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const S = 32, camera = new T.OrthographicCamera(0, 32, 8, 0, 0, 2), target = new T.RenderTarget(S * 4, S); camera.position.z = 1;
    for (const order of [[Float32Array, Int16Array, Uint16Array, Uint8Array], [Uint8Array, Uint16Array, Int16Array, Float32Array]]) {
      const scene = new T.Scene(), material = new T.MeshBasicMaterial();
      order.forEach((Kind, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Kind([1, 1, 0, 7, 1, 0, 7, 7, 0, 1, 1, 0, 7, 7, 0, 1, 7, 0]), 3)); const m = new T.Mesh(g, material); m.position.x = i * 8; scene.add(m); });
      r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); const px = await r.readRenderTargetPixelsAsync(target, 0, 0, S * 4, S);
      lit.push(order.map((_, i) => px[(S / 2 * S * 4 + i * S + S / 2) * 4]));
    }
    return { lit, errors };
  });
  if (mixed) {
    console.log(JSON.stringify(mixed)); assert.deepEqual(mixed, { lit: [[255, 255, 255, 255], [255, 255, 255, 255]], errors: [] });
    console.log('webgpu shapes in floats and whole numbers: ok');
  }
  const lean = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { lendModules, shareBlocks } = await import('/src/webgpu/memory.js'), W = 64, errors = [];
    const make = async on => {
      const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
      r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
      let t = 0, buffers = 0; const { device } = r.backend, buffer = device.createBuffer.bind(device); device.createBuffer = d => { if (d.usage & GPUBufferUsage.UNIFORM) buffers++; return buffer(d); };
      const lent = on ? lendModules(r.backend, 1000, () => t) : null, blocks = on ? shareBlocks(r.backend) : null;
      const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 5), target = new T.RenderTarget(W, W), meshes = []; camera.position.z = 2;
      const tile = (i, w, h, side = T.FrontSide) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicNodeMaterial({ color: new T.Color().setHSL(i / 40, 1, .5), side })); m.position.set(i % 8 / 4 - .9, (i >> 3) / 3 - .8, 0); scene.add(m); return m; };
      for (let i = 0; i < 40; i++) meshes.push(tile(i, .2, .2));
      const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return [...await r.readRenderTargetPixelsAsync(target, 0, 0, W, W)]; };
      const shots = [await shot()];
      meshes[3].material.color.set('white'); meshes[7].position.y += .1; shots.push(await shot());
      // Some leave and others come: their places are given back and taken again.
      for (let i = 0; i < 10; i++) { scene.remove(meshes[i]); meshes[i].material.dispose(); meshes[i].geometry.dispose(); }
      shots.push(await shot());
      for (let i = 0; i < 10; i++) tile(i, .1, .3).position.y = .85;
      shots.push(await shot());
      // Long after the last pipeline the modules are let go. A tile that shows both sides then needs a new pipeline from the old texts.
      t = 5000; lent?.sweep(); const held = lent?.stats.held;
      tile(39, .3, .1, T.DoubleSide).rotation.y = Math.PI; shots.push(await shot());
      return { shots, buffers, held, again: lent?.stats.again, blocks };
    };
    const a = await make(false), b = await make(true); if (!a || !b) return null;
    return { same: a.shots.map((s, i) => s.filter((v, k) => v !== b.shots[i][k]).length), lit: a.shots.map(s => s.filter((v, k) => k % 4 < 3 && v).length), buffers: [a.buffers, b.buffers], held: b.held, again: b.again, blocks: b.blocks, errors };
  });
  if (lean) {
    console.log(JSON.stringify(lean)); assert.deepEqual(lean.errors, []);
    assert.ok(lean.same.every(n => n === 0), 'lent modules or shared blocks change the picture: ' + lean.same);
    assert.ok(new Set(lean.lit).size === 5 && lean.lit.every(n => n > 500), 'every step shows another picture: ' + lean.lit);
    assert.deepEqual([lean.held, lean.again], [0, 2], 'both modules were let go and asked again for the pipeline of the two-sided tile');
    assert.ok(lean.buffers[0] > 40 && lean.buffers[1] === lean.blocks.slabs && lean.blocks.slabs <= 2 && lean.blocks.places > 40, 'a buffer each became places in one or two: ' + lean.buffers);
    console.log('webgpu lent modules and shared blocks in pictures: ok');
  }
} finally { await browser.close(); server.close(); }
