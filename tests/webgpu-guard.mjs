// No WebGPU, a failed start and a lost device must all end in the normal game, at the same place.
// node tests/webgpu-guard.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';
import { FAILED, BACK, failedLately, placeOf, remember, unfit } from '../src/webgpu/guard.js';
import { comeBack, take } from '../public/lib/come-back.js';
import { pages, shaky, summary } from '../public/app-ext/speed-card.js';

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const limits = { maxTextureDimension2D: 8192, maxSampledTexturesPerShaderStage: 16 }, gpu = adapter => ({ requestAdapter: async () => adapter });
assert.equal(await unfit(null), 'none');
// The speed card compares the two pages with each other.
assert.equal(pages('/koreaworld-rpg/webgpu.html'), './'); assert.equal(pages('/koreaworld-rpg/'), './webgpu.html');
assert.deepEqual(summary([...Array(99).fill(10), 110], [4, 6]), { ms: 11, slow: 110, longest: 110, work: 5 }); assert.equal(summary([]), null);
assert.ok(shaky(18, 41) && !shaky(18, 20) && !shaky(18, undefined));
assert.equal(await unfit(gpu(null)), 'no adapter');
assert.equal(await unfit(gpu({ limits, info: { isFallbackAdapter: true } })), 'software');
assert.equal(await unfit(gpu({ limits: { ...limits, maxTextureDimension2D: 4096 } })), 'limits');
assert.equal(await unfit({ requestAdapter: () => { throw Error('driver'); } }), 'error');
assert.equal(await unfit({ requestAdapter: () => new Promise(() => {}) }, 20), 'late');
assert.equal(await unfit(gpu({ limits })), '');

const store = box(), day = 864e5;
assert.equal(failedLately(store, 0), '');
remember('lost', store, 1000);
assert.equal(failedLately(store, 1000 + day - 1), 'lost');
assert.equal(failedLately(store, 1000 + day), '', 'tries again after a day');
store.setItem(FAILED, '{broken');
assert.equal(failedLately(store, 0), '');

assert.equal(placeOf({ worldFrames: 0, st: { pos: { x: 1, z: 2 } } }), null, 'nothing to keep before the first frame');
const place = placeOf({ worldFrames: 9, st: { pos: { x: 12.5, z: -40 }, yaw: 1, camYaw: 2, camPitch: .3 } }, 5000);
store.setItem(BACK, JSON.stringify(place));
assert.deepEqual(take(store, 6000), place);
assert.equal(take(store, 6000), null, 'used once');
store.setItem(BACK, JSON.stringify(place));
assert.equal(take(store, 5000 + 11 * 60e3), null, 'too old');
{
  const went = [], button = { disabled: false, click() { went.push('start'); W.__game.worldFrames = 5; } }, said = [];
  const W = { document: { getElementById: id => id === 'loading' ? { style: { display: 'none' } } : button }, __game: { worldFrames: 0, st: {}, toast: t => said.push(t), safeTeleport: async (x, z) => { went.push([x, z]); } } };
  assert.equal(await comeBack(place, W), true);
  assert.deepEqual(went, ['start', [12.5, -40]]);
  assert.deepEqual(W.__game.st, { yaw: 1, camYaw: 2, camPitch: .3 });
  assert.equal(said.length, 1);
}

const root = process.cwd(), plugin = webgpuPlugin();
const PAGE = `<!doctype html><canvas id=c></canvas><script type=importmap>{"imports":{"three":"/src/webgpu/three.js","three/addons/":"/node_modules/three/examples/jsm/","three/src/":"/node_modules/three/src/","three/webgpu":"/three/three.webgpu.js","three/tsl":"/three/three.tsl.js"}}</script>
<script type=module>window.__koopClassic = '/classic'; const { WebGLRenderer: GameRenderer } = await import("three"), { rendererReady } = await import("/src/webgpu/renderer.js");
window.r = new GameRenderer({ canvas: document.querySelector('#c') }); rendererReady().then(() => { window.started = true; });</script>`;
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0], html = { '/play': PAGE, '/classic': '<!doctype html><p>classic' }[url];
  if (html) return void res.writeHead(200, { 'content-type': 'text/html' }).end(html);
  const file = path.join(root, decodeURIComponent(url).replace(/^\/three\//, '/node_modules/three/build/'));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  if (/build\/three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call({ error(m) { throw Error(m); } }, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch(), at = `http://127.0.0.1:${server.address().port}`;
// The test machine only has a software adapter, which the guard turns away. This makes it look real.
const real = () => { for (const C of [globalThis.GPUAdapterInfo, globalThis.GPUAdapter]) if (C && 'isFallbackAdapter' in C.prototype) Object.defineProperty(C.prototype, 'isFallbackAdapter', { get: () => false }); };
const open = async (init, query = '') => { const context = await browser.newContext(), page = await context.newPage(); page.setDefaultTimeout(20000); page.on('pageerror', e => console.log('page error', e.message)); if (init) await page.addInitScript(init); await page.goto(at + '/play' + query); return page; };
try {
  let page = await open(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }), '?tier=top&city=1');
  await page.waitForURL('**/classic?city=1');
  page = await open(() => { GPU.prototype.requestAdapter = async () => null; });
  await page.waitForURL('**/classic');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), FAILED), null, 'only a failure in play is remembered');
  page = await open(() => { GPUAdapter.prototype.requestDevice = async () => { throw Error('no device'); }; });
  await page.waitForURL('**/classic');

  page = await open(real);
  const probe = await page.evaluate(async () => !!await navigator.gpu?.requestAdapter());
  if (probe) {
    await page.waitForFunction('window.started');
    assert.equal(new URL(page.url()).pathname, '/play', 'a working device stays');
    await page.evaluate(() => { window.__game = { worldFrames: 9, st: { pos: { x: 3, z: 4 }, yaw: 1, camYaw: 1, camPitch: 0 } }; r.onDeviceLost({ api: 'WebGPU', message: 'test' }); });
    await page.waitForURL('**/classic');
    assert.equal(await page.evaluate(k => JSON.parse(sessionStorage.getItem(k)).z, BACK), 4);
    await page.goto(at + '/play');
    await page.waitForURL('**/classic');
    await page.goto(at + '/play?tier=high');
    await page.waitForFunction('window.started');
  } else console.log('[SKIP] lost device: no WebGPU adapter');
  console.log('[PASS] WebGPU guard: missing, failed and lost devices open the normal game at the same place');
} finally { await browser.close(); server.close(); }
