// The cluster store must not change the picture: every camera pose is drawn with culling and without.
// Runs on the software WebGPU adapter, so it checks pixels and counts, never speed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';

const root = process.cwd();
const html = `<!doctype html><meta charset=utf-8>
<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.webgpu.js","three/webgpu":"/node_modules/three/build/three.webgpu.js","three/tsl":"/node_modules/three/build/three.tsl.js","three/":"/node_modules/three/"}}</script>
<script type=module>import { start } from '/scene.js'; start().then(r => window.city = r, e => window.failed = String(e.stack || e));</script>`;

// Runs in the page. A made-up district: streets of boxes with window grids, hills, roads, sun shadow.
async function start() {
  const T = await import('three/webgpu'), { attribute, positionWorld, normalWorld, float, vec3, sin } = await import('three/tsl');
  const { createClusterPool } = await import('/src/webgpu/cull/pool.js'), { TILE, wasRead } = await import('/src/spent.js');
  const W = 480, H = 270, errors = [], old = console.error;
  console.error = (...a) => { errors.push(a.join(' ').slice(0, 800)); old(...a); };
  const renderer = new T.WebGPURenderer({ canvas: new OffscreenCanvas(W, H), antialias: true });
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) return { skipped: 'no WebGPU adapter' };
  renderer.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 800)));
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene(), cityRoot = new T.Group(); scene.add(cityRoot);
  scene.background = new T.Color(0x88aacc);
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 }); sun.shadow.bias = -.0005;
  scene.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0x445566, 1));
  const pool = createClusterPool(cityRoot, scene, null, null, {}, renderer); // {}: the skyline the game passes in
  // One plain material, one node material reading a custom attribute.
  const wall = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const land = new T.MeshStandardNodeMaterial({ roughness: 1 });
  land.colorNode = vec3(.3, .45, .25).mul(attribute('tint', 'float')).mul(sin(positionWorld.x.mul(.4)).mul(.2).add(.8));
  land.userData.ro = 1; // as in src/streamer.js
  const road = new T.MeshBasicNodeMaterial({ side: T.DoubleSide }); road.colorNode = vec3(.2).add(normalWorld.y.mul(.1));

  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const height = (x, z) => 14 * Math.sin(x / 260) * Math.cos(z / 210);
  const mesh = () => ({ pos: [], norm: [], col: [], uv: [], idx: [] });
  const quad = (m, o, u, v, n, c, k = 0) => {
    const b = m.pos.length / 3;
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { for (let i = 0; i < 3; i++) m.pos.push(o[i] + u[i] * s + v[i] * t); m.norm.push(...n); m.col.push(...c); m.uv.push(s, t + k); }
    m.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const pack = m => ({ pos: new Float32Array(m.pos), norm: new Float32Array(m.norm), col: new Float32Array(m.col), uv: new Float32Array(m.uv), idx: new Uint32Array(m.idx) });
  const SIZE = 250, tiles = new Map(), packs = [];
  function add(tx, tz) {
    const walls = mesh(), roads = mesh(), handles = [], x0 = tx * SIZE, z0 = tz * SIZE;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const w = 18 + rnd() * 26, d = 18 + rnd() * 26, h = 8 + rnd() ** 3 * 90, x = x0 + i * 50 + 3, z = z0 + j * 50 + 3, y = height(x, z) - 6, c = [.4 + rnd() * .5, .4 + rnd() * .5, .4 + rnd() * .5];
      const nu = 6, nv = Math.ceil(h / 3.3);
      for (const [o, u, n] of [[[x, y, z + d], [w, 0, 0], [0, 0, 1]], [[x + w, y, z], [-w, 0, 0], [0, 0, -1]], [[x + w, y, z + d], [0, 0, -d], [1, 0, 0]], [[x, y, z], [0, 0, d], [-1, 0, 0]]])
        for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const s = (a + b) % 2 ? 1 : .55; quad(walls, o.map((p, k) => p + u[k] * a / nu + (k === 1 ? h * b / nv : 0)), u.map(p => p / nu), [0, h / nv, 0], n, c.map(p => p * s)); }
      quad(walls, [x, y + h, z + d], [w, 0, 0], [0, 0, -d], [0, 1, 0], c);
    }
    const N = 40, pos = [], norm = [], tint = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + i * SIZE / N, z = z0 + j * SIZE / N; pos.push(x - x0, height(x, z), z - z0); norm.push(0, 1, 0); tint.push(.7 + .3 * rnd()); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    for (let i = 0; i < 40; i++) for (const at of [46, 146]) {
      const x = x0 + i * 6.25, z = z0 + at, y = height(x, z) + .4; quad(roads, [x, y, z + 5], [6.25, 0, 0], [0, 0, -7], [0, 1, 0], [1, 1, 1]);
    }
    // The store may empty all arrays once the card has them, and the pictures below are made after that.
    const run = (...a) => { packs.push(a[4]); const it = pool.prepare(...a, new T.Object3D(), false, tz % 2 ? TILE : null, !(tz % 2)); let s; do s = it.next(); while (!s.done); handles.push(s.value); };
    run('wall', wall, true, true, pack(walls)); run('road', road, false, false, pack(roads));
    // Stored around the tile corner, with an attribute the store does not know.
    run('terrain', land, true, false, { pos: new Float32Array(pos), norm: new Float32Array(norm), idx: new Uint16Array(idx), offset: [x0, 0, z0], attributes: { tint: { array: new Float32Array(tint), itemSize: 1 } } });
    tiles.set(tx + ',' + tz, handles); pool.stage(handles, tx, tz, SIZE, () => { for (const h of handles) h.ok = 1; });
  }
  const camera = new T.PerspectiveCamera(65, W / H, .3, 24000);
  const plain = new T.RenderTarget(W, H, { depthBuffer: true, samples: 1 }), smooth = new T.RenderTarget(W, H, { depthBuffer: true, samples: 4 });
  const frame = () => new Promise(requestAnimationFrame);
  const place = ([x, z, up, yaw, pitch = 0]) => {
    camera.position.set(x, height(x, z) + up, z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    sun.target.position.set(Math.round(x / 20) * 20, 0, Math.round(z / 20) * 20); sun.position.copy(sun.target.position).add(new T.Vector3(180, 300, 120));
  };
  const shoot = async rt => { renderer.setRenderTarget(rt); renderer.render(scene, camera); return renderer.readRenderTargetPixelsAsync(rt, 0, 0, W, H); };
  // Until everything is uploaded and every pipeline exists, for both kinds of target.
  const draw = async () => { await frame(); for (const rt of [plain, smooth]) { renderer.setRenderTarget(rt); renderer.render(scene, camera); } await renderer.backend.device.queue.onSubmittedWorkDone(); };
  // waiting describes the queue at the start of a frame. A job can
  // leave it while its GPU pipeline is still being made. Count the
  // five warm-up frames only after both targets have settled.
  const whole = async () => {
    let stable = 0;
    do {
      await draw();
      const { waiting, making } = renderer.asyncPipelines;
      stable = pool.pending || waiting || making ? 0 : stable + 1;
    } while (stable < 6);
  };
  for (let x = -3; x < 3; x++) for (let z = -3; z < 3; z++) add(x, z);
  place([0, 0, 1.7, 0]); await whole();
  const full = () => packs.filter(p => p.pos.length || p.idx.length).length, given = [packs.length, full()];
  packs.forEach(wasRead); given.push(full());

  // The culled picture comes first and directly after the camera jump, so stale choices would show.
  async function compare(pose, samples = 1) {
    const rt = samples > 1 ? smooth : plain;
    place(pose);
    await frame(); // Three draws a shadow map once per browser frame
    pool.options.enabled = true; const a = await shoot(rt);
    const stats = await pool.stats(camera), shadow = await pool.stats(sun.shadow.camera);
    pool.options.enabled = false; const b = await shoot(rt); pool.options.enabled = true;
    let far = 0, differ = 0; const seen = new Set();
    for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) differ++; if (d > 8) far++; seen.add(a[i] << 8 | a[i + 1]); }
    window.pair = [a, b].map(p => { const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.buffer.slice(0, W * H * 4)), W, H), 0, 0); return c; });
    const sum = (s, k) => s.reduce((n, p) => n + p[k], 0);
    return { samples, far, differ, pixels: a.length / 4, tones: seen.size, clusters: sum(stats, 'clusters'), drawnClusters: sum(stats, 'drawnClusters'), triangles: sum(stats, 'triangles'), drawnTriangles: sum(stats, 'drawnTriangles'), shadowTriangles: sum(shadow, 'drawnTriangles') };
  }
  // How often a pixel of the city is coloured: every wall and road adds 1/32 instead of its colour.
  async function layers(pose, cover) {
    const add = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, blending: T.AdditiveBlending }), rt = plain, was = new Map(), { background } = scene;
    add.colorNode = vec3(1 / 32); add.transparent = false; add.toneMapped = false;
    pool.options.cover = cover; place(pose);
    cityRoot.traverse(m => { if (/^clusters/.test(m.name)) { was.set(m, m.material); m.material = add; } });
    scene.background = null; renderer.setClearColor(0, 1); renderer.asyncPipelines.on = false;
    try {
      for (let i = 0; i < 4; i++) await shoot(rt);
      const px = await shoot(rt);
      let sum = 0, drawn = 0; for (let i = 0; i < px.length; i += 4) { const n = Math.round(px[i] / 255 * 32); sum += n; if (n) drawn++; }
      return sum / drawn;
    } finally { for (const [m, a] of was) m.material = a; scene.background = background; renderer.asyncPipelines.on = true; pool.options.cover = true; }
  }
  // Pixels of the city that are coloured although a car stands in front of them, with the world's origin behind the camera
  // and ahead of it. Then the pixels of a plate that lies in the plane of the road, pulled forward like a manhole cover.
  async function front(order) {
    const add = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false }), car = add.clone(), group = new T.Group(), out = { cars: 0, hidden: [], plates: [] };
    add.colorNode = vec3(1 / 32, 0, 0); car.colorNode = vec3(0, 1, 0);
    const plate = new T.MeshBasicNodeMaterial({ toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); plate.colorNode = vec3(1, 0, 1);
    const pages = cityRoot.children.filter(m => /^clusters/.test(m.name)), was = pages.map(m => [m, m.material, m.renderOrder]), { background } = scene, offset = road.polygonOffset;
    scene.background = null; renderer.setClearColor(0, 1); renderer.asyncPipelines.on = false; pool.options.cover = false; scene.add(group);
    if (order !== undefined) for (const m of pages) if (m.renderOrder < 1) m.renderOrder = order;
    const count = async test => { for (let i = 0; i < 3; i++) await shoot(plain); const p = await shoot(plain); let n = 0; for (let i = 0; i < p.length; i += 4) if (test(p[i], p[i + 1], p[i + 2])) n++; return n; };
    try {
      for (const m of pages) m.material = add;
      for (const way of [-1, 1]) {
        const x = -150, z = -60; group.clear(); place([x, z, 1.7, way < 0 ? 0 : Math.PI]);
        for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.BoxGeometry(1.8, 1.6, 4), car), at = z + way * (6 + i * 7); b.position.set(x + (i % 2 ? 1.6 : -1.6), height(x, at) + .8, at); group.add(b); }
        out.hidden.push(await count((r, g) => g > 128 && r > 0)); out.cars += await count((r, g) => g > 128);
      }
      for (const [m, a] of was) m.material = a;
      Object.assign(road, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, needsUpdate: true });
      for (const [x, z] of [[50, 46], [-500, 146]]) { // near the origin and far from it, the same quad as in add()
        const y = height(x, z) + .4, shape = new T.BufferGeometry(); group.clear(); place([x + 3, z + 2, 9, 0, -1.5]);
        shape.setAttribute('position', new T.Float32BufferAttribute([x, y, z + 5, x + 6.25, y, z + 5, x + 6.25, y, z - 2, x, y, z - 2], 3)); shape.setIndex([0, 1, 2, 0, 2, 3]);
        group.add(new T.Mesh(shape, plate)); out.plates.push(await count((r, g, b) => r > 240 && g < 20 && b > 240));
      }
      return out;
    } finally {
      for (const [m, a, o] of was) { m.material = a; m.renderOrder = o; }
      road.polygonOffset = offset; road.needsUpdate = true; scene.remove(group); scene.background = background; renderer.asyncPipelines.on = true; pool.options.cover = true;
    }
  }
  // A parked camera whose lens moves by part of a pixel in every frame, as light/temporal.js does it. Counts the culls
  // until they stop, then compares the picture of every shift with the whole city.
  async function parked(pose, change) {
    const { computeHaltonOffsets } = await import('three/examples/jsm/tsl/utils/TAAUtils.js'), shifts = computeHaltonOffsets(32), { gpu } = pool;
    const lens = i => { camera.updateProjectionMatrix(); const o = shifts[i % 32]; camera.setViewOffset(W, H, o[0] - .5, o[1] - .5, W, H); };
    place(pose); const culls = [];
    const run = async n => { const before = gpu.passes; for (let i = 0; i < n; i++) { lens(i); await shoot(plain); } return gpu.passes - before; };
    try {
      culls.push(await run(64), await run(32));
      if (change) { change(); culls.push(await run(64), await run(32)); }
      let differ = 0;
      const all = [];
      for (let i = 0; i < 32; i++) { lens(i); all.push(await shoot(plain)); }
      pool.options.enabled = false;
      for (let i = 0; i < 32; i++) { lens(i); const b = await shoot(plain), a = all[i]; for (let k = 0; k < a.length; k += 4) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) differ++; }
      return { culls, differ };
    } finally { pool.options.enabled = true; camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  }
  // The wide ground: the same picture from the store as from its old mesh, with a tile hidden before and one after the change.
  async function wide() {
    const { shelveOverview } = await import('/src/webgpu/cull/overview.js'), nx = 73, nz = 65, cell = 100, x0 = -3630, z0 = -3210, TILE_M = 1000, key = (x, z) => x * 65536 + z;
    const pos = [], col = [], idx = new Uint32Array((nx - 1) * (nz - 1) * 6), sv = new Map(), shape = new T.BufferGeometry();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * cell, z = z0 + j * cell; pos.push(x, height(x, z) - 40 + 60 * Math.sin(x / 700) * Math.sin(z / 500), z); col.push(rnd(), rnd(), rnd()); }
    for (let j = 0, p = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, c = a + nx; for (const v of [a, c, a + 1, a + 1, c, c + 1]) idx[p++] = v; }
    const iA = new T.BufferAttribute(idx, 1); shape.setIndex(iA);
    shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shape.setAttribute('color', new T.Float32BufferAttribute(col, 3)); shape.computeVertexNormals();
    const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96 })); mesh.renderOrder = 2; mesh.frustumCulled = false; scene.add(mesh);
    const hide = (tx, tz) => { // as setOvMask of src/streamer.js
      const at = (t, from, n) => Math.min(n - 1, Math.max(0, Math.round((t * TILE_M - from) / cell))), i0 = at(tx, x0, nx), i1 = at(tx + 1, x0, nx), j0 = at(tz, z0, nz), j1 = at(tz + 1, z0, nz), saved = [];
      for (let j = j0; j < j1; j++) for (let p = (j * (nx - 1) + i0) * 6; p < (j * (nx - 1) + i1) * 6; p++) { saved.push(idx[p]); idx[p] = 0; }
      sv.set(key(tx, tz), new Uint32Array(saved)); iA.needsUpdate = true;
    };
    const poses = [[0, 0, 260, 0, -.2], [900, -400, 260, 2, -.2], [-3, 20, 60, 4, 0], [0, 0, 1500, 1, -1.5]], look = async () => { const out = []; for (const p of poses) { place(p); await whole(); out.push(await shoot(plain)); } return out; };
    const alone = on => { for (const hs of tiles.values()) for (const h of hs) h.vis.visible = !on; };
    alone(true); hide(0, -1); const before = await look();
    const step = shelveOverview(pool, { mesh, sv, nx, nz, x0, z0, cell, iA }, { tile: TILE_M, key });
    let steps = 0; while (mesh.layers.mask && steps++ < 400) { step(); await draw(); }
    const after = await look(), differ = after.map((a, n) => { let d = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - before[n][i + k]))) > 2) d++; return d; });
    const drawn = []; for (const p of poses) { place(p); await whole(); await shoot(plain); drawn.push((await pool.stats(camera)).find(s => s.name === 'overview')); }
    hide(-1, -1); sv.delete(key(0, -1)); const moved = await look();
    let changed = 0; for (let i = 0; i < moved[3].length; i += 4) if (moved[3][i] !== after[3][i]) changed++;
    iA.addUpdateRange(0, 6); step(); const ranges = iA.updateRanges.length;
    alone(false);
    return { steps, differ, changed, ranges, whole: idx.length / 3, drawn: drawn.map(s => s.drawnTriangles), pages: cityRoot.children.filter(m => m.name === 'clusters overview').length };
  }
  return { wide, compare, layers, front, parked, given, errors, pool, add, tiles, whole, pipelines: renderer.asyncPipelines,
    remove(tx, tz) { for (const h of tiles.get(tx + ',' + tz) || []) pool.free(h); tiles.delete(tx + ',' + tz); },
    toggle(tx, tz, on) { for (const h of tiles.get(tx + ',' + tz)) h.vis.visible = on; } };
}

