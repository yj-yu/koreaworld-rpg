import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const read = file => readFileSync(file, 'utf8');

// Serve only the fixture and public dependencies on loopback. Playwright's
// request routing disables the HTTP cache, so use Chromium's real cache here.
export async function fixture() {
  const html = read('index.html');
  const modal = html.slice(html.indexOf('<div id="sw-srch"'), html.indexOf('<div id="oss-modal"'));
  const css = read('src/search/search.css');
  const root = resolve('public');
  const assets = [];
  const main = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>*{box-sizing:border-box}body{--tap:44px;--ink:white;--ink-2:white;--hint:lightblue;--muted:silver;background:#111;color:white}' +
    css + '</style><div id="where"></div>' + modal;
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(main);
    }
    const roman = pathname === '/src/road-name-roman.js';
    const path = roman ? resolve(pathname.slice(1)) : resolve(root, '.' + pathname);
    const valid = /^\/(airports|app-ext|korea\/regional-pages)\/[\w./-]+\.(js|json)$/.test(pathname);
    if ((!roman && (!valid || !path.startsWith(root + sep))) || !existsSync(path)) {
      res.writeHead(404);
      return res.end();
    }
    const body = readFileSync(path);
    const compressed = gzipSync(body);
    if (pathname.includes('regional')) assets.push({ pathname, decoded: body.length, gzip: compressed.length });
    res.writeHead(200, {
      'Content-Type': pathname.endsWith('js') ? 'text/javascript' : 'application/json',
      'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=600',
      'Content-Length': compressed.length
    });
    res.end(compressed);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    assets, srch: JSON.parse(read('public/data/streamer-shaders.json')).ui.srch,
    url: 'http://127.0.0.1:' + server.address().port,
    close() { server.closeAllConnections(); server.close(); }
  };
}

export async function install(srch) {
  const { default: make } = await import('/app-ext/search.js');
  const { romanizeKo } = await import('/src/road-name-roman.js');
  const shell = document.querySelector('#sw-srch');
  const list = document.querySelector('#sw-list');
  shell.dataset.f = '';
  window.__i18n = { on: false };
  const { createSearchManager } = make({
    getSh: () => ({ ui: { srch } }), romanizeKo, ldJ: () => [], svJ() {},
    fmt: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''),
    matchTok: () => false, toChoseong: s => s, parseExternalMapInput: () => null, rankSearchMatch: () => 0,
    QUICK_JUMPS: [], KOREA_QUICK_JUMPS: [], NORTH_JUMPS: []
  });
  const metrics = { fetches: 0, leaves: 0, aborted: 0, visits: 0, decoded: 0 };
  const original = window.fetch.bind(window);
  let nextLeaf;
  window.fetch = async (input, opts = {}) => {
    const url = String(input);
    if (!url.includes('regional')) return original(input, opts);
    metrics.fetches++;
    if (url.includes('regional-pages')) {
      metrics.leaves++;
      if (nextLeaf) {
        nextLeaf();
        nextLeaf = null;
        return new Promise((resolve, reject) => {
          opts.signal.addEventListener('abort', () => {
            metrics.aborted++;
            reject(opts.signal.reason);
          }, { once: true });
        });
      }
    }
    const response = await original(input, opts);
    const read = response.arrayBuffer.bind(response);
    response.arrayBuffer = async () => {
      const bytes = await read();
      metrics.decoded += bytes.byteLength;
      return bytes;
    };
    return response;
  };
  const pos = { x: -157557, z: 319651 };
  const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
  const manager = createSearchManager({
    manifest: { origin, zones: [] }, st: { pos }, bridges: [],
    map: { pool: [], ext: () => ['', ''], preview() {} },
    teleport() { metrics.visits++; }
  });
  const frame = () => new Promise(requestAnimationFrame);
  async function click(action) {
    const element = list.querySelector('[data-region="' + action + '"]');
    if (!element) throw Error('Missing control ' + action + ': ' + list.textContent.slice(0, 150));
    // Invoke the production DOM listener and await completion. A real click
    // is exercised separately in tests/regional-browser.mjs.
    const start = performance.now();
    await shell.onclick({ target: element });
    if (list.querySelector('[role=alert]')) throw Error('Lookup failed: ' + action);
    if (list.scrollWidth > list.clientWidth + 1) throw Error('Horizontal overflow: ' + action);
    const elapsed = performance.now() - start;
    await frame();
    return elapsed;
  }
  async function run() {
    manager.openModal('');
    const start = metrics.decoded, before = metrics.leaves;
    const menu = await click('menu');
    const school = await click('school');
    if (!/홍도분교장/.test(list.querySelector('[data-i="0"]').textContent)) throw Error('Wrong island');
    const leaves = metrics.leaves - before;
    const decoded = metrics.decoded - start;
    manager.close();
    return { menu, school, decoded, leaves };
  }
  async function cancel() {
    manager.openModal('');
    await click('menu');
    const started = new Promise(resolve => { nextLeaf = resolve; });
    const inFlight = click('bus');
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Missing leaf')), 5000); });
    try { await Promise.race([started, timeout]); } finally { clearTimeout(timer); }
    manager.close();
    await inFlight;
    if (manager.open || list.querySelector('[data-i]')) throw Error('Stale rows after cancellation');
  }
  window.bench = { run, cancel, metrics, manager, pos, click };
  manager.openModal('');
  manager.close();
}
