// Start failures fall back before play. A later failure can only offer a switch, at the same place.
// node tests/webgpu-guard.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';
import { webgpuPlugin } from '../scripts/vite-webgpu.mjs';
import { runInNewContext } from 'node:vm';
import { DEFAULT, SHARE, follow, onePage } from '../scripts/webgpu-page.mjs';
import { FAILED, BACK, easing, failedLately, keepsClosing, mayRetry, noteOpen, placeOf, remember, unfit } from '../src/webgpu/guard.js';
import { comeBack, take } from '../public/lib/come-back.js';
import { graphicsChoice, slower, WISH } from '../public/lib/graphics-choice.js';
import { pages, report, shaky, sharper, summary, verdict } from '../public/app-ext/speed-card.js';

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const limits = { maxTextureDimension2D: 8192, maxSampledTexturesPerShaderStage: 16 }, gpu = adapter => ({ requestAdapter: async () => adapter });
assert.equal(await unfit(null), 'none');
// The speed card compares the two pages with each other.
assert.equal(pages('/koreaworld-rpg/webgpu.html'), './?gl=1'); assert.equal(pages('/koreaworld-rpg/'), './webgpu.html?');
assert.deepEqual(summary([...Array(99).fill(10), 110], [4, 6]), { ms: 11, slow: 110, longest: 110, work: 5 }); assert.equal(summary([]), null);
assert.ok(shaky(18, 41) && !shaky(18, 20) && !shaky(18, undefined));
{
  const run = (ms, slow = ms * 1.5) => ({ still: { ms, slow, longest: slow, work: 5 }, drive: { ms, slow, longest: 90, work: 6 }, about: '585 x 1266, 60%, phone, apple' });
  assert.deepEqual(verdict({ now: run(30), new: run(20) }), ['새 그래픽이 {0}배 빠릅니다', '1.5']);
  assert.deepEqual(verdict({ now: run(20), new: run(30) }), ['새 그래픽이 {0}배 느립니다', '1.5']);
  assert.equal(verdict({ now: run(16.7, 17), new: run(16.7, 17.5) })[0], '두 그래픽의 속도가 비슷합니다');
  assert.deepEqual(verdict({ now: run(16.7, 34), new: run(16.7, 17) }), ['새 그래픽이 {0}배 빠릅니다', '2.0'], 'the same average, fewer slow frames');
  assert.match(verdict({ now: run(20), new: { closed: true } })[0], /닫았습니다/); assert.equal(verdict({ now: run(20) }).length, 1);
  assert.equal(sharper({ now: run(20), new: run(20) }), null); assert.equal(sharper({ now: { pixels: 100 }, new: { pixels: 200 } })[1], '2.0');
  const text = report({ now: run(30), new: run(20) }, { device: 'iPhone', at: new Date(0) });
  assert.match(text, /1\.5배 빠릅니다/); assert.match(text, /20 ms \(50 fps\)/); assert.match(text, /iPhone\n1970-01-01T00:00Z$/);
  assert.doesNotThrow(() => report({ now: run(30), new: { closed: true } }));
}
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

