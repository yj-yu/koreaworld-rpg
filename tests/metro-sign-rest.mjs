// The plates of a metro station and its train (public/metro/metro-signs.js) leave main memory after their upload.
// A plate that is painted again afterwards looks exactly like a new one.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] metro sign rest: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  if (!/^\/[\w./-]+\.js$/.test(q.url) || q.url.includes('..')) return r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript');
  r.end(readFileSync(/^\/three\./.test(q.url) ? 'node_modules/three/build' + q.url : 'public' + q.url));
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    const T = await import('/three.module.js'), { makePlate } = await import('/metro/metro-signs.js');
    globalThis.__game = { renderer: new T.WebGLRenderer() };
    const make = document.createElement.bind(document), made = [];
    document.createElement = name => { const e = make(name); if (name === 'canvas') made.push(e); return e; };
    const line = { id: '2', color: '#3cb44a' }, kinds = [['station', 3, .6], ['change', 3, .5], ['crew', .42, .11], ['platform', 3, .6], ['passage', 3, .6]];
    const plate = ([kind, w, h]) => { const p = makePlate(T, new T.Group(), kind, w, h, 0, 0, 0); return { paint: p.paint, canvas: made.at(-1), panel: p.panel }; };
    const picture = p => p.canvas.toDataURL();
    const old = kinds.map(plate), full = old.map(p => p.canvas.width);
    old.forEach(p => p.paint('강남', 'Gangnam', line, 'a'));
    const first = old.map(picture), start = performance.now();
    while (old.some(p => p.canvas.width > 1) && performance.now() - start < 20000) await new Promise(r => setTimeout(r, 100));
    const rested = old.map(p => p.canvas.width);
    const again = old.map((p, i) => p.panel.material.map.image === p.canvas && picture(p) === first[i]); // what a lost graphics context asks for
    old.forEach(p => p.paint('역삼', 'Yeoksam', line, 'b'));
    const same = kinds.map((k, i) => { const p = plate(k); p.paint('역삼', 'Yeoksam', line, 'b'); return picture(p) === picture(old[i]); });
    return { full, rested, again, back: old.map(p => p.canvas.width), same };
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(out.rested, [1, 1, 1, 1, 1], 'every plate lets its canvas go');
  assert.deepEqual(out.again, [true, true, true, true, true], 'asked for again, a plate is painted as it was');
  assert.deepEqual(out.back, out.full);
  assert.deepEqual(out.same, [true, true, true, true, true], 'a plate painted again equals a new one');
  console.log('[PASS] metro plates leave memory after upload and come back the same');
} finally { await browser.close(); server.close(); }