// The depth pass asks the wall shader itself where a wall is open, and takes nothing of what follows.
{
  globalThis.GPUShaderStage ??= {}; globalThis.GPUTextureUsage ??= {}; globalThis.GPUBufferUsage ??= {};
  const { openings } = await import('../src/webgpu/cull/cover.js'), wall = JSON.parse(fs.readFileSync('public/data/streamer-shaders.json')).wall;
  const text = name => wall.find(([n]) => n === name)[1], source = text('common') + '\nvoid main() {\nvec4 diffuseColor=vec4(1.);\n#include <color_fragment>\n' + text('color_fragment') + '\n}';
  const cut = openings(source), main = cut.slice(cut.indexOf('void main'));
  assert.ok(cut.includes('sill-.002') && cut.includes('(vR01W.xz-.05)') && !cut.includes('/relief openings'), 'the question for the openings is not the one of the wall any more');
  assert.equal(main.split('{').length, main.split('}').length); assert.equal(main.match(/^#if/gm).length, main.match(/^#endif/gm).length);
  assert.ok(main.length < text('color_fragment').length / 3, 'more than the openings is asked'); assert.equal(openings('void main() {}'), null);
}

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]), send = (type, body) => { res.writeHead(200, { 'content-type': type }); res.end(body); };
  if (url === '/') return send('text/html', html);
  if (url === '/scene.js') return send('text/javascript', 'export ' + start);
  const file = path.join(root, url);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  send('text/javascript', fs.readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction('window.city || window.failed', null, { timeout: 120000 });
  assert.equal(await page.evaluate('window.failed || ""'), '');
  const skipped = await page.evaluate('city.skipped');
  if (skipped) console.log('[SKIP] ' + skipped);
  else {
    assert.deepEqual(await page.evaluate('city.given'), [108, 54, 0], 'arrays are emptied after the upload, shared ones once they were read');
    const check = async (name, pose, samples) => {
      const r = await page.evaluate(([p, s]) => city.compare(p, s), [pose, samples]);
      assert.deepEqual(await page.evaluate('city.errors'), [], name);
      assert.ok(r.tones > 20 || name.includes('wall'), name + ': blank picture');
      const cut = (a, b) => ((1 - a / b) * 100).toFixed(1) + '%';
      console.log(`${r.differ && r.samples < 2 || r.far > 4 ? '[DIFF]' : '[PASS]'} ${name}: ${r.differ} of ${r.pixels} pixels differ, ${r.far} by more than 8. Removed ${cut(r.drawnClusters, r.clusters)} of ${r.clusters} clusters, ${cut(r.drawnTriangles, r.triangles)} of ${r.triangles} triangles. Shadow draws ${r.shadowTriangles}.`);
      // SHOTS=folder keeps the two pictures of each pose side by side.
      if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, name.replace(/\W+/g, '-') + '.png'), Buffer.from(await page.evaluate(async () => {
        const c = new OffscreenCanvas(960, 270), x = c.getContext('2d'); pair.forEach((p, i) => x.drawImage(p, i * 480, 0));
        let s = ''; for (const v of new Uint8Array(await (await c.convertToBlob()).arrayBuffer())) s += String.fromCharCode(v); return btoa(s);
      }), 'base64'));
      all.push(r); return r;
    }, all = [];
    await check('street', [-3, 20, 1.7, 0]);
    await check('street, 4 samples', [-3, 20, 1.7, 0], 4);
    for (const [i, yaw] of [.7, 2.4, 3.1, 4.6, 5.5].entries()) await check('fast turn ' + i, [-3, 20, 1.7, yaw]);
    await check('turn, 4 samples', [-3, 20, 1.7, 3.1], 4);
    // Half a metre from a wall, then a step past its corner in one frame.
    const near = await check('behind a wall', [15, 1.5, 3, Math.PI]); await check('around the corner', [-3, 1.5, 3, Math.PI]);
    for (let i = 0; i < 6; i++) await check('walk ' + i, [-600 + i * 230, 147 - i * 50, 1.7, i * 1.3, .1]);
    // The depth of the walls goes first. It must hide pixels before they are coloured, and change none.
    const [bare, covered] = await page.evaluate(async () => { const p = [100, 100, 95, .8, -.5]; return [await city.layers(p, false), await city.layers(p, true)]; });
    console.log(`a pixel of the city is coloured ${bare.toFixed(2)} times, ${covered.toFixed(2)} times behind the depth of the walls`);
    assert.ok(covered < 1 + (bare - 1) * .5, 'walls behind walls are still coloured');
    // Cars hide the city, whichever way the camera looks, and what lies on the road stays on top of it.
    const [now, first, last] = await page.evaluate(async () => [await city.front(), await city.front(-1), await city.front(0)]);
    console.log(`city pixels coloured behind cars, away from the origin and towards it: ${now.hidden} of ${now.cars}, by distance ${last.hidden}, city first ${first.hidden}. Plates ${now.plates}, by distance ${last.plates}, city first ${first.plates}`);
    // Some edges of houses stand in front of a car and count as well.
    assert.ok(Math.max(...now.hidden) < 100 && Math.min(...first.hidden) > 1000, 'the city is coloured behind cars');
    assert.ok(Math.min(...now.plates) > 1000); assert.deepEqual(now.plates, first.plates, 'the road covers what lies on it');
    // A camera at rest stops choosing after every shift of its lens was seen, and starts again when tiles change.
    for (const [name, pose, change] of [['street', [-3, 20, 1.7, 0]], ['roof', [100, 100, 95, .8, -.5], true]]) {
      const { culls, differ } = await page.evaluate(([p, c]) => city.parked(p, c ? () => city.toggle(-1, 0, false) : null), [pose, change]);
      await page.evaluate(async () => { city.toggle(-1, 0, true); await city.whole(); });
      console.log(`parked, ${name}: ${culls} culls in 64 and 32 pictures${change ? ', the same again after a tile left' : ''}, ${differ} pixels differ over 32 shifts`);
      assert.ok(culls.every((n, i) => i % 2 ? n === 0 : n >= 32 && n < 45), 'a parked camera goes on choosing: ' + culls); assert.equal(differ, 0);
    }
    await check('roof', [100, 100, 95, .8, -.5]); await check('bird', [0, 700, 350, 0, -.5]); await check('straight down', [0, 0, 300, 0, -1.5]);
    // Tiles leave and arrive. Freed slots are reused by other tiles.
    await page.evaluate(async () => { city.remove(0, 0); city.remove(-1, -1); city.toggle(-1, 0, false); await city.whole(); });
    await check('tiles removed', [-3, 20, 1.7, 0]);
    await page.evaluate(async () => { city.add(0, 0); city.add(4, 0); city.toggle(-1, 0, true); await city.whole(); });
    await check('tiles added', [-3, 20, 1.7, 0]);
    // A page grows by copying itself, and gives memory back once most of its tiles are gone.
    const room = () => page.evaluate(async () => (await city.pool.stats()).reduce((n, p) => n + p.room, 0));
    const full = await room();
    await page.evaluate(async () => { for (let x = -3; x < 3; x++) for (let z = -3; z < 3; z++) if (x || z) city.remove(x, z); city.remove(4, 0); await city.whole(); for (let i = 1; i < 9; i++) { city.pool.trim(i * 1e6); await city.whole(); } });
    assert.ok(await room() < full * .4, `an almost empty city keeps room for ${await room()} of ${full} vertices`);
    await check('tiles gone, pages shrunk', [40, 60, 90, .4, -.5]);
    await page.evaluate(async () => { for (let x = -3; x < 3; x++) for (let z = -3; z < 3; z++) if (!city.tiles.has(x + ',' + z)) city.add(x, z); await city.whole(); });
    await check('pages grown again', [-3, 20, 1.7, 0]);
    const wide = await page.evaluate('city.wide()'); assert.deepEqual(await page.evaluate('city.errors'), [], 'wide ground');
    console.log('wide ground: ' + JSON.stringify(wide));
    assert.ok(wide.steps < 400 && wide.pages === 1, 'the wide ground never changed over');
    assert.ok(wide.differ.every(d => d < 40), 'the wide ground looks different in the store'); assert.ok(wide.changed > 100, 'hiding a tile changes nothing');
    assert.ok(wide.drawn.slice(0, 3).every(n => n > 0 && n < wide.whole * .5), 'the wide ground is still drawn whole'); assert.equal(wide.ranges, 0);
    // The game draws one sample per pixel. With four, an edge may round differently, and a gap
    // narrower than a pixel is only as sure as the occluder depth, which has one sample.
    const share = all.reduce((s, r) => s + r.differ, 0) / all.reduce((s, r) => s + r.pixels, 0);
    console.log(`${all.length} poses, ${(share * 100).toFixed(4)}% of pixels differ, pipelines built beside the frame: ${await page.evaluate('city.pipelines.built')}`);
    assert.ok(all.every(r => r.samples > 1 ? r.far <= 4 && r.differ <= r.pixels * 5e-4 : !r.differ), 'culling changed the picture');
    assert.ok(near.drawnTriangles < near.triangles * .4, 'nothing was hidden behind a wall');
  }
} finally { await browser.close(); server.close(); }