{
  // A page that the browser closes again and again gives up. One closed in the background, or left properly, does not count.
  const log = box();
  assert.equal(keepsClosing(log, 0), false);
  for (const [hidden, open, at, gone] of [[true, true, 1, false], [false, false, 2, false], [false, true, 3, false], [false, true, 4, false], [false, true, 5, true]]) { noteOpen(open, hidden, log); assert.equal(keepsClosing(log, at), gone, `closing ${at}`); }
  assert.equal(mayRetry(log, 6 + 10 * 60e3), true, 'ten minutes later it may try again');
  assert.equal(mayRetry({ getItem: () => null, setItem: () => { throw Error('full'); } }, 0), false, 'without a memory it never goes round in circles');
}
{ // Short of graphics memory: one quality step in place, and the page is left only when that does not help.
  const MEM = 'GPUOutOfMemoryError', BAD = 'GPUValidationError';
  let t = 1e5, left = 2, steps = 0;
  const lower = () => left > 0 && (left--, steps++, true), at = (over, ms, type) => { t += ms; return over(type); };
  let over = easing(lower, () => t);
  assert.equal(at(over, 0, BAD), false, 'other errors are not about memory');
  assert.deepEqual([at(over, 0, MEM), at(over, 100, MEM), at(over, 500, MEM), steps], [false, false, false, 1], 'refusals of one moment are one step');
  assert.equal(at(over, 300, BAD), false); assert.equal(at(over, 1500, BAD), false, 'a short break of the picture heals');
  assert.equal(at(over, 9e4, MEM), false, 'much later it steps down again'); assert.equal(steps, 2);
  assert.equal(at(over, 9e4, MEM), true, 'nothing lower is left');
  left = 9; over = easing(lower, () => t);
  assert.equal(at(over, 0, MEM), false); assert.equal(at(over, 2e4, MEM), true, 'short again at once');
  over = easing(lower, () => t); at(over, 0, MEM);
  let gone = 0; for (let i = 0; i < 40 && !gone; i++) gone = at(over, 100, BAD) ? i : 0;
  assert.ok(gone > 28 && gone < 35, 'a picture that stays broken for 3 s: ' + gone);
}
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

{ // The setting: opt in, keep the place, and go back next time when this device is slower with it.
  const device = box(), tab = box(), went = [];
  const open = (isNew, search = '?gl=1&city=1') => graphicsChoice({ localStorage: device, sessionStorage: tab, navigator: { gpu: {} }, __koopRenderer: isNew ? {} : undefined, __koopClassic: './',
    __game: { st: { pos: { x: 3, z: 4 }, yaw: 1, camYaw: 2, camPitch: 0 } }, location: { search, hash: '#a', assign: to => went.push(to) }, document: { querySelector: () => ({ content: 'webgpu.html' }) } });
  const play = (page, seconds, gap) => { let told = 0; for (let i = 0; i < seconds; i++) told += page.second(gap); return told; };
  const visit = search => { let to = ''; follow({ localStorage: device, sessionStorage: tab, navigator: { gpu: {} }, addEventListener() {}, location: { search, hash: '', replace: t => { to = t; } } }); return to; };
  assert.ok(!slower(18, [10, 10]) && !slower(23, [16, 20, 20]) && slower(25, [16, 20, 20]) && slower(41, []) && !slower(39, null));
  assert.equal(visit(''), '', 'nobody is moved without asking');
  remember('lost', device); tab.setItem('seoulworld-rpg.gl', 1);
  assert.equal(open(false).change(), true);
  assert.equal(went.pop(), 'webgpu.html?city=1#a'); assert.equal(failedLately(device), '', 'asking again forgives'); assert.equal(tab.getItem('seoulworld-rpg.gl'), null);
  assert.equal(take(tab).why, 'new');
  assert.equal(visit('?city=1'), 'webgpu.html?city=1'); assert.equal(visit('?gl=1'), '');
  assert.equal(play(open(false), 40 + 90, 20), 0, 'the current renderer only takes notes');
  assert.equal(play(open(true), 40 + 300, 21), 0, 'about as fast: stays');
  assert.equal(play(open(true), 40 + 89, 30), 0); assert.equal(play(open(true), 400, 0), 0, 'hidden or paused time does not count');
  assert.equal(play(open(true), 40 + 300, 30), 1, 'slower: says so once');
  assert.equal(went.length, 0, 'and never reloads by itself'); assert.equal(failedLately(device), 'slow'); assert.equal(device.getItem(WISH), null); assert.equal(visit(''), '');
  assert.equal(open(true).change(), true); assert.equal(went.pop(), './?city=1#a'); assert.equal(visit(''), '');
}

