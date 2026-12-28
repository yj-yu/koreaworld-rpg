// node tests/nature-rock-travel.mjs
// Travel through all five loaded mountain sets with the browser helper
// worker, using the same Three.js buffers, textures and colliders as play.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

// The Node checks run before the browser step exports CHROMIUM_PATH.
const executablePath = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium']
  .find(path => path && existsSync(path));
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  let workers = 0;
  page.on('worker', () => workers++);
  await page.route('http://rocks.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Peaks</title>' });
    const three = /^\/three\.(core|module)\.js$/.test(path);
    if (!three && !/^\/(nature|lib|data\/nature)\/[a-z-]+\.(js|json)$/.test(path)) return route.abort();
    const root = three ? '../node_modules/three/build' : '../public';
    return route.fulfill({ body: readFileSync(new URL(root + path, import.meta.url)),
      contentType: path.endsWith('.js') ? 'text/javascript' : 'application/json' });
  });
  await page.goto('http://rocks.test/');
  const report = await page.evaluate(async () => {
    const THREE = await import('/three.module.js');
    const { createDomes, SEOUL, ULSAN, MAISAN, SANBANG, HALLA } = await import('/nature/rock-domes.js');
    const sets = [SEOUL, ULSAN, MAISAN, SANBANG, HALLA];
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(96, 96);
    const camera = new THREE.PerspectiveCamera(60, 1, 1, 30000);
    const collider = { extra: [] };
    window.__game = { streamer: { collider } };
    const peaks = sets.map(s => createDomes({ THREE }, scene, s));
    const frame = () => new Promise(r => requestAnimationFrame(r));
    const failures = [];
    const check = (ok, msg) => { if (!ok) failures.push(msg); };
    let now = 1, fetches = 0, signal, late;
    const clock = performance.now.bind(performance);
    performance.now = () => now;
    const fetch = window.fetch.bind(window);
    window.fetch = (url, options) => {
      if (++fetches === 1) {
        signal = options?.signal;
        return new Promise((_, reject) => { late = reject; });
      }
      return fetch(url, options);
    };
    const tick = (x, z) => peaks.forEach(p => p.tick(x, z));
    const away = () => tick(1e6, 1e6);
    async function visit(i) {
      tick(...sets[i].at);
      const end = clock() + 15000;
      while (!peaks[i].mesh && clock() < end) await frame();
      tick(...sets[i].at);
      const mesh = peaks[i].mesh;
      if (!mesh?.visible) throw Error('No peak for ' + sets[i].file);
      const { center, radius } = mesh.geometry.boundingSphere;
      camera.position.copy(center).add(new THREE.Vector3(0, radius, radius * 2));
      camera.lookAt(center);
      renderer.render(scene, camera);
      check(renderer.info.render.calls === 1, 'One draw per occupied region');
      return mesh;
    }
    tick(...ULSAN.at);
    away();
    check(signal?.aborted, 'Leaving cancels the pending download');
    const first = await visit(1);
    late(Error('An old response arrived after the next visit'));
    await frame();
    check(peaks[1].mesh === first, 'Late failure must not retire the new visit');
    const count = fetches;
    away();
    check(!collider.extra.length && !first.visible, 'Distant scenery and collision must stop immediately');
    now += 29000;
    check(await visit(1) === first && fetches === count, 'Short return must reuse geometry');
    const rows = [];
    for (const i of [0, 1, 2, 3, 4]) {
      const mesh = await visit(i);
      const bytes = scene.children.reduce((sum, m) => sum + m.geometry.index.array.byteLength +
        Object.values(m.geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0), 0);
      const { geometries, textures } = renderer.info.memory;
      rows.push({ site: mesh.name, bytes, geometries, textures });
      check(geometries <= 2 && textures <= 4, 'At most one previous region');
    }
    away();
    now += 30001;
    away();
    check(scene.children.length === 0 && !collider.extra.length, 'Release hidden peaks');
    check(renderer.info.memory.geometries === 0 && renderer.info.memory.textures === 0, 'Release GPU resources');
    // Leave after the worker has transferred its buffers but before the
    // installation frame. Even delivering that stale frame out of order
    // must not overwrite a newer visit to the same peak.
    const raf = window.requestAnimationFrame.bind(window);
    let stale;
    window.requestAnimationFrame = callback => { stale = callback; return 0; };
    tick(...HALLA.at);
    const until = clock() + 15000;
    while (!stale && clock() < until) await new Promise(raf);
    window.requestAnimationFrame = raf;
    if (!stale) throw Error('Missing geometry frame');
    away();
    const returned = await visit(4);
    stale();
    check(peaks[4].mesh === returned && scene.children.length === 1, 'Stale frame replaced a live mesh');
    for (const peak of peaks) { peak.dispose(); peak.dispose(); }
    check(!scene.children.length && !collider.extra.length && !renderer.info.memory.geometries &&
      !renderer.info.memory.textures, 'Final disposal');
    renderer.dispose();
    return { rows, failures };
  });
  console.table(report.rows);
  assert.ok(workers > 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(report.failures, []);
} finally {
  await browser.close();
}
