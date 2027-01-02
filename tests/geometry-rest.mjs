// public/lib/geometry-rest.js with three as the build ships it: a still shape leaves memory after its upload, code that reads its
// numbers later still gets them, and it is drawn again, the same, after each lost graphics context.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] geometry rest: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  if (!q.url.endsWith('.js')) return r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript');
  const id = q.url === '/geometry-rest.js' ? 'public/lib/geometry-rest.js' : q.url === '/spent.js' ? 'src/spent.js' : 'node_modules/three' + q.url;
  if (!existsSync(id)) return r.writeHead(404).end();
  const code = readFileSync(id, 'utf8');
  const hook = q.url === '/geometry-rest.js' ? '\nexport { tick };' : '';
  r.end((threeLeanPlugin().transform(code, id)?.code ?? code) + hook);
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--js-flags=--expose-gc'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  // The tile can leave before the queue runs or while the Blob is on
  // its way to Cache Storage. Exercise both readers with the real drop().
  for (const webgl of [true, false]) {
    const probe = await browser.newPage();
    try {
      await probe.goto(page.url());
      const result = await probe.evaluate(async webgl => {
        const { tick } = await import('/geometry-rest.js'), { drop } = await import('/spent.js');
        const T = await import('/src/Three.js'), gl = { isContextLost: () => false };
        globalThis.__game = { renderer: { isWebGLRenderer: webgl, getContext: () => gl } };
        const add = (x, interleaved = false) => {
          const a = interleaved ? new T.InterleavedBuffer(x, 2) : new T.BufferAttribute(x, 1);
          globalThis.__koopRest.up(a, {}, gl);
          a._r.at -= 5000;
          return a;
        };
        const old = add(new Uint32Array(1024)), road = add(new Float32Array(1024).fill(17));
        const cases = [1, 2, 3, 4, 5].map(i => add(new Uint16Array(4096).fill(i), i === 5));
        const uv = new T.InterleavedBufferAttribute(cases[4], 2, 0);
        const data = Uint16Array.from({ length: 3072 }, (_, i) => i + 31), next = add(data);
        drop({ idx: old._a });
        const first = tick();
        const writing = road._r.writing;
        drop({ pos: road._a });
        await first;
        const read = next._r.read;
        const exact = x => x instanceof Uint16Array && x.length === 3072 && x.every((v, i) => v === i + 31);
        const stored = next._r.asleep && !!read && exact(await read()) && (webgl || exact(read.now()));
        // Even after a successful write the weak reference can be alive
        // but have no bytes. Cloning must wait for the stored copy.
        drop({ idx: data });
        const pending = [];
        globalThis.__koopRest.whole({ attributes: { color: next } }, pending);
        await Promise.all(pending);
        const rest = globalThis.__koopRest, reads = [], pendingDisk = [];
        // Models can disappear while the disk is answering. Observe the
        // private slice as well as the array that code outside three kept.
        for (const a of cases) {
          const r = a._r, stored = r.read;
          r.weak = null;
          r.read = async () => {
            const x = await stored();
            reads[cases.indexOf(a)] = x;
            return x;
          };
          rest.whole({ attributes: { color: a } }, pendingDisk);
        }
        const [gone, replaced, owned, held, pair] = cases;
        rest.discard({ attributes: { color: gone } });
        const fresh = replaced.array = new Uint16Array(4096).fill(42);
        await Promise.all(pendingDisk);
        const live = held.array;
        for (const a of [owned, held, pair]) a._r.at -= 5000;
        await tick();
        const released = reads.every((x, i) => i === 3 || x.byteLength === 0);
        const stable = gone._r.dead && !gone._r.asleep && !gone._a && !gone._r.mine &&
          replaced.array === fresh && fresh[0] === 42 && held.array === live && live[0] === 4;
        const another = [];
        rest.whole({ attributes: { color: owned } }, another);
        await Promise.all(another);
        const firstRead = owned._r.mine.every(v => v === 3) && owned._r.mine.length === 4096;
        // Leaving after the lookup but before the first draw: no readback
        // on dispose, but a builder still finishing its copy can read later.
        const g = new T.BufferGeometry(), group = new T.Group();
        g.setAttribute('color', held);
        g.setAttribute('uv', uv);
        g.setIndex(owned);
        group.add(new T.Mesh(g));
        const shared = new T.Mesh(new T.BufferGeometry().setIndex(next));
        shared.userData.sharedGeo = true;
        group.add(shared);
        const borrowed = next._r.mine;
        const stale = rest.lay(group), visit = rest.lay(group);
        const slice = owned._r.mine, buffer = owned._r.buffer;
        stale.release();
        const current = slice?.byteLength === 8192 && !owned._r.asleep;
        visit.release();
        visit.release();
        const parked = firstRead && current && !slice.byteLength && owned._r.asleep && owned._r.laid &&
          pair._r.laid && pair._r.asleep && !rest.remove(pair, pair._r.buffer) && exact(borrowed) &&
          !rest.remove(owned, buffer) && !owned._r.buffer && held.array === live && live[0] === 4;
        shared.userData.sharedGeo = false;
        next.needsUpdate = true;
        rest.lay(group).release();
        const newer = exact(borrowed);
        const late = [];
        rest.whole(g, late);
        await Promise.all(late);
        const roundtrip = newer && owned.array.every(v => v === 3) && owned.array.length === 4096 &&
          pair.array.every(v => v === 5) && pair.array.length === 4096;
        return { parked, released, stable, roundtrip, writing, retired: !old._r.read && !road._r.read, stored, restored: exact(next.array) };
      }, webgl);
      assert.deepEqual(result, { parked: true, released: true, stable: true, roundtrip: true, writing: true, retired: true, stored: true, restored: true }, webgl ? 'async restore' : 'direct restore');
    } finally { await probe.close(); }
  }
  const out = await page.evaluate(async () => {
    const T = await import('/src/Three.js'), { restPixels } = await import('/geometry-rest.js');
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true }), gl = renderer.getContext(); renderer.setSize(64, 64, false);
    globalThis.__game = { renderer };
    const camera = new T.PerspectiveCamera(50, 1, .1, 10), scene = new T.Scene(); camera.position.set(1, 1, 3); camera.lookAt(0, 0, 0);
    const g = new T.TorusKnotGeometry(.6, .2, 90, 12), h = new T.BoxGeometry(.5, .5, .5, 14, 14, 14), small = new T.BoxGeometry(.2, .2, .2), mat = new T.MeshNormalMaterial();
    h.setAttribute('color', new T.BufferAttribute(Float32Array.from({ length: h.attributes.position.count * 3 }, (_, i) => i * 29 % 97 / 96), 3));
    const box = new T.Mesh(h, new T.MeshBasicMaterial({ vertexColors: true })); box.position.set(-.9, .8, 0); scene.add(new T.Mesh(g, mat), box, new T.Mesh(small, mat));
    const packed = new T.BufferGeometry(), ib = new T.InterleavedBuffer(new Float32Array(1200).map((_, i) => Math.sin(i * 7) * .4), 3);
    packed.setAttribute('position', new T.InterleavedBufferAttribute(ib, 3, 0)); const cloud = new T.Points(packed, new T.PointsMaterial({ size: .1 })); cloud.position.set(-.8, -.8, 0); scene.add(cloud);
    const bytes = (n, k) => Uint8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 255 : i * k % 251), flat = new T.DataTexture(bytes(64, 37), 8, 8), deep = new T.DataArrayTexture(bytes(128, 53), 8, 8, 2);
    for (const t of [flat, deep]) { t.needsUpdate = true; restPixels(t); }
    const wall = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { a: { value: flat }, b: { value: deep } }, vertexShader: 'out vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'precision highp sampler2DArray;in vec2 v;out vec4 o;uniform sampler2D a;uniform sampler2DArray b;void main(){o=vec4(texture(a,v).rgb*.5+texture(b,vec3(v,1.)).gbr*.5,1.);}' }));
    wall.position.set(.9, -.4, .5); scene.add(wall);
    const shot = () => { renderer.render(scene, camera); const d = new Uint8Array(64 * 64 * 4); gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, d); return d.join(); };
    const until = async f => { const t = performance.now(); while (!f()) { if (performance.now() - t > 20000) return false; await new Promise(r => setTimeout(r, 15)); } return true; };
    const parts = [...[g, h].flatMap(x => [...Object.values(x.attributes), x.index]), ib];
    const rests = () => until(() => parts.every(a => a._a === null) && !flat.image.data && !deep.image.data);
    const normals = new Set([g.attributes.normal, h.attributes.normal]); // the card holds normals and colours rounded (vite-three-lean.mjs)
    const copy = parts.map(a => a.array.slice()), equal = () => parts.every((a, i) => { const x = a.array; return x.constructor === copy[i].constructor && x.length === copy[i].length && x.every((v, k) => Math.abs(v - copy[i][k]) <= (normals.has(a) ? .001 : a === h.attributes.color ? 8e-6 : 0)); });
    const want = shot(), res = { rests: await rests(), small: small.attributes.position._a !== null, same: shot() === want, back: [] };
    await new Promise(r => setTimeout(r, 50)); gc(); // nobody holds the arrays any more, the card has to give them back
    res.read = equal() && shot() === want && await rests(); // everyone gets the numbers, then they rest again
    // Someone who kept the array writes into it while the attribute rests: the same array comes back, and the change arrives.
    const p = h.attributes.position, held = p.array, kept = held.slice();
    p._r.wakes = 0; await until(() => p._a === null); held.forEach((v, i) => { held[i] = v * 1.5; }); p.needsUpdate = true;
    res.held = shot() !== want && p.array === held; held.set(kept); p.needsUpdate = true; res.undone = shot() === want;
    p._r.ups = p._r.wakes = 0; p._r.keep = false; globalThis.__koopRest.queue.add(p); await rests();
    const ext = gl.getExtension('WEBGL_lose_context');
    const stats = globalThis.__koopRest.stats; let loads = 0;
    for (let i = 0; i < 2; i++) {
      gc(); loads = stats.loads; // nothing in memory, so the file on disk has to do
      ext.loseContext(); await new Promise(r => setTimeout(r, 200)); ext.restoreContext(); await until(() => !gl.isContextLost());
      if (i) shot(); // a frame before the numbers are back
      res.back.push(await until(() => shot() === want) && await rests() && shot() === want && stats.loads > loads);
    }
    // Drawn once with the stand-ins and then out of view while the numbers arrive (behind the camera, a slow frame): still the same picture later.
    gc(); ext.loseContext(); await new Promise(r => setTimeout(r, 200)); ext.restoreContext(); await until(() => !gl.isContextLost());
    shot(); await until(() => parts.every(a => !a._r.loading && !a._r.hole)); await new Promise(r => setTimeout(r, 6000)); gc();
    res.unseen = await until(() => shot() === want) && equal();
    g.dispose(); res.disposed = await until(() => shot() === want) && await rests() && equal(); // used again after dispose()
    // A model that has never been in view rests too. Nobody may see it empty: the check says when it can be drawn.
    const far = new T.Group(), k = new T.TorusKnotGeometry(.5, .2, 80, 10), knot = new T.Mesh(k, mat), full = [...Object.values(k.attributes), k.index], were = full.map(x => x.array.slice());
    k.boundingSphere = null; far.add(knot); far.visible = false; scene.add(far);
    const check = globalThis.__koopRest.lay(far), blind = stats.blind;
    res.laid = check() && await until(() => full.every(x => x._a === null)) && !!k.boundingSphere;
    gc(); res.asked = !check() && await until(check) && full.every((x, i) => x.array.every((v, j) => v === were[i][j])) && stats.blind === blind;
    far.visible = true; res.seen = shot() !== want; far.visible = false;
    // A shape its maker gave up: once it rests, the array itself is empty, and later readers still get every number.
    const { giveUp } = await import('/spent.js'), given = () => giveUp(new T.TorusKnotGeometry(.4, .1, 70, 9)), u = given(), w = given();
    const all = x => [...Object.values(x.attributes), x.index], raws = all(u).map(a => a._a), truth = raws.map(x => x.slice()), wraw = w.attributes.position._a;
    const um = new T.Mesh(u, mat), wm = new T.Mesh(w, mat); um.position.set(.3, .5, 1); wm.position.set(-.3, -.5, 1); scene.add(um, wm);
    const both = shot(), early = w.attributes.position.array; // read between the upload and the rest: from now on somebody holds it
    const near = (x, a, i) => x.length === truth[i].length && x.constructor === truth[i].constructor && x.every((v, k) => Math.abs(v - truth[i][k]) <= (a === u.attributes.normal ? .001 : 0));
    res.given = both !== want && await until(() => [...all(u), ...all(w)].every(a => a._r.asleep)) && raws.every(x => x.length === 0) && shot() === both && all(u).every((a, i) => near(a.array, a, i));
    // Copy a resting model without a synchronous GPU read. Keep arrays still held by the caller, down to the original object.
    const pending = [], read = gl.getBufferSubData;
    let reads = 0;
    gl.getBufferSubData = function (...args) { reads++; return read.apply(this, args); };
    const waiting = !globalThis.__koopRest.whole(w, pending);
    await Promise.all(pending);
    res.prepared = waiting && pending.length > 0 && all(w).every((a, i) => near(a.array, a, i)) && !reads && shot() === both;
    gl.getBufferSubData = read;
    res.early = w.attributes.position.array === early && early === wraw && early.length === truth[0].length && early.every((v, i) => v === truth[0][i]);
    await until(() => all(u).every(a => a._r.asleep)); gc(); loads = stats.loads;
    ext.loseContext(); await new Promise(r => setTimeout(r, 200)); ext.restoreContext(); await until(() => !gl.isContextLost());
    const hole = u.attributes.normal.array; res.unit = Math.abs(Math.hypot(hole[0], hole[1], hole[2]) - 1) < 1e-6; // never a zero direction while the disk is read
    res.returned = await until(() => shot() === both) && stats.loads > loads && all(u).every((a, i) => near(a.array, a, i));
    u.dispose(); w.dispose(); scene.remove(um, wm);
    const names = await caches.keys();
    res.box = names.length;
    // These two images are smaller than a resting shape. The same files should serve all three restores.
    const files = await (await caches.open(names[0])).matchAll();
    const sizes = await Promise.all(files.map(async file => (await file.blob()).size));
    res.pictures = sizes.filter(n => n === 256 || n === 512).sort();
    return res;
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(out, { rests: true, small: true, same: true, back: [true, true], read: true, held: true, undone: true, unseen: true, disposed: true, laid: true, asked: true, seen: true, given: true, prepared: true, early: true, unit: true, returned: true, box: 1, pictures: [256, 512] });
  // Keep objects alive across two losses, then dispose them. The previous WebGL handles died with the
  // context. Losing a chunk immediately after restore must work even before the first new frame.
  const cleanup = await page.evaluate(async () => {
    const T = await import('/src/Three.js'), renderer = new T.WebGLRenderer(), gl = renderer.getContext();
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 20);
    camera.position.z = 3; renderer.setSize(16, 16, false);
    const create = () => {
      const texture = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      texture.needsUpdate = true;
      const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map: texture }), 1);
      mesh.setColorAt(0, new T.Color(0xff0000));
      const target = new T.WebGLRenderTarget(16, 16, { depthTexture: new T.DepthTexture(16, 16) });
      scene.add(mesh);
      return {
        count: () => [mesh, mesh.geometry, mesh.material, texture, target, target.depthTexture].map(o => o._listeners?.dispose?.length || 0),
        render() { renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); },
        drop() { scene.remove(mesh); mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); texture.dispose(); target.dispose(); }
      };
    };
    const ext = gl.getExtension('WEBGL_lose_context'), failures = [];
    const event = type => new Promise((ok, fail) => {
      const timeout = setTimeout(() => fail(Error('missing ' + type)), 15000);
      gl.canvas.addEventListener(type, () => { clearTimeout(timeout); setTimeout(ok, 50); }, { once: true });
    });
    const check = phase => { const n = gl.getError(); if (n) failures.push([phase, n]); };
    const live = create();
    live.render(); const before = live.count(), counts = [];
    check('initial');
    for (let i = 0; i < 2; i++) {
      const old = create(); old.render(); check('render');
      const lost = event('webglcontextlost');
      ext.loseContext(); await lost;
      const back = event('webglcontextrestored');
      ext.restoreContext(); await back;
      check('restore');
      old.drop(); check('unloaded');
      live.render(); check('redrawn'); counts.push(live.count());
    }
    live.drop(); check('disposed');
    const left = [renderer.info.memory.geometries, renderer.info.memory.textures];
    renderer.dispose(); check('renderer');
    return { before, counts, failures, left };
  });
  assert.deepEqual(cleanup.failures, []);
  assert.deepEqual(cleanup.counts, [cleanup.before, cleanup.before], 'one set of listeners per renderer');
  assert.deepEqual(cleanup.left, [0, 0]);
  console.log('geometry rest ok');
} finally { await browser.close(); server.close(); }