{ // A share of the PCs, scripts/webgpu-page.mjs. Nobody at 0, never phones, never who chose or fell back.
  assert.ok(!DEFAULT && SHARE === 0, 'the new renderer is still asked for');
  const pc = (lot, more = {}) => { const d = box(); if (lot != null) d.setItem('seoulworld-rpg.graphics.lot.v1', lot); d.setItem('seoulworld-rpg.graphics.usual.v1', '[20,21,20]'); for (const [k, v] of Object.entries(more)) d.setItem(k, JSON.stringify(v)); return d; };
  const visit = (share, device, { touch = false, search = '', tab = box(), gpu = {} } = {}) => { let to = ''; follow({ localStorage: device, sessionStorage: tab, navigator: { gpu }, matchMedia: () => ({ matches: touch }), addEventListener() {}, location: { search, hash: '', replace: t => { to = t; } } }, 'webgpu.html', share); return !!to; };
  assert.equal(visit(0, pc(0)), false); assert.equal(visit(10, pc(9.9)), true); assert.equal(visit(10, pc(10)), false);
  assert.equal(visit(100, pc(5), { touch: true }), false); assert.equal(visit(100, pc(5), { search: '?gl=1' }), false); assert.equal(visit(100, pc(5), { gpu: null }), false);
  const back = box(); back.setItem('seoulworld-rpg.gl', 1); assert.equal(visit(100, pc(5), { tab: back }), false);
  assert.equal(visit(100, pc(5, { [WISH]: 'old' })), false); assert.equal(visit(0, pc(99, { [WISH]: 'new' })), true, 'the setting works as before');
  assert.equal(visit(100, pc(5, { 'seoulworld-rpg.graphics.usual.v1': [20, 21] })), false, 'its usual pace is not known yet');
  const slow = pc(5); remember('slow', slow); assert.equal(visit(100, slow), false);
  let went = 0; for (let i = 0; i < 2000; i++) { const d = pc(null), first = visit(10, d); went += first; assert.equal(visit(10, d), first, 'the same every time'); }
  assert.ok(went > 120 && went < 290, `${went} of 2000`);
  const none = pc(null); visit(0, none); assert.equal(none.getItem('seoulworld-rpg.graphics.lot.v1'), null, 'nothing is noted at 0');
}

{ // One address for both builds, scripts/webgpu-page.mjs.
  const page = (n, id) => `<script>const v='${id}'</script>\n  <meta x>\n<script type="importmap" data-build="${id}">{}</script>\n  <script type="module" crossorigin src="./assets/index-${n}.js"></script>\n  <link rel="modulepreload" crossorigin href="./assets/shared.js">\n  <link rel="modulepreload" crossorigin href="./assets/three-${n}.js">\n<body></body>`;
  const one = onePage(page('A', 'aaa'), page('B', 'bbb'));
  assert.ok(one.includes('data-build="aaabbb"') && one.includes("v='aaabbb'"), 'a change of either build is a new version');
  assert.equal(one.split('shared.js').length, 2, 'common files stay in the page');
  assert.throws(() => onePage(page('A', 'aaa'), page('B', 'bbb').replace('<body>', '<body class=x>')), /different pages/);
  const code = one.split('<script>').map(s => s.split('</script>')[0]).find(s => s.includes('choose'));
  const visit = ({ search = '', gpu = {}, tab = box(), device = box(), touch = false } = {}) => {
    let text = '', address = '/' + search;
    const window = { navigator: { gpu }, location: { search, pathname: '/', hash: '' }, sessionStorage: tab, localStorage: device, history: { replaceState: (a, b, to) => { address = to; } }, matchMedia: q => ({ matches: touch && q === '(any-pointer: coarse)' }) };
    runInNewContext(code, { window, document: { write: t => { text += t; } }, URLSearchParams, JSON, Date });
    assert.ok(text.includes('</script>'));
    return { next: text.includes('index-B') && !text.includes('index-A') && window.__koopClassic === './', address, tab };
  };
  assert.equal(visit().next, true);
  assert.equal(visit({ gpu: null }).next, false, 'no WebGPU: the normal game');
  const kept = visit({ search: '?gl=1&city=1' });
  assert.deepEqual([kept.next, kept.address], [false, '/?city=1'], 'the way back leaves the address clean');
  assert.equal(visit({ tab: kept.tab }).next, false, 'and stays with the tab');
  assert.equal(visit({ tab: kept.tab, search: '?tier=high' }).next, true); assert.equal(visit({ tab: kept.tab }).next, true);
  const device = box(); remember('lost', device); assert.equal(visit({ device }).next, false);
  const chose = box(); chose.setItem(WISH, JSON.stringify('old')); assert.equal(visit({ device: chose }).next, false, 'the setting also turns it off');
  // PCs first. A phone or tablet gets it only when it was chosen there, or named in the address.
  assert.equal(visit({ touch: true }).next, false, 'phones keep the current renderer'); assert.equal(visit({ search: '?touch=1' }).next, false);
  chose.setItem(WISH, JSON.stringify('new')); assert.equal(visit({ touch: true, device: chose }).next, true, 'unless the player chose the new one');
  assert.equal(visit({ touch: true, search: '?tier=phone' }).next, true); assert.equal(visit({ touch: true, device: chose, gpu: null }).next, false);
  assert.equal(visit({ touch: true, device: chose, search: '?gl=1' }).next, false);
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
  if (/build[\\/]three\.tsl\.js$/.test(file)) return void res.end(plugin.transform.call({ error(m) { throw Error(m); } }, fs.readFileSync(file, 'utf8'), file).code);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await launch(), at = `http://127.0.0.1:${server.address().port}`;
// The test machine only has a software adapter, which the guard turns away. This makes it look real.
const real = () => { for (const C of [globalThis.GPUAdapterInfo, globalThis.GPUAdapter]) if (C && 'isFallbackAdapter' in C.prototype) Object.defineProperty(C.prototype, 'isFallbackAdapter', { get: () => false }); };
const open = async (init, query = '') => { const context = await browser.newContext(), page = await context.newPage(); page.setDefaultTimeout(20000); page.on('pageerror', e => console.log('page error', e.message)); if (init) await page.addInitScript(init); await page.goto(at + '/play' + query); return page; };
try {
  let page = await open(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }), '?tier=top&city=1');
  await page.waitForURL('**/classic?city=1&gl=1');
  page = await open(() => { GPU.prototype.requestAdapter = async () => null; window.__koopResume = { lat: 39, lon: 125.7, t: 1, go: true }; });
  await page.waitForURL('**/classic?gl=1');
  assert.equal(await page.evaluate("JSON.parse(sessionStorage.getItem('koop.resume')).lat"), 39, 'a place the page was going back to is handed on');
  assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).reason, FAILED), 'no adapter', 'the next visit goes straight to the normal game');
  page = await open(() => { GPUAdapter.prototype.requestDevice = async () => { throw Error('no device'); }; });
  await page.waitForURL('**/classic?gl=1');

  page = await open(real);
  const probe = await page.evaluate(async () => !!await navigator.gpu?.requestAdapter());
  if (probe) {
    await page.waitForFunction('window.started');
    assert.equal(new URL(page.url()).pathname, '/play', 'a working device stays');
    await page.evaluate(() => { window.__game = { worldFrames: 9, st: { pos: { x: 3, z: 4 }, yaw: 1, camYaw: 1, camPitch: 0 } }; r.onDeviceLost({ api: 'WebGPU', message: 'test' }); });
    await page.waitForTimeout(350);
    assert.equal(new URL(page.url()).pathname, '/play', 'a missing card cannot grant permission');
    assert.equal(await page.evaluate(k => sessionStorage.getItem(k), BACK), null);
    // Even without a first frame, a device loss waits for a press.
    await page.evaluate(() => {
      window.asked = []; window.__koopOffer = go => asked.push(go);
      __game.worldFrames = 0;
      r.onDeviceLost({ api: 'WebGPU', message: 'early' });
    });
    assert.deepEqual(await page.evaluate(() => [location.pathname, asked.length]), ['/play', 1]);
    // The callback for a shader that fails after startup also needs the card, regardless of frame count.
    await page.evaluate(async () => {
      __game.worldFrames = 10;
      const guard = await import('/src/webgpu/guard.js');
      guard.offerFallback('shader test');
    });
    assert.deepEqual(await page.evaluate(() => [location.pathname, asked.length]), ['/play', 2]);
    // In the game itself a card waits for a press.
    page = await open(real);
    await page.waitForFunction('window.started');
    await page.evaluate(() => { window.asked = []; window.__koopOffer = go => asked.push(go); window.__game = { worldFrames: 9, st: { pos: { x: 3, z: 4 }, yaw: 1, camYaw: 1, camPitch: 0 } }; r.onDeviceLost({ api: 'WebGPU', message: 'test' }); });
    await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(k => [location.pathname, asked.length, localStorage.getItem(k)], FAILED), ['/play', 1, null], 'the page stays until the player presses');
    await page.evaluate(() => { asked[0](); }).catch(() => {});
    await page.waitForURL('**/classic?gl=1');
    assert.equal(await page.evaluate(k => JSON.parse(sessionStorage.getItem(k)).z, BACK), 4);
    // Short of memory in play: one step down in place, and a second shortage offers a switch.
    page = await open(real);
    await page.waitForFunction('window.started');
    const short = () => page.evaluate(() => { r.onError({ api: 'WebGPU', type: 'GPUOutOfMemoryError', message: 'test' }); return [location.pathname, __game.env.quality, __game.said]; });
    await page.evaluate(() => { window.asked = []; window.__koopOffer = go => asked.push(go); window.__game = { worldFrames: 9, said: 0, toast() { this.said++; }, env: { quality: 'cinematic', setQuality(q) { this.quality = q; } }, st: { pos: { x: 3, z: 4 }, yaw: 1, camYaw: 1, camPitch: 0 } }; });
    assert.deepEqual(await short(), ['/play', 'high', 1]);
    await page.waitForTimeout(2200);
    assert.deepEqual(await page.evaluate(() => [location.pathname, localStorage.length]), ['/play', 0], 'nothing is remembered against the device');
    assert.equal(await page.evaluate(() => asked.length), 0);
    await short();
    assert.deepEqual(await page.evaluate(() => [location.pathname, asked.length]), ['/play', 1]);
    await page.evaluate(() => { asked[0](); }).catch(() => {});
    await page.waitForURL('**/classic?gl=1');
    // Lost in the background: returning to the tab must keep the original document.
    page = await open(real);
    await page.waitForFunction('window.started');
    const hide = hidden => page.evaluate(h => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    await hide(true);
    await page.evaluate(() => { window.old = true; window.asked = []; window.__koopOffer = go => asked.push(go); window.__game = { worldFrames: 9, st: { pos: { x: 5, z: 6 }, yaw: 1, camYaw: 1, camPitch: 0 } }; r.onDeviceLost({ api: 'WebGPU', message: 'test' }); });
    assert.equal(await page.evaluate('window.old'), true, 'waits in the background');
    await hide(false);
    await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(k => [location.pathname, window.old, asked.length, sessionStorage.getItem(k)], BACK), ['/play', true, 1, null]);
    await page.evaluate(() => { asked[0](); }).catch(() => {});
    await page.waitForURL('**/classic?gl=1');
    assert.equal(await page.evaluate(k => JSON.parse(sessionStorage.getItem(k)).x, BACK), 5);
    await page.goto(at + '/play');
    await page.waitForURL('**/classic?gl=1');
    await page.goto(at + '/play?tier=high');
    await page.waitForFunction('window.started');
    // The card answers, then the start breaks or never ends. An error message is no game.
    // createPicture in pipeline.js asks for startOver first.
    for (const [why, init] of [['start test', () => { Object.defineProperty(Object.prototype, 'startOver', { get() { throw Error('test'); } }); }],
      ['start late', () => { GPUAdapter.prototype.requestDevice = () => new Promise(() => {}); const every = setInterval; window.setInterval = (f, ms, ...a) => every(f, ms === 1000 ? 20 : ms, ...a); }]]) {
      page = await open(`(${real})(); (${init})()`);
      await page.waitForURL('**/classic?gl=1');
      assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).reason, FAILED), why);
    }
  } else console.log('[SKIP] lost device: no WebGPU adapter');
  console.log('[PASS] WebGPU guard: missing, failed and lost devices open the normal game at the same place');
} finally { await browser.close(); server.close(); }
